# The city's sections: what each section helper hands in

Status: **design data and a checker** (format v1.2: rules on the streets kit's own lots, below). `midtown.html` does not load any of it yet. The approved map
(`assets/city/city-map.json`, `docs/city-map.md`) is cut into 16 sections along its district lines, one helper each.
Each helper builds the outsides of every building in their section with the approved building kit
(`assets/city/segments.js`, `docs/city-segments.md`) and hands in **one JSON file**. The streaming engine (being built
on the `city-engine` branch, `docs/city-engine.md` when it lands) reads these files. Until a section is handed in, the
engine fills it with stand-in boxes.

| file | what |
|---|---|
| `assets/city/sections/index.json` | the split: every section's id, name, districts, bounds, lot estimate, build order, status |
| `assets/city/sections/split.svg` | the split drawn over the map |
| `assets/city/sections/<id>.json` | one section, handed in by its helper (the format below) |
| `assets/city/sections/sample.json` | a small worked sample (one block north of Marquee Avenue) that passes the checker |
| `tools/city-section.py` | `split` writes the index and the picture; `check FILE…` (or `check --all`) checks section files. Stdlib only, plus node for the streets kit (v1.2) |
| `assets/city/street-lots.js` | v1.2: `expandSection`, the one shared layout of `layout: "street-lots"` rules (viewer, checker, engine) |
| `tools/city-streets-export.mjs` | v1.2: the streets kit's local streets and lots round a section, and its rules laid out, for the checker (`.claude/city-streets/`) |

## The split

Made by `python tools/city-section.py split`. A section is a set of whole districts. The Exchange and Eastside are split
along an avenue, because each holds far more downtown blocks than the others. **Work** is an estimate in
"lot-equivalents". Downtown, each block counts as about 22 lots, weighted by how hard its zone's buildings are. Outside
downtown, the work goes with the area and the sites, because those lots are laid out by rules. The point of the number is
that sections come out comparable: the target was 1,652 each, and the spread is 995 to 2,629.

**Build order and waves.** The theatre district goes first. The rest of downtown is wave 2. The mainland round downtown
is wave 3. North of the river and the keys are wave 4. The **lots** column is a planning estimate of how many buildings
each section holds.

| order | id | name | wave | districts | lots ~ | km² | work |
|---|---|---|---|---|---|---|---|
| 1 | `s01-theatre-district` | Theatre District | 1 | dt-theatre-district | 370 | 0.67 | 1715 |
| 2 | `s02-the-exchange-south` | The Exchange South (Exchange Avenue to Broadway) | 2 | dt-exchange (z ≥ −718) | 350 | 0.91 | 2215 |
| 3 | `s03-the-exchange-north` | The Exchange North (Tamarind to Exchange Avenue) | 2 | dt-exchange (z < −718) | 430 | 1.08 | 2629 |
| 4 | `s04-old-town` | Old Town | 2 | dt-old-town | 620 | 0.81 | 1178 |
| 5 | `s05-bayside` | Bayside and the Bayfront | 2 | dt-bayside, bayfront | 640 | 1.25 | 1487 |
| 6 | `s06-eastside-north` | Eastside North (the market, the art school) | 2 | dt-eastside (z < 74) | 420 | 0.72 | 1224 |
| 7 | `s07-eastside-south` | Eastside South (Curtain Avenue to Hibiscus) | 2 | dt-eastside (z ≥ 74) | 580 | 0.98 | 1662 |
| 8 | `s08-tamarind-international-airport` | The airport, Myrtle Park, Union Yards, Northgate, Sapphire Shores, Riverside Works | 3 | airport, bayou-oaks-north, rail-yards, northgate, sapphire-shores, riverside-works | 8,610 | 23.7 | 1714 |
| 9 | `s09-mill-creek` | Mill Creek, Laurel Park, Southside Village | 3 | mill-creek, laurel-park, southside | 20,820 | 29.7 | 1636 |
| 10 | `s10-bay-general-tamarind-college` | Bay General and the college, Gulf Gate, the South Trail, Pinecrest, the fairgrounds, Royal Palm | 3 | medical, gulf-gate, trail-south, pinecrest, fairgrounds, royal-palm | 1,580 | 20.9 | 1836 |
| 11 | `s11-expressway-center` | Expressway Center, Southgate Commons, Cypress Lakes, Sawgrass Preserve, Eastgate, Laurel Terrace | 3 | expressway-center, southgate, cypress-lakes, sawgrass, eastgate, laurel-terrace | 8,090 | 38.6 | 1832 |
| 12 | `s12-south-bay-estates` | South Bay Estates, Osprey Point, Palm Bayou, Bayou Oaks | 3 | south-bay, osprey-point, palm-bayou, bayou-oaks | 14,150 | 21.4 | 1390 |
| 13 | `s13-elm-grove` | Elm Grove, Riverton East, Old Riverton | 4 | elm-grove, riverton-east, old-riverton | 10,670 | 21.5 | 1509 |
| 14 | `s14-fox-run` | Fox Run, Expressway North, Riverton Outlets | 4 | fox-run, expressway-north, river-outlets | 6,170 | 14.9 | 995 |
| 15 | `s15-riverton-north` | Riverton North, Palma Heights, Port Tamarind, Snapper Village, West Riverton, North Bay, Bayshore North | 4 | riverton-north, palma-heights, port, snapper-village, west-riverton, north-bay, bayshore-north | 18,900 | 33.3 | 2026 |
| 16 | `s16-long-shoal` | The keys and Heron Island | 4 | the 10 key districts, heron-island | 4,700 | 14.1 | 1400 |

**Which section owns a lot.** A lot belongs to the section whose districts hold its centroid. For a split section, the
centroid must also be inside its z range (the index's `clip`). A section file holds only its own lots.

**Status is derived, not hand-set** (v1.1): a section is **built** when its file exists and passes the checker,
**in-progress** when it exists and fails, **not-started** when there is no file. `python tools/city-section.py status`
lists them; the engine and the fast-travel map treat a section as built when its file loads and validates. Helpers do not
edit `index.json`.

## Frames and units

Everything is in the game's world metres: **x east, north is −z**, y up, as `docs/city-map.md` explains. The city's
ground is y 0.71, Broadway's road surface; heights in a section file are measured above it. Angles are radians.

**A building is placed exactly as the kit places it.** Use `KIT.pool().add(plan, x, z, rot)` or `Batch.add`:

- The building's own frame runs x 0..W along its front and z 0..D back. The front is on z = 0, facing −z.
- `W` is `w × 6` m and `D` is `d × 6` m. For a whole piece, W and D come from its own bays.
- `at` is `[x, z]`, the world position of the building's local origin (0, 0), which is the front's start corner.
- `rot` turns the building about y. A local point (px, pz) goes to `[x + cos(rot)·px + sin(rot)·pz, z − sin(rot)·px + cos(rot)·pz]`.
- At rot 0 the front faces −z (north). At π/2 it faces −x (west). At −π/2 it faces +x (east). At π it faces +z (south).

## The format (version 1)

```jsonc
{
  "format": "midtown-city-section", "version": 1,
  "id": "s01-theatre-district",          // the index's id; every id inside starts with "s01-"
  "name": "Theatre District", "author": "…", "made": "2026-12-22", "status": "in-progress",
  "districts": ["dt-theatre-district"],  // optional: the index has them
  "coverage": { "blocks": ["block-0--1"] },  // optional, while in progress: only these blocks (or a "poly") are yours so far;
                                         // the engine keeps its stand-ins everywhere else. Leave it out when the section is done.
  "lots": [ {
      "id": "s01-L001", "block": "block-0--1",          // block: the downtown block id (city-map.json blocks), if any
      "poly": [[x, z], …],                              // the lot's boundary, a simple ring, listed once
      "use": "office",                                  // office apartments hotel shop restaurant theatre-front house townhouse
                                                        // civic church school hospital warehouse factory garage mixed motel mall
                                                        // stadium terminal petrol other
      "name": "Marquee Tower",                          // optional: shown on the fast-travel map and used by traffic and people
      "zone": "theatre-district",                       // optional: the district's zone is the default
      "styleOverride": false,                           // true lets a style from outside the zone's list stand here
      "building": {                                     // null: an open lot (a plaza, a car park, a garden)
        "spec": { "style": "deco", "w": 6, "d": 6, "storeys": 24, "seed": 1037,
                  "faces": ["street", "side", "back", "party"], "corner": "chamfer", "lettering": false },
        "at": [14.85, -397.45], "rot": 1.570796
      } } ],
  "rules": [ … ],                        // lots laid out by the engine (the suburbs): see RULES
  "landmarks": [ { "id": "s01-M001", "name": "…", "at": [x, z], "footprint": [[x, z], …], "height": 6, "rot": 0,
                   "model": "assets/city/landmarks/<file>.glb" /* or */ "spec": { … } } ],
  "ground": [ { "kind": "plaza", "poly": [[x, z], …] } ],    // plaza pavement park lawn parking sand water pool track field road-override rail
  "furniture": [ { "kind": "streetlight", "at": [x, z], "rot": 0 } ],   // streetlight traffic-light bench bin hydrant bus-stop kiosk
                                                                        // bollard planter sign newsstand phone fountain statue dock fence other
  "planting": [ { "kind": "royal-palm", "at": [x, z], "scale": 1.1 } ], // palm royal-palm sabal-palm oak live-oak banyan pine cypress
                                                                        // mangrove shrub hedge grass flowerbed street-tree other
  "places": [ { "id": "s01-P001", "name": "Marquee Plaza", "kind": "square", "at": [x, z], "facing": -1.5708 } ],
                                         // fast-travel spots and destinations for traffic and people: theatre-door square park
                                         // landmark shop restaurant beach station stop parking viewpoint civic home work other
  "parking": [ { "id": "s01-K001", "kind": "garage", "poly": [[x, z], …], "spaces": 300, "entrance": [x, z], "levels": 5 } ],
                                         // lot garage street driveway (a street kind takes "line" instead of "poly")
  "collision": [ { "kind": "wall", "line": [[x, z], …], "height": 0.6 } ],   // extra solids beyond the buildings:
                                         // solid (a "poly" and a "top"), wall kerb rail fence water-edge bridge-deck ramp
  "far": { "uri": "assets/city/sections/<id>.far.glb" }   // optional: a baked far level; the engine makes its own otherwise
}
```

**`spec` is the kit's SPEC** (`docs/city-segments.md`), with these rules for a section file:

- **Exactly one of `style` or `piece`.** A `zone` alone is not allowed, because it picks a style from the seed. Pin the
  choice, so that the checker and the engine know the building.
- **`seed` is a whole number** and it is required. The same seed always builds the same building.
- **For a style:** `w` and `d` are whole bays, 2 or more, and `storeys` is required.
- **`faces`:** `street` for the front of every building on a street (the checker looks for a road straight out of that
  front), and `party` where a neighbour abuts.
- **`lettering: false`.** The signs kit fills the anchors.
- The other SPEC keys (`corner`, `variant`, `top`, `tiers`, `crown`, `roofItems`, `signs`, `landscape`, `words`) are free.
- **Leave `landscape` off.** Planting goes in `planting` and `rules`.

**RULES.** A suburb holds thousands of houses, so they are not listed one by one: a rule asks the engine to lay them out,
seeded, the way the stand-in city already does (a jittered grid, each house facing its nearest road and kept back from it,
never on water or a road).

```jsonc
{ "id": "s09-R001", "kind": "houses",            // houses apartments strip civic industrial resort waterfront
  "districts": ["mill-creek"] /* or "poly": [[x, z], …] */,
  "seed": 9001, "pitch": 30, "setback": 7, "faceRoad": true, "treesPerLot": [1, 2],
  "mix": [ { "weight": 3, "spec": { "piece": "house/ranch" } }, { "weight": 1, "spec": { "piece": "house/cracker" } } ] }
```

Hand-placed lots win over a rule. Where a listed lot overlaps a rule's ground, the rule leaves a hole round it.
A downtown section should list its lots. A suburban section should mostly use rules, with listed lots only for its
landmarks, main streets, plazas and malls. Keep a file under about 5,000 listed lots.

## What a section helper must deliver

1. **`assets/city/sections/<id>.json`** in the format above, for the id in the index. It must hold:
   - every lot in its districts, either listed or covered by a rule;
   - every site of the map in those districts as a landmark or a named lot, plus a place for each;
   - its parks and plazas as `ground`;
   - streetlights and planting along its streets;
   - its car parks as `parking`.
2. **`python tools/city-section.py check assets/city/sections/<id>.json` all PASS, and `check --all` too** (the files
   together: a shared tile's budget, overlaps with a neighbour's lots or buildings, furniture doubled at a shared corner). These are the rows:
   - The format, the ids and their prefix, and simple rings.
   - Each lot belongs to the section.
   - The building specs are the kit's: style or piece, bays, storeys, seed, faces.
   - The style is made for the zone.
   - The storeys are in the style's range (half its minimum to its maximum plus a quarter) and in the block's band
     (× 0.5 to × 1.25).
   - Every footprint is inside its lot.
   - No overlaps.
   - Nothing on a road, on water, on the theatres, on the street's fronts or on Broadway's built stretch.
   - Every `street` front faces a road.
   - Places stand on walkable ground.
   - The kinds come from the lists.
   - Landmarks are complete.
   - Rules are complete.
   - The budget per 250 m tile is met: at most 150 buildings, and at most 30,000 kit instances. Instances are estimated
     as each tier's facade bays × its storeys, so setbacks count less (v1.1).
3. **A look in 3D.** Load the file in the engine's test page (the `city-engine` branch: `/city-engine.html`, which loads
   section files listed in its `sections` option). Walk your streets, and render a street view and an aerial of the section
   to `.claude/progress-shots/today/` (`city-<id>-*.png`).
4. **The index:** leave it alone. Your section's status follows from your file (see above).
5. **No edits elsewhere.** Do not edit `midtown.html`, `assets/city/city-map.json`, `segments.js` or another section's
   file. If the map is wrong where you are (a road through a lot, a district edge in the wrong place), say so in your
   report. Do not fix it yourself.

## Version 1.1 (2026-12-22, after sections 2, 3 and 4)

Files at version 1 still pass; `"version": 1.1` says a file uses these.

- **`lowrise: true`** on a lot lets a building stand under its block's band (a bank hall, a church, a club among towers).
  At most a quarter of a block's buildings (or one) may be lowrise. The style's own range still applies.
- **`styleOverride: true`** on a lot lets a style stand outside its zone's list (in a tower zone the kit lists only prewar,
  deco and glass): give a `note` saying why.
- **`note`** may go on anything. **`site`** on a lot, a landmark or a ground area names the map's site it builds (an id
  of `city-map.json` `sites`); the checker makes sure it exists.
- **Landmarks** (the landmarks kit, `assets/city/landmarks.js`):
  - `lot`: the id of the lot it stands on, a lot of this file with `building: null` (and that lot carries
    `landmark: <the landmark's id>`).
  - `landmarkKit`: the landmarks kit's id; `model: "assets/city/landmarks.js#<id>"`. (`landmarkId`, which section 2 used,
    is read as the same thing.)
  - `spec` + `specAt` + `specRot`: a kit building that stands in until the landmarks kit is loaded, placed exactly as a
    lot's building is. The checker makes sure it is the kit's and fits its lot (or footprint).
- **Parking:** `below: true` (levels under a building; it draws nothing at street level but its `entrance`), `lot` (the lot
  it is under or on), `levels`, `note`.
- **`rot` on furniture, planting and landmarks** is the buildings' convention: radians about y, 0 = the item's front
  faces −z (north), π/2 faces −x (west), −π/2 faces +x (east). A streetlight's or a bench's front is the side you use.
- **The estimates are fixed.** Lots per block now go by zone (towers 10.5 a full block, midrise 16, the theatre district
  15, shopfronts 21: what sections 2–4 came to), and a building's kit instances count its tiers (the setbacks), not the
  full footprint on every storey.

## Version 1.2 (2026-12-22, after section 8): rules on the streets kit's lots

Files at 1 and 1.1 still pass; `"version": 1.2` says a file uses these. Section 8 is the worked case (its eight rules
replace 7,000 listed houses: the file went from 3.9 MB to 0.66 MB).

**Why.** The suburbs' local streets are not in the map: the streets kit (`assets/city/streets/net.js`, `docs/city-streets.md`)
makes them, and their lots, from the districts. A v1 rule (a jittered grid facing the nearest *map* road) does not know them,
so its houses land on local streets. A v1.2 rule fills **the kit's own lots** instead.

**`layout: "street-lots"`** on a rule. It fills the kit's lots of the rule's kind (`houses` → the kit's house lots,
`apartments` → apartment lots, `strip`, `industrial`) whose centroid is in its `districts` and its `poly` / `polys` (all
that are given), in the section's own districts. One pure function lays every rule out: **`expandSection(section, NET)`
in `assets/city/street-lots.js`**. The viewer, the checker (through node) and the engine all call it, so they all build the
same houses. Per lot, everything comes from a hash of (lot id, rule seed):

- **Rules in order.** A lot an earlier rule took is not used again.
- **Excluded lots.** A lot is left out when:
  - a listed lot names it in **`streetsLot`** (the listed lot uses it as it is);
  - **`claims`** lists it or covers it (`"claims": { "lots": [kit lot ids], "areas": [rings] }` at the top of the file);
  - a listed lot's polygon overlaps it (hand-placed lots win).
  Claimed and covered lots are also **claimed in the kit**: `NET.claim(X.claimed)` stops it drawing a driveway apron, a
  mailbox or a strip car park there.
- **The mix.** An entry is picked by weight, then a variant (`variants`, default 1). If that gives the same piece and variant
  as the lot before it on the same street side, the rule steps to the next variant (with one variant, the next entry). An
  entry too wide or too deep for the lot gives way to the next one that fits. A lot that nothing fits stays empty, and the
  checker reports it.
- **Placement.** The front faces the lot's `front` (its street). It is set back `setback` (metres, or `[min, max]`) from the
  lot's front edge, and moved along the front within `sideYard` (the least yard each side, or `[min, max]` for the left yard).
- **`join: 2`.** Neighbouring pairs of lots on a street side become one wider lot (grand houses, townhouse rows). A lot left
  without a neighbour is left for the rules after this one.
- **Other keys.** `maxHeight` (m) leaves out the taller entries (under a runway's approach). `treesPerLot` and `trees` put yard
  trees in front (and behind) of each house; they are part of the expansion, not `planting`. `use` sets the lot use;
  `styleOverride: true` with a `note` lets the mix's pieces stand outside the zone.

**The streets kit** (v1.2):
- **Corner lots.** A lot that overlaps a lot of a road made before it (a lower road index) is dropped, with its apron.
  Before, at corners a cross street's lots ran into the long street's. This drops 4,191 of 97,232 lots city-wide (527 round
  section 8); no other lot changed.
- **Parks.** `clearOfRoads` tests the whole polygon, not its corners. Seven neighbourhood greens that straddled a street moved
  to the nearest clear spot; Myrtle Park Green is now at x 3231–3293, z −3475…−3325. No district gained or lost a green.
- **Claims.** `NET.claim(ids, areas)`, `NET.claimed(id)` and `NET.apronsOf(road)`.

**The checker** runs `tools/city-streets-export.mjs` (node) for each section. It writes `.claude/city-streets/<id>.streets.json`
(the local streets, the kit's lots) and `<id>.expanded.json` (the rules laid out), and makes them again when an input
changes. The rule houses go through the same rows as listed buildings: zone, inside the lot, overlaps, road corridors (the
local streets now count), `street` fronts (a local street counts), water, and the tile budget, within the section and
across sections. A new row says how many were laid out, how many lots stayed empty, and the expansion's hash. `lowrise: true`
on a lot with no `block` now passes (no band to go under).

**A worked example**: a neighbourhood of houses, a pair-lot rule along the main road, and a school that claims its ground.

```jsonc
{ "format": "midtown-city-section", "version": 1.2, "id": "s09-mill-creek", "name": "…", "districts": ["mill-creek"],
  "claims": { "areas": [ [[1200, 5400], [1380, 5400], [1380, 5530], [1200, 5530]] ] },   // the school's block
  "lots": [ { "id": "s09-L00001", "poly": [[1200, 5400], [1380, 5400], [1380, 5530], [1200, 5530]], "use": "school",
              "styleOverride": true, "note": "a 1950s school (civic style) in a suburb",
              "building": { "spec": { "style": "civic", "w": 12, "d": 4, "storeys": 2, "seed": 9001, "faces": ["street", "side", "back", "side"], "lettering": false },
                            "at": [1218, 5408], "rot": 0 } } ],
  "rules": [
    { "id": "s09-R001", "kind": "houses", "layout": "street-lots", "districts": ["mill-creek"],
      "polys": [ [[900, 5000], [1020, 5000], [1020, 6400], [900, 6400]] ],          // 120 m along the main road
      "join": 2, "seed": 9101, "styleOverride": true, "note": "townhouse rows on pairs of lots by the main road",
      "mix": [ { "weight": 3, "spec": { "piece": "apartment/townhouses" } }, { "weight": 2, "spec": { "piece": "apartment/garden" } } ],
      "variants": 7, "setback": [7, 9], "sideYard": 1.5, "treesPerLot": [1, 2], "trees": ["sabal-palm"] },
    { "id": "s09-R002", "kind": "houses", "layout": "street-lots", "districts": ["mill-creek"], "seed": 9102,
      "mix": [ { "weight": 4, "spec": { "piece": "house/ranch" } }, { "weight": 3, "spec": { "piece": "house/ranch-tile" } },
               { "weight": 2, "spec": { "piece": "house/bungalow" } }, { "weight": 1, "spec": { "piece": "house/colonial" } } ],
      "variants": 7, "setback": [5.5, 10.5], "sideYard": 1.5, "treesPerLot": [1, 3], "trees": ["live-oak", "sabal-palm"] } ] }
```

The second rule takes every house lot the first did not, including the single lots it left. Look at it in
`/city-section.html?id=<id>` (the local streets, the aprons and every rule house are drawn; **Check** lists the viewer's rows,
and `CITY_SECTION.expandedHash` must equal the hash in the checker's row).

### Writing a suburb section: the checklist

1. **Read the kit's ground first.** Run `node tools/city-streets-export.mjs <id> --streets-only` and read
   `.claude/city-streets/<id>.streets.json`: the local streets (their names and lines), the kit's lots (`kind`, `district`,
   `front`) and its parks. Your houses go on those lots. Do not lay your own grid in a suburb.
2. **List only what is special:**
   - the shopping corners, schools, churches, ponds and landmarks;
   - the commercial strips along the arterials (their own frontage lots);
   - the industrial yards;
   - any kit lot you build on as it is: name it in `streetsLot` (Northgate's apartments in s08).
3. **Claim what you built over.** Put every area you built across kit lots in `claims.areas`, so that no rule builds there and
   the kit draws no driveway there. This covers areas that are not a listed lot's polygon too: an airfield, a park you drew.
4. **Write the rules from the most particular to the most general.** First pairs along a main road, the bay front and the old
   streets by the river. Then one catch-all per district or era. Use `polys` for bands and patchworks, and `join: 2` for
   wide lots.
5. **Fit the mix to the lot.** House lots are 24 m wide and 36 m deep; apartment lots are 56 × 66 m. A piece wider than the
   frontage less both side yards is skipped. Use `maxHeight` under a runway's approach.
6. **Check.**
   - `python -I tools/city-section.py check assets/city/sections/<id>.json` and `check --all`, all PASS. The rules' row says
     how many lots stayed empty: keep it near 0.
   - The viewer: no house on a street, no driveway on a claimed lot (its last row), and its hash equal to the checker's.
   - Pictures: an aerial, a street view and a picture of a claimed corner.
7. **Keep the file small.** The houses, their trees and their seeds come from the rules. `planting` is for the streets, parks
   and set pieces only. Section 8 is 0.66 MB with 973 listed lots and 7,325 rule buildings.

## The sample

`assets/city/sections/sample.json` (id `s01-sample`, marked `"sample": true`) covers one block,
`block-0--1`, between 12th and 13th Streets north of Marquee Avenue:

- **Ten buildings:**
  - Deco office towers of 22 and 24 storeys.
  - A deco hotel of 18 storeys.
  - Tenements of 4 to 7 storeys.
  - A theatre front.
  - The west row faces 12th Street (`rot` π/2) and the east row faces 13th (`rot` −π/2).
- **A plaza** with a statue (a landmark by `spec`) and four royal palms.
- **Streetlights**, a garage as `parking`, a low wall as `collision`, and two places.
- **`rulesExample`**, which shows how a suburban rule is written.

All 23 rows pass. A copy broken on purpose fails 8 of them. The broken copy has:

- a lot on the bay;
- a glass tower in the theatre district;
- 40 storeys on a tenement;
- two buildings on one spot;
- a front turned away from its street.

## Weak points and open questions

- **15th Street through Founders Park.** The map's grid runs 15th Street between Founders Park's two blocks. Until Jack
  says otherwise it is a **park drive** (two lanes, no parking, the park's planting either side); the streets kit and the
  engine follow that. A question for Jack.
- **The kit's night at the mid level** lights nearly every window of its boxes, so a skyline reads as an orange quilt; the
  lit share must match the full level's. That is the kit's shader (passed to the kit).

- **The work figures are a judgement, not a measurement.** The rates per zone are guesses, so the suburban sections may
  turn out lighter than the downtown ones.
- **Some sections are big:** s08, s11 and s15 each join six or seven districts. They are cheap per km², because they are
  rule-laid suburbs, but their helpers need the rules to work in the engine first.
- **The kit tables are copied into the checker by hand:** the styles' zones and storeys, and the pieces' bays and
  heights. If the kit changes, the checker's `KIT_STYLES` and `KIT_PIECES` must change with it.
- **Heights.** The checker reckons a building's height as 5 m + 4 m a storey + 2 m. Crowns and roof items are on top of
  that.
- **Rules are a format only on this branch.** The engine's support for them comes with the engine's PR; for street-lot rules it must call `expandSection` (v1.2), not lay its own grid.
- **Signs are not in a section file.** The kit keeps the anchors, and a signs kit will fill them.
- **The far row of fronts along Broadway, the street's end blocks and the side streets that cut the fronts are the
  page's business** (`docs/city-map.md`, open questions 3 and 4). Section 1 must leave them alone. The checker fails any
  lot on them.
