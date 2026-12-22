# The city's landmarks

Status: **a module and a preview page, not in the game.** `midtown.html` does not load any of it. Jack (2026-12-22): "i want
to make this into a full city" — invented, Sarasota plus Bradenton in size, a New York-style downtown with Florida districts
round it, only his four theatres enterable. The map is `assets/city/city-map.json` (`docs/city-map.md`). This is the set of
one-off buildings the map names (or needs) that a tileable kit of building segments cannot make. Exteriors only.

| file | what |
|---|---|
| `assets/city/landmarks.js` | the 39 builders, `PLACEMENTS` (plain JSON between markers: id, name, map site, position, turn, footprint, height), `build(id, level)`, `buildLOD(id)`, `catalogue()`, `setNight(v)`, `BUDGETS`, `LOD_DISTANCES` |
| `assets/city/landmarks-kit.js` | the shared materials (one per surface kind, every landmark shares them), the canvas textures (curtain wall, punched windows, asphalt, the lettering atlas), the geometry helpers (prisms with rounded corners, lathes, roofs, vaults, arcades with real holes, windows, columns, balustrades, lettering) |
| `assets/city/landmarks-tex/` | five CC0 texture sets from ambientCG, shrunk (credits in `assets/city/CREDITS.md`, heading "Landmarks") |
| `city-landmarks.html` | the preview: `http://localhost:8080/city-landmarks.html` (`?mode=one&id=city-hall`, `?mode=map`, `?night=1`) |
| `tools/city-landmarks-check.py` | the map check (stdlib only, uses `tools/city-map.py`'s own geometry): `python tools/city-landmarks-check.py` (about 75 s) |

## Using it

```js
import { build, buildLOD, setNight, LANDMARKS } from './assets/city/landmarks.js';
const L = build('city-hall', 'near');   // { group, tris, draws, footprint, collision, height, dispose() }
scene.add(L.group);                      // already at its site: world metres, north is -z, ground at y 0
const lod = buildLOD('meridian-building').lod;   // near / mid / far switching at LOD_DISTANCES (0, 350, 1500 m)
setNight(1);                             // lit windows, floodlit walls, glowing lamps; no real lights
animate(scene, t);                       // each frame, t in seconds from the frame clock: turns the lighthouse's beam
```

- **Ground level.** A landmark stands on `BASE_Y` = **0.71**, the city's ground as `docs/city-sections.md` ("Frames and
  units") defines it: Broadway's road surface. A placement may carry its own `"base"` (metres) to override it, for example
  0.86 for one that meets the existing street's pavement (`STREET.top`). `build()` and `buildLOD()` put the group at that
  height; everything in a landmark is modelled up from its own y 0, forecourts included.

- **Levels.** *near*: everything (mouldings, window frames and sills, columns with entasis, balusters, lettering). *mid*: no
  small mouldings, window panes without frames, half the segments. *far*: the masses only (no windows, no lettering, arcades
  as solid walls), every landmark under 700 triangles, keeping its silhouette (domes, spires, towers, the wheel, the cranes).
- **Draw calls.** Each level is merged into one mesh per material it uses (3 to 9). The materials are shared by all 39, so a
  streaming engine can batch further.
- **Night.** `setNight(0…1)`: the punched-window and curtain-wall textures have emissive maps with about a third of the
  rooms lit; geometry window panes carry their lit colour in their vertex colours; crowns, clock faces, the wheel's spokes,
  stadium lamps, aircraft lamps and the lighthouse lens glow (the `lamp` material). The floodlight is per part: every vertex
  carries a `night` attribute (strength, fade in metres, from height), set in a builder by `k.flood(strength, fade, from)`,
  so each building has its own recipe: the civic buildings (City Hall, the courthouses, the library, Union Station, police
  headquarters) strongly floodlit stone from the ground; the three towers dark shafts with their crowns washed from the
  crown's foot (and the Exchange Tower's crown edges and sky terraces lit); the ballpark's field brightly lit with light
  cones from its six banks; the Ferris wheel's spokes in six colours; the lighthouse's lens with a turning beam
  (`animate`); plain buildings (hospital, terminal, malls) only a low wash. Beams use an additive `beam` material that is
  hidden by day. No `THREE.Light` anywhere.
- **Collision.** `collision` is the footprint as world-space polygons (the plan, with the steps and terraces), boxes and
  circles. The ground floor is not modelled inside.
- **Deterministic.** Every random choice (which windows are lit, the cars in the car parks, container colours) comes from a
  generator seeded by the landmark's id; the canvases are drawn from fixed seeds. The check builds each twice and compares.
- **Ground.** Everything stands on y = 0. The game's street pavement is at y 0.86 (`STREET.top`); when the city is wired in,
  the landmarks will want lifting to the street's level where they meet it.

## The landmarks

Positions are the map's world metres; turn is the landmark's own `rot` (its front faces (sin rot, cos rot)). Triangles are
near / mid / far. "Site" is the map's own site id; "proposed" ones the map does not name and are invented here, placed on a
block of the right district (downtown) or open land clear of roads and water.

| landmark | site | at | size (m) | height | triangles | design intent |
|---|---|---|---|---|---|---|
| City Hall | city-hall | (-351, 500) | 78 x 42 + loggia | 52 | 19,409 / 4,538 / 744 | A domed Mediterranean-revival hall on its own square: a glazed-tile dome with gilt ribs and a lantern on a windowed drum, two arcaded wings under hipped tile roofs, a triple-arched entrance loggia. |
| County Courthouse | courthouse | (-147, 500) | 68 x 46 + portico | 43 | 10,704 / 4,628 / 526 | Neoclassical on a rusticated base: six columns and a copper pediment up a wide flight of steps, pilasters, a clock stage and copper-domed cupola. |
| Central Library | library | (-556, 230) | 76 x 52, rotunda r 17 | 24 | 15,536 / 3,716 / 408 | Beaux-arts stone hall with five great arched reading-room windows between paired columns, a balustraded attic, and a modern glass rotunda wing behind. |
| Eastside Market | market | (1281, -58) | 60 x 150 | 36 | 19,858 / 5,990 / 660 | An iron-and-glass barrel-vaulted market shed between brick end walls with great glazed lunettes, an arcaded brick base, a glazed ridge lantern and a clock tower on the avenue. |
| Gulf School of Art | arts-college | (1383, -586) | 120 x 44 | 22 | 4,326 / 2,410 / 286 | Modernist white studios with ribbon windows, a sawtooth roof whose glass faces north, a coral gallery box cantilevered over the court. |
| The Meridian Building | proposed (The Exchange) | (465, -850) | 72 x 72 podium | 277 | 17,552 / 6,448 / 794 | Art-deco setback tower in pale limestone: an arcaded podium and a great portal arch with bronze pelicans, continuous piers and bronze spandrels, planted setbacks, a crown of buttress fins and sunbursts, a lit lantern, a stainless spire. |
| Exchange Tower | proposed (The Exchange) | (159, -850) | 74 x 74 podium | 320 | 9,872 / 4,628 / 806 | Blue glass with chamfered corners, fins and mullions, a V-column lobby under a blade canopy, six tapering stages split by lit sky terraces, a faceted glass crown sloping to a lit ridge, a mast. The tallest thing in the city. |
| Palmetto Trust Tower | proposed (The Exchange) | (363, -586) | 66 x 66 | 238 | 4,478 / 2,182 / 860 | A granite colonnade, three turned bronze-glass stages with granite piers and planted setbacks, a stepped top and a copper pyramid with a lit lantern. |
| Bellamar Grand Hotel | proposed (Bellamar, Coquina Key) | (-4925, 780) | 164 x 34 + terrace | 46 | 26,448 / 5,636 / 506 | The city's grand hotel: a pink Mediterranean beach resort facing the Gulf, a six-storey centre between two domed bell towers, wings stepping down, an arcaded loggia, balconies, a pool terrace. |
| Bayfront Pavilion | bayfront-park | (-1310, -760) | r 31 | 24 | 3,612 / 1,256 / 182 | Open-air concert shell in Bayfront Park: a white ribbed half-vault opening to the lawn and the bay, stage lamps along the ribs. |
| Bayfront Museum of Art | proposed (Bayfront) | (-1300, -390) | 72 x 40 + terrace | 34 | 13,912 / 3,380 / 204 | Venetian-Mediterranean mansion museum on the bay: rose stucco, arched windows, twin loggias, a belvedere tower, a balustraded terrace and steps to the lawn. |
| Bayfront Marina yacht club | bayfront-marina | (-1452, -50) | 30 x 24 on piles + 72 m jetty | 18 | 14,444 / 3,060 / 96 | White two-storey clubhouse on piles at the end of its jetty: wrap-round verandas, a hipped standing-seam roof, cupola and flag mast. |
| Fire Station No. 1 | proposed (Old Town) | (-249, 640) | 34 x 30 | 25 | 1,313 / 544 / 62 | Red-brick firehouse: three arched engine doors with red doors and stone keystones, stone bands, a hose tower. |
| Police Headquarters | proposed (Old Town) | (57, 470) | 72 x 46 | 58 | 6,002 / 1,690 / 288 | Stripped classical: a granite base, a limestone shaft of continuous piers with bronze spandrels, a square-pier portico, three flags. |
| St. Brendan's Church | proposed (Old Town) | (-45, 660) | 26 x 56 + tower | 66 | 1,968 / 748 / 152 | Gothic revival in grey stone: a steep slate roof, aisles and buttresses, pointed windows, a rose window, a tower with an octagonal broach spire and pinnacles. |
| Old Riverton Courthouse | riverton-courthouse | (-768, -6000) | 40 x 40 + porch | 36 | 4,383 / 1,499 / 309 | The river town's 1910s courthouse: red brick with limestone quoins and bands, a pedimented porch on four columns, a clock stage and domed cupola. |
| San Marcos Mission Church | proposed (Old Riverton) | (-630, -6070) | 18 x 40 + tower | 28 | 5,376 / 2,146 / 372 | Mission style: white stucco, a curved espadaña gable with a bell niche, a tile roof, a three-stage bell tower with a tiled dome. |
| Riverton water tower | proposed (West Riverton) | (-2000, -7000) | r 9 | 48 | 4,120 / 548 / 198 | A steel spheroid tank on a fluted column, RIVERTON curved round the tank, a red aircraft lamp. |
| Airport terminal | airport-terminal (moved 391 m) | (340, -3020) | 230 x 46 + concourse | 29 | 1,222 / 1,222 / 76 | A long glass hall under a row of white tensile peaks, a landside canopy, an airside concourse with four jet bridges. |
| Tamarind control tower | proposed (airport) | (200, -3205) | r 9 + base | 62 | 672 / 472 / 146 | A tapered, ribbed concrete shaft, a flared green-glass cab, a mast and a red lamp. |
| Airport hangars | proposed (airport) | (470, -2790) | 3 x 64 x 52 | 20 | 438 / 390 / 174 | Three barrel-roofed steel hangars with panelled sliding doors and their letters. |
| Union Station | union-station | (1545, -1915) | 96 x 26 + platforms | 33 | 12,478 / 5,368 / 596 | The main depot, Mission revival: a tall arched waiting hall under tile, a curved parapet with the name, twin towers with domed belfries, arcaded wings, two long platform canopies on the tracks' side. |
| Tamarind Ballpark | ballpark | (2250, 550) | r 112 | 37 | 3,176 / 1,429 / 424 | Spring-training ballpark: a raked horseshoe of blue seats round the infield under a shed roof, a stuccoed outer wall with arched gates, a tiled entry tower behind home plate, six light banks, a scoreboard. |
| County Fairgrounds grandstand | fairgrounds | (2440, 30) | 112 x 32 | 26 | 14,202 / 2,672 / 68 | A timber grandstand under a red steel roof on slim posts, its lettered fascia lined with bulbs, a ticket kiosk. |
| Fairgrounds Ferris wheel | proposed (fairgrounds) | (2575, 140) | 30 x 14 base | 46 | 5,674 / 1,674 / 658 | A 42 m wheel of white steel on A-frame legs, 24 coloured gondolas, its rim and spokes lit at night. |
| Bay General Hospital | hospital | (2050, 1400) | 120 x 44 podium + slab | 65 | 5,826 / 3,314 / 168 | A white ward slab on a podium, ribbon windows with sun fins, a glazed entrance pavilion with canopy, EMERGENCY in red, a lit helipad. |
| Tamarind College | college | (2450, 2400) | 100 x 30 + wings | 40 | 9,029 / 3,420 / 314 | Collegiate Gothic in brick and stone round a court: a long hall and two wings under slate, a gate tower with clocks, battlements and pinnacles. |
| Snapper Village fish docks | snapper-docks | (-2655, -9070) | 40 x 22 on piles + dock | 11 | 2,488 / 2,448 / 54 | A tin-roofed fish house and an ice house on pilings with a lettered gable, string lights, a dock back to the shore. |
| Port Tamarind container terminal | port-terminal (moved 720 m to the quay) | (-2715, -11225) | 200 x 34 quay | 104 | 1,844 / 1,508 / 660 | Three red-and-white ship-to-shore gantry cranes on their rails, one boom raised, two out over the bay, containers on the quay. |
| Port Tamarind power station | proposed (port) | (-1800, -11000) | 90 x 50 + stacks | 120 | 1,356 / 654 / 228 | A brick turbine hall with tall arched windows, a boiler house, two banded stacks with aircraft lamps: the industrial district's landmark. |
| Riverton Outlets mall | outlets | (3900, -6350) | 190 x 110 | 22 | 21,064 / 9,286 / 632 | An open-air outlet village: two rows of stucco shops in five colours with arcades on a pedestrian lane, tiled entry towers, a fountain. |
| Expressway Center mall | expressway-mall | (5300, 1200) | 300 x 140 + car park 300 x 190 | 22 | 7,622 / 2,704 / 216 | An enclosed mall: a galleria under a glass barrel vault, three anchor stores, a glass entry court, the car park with its light poles and cars. |
| Southgate big-box store | proposed (Southgate Commons) | (5200, 4200) | 140 x 92 + car park 170 x 154 | 23 | 2,553 / 985 / 129 | A long panel box with a tall blue entrance gable and canopy, a garden centre, the car park. |
| Royal Palm clubhouse | golf-clubhouse | (470, 5210) | 56 x 34 | 13 | 8,634 / 4,226 / 86 | A low Florida clubhouse: deep hipped tile roofs over verandas on slim columns, a porte-cochère, a terrace toward the green. |
| Osprey Point marina | osprey-marina | (-3700, 5545) | 34 x 16 + tower | 27 | 5,374 / 294 / 52 | The marina store and the harbour master's lookout tower with a glass watch room and gallery. |
| Sawgrass ranger station | ranger-station | (3420, 7205) | 20 x 14 + tower | 22 | 3,520 / 1,148 / 116 | A Florida cracker house on stilts above the floodplain, tin roof, stair, and a timber lookout tower over the preserve. |
| Northpoint Light | northpoint-lighthouse | (-3685, -13300) | r 5 + cottage | 39 | 4,256 / 1,118 / 490 | A conical tower in black and white bands, iron gallery and lantern with a glowing lens, the keeper's cottage. |
| Coquina Beach Park pier | coquina-beach-park | (-5125, 1900) | 7 x 300 pier | 13 | 21,016 / 4,966 / 98 | A 300 m timber fishing pier into the Gulf with lamp posts, a tiled octagonal pavilion at its end, a bathhouse on the beach. |
| Turtle Beach Park pavilion | turtle-beach-park | (-4705, 6610) | 34 x 16 | 9 | 2,972 / 804 / 182 | A beach pavilion: a long butterfly roof on white columns over picnic tables, a teal shower and snack block. |

Totals: 39 landmarks; all at near together are about 319,000 triangles. Budgets the check holds: near ≤ 90,000, mid ≤
20,000, far ≤ 900 triangles per landmark; ≤ 12 draw calls per level (round 2 raised them from 40,000 / 12,000 / 800 for
the reworked towers, forecourts and the plainer buildings; the largest is still Bellamar Grand near 26,448, and the
largest far is 860, Palmetto Trust).

## Round 2 (2026-12-22): the towers and the plainer buildings

After the first contact sheet: the three Exchange towers, the hospital, police headquarters, the college, the art school,
the big-box store, the mall, the grandstand and the Turtle Beach pavilion were
rebuilt; forecourts were added to City Hall, the courthouse, the library and Union Station; the night recipe was made per
building; and the ground level became `BASE_Y`.

- **Towers.** Each has a base, shaft and crown that the kit's ordinary `deco` / `glass` towers do not: modelled pier grids
  (`pierGrid`: piers every bay and spandrels every floor standing proud of the lit window core, so every window sits in a
  reveal; near all of them, mid every other pier), setbacks with planted terraces, and worked podiums. *The Meridian
  Building*: granite plinth, a three-storey arcade of tall arches round a lit lobby, a 31 m portal arch with a bronze
  screen and marquee canopy, two bronze deco pelicans (invented ornament), four planted setbacks, and a crown of eight
  buttress fins, sunburst arches, a lit glass lantern and a ringed stainless spire (277 m). *Exchange Tower*: a lobby of
  glass behind raking V-columns under a blade canopy, six tapering stages with white fins and mullions, planted sky
  terraces lit at night between them, a faceted glass crown sloping to a ridge with lit edges, and a mast (321 m).
  *Palmetto Trust*: a four-storey colonnade of rose granite piers, three turned bronze-glass stages with granite corner
  piers, bands and terraces, a stepped granite top and a copper pyramid with a glowing lantern (238 m).
- **Hospital**: fins and sun shades on the ward slab, two wings round a garden court, a curved drop-off canopy, an
  ambulance bay, roof plant with cooling towers, a lit helipad. **Police headquarters**: deeper piers with bronze
  spandrels, a bronze canopy, a U of wings round a court behind, a sally-port door, roof plant and a radio mast.
  **College**: dormers and chimneys, the library closing the quad under a lantern, a cloister, the quad's lawn, paths and
  trees.
- **Art school**: a facade of deep precast fins, a true north-light roof (steep glazed faces with mullions facing north,
  gutters, closed ends), a tilted coral entrance canopy and a glass-block stair drum, the gallery box on V-legs.
  **Big-box**: pilasters, an arched entrance tower and
  canopy, a glass-roofed garden centre, cart corrals, roof units, loading docks. **Mall**: ribbed galleria vault, pyramid
  skylights, anchors with pilasters and canopies, arched glass entrances. **Grandstand**: coloured seats, a press box,
  bunting, pennants, end stairs, concession stands, an arcaded back wall. **Turtle Beach**: coquina block, slatted timber
  roof underside, showers, a dune walkover and a red lifeguard tower.
- **The airport** (terminal, control tower, hangars) was left as round one built it: the airport helper owns it now.
- **Forecourts** (`forecourt`): paving with joints, planters with shrubs or palms, bollard lights, flagpoles, fountains
  (City Hall, the library, Union Station); all inside each landmark's footprint, which grew to hold them.

Measured in headless Chrome on this laptop's GPU (ANGLE / D3D11, 1400 x 900, counted `requestAnimationFrame` frames, the
frame rate capped at 165 Hz): the catalogue with all 39 at near (321,000 triangles, 302 draw calls) 6.06 ms a frame, worst
8 ms (round 2); the map with all 39 by distance 6.06 ms (5,800–15,700 triangles, 9–136 draw calls); all 39 forced to near on the map
6.06 ms. None of these is near the limit; they say nothing about the game with everything else in it.

## The map's sites

24 of the map's 35 sites have a landmark. The 11 that are not buildings: the three squares (paving: the streets work's),
Founders Park (a park; The Meridian Building and Exchange Tower face it), Bellamar Circle (a roundabout: the map's roads meet
at a point with no island to stand a monument on; the Bellamar Grand Hotel stands beside it), the two runways, the
Riverwalk, and the three passes (water). 15 landmarks are proposed here because the brief asked for them and the map has no
site: the three Exchange towers, the grand hotel, the museum, a fire station, police headquarters, two churches, a water
tower, the control tower, the hangars, the Ferris wheel, the power station, the big-box store.

Two stand away from their map points, and say why in the data (`why`): the **airport terminal** 391 m east (the two
runways cross at the map's point), and the **port cranes** 720 m to the nearest quay on the bay (the map's point is
inland). Six parts stand on piles over water by design (the yacht club and its jetty, the fish house and its dock, the
pier and its end pavilion); each reaches land.

## The checks

`window.CITY_LANDMARKS.check()` in the page (10 rows, all PASS on this build), the same table under the "Check" button:
every building site has a landmark; footprints clear of every road, street and avenue by the kerb plus 2 m; dry footprints
on land; triangle budgets; draw calls; no missing normals, UVs or colours and no NaN; geometry within its footprint (every
vertex of the mid level: eaves up to 4 m out, anything at ground level up to 1.5 m; the Ferris wheel 8 m, the cranes' booms
70 m over the water); the declared heights match the geometry within 5 %; deterministic; a collision outline for each.

`python tools/city-landmarks-check.py` (9 rows, all PASS): the same site and road rules with the map validator's own
geometry, plus: each landmark within 220 m of its map point or saying why; over-water parts reaching land; clear of the
runway strips (75 m half width) and the railway (6 m); each in its named district; the downtown ones inside one block each;
no two overlapping; none on the theatres or their superblock.

## Credits and downloads

Five texture sets from ambientCG, CC0 (Plaster001, RoofingTiles011A, Bricks105, Concrete034, CorrugatedSteel005): 26.4 MB
of packs downloaded, 420 KB kept (colour and normal maps at 512 px). Details in `assets/city/CREDITS.md` ("Landmarks").
No models were downloaded: every landmark is invented, so there was nothing to download, and each is built in code. No
reference photographs were collected either; the designs follow building types (Mediterranean revival, Beaux-arts,
art deco, Mission, collegiate Gothic, Florida cracker), none copies a real building.

## What each would need to become enterable

Only the four theatres are enterable (Jack's rule); this is for the record if that changes.

- Every landmark's walls are solid prisms with windows on their faces: an interior needs the shell rebuilt as walls with
  thickness and openings (the `arcade` helper already cuts real holes), floors, a stair or lift, and doors that open.
- Domed and vaulted ones (City Hall, the courthouse cupola, the market, the pavilion, the hangars, the mall's galleria)
  need their inner surfaces: today a dome or vault is a single outward-facing skin.
- The glass towers need floor plates and a core behind the glass; the window textures would have to become geometry.
- The open structures (ballpark, grandstand, pier, pavilions, the yacht club's verandas, the lighthouse gallery, the
  ranger's tower) are already open; they need walkable collision (steps, decks, rails) rather than the footprint box.

## Weak points (honest)

1. **Windows.** The towers' windows are a lit texture behind modelled piers and spandrels: they have depth, but no frames
   of their own. The hospital's podium, the art school's sides and the mall use ribbons of panes. The civic and
   Mediterranean buildings have panes, frames and sills that stand proud of the wall rather than set in reveals.
2. **Night.** The recipes differ per building now, but nothing lights the ground round a building (the forecourts glow
   only from their own floodlight term), and the lit windows are a third of the rooms everywhere. The ballpark's and the
   lighthouse's beams are additive cones, convincing only against a dark sky.
3. **Surroundings.** Only City Hall, the courthouse, the library and Union Station have forecourts; the rest still stand on
   bare ground until the streets and furniture work arrives, and the skyline pictures show the landmarks alone, which
   makes the towers look thin.
4. **Ornament is simple.** The Meridian's pelicans are flat extruded silhouettes; the towers' terraces have generic
   shrubs; the airliners are simple lathes and plates. The ballpark's seats are blue steps with no individual seats.
5. **Some are still small or plain.** The pavilions, the clubhouse, the fire station and the ranger station were not
   reworked; the outlets keep their flat roofs.
6. **The map drawing is pale.** The preview's map is a flat canvas drawing; with the haze it washes out from a distance.
7. **Lettering** comes from one canvas atlas in a serif face (Georgia, falling back to the system serif), so its look
   depends on the machine's fonts; letters are flat quads (curved round the water tower).
8. **Placement.** Proposed landmarks take part of a downtown block that the building-segments work would otherwise fill;
   whoever wires the city in must cut those blocks round them. The airport layout (terminal between two crossing runways)
   is improvised from the map's two runway lines.
9. **Ground level.** `BASE_Y` 0.71 follows the sections' convention; a landmark beside the existing street may want
   `"base": 0.86`; none is set yet, and nothing checks the ground under a landmark is level.

## What was not verified

- Nothing was tried in the game: `midtown.html` does not load the module; streaming, the LOD distances in a real camera
  path, shadows over a whole city and memory with everything else loaded are untested.
- The pictures and timings come from headless Chrome on this laptop at 1400 x 900; not the Claude app's Browser pane, not a
  phone, not another GPU. The walk camera was driven only through its preset, not by keyboard.
- The textures and lettering were checked by eye in those pictures only; no colour-accuracy or mipmap review at grazing
  angles.
- The other helpers' pieces (segments, streets, signs, streaming) were not available to try them together.

## Pictures

Round 2: `city-landmarks2-<id>-before.png`, `-after.png` and `-before-after.png` for each of the 18 reworked landmarks,
`city-landmarks2-<id>-night-before/after.png` for the night changes, `city-landmarks2-towers-day.png` and `-night.png`
(the three towers from the street), `city-landmarks2-skyline-bay-day.png` and `-night.png`,
`city-landmarks2-contact-sheet.png`.

Round 1: `.claude/progress-shots/today/` (gitignored, in the main checkout): `city-landmarks-hero-<id>.png` (39, day, near level),
`city-landmarks-contact-sheet.png`, `city-landmarks-night-<id>.png` (city hall, the three towers, the hotel, the wheel,
the ballpark, Union Station, St. Brendan's), `city-landmarks-skyline-bay.png` and `-bay-night.png` (from a boat 1 km off
the Bayfront), `city-landmarks-skyline-key.png` and `-key-night.png` (from the beach on Coquina Key, 5 km out, a long
lens), `city-landmarks-levels.png` (near / mid / far side by side), `city-landmarks-catalogue.png`,
`city-landmarks-map-aerial.png`.
