# The city: outline map

Status: **design data only.** `midtown.html` does not load any of it yet. Jack (2026-12-22): "i want to make this into a full
city … the only buildings you can go inside are my theaters … start by haing a sesion maek a outline map of the whole city",
and then "for now just do the outline 2d map". His answers: an invented city; the size of Sarasota and Bradenton together;
a New York-style downtown with Bradenton/Sarasota-style districts round it; getting about by walking plus a fast-travel map
(the travel itself comes later, so it is left out of the data here).

Files:

| file | what |
|---|---|
| `assets/city/city-map.json` | the map, in the game's own world metres (built by the tool below; do not edit by hand) |
| `assets/city/existing-street.json` | the existing street as the page builds it, measured from the running page |
| `tools/city-map.py` | builds the JSON and checks it (stdlib only): `python tools/city-map.py` builds and checks; `--check` checks only; `--facts` prints the street's figures read from `midtown.html` |
| `tools/city-map-measure.js` | the measuring script run in the page (headless, through `tools/cdp-eval.py`) to refresh `existing-street.json` |
| `city-map.html` | a 2D viewer: `http://localhost:8080/city-map.html`, `#view=city`, `#view=downtown` or `#view=theatres` |

## The city in a page

A Gulf-coast city of about **13 km east to west and 25 km north to south** (the map's frame: x −7000 … 6000, z −14000 …
11000), sized on Sarasota and Bradenton together. Its name is **Jack's call**; ideas: *Port Tamarind*, *Bellamar*,
*Gulfhaven*.

From the west: **the Gulf**; a chain of four long barrier **keys** (Turtle, Coquina, Long Shoal, Northpoint) with passes
between them and a beach road down their length; **Palmetto Bay**, 1–4 km wide; then the mainland. Halfway up, the
**Tamarind River** comes in from the east, a kilometre wide at its mouth: south of it is the city proper, north of it the
old river town of **Riverton** (the Bradenton half).

**Downtown** sits on the bay: a New York grid of 84 × 234 m blocks, numbered streets running north–south and named avenues
east–west, three kilometres by two. **Broadway** — the street the game already has — runs through it on its own slant, 16°
off the grid, exactly as Manhattan's Broadway cuts its grid, opening bow-tie squares where it crosses the avenues
(**Marquee Square** and **Curtain Square** either side of the theatres). West, Broadway runs out over the bay as the
**Bellamar Causeway** to Heron Island and Bellamar Circle on Coquina Key; east it becomes Broadway East to the expressway.
The tower core (**The Exchange**, 20–60 storeys, Founders Park in the middle) is north of Broadway; **Old Town**'s low
shopfronts, City Hall and the courthouse are south of the theatres; **Bayside** and **Eastside** are midrise.

Round downtown, Florida: the **Gulf Trail** (the coast's old highway) as a ten-kilometre strip of motels and plazas going
south; a square mile grid of straight section-line arterials with subdivisions, lakes and canals between them; the airport
north of downtown on the bay; the fairgrounds and spring-training ballpark east; a hospital and college; a golf club; the
**Sawgrass Preserve** in the south-east; **Expressway 9** down the east side. North of the river: Old Riverton's courthouse
square and riverwalk, the fishing village of **Snapper Village**, and **Port Tamarind**'s cranes on the upper bay. Five creeks
and bayous wind down to the bay and river. A freight railway runs from the port over the river to **Union Yards** and south.

## The districts (55)

Downtown (their outlines follow the grid's street centrelines):

| district | zone | character |
|---|---|---|
| Theatre District | theatre-district | Broadway's lit stretch: the four houses, the twenty Broadway fronts, the two big squares |
| The Exchange | downtown-tower | the tower core north of Broadway; Founders Park |
| Old Town | downtown-shopfront | 2–5 storey brick and stucco; City Hall, the courthouse |
| Bayside | downtown-midrise | apartments and offices toward the bay |
| Eastside | downtown-midrise | lofts, the market, the art school |
| Bayfront | fl-waterfront | Bayfront Park, the marina, between Bayfront Drive and the seawall |

Outside downtown (zone in brackets): Sapphire Shores (suburb-house), Northgate (suburb-apartment), Tamarind International
Airport (fl-civic), Riverside Works (industrial), Union Yards (industrial), Myrtle Park (suburb-house), Cypress Lakes
(suburb-house), Fairgrounds & Ballpark (fl-civic), Laurel Terrace (suburb-apartment), Eastgate (suburb-house), Expressway
Center (fl-commercial-strip), Bayou Oaks (suburb-house), The South Trail (fl-commercial-strip), Southside Village
(suburb-house), Bay General & Tamarind College (fl-civic), Pinecrest (suburb-apartment), Osprey Point (fl-waterfront), Palm
Bayou (suburb-house), South Bay Estates (suburb-house), Gulf Gate (suburb-apartment), Royal Palm Golf Club (park), Laurel
Park (suburb-house), Southgate Commons (fl-commercial-strip), Mill Creek (suburb-house), Sawgrass Preserve (park); north of
the river Old Riverton (fl-civic), West Riverton (suburb-house), Snapper Village (fl-waterfront), Bayshore North
(suburb-apartment), Palma Heights (suburb-house), Port Tamarind (industrial), North Bay (suburb-house), Riverton East
(suburb-apartment), Riverton North (suburb-house), Riverton Outlets (fl-commercial-strip), Elm Grove (suburb-house),
Expressway North (fl-commercial-strip), Fox Run (suburb-house); on the keys Turtle Key Estates, Turtle Beach, Coquina South,
Coquina Beach, Bellamar, Coquina North, Long Shoal, Long Shoal Village, Northpoint Village, Northpoint Park, and Heron Island.
Each has a one-line character note in the JSON (`districts[].character`; the viewer shows it on hover).

## The fixed thing: the street the game has

Everything is in the game's world frame: metres, x east, **north is −z** (up on the map). These figures are read from
`midtown.html` by `tools/city-map.py` (`--facts`), and the two the page measures from the model at load come from the
running page (`assets/city/existing-street.json`, measured 2026-12-22 on `/midtown.html?openings=0`).

| fact | value | where it comes from |
|---|---|---|
| Broadway's north building line anchor | O = (−12.25, −22.47), the Midtown front's west corner | `STREET.O` (banner THE STREET, `const STREET`) |
| its angle | −16.234° off x (U = (0.960129, −0.279558)); tangent to a circle 57.086 + 2.4 m about the Van Wezel glass centre (77.0, 13.5) | `stFrame()`, `STREET.vw`; the glass radius 57.086 measured by `buildStreet` from `vw: exterior_glass` |
| its built length | u −130 … 320 along the line: the line from (−137.07, 13.87) to (294.99, −111.93) | `STREET.u0/u1` |
| cross-section | north (theatre-side) pavement 5 m, road 12 m, far pavement 5 m: 22 m building line to building line; the road's middle at w −11 | `STREET.walk/road/south` |
| levels | pavement top y 0.86, kerb 0.15 | `STREET.top/kerb` |
| zebra crossings | u −85, 21.74 (opposite the Midtown's doors), 91.59 (the Van Wezel's), 185.49 (Carol Morsani's), 270 | `buildStreet` step 3 (measured) |
| the Midtown block | x −12.25 … 30.40, z −22.47 … 17.40 (back lane on to z 24.0); house 1 x −9.80 … 10.23, Theatre 2 x 10.23 … 30.0 | `BLD_BLOCK` (= `STREET.skin`), `BLD.houses`, `H1_LANE` |
| the Van Wezel | its terrace circle r 69.888 about (77.0, 13.5), clipped at x 30.40 (`VW.clipX`) and at Broadway's line; the model's world box x 30.40 … 135.73, z −53.86 … 49.83 | `VW`, `buildStreet` step 1, measured |
| Carol Morsani Hall | placed at (186.044, −4.956), turned 16.234° (square to Broadway); its hall 59.1 × 88.7 m, glass 0.25 m behind the line; with its back of house (`cmbIn`) the plan runs to 121.8 m deep | `CMH`, `cmhSite`, `cmbIn`; the placement matches the page's own run to the millimetre |
| the street's other fronts | 45 prisms (20 empty Broadway theatres, fillers, two end blocks) | `buildStreet` step 6, from `MIDTOWN.street.built.regions` |

Note on words: THE STREET's code calls the theatres' side its "north" row (its +w, toward +z). With north up on this map
that side is Broadway's **south** side. The doc and the JSON say so (`axes.note`); nothing in the page changes.

How the grid fits round it: the streets sit at x = 5.55 + 102 k, so one meets Broadway exactly at the crossing opposite the
Midtown's doors (x 5.55) and the next west one within half a metre of the crossing at u −85. The avenues sit at
z = −190 + 264 j, so the one in front (z −190) clears the far row's lots and the end block by 7 m, and the one behind the
theatres (z 74) clears the Van Wezel's back (z 49.8) by 9 m and Carol Morsani's back of house (z 51.2) by 8 m. On the
theatres' side, streets k −1 … 3 do not run: Midtown, the Van Wezel, Carol Morsani and the row of fronts sit in one
superblock (`block-super`, x −189.45 … 404.55, from Broadway back to the avenue at z 74).

## The schema (version 1)

All positions `[x, z]` in world metres; polygons are rings listed once (the closing point is implicit), lines are lists.

- `version`, `title`, `cityName` (null until Jack names it), `cityNameIdeas`, `status`, `units`, `axes`, `bounds`
  (`x0 x1 z0 z1`), `sizeKm`, `buildingGrid` (bay 6, ground storey 5, upper storey 4), `zoneTypes` (the shared list below).
- `existing`: `measured` (date), `broadway` (its frame, its built u range, the w of each line, widths, levels, the lines'
  end points, the crossings), `theatres` (Midtown with its two `houses`, Van Wezel, Carol Morsani: each `enterable: true`,
  `poly`, and `source` saying where the figures came from), `fronts` (the street's other prisms, outside only).
- `water`: `{id, name, kind, zone: 'water', …}` — `gulf`, `bay`, `river` as polygons (`poly`), `lake`/`pond` polygons with the
  `district` they sit in, `creek` as a `line` with a `width`.
- `islands`: the four keys and Heron Island (`poly`). `coastlines`: the mainland's water edge as two lines (drawing only).
- `districts`: `{id, name, zone, character, poly}` (downtown ones have `downtown: true`).
- `downtownGrid`: the rule (`streetX0`, `streetPitch`, `streetK`, `streetWidth`, `avenueZ0`, `avenuePitch`, `avenueJ`,
  `avenueWidth`, a sentence `rule`), its `exceptions` (the theatre superblock, the side streets ending at Broadway, the
  squares, the end blocks, the bayfront), `squares`, `streetNames`, `avenueNames`. Every kerb is NOT listed: expand the rule
  (the viewer's `gridRoads()` and the tool's `grid_roads()` do).
- `blocks`: downtown only — `{id, district, zone, storeys: [min, max], poly, faces (lengths, m), bays (all faces whole 6 m
  bays), name?, note?}`. 241 blocks; 196 are whole bays on every face (84 × 234 m = 14 × 39 bays); the rest are cut by
  Broadway or its squares.
- `roads`: the outline network outside the grid plus Broadway — `{id, name, class, width, line, bridgeNames?, ends?, note?}`.
  Classes and widths: `expressway` 40, `arterial` 30, `causeway` 24, `broadway` 22, `main` 20 (and the grid's `avenue` 30,
  `street` 18). Bridges are where a road's line crosses open water, named in order in `bridgeNames` (14 of them).
  `ends: ['dead-end', …]` marks a road that stops on purpose.
- `rail`: the freight line. `sites`: `{id, name, kind, at | poly | line, zone?, note?}` — the squares, City Hall,
  courthouse, library, Founders Park, the market, the art school, Bayfront Park and marina, Bellamar Circle, the beaches, the
  lighthouse, airport terminal and runways, Union Station, ballpark, fairgrounds, hospital, college, riverwalk, Riverton
  courthouse, fish docks, port terminal, two malls, the golf clubhouse, a marina, the ranger station, the passes.

Zones (the shared vocabulary, the same list the building-segments work uses): `downtown-tower`, `downtown-midrise`,
`theatre-district`, `downtown-shopfront`, `fl-commercial-strip`, `fl-civic`, `fl-waterfront`, `fl-resort`, `suburb-house`,
`suburb-apartment`, `industrial`, `park`, `water`. Height bands are in storeys: theatre district 4–14 (20–45 at the squares,
3–13 for the existing superblock), The Exchange 20–60 at its heart falling to 12–35 at its edge, midrise 6–18, Old Town 2–5.

## The checks

`python tools/city-map.py` prints a table; 19 rows, all PASS on this build: the schema and version; zones only from the
list; every polygon a simple ring (no self-crossing); everything inside the bounds; no two districts overlapping (sampled);
no district on open water; every land sample (250 m) in some district; ponds inside their districts; creeks running out into
water; every block inside its district; the share of whole-bay blocks; height bands; one connected road network (the grid
expanded from its rule included); every road end meeting a road, the map edge or a marked dead end; a named bridge for every
water crossing; Broadway where the page builds it (recomputed from `midtown.html`'s constants and compared with the page's
own run); the theatres' footprints as the page places them and enterable; no new road through a theatre; the theatres
inside the superblock with no other block on them.

## How the map gets used next

- **The world is too big to build at once.** The game should stream it: cut the map into tiles (say 250 m), and build only
  the tiles near the camera with real buildings (the building segments, chosen by each block's zone and height band); the
  next ring as plain boxes of the right height and colour; beyond that, district-coloured ground, the roads and the water as
  flat meshes. A far skyline of downtown can be one baked mesh.
- **Only the four theatres are inside.** Everything else is exterior only, its collision a box.
- **Broadway stays as it is.** The city's buildings go round the existing street; the street's own fronts stay the page's.
- **Fast travel** (later): the doc's list of likely spots is below; the travel itself is its own piece of work.
- **What to build first** (a suggestion): the Theatre District's blocks next to the superblock, both squares, then out
  along Broadway.

## Open questions and weak points (honest)

1. **The city's name** — Jack's call (ideas above). All other names are invented here and can change.
2. **Which way is north.** I put north at −z so the game's "east along the street" stays east. The street's code calls the
   theatre side its "north" row; on this map that side faces north onto Broadway from the south. If Jack wants the theatres
   on the north side, the land and water would be laid out again turned 180° about the street (a change in the tool, not a
   setting); the street and theatres stay where they are.
3. **The end blocks.** The game closes Broadway with a tall block across each end; the map has Broadway running on through
   them. Building the city means taking those two blocks away.
4. **Side streets through fronts.** Five side streets meet Broadway across from the theatres. In the game that far row is
   continuous, so they would run through existing fronts (AL HIRSCHFELD, STEPHEN SONDHEIM, BELASCO, WINTER GARDEN and two
   fillers). Either those fronts get re-laid round the streets, or the streets stop short. Only two of the five line up with
   an existing zebra crossing.
5. **The street's fill is not on the map.** THE STREET'S FILL (the shops, plaza and hotel east of the Van Wezel) is built
   separately and was not measured; it sits inside the superblock, so nothing new hits it, but it is not drawn.
6. **The Van Wezel and Carol Morsani outlines are outlines.** The Van Wezel is its terrace circle clipped to the model's box,
   not its real walls; Carol Morsani is a rectangle round the hall plus its back of house. Good enough for a plan, not for
   collision.
7. **The downtown grid is regular.** It is a New York grid on purpose, but it is very even; a real downtown would have a few
   more exceptions (a civic centre superblock, an older grid at an angle, the bayfront curve). Easy to add as exceptions.
8. **Suburb districts are rectangles between straight arterials.** That is how Florida's section-line roads really are,
   but it reads square from far away. The viewer hatches local streets to show the pattern; those are a sketch, **not data**.
9. **Scale realism.** Downtown is about 3 × 2 km, generous for a city this size; Palmetto Bay is wider than Sarasota Bay.
10. **Fast-travel spots, for later** (not in the data, per Jack's "for now"): the Midtown's doors, the Van Wezel's doors,
    Carol Morsani's doors, Marquee Square, Curtain Square, Founders Park, Bayfront Park, Bellamar Circle, Coquina Beach, the
    airport, Old Riverton's courthouse square, Snapper Village, the ballpark.

## What was not verified

- The figures were measured on the Midtown side of THE SIDES (`?openings=0`). Carol Morsani's back of house is only built on
  the Van Wezel side; its plan here comes from `cmbIn`'s box, not a measurement of the built rooms.
- Nothing was tried in the game: the map is not loaded by `midtown.html`, so streaming, heights and the look in 3D are
  untested.
- The viewer was checked in headless Chrome at 1600 × 1000 (the pictures); not on a phone, not in the Claude app's pane.
