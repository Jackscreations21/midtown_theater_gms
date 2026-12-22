# The city: streets and landscape kit

Status: **a kit and a preview page; not in the game yet.** `midtown.html` does not load any of it. Jack (2026-12-22): "i want
to make this into a full city"; a New York downtown with Florida round it; he finds blocky, dull 3D unacceptable.
This is everything on the ground that is not a building or a car, built from the approved outline map
(`assets/city/city-map.json`, `docs/city-map.md`).

| file | what |
|---|---|
| `assets/city/streets.js` | the module: `buildGround(map, region, seed, lod)` and its materials, the textures, the catalogue |
| `assets/city/streets/net.js` | the network from the map (pure data, no three.js): roads smoothed, the downtown grid expanded, local streets and lots made, junctions, bridges, the shore, spatial queries |
| `assets/city/streets/kit.js` | the pieces (79 geometries), the foliage atlas, the kit and tree materials |
| `assets/city/streets/*.jpg` | eight CC0 ground textures (Poly Haven; `assets/city/CREDITS.md`) |
| `assets/city/streets/foliage-color.jpg`, `foliage-alpha.png` | the foliage atlas: photographed CC0 leaves plus painted leaflets, fans, needles, grass, moss, blossoms and the far cards (`tools/city-foliage-atlas.py`) |
| `assets/city/local-streets.json` | the suburbs' local streets and the expressway's ramps as data (`node tools/city-local-streets.mjs`; `--check` says if it is stale) |
| `city-streets.html` | the preview: `http://localhost:8080/city-streets.html` (`?scene=junction` … `?night=1`) |

## The contract

```js
import * as STREETS from './assets/city/streets.js';
const map = await (await fetch('assets/city/city-map.json')).json();
await STREETS.ready;                                   // the textures (it draws before, in flat greys)
const chunk = STREETS.buildGround(map, { x0, z0, x1, z1 }, seed = 1, lod = 0);
scene.add(chunk.group);
// every frame:  STREETS.update(dt)  (wind, water);  STREETS.setNight(0…1)  (lamps, pools, lit panels)
// STREETS.U.uSunDir / uSky / uHorizon: the water's sun and sky (the page sets them with its lighting)
chunk.dispose();                                       // its own geometry; the shared pieces and materials stay
```

`buildGround` returns:

- `group` — a `THREE.Group`: `terrain` (the land and the beds of the water as one heightfield), `surfaces` (roads,
  kerbs, walks, junctions, pads, paths, promenade), `markings`, `water`, `structures` (bridges, seawalls, barriers,
  wires), then one `InstancedMesh` per piece type (`kit: <id>`), the name blades, the signal lenses, the lamps' pools.
- `lots` — the empty building lots this chunk owns (by their centre): `{ id, kind ('block' downtown, 'park', 'existing'
  = the theatre superblock, 'house', 'apartment', 'strip', 'industrial'), zone, district, poly, front {x, z, dx, dz} (the
  street side, facing out), storeys? (downtown), groundY }`. Nothing is built in them; downtown blocks get a pad at
  y 0.855 so the building segments sit flush with the 0.86 pavement.
- `signals` and `setSignal(i, 'red' | 'amber' | 'green' | 'off')` — **traffic.js's hook**: one entry per signal head
  `{ id ('j<junction>:<arm>:<k>'), junction, arm, road, x, y, z, heading, lens: { red, amber, green }, state }`; the
  lenses are instances of `chunk.lensMesh` (`instanceColor`). Default: alternate arms red/green.
- `stats` — `{ ms, tris, drawCalls, instances, byFamily, roads, junctions, lots, signals, lamps, … }`.
- `debug` — the carriageway triangles, kerbs, decks, every instance (the checks use them).

Also: `STREETS.prepare(map)` (the network, cached; ~0.7 s once), `STREETS.groundHeight(map, x, z)` (the deck, the walk or
the land under a point, for a walking camera or a car), `STREETS.LEVEL` (road 0.71, walk 0.86, kerb 0.15, ground 0.70,
lot 0.855, water −0.45), `STREETS.CLASSES` (the cross-sections), `STREETS.pieceList()`, `STREETS.geometryOf(id)`.

**Chunks.** A chunk owns a road's stretch by the stretch's middle, a junction by its centre, a piece by where it stands,
a lot by its centre; the terrain, water and pads are clipped exactly to the rectangle. So chunks tile with nothing missing
and nothing drawn twice (the check builds a 600 m square whole and as four, and compares). Same map, region, seed and
lod → the same bytes. Ask for any rectangle; 250 m–1 km is the useful size.

**LOD.** `lod` 0 near (full trees, every piece), 1 mid (simpler trees, no newsboxes/meters), 2 far (trees as crossed
cards, no small furniture, a 24 m terrain grid against 6 m). Lamps, signals and the ground keep their detail at every lod
(a weak point below).

## How the ground is made

- **Levels** are THE STREET's: road 0.71, pavement 0.86, kerb 0.15. The land is 0.70 (a terrain with polygon offset under
  the roads); the water −0.45.
- **Roads** come from the map: the 23 outline roads smoothed (every corner an arc, radius by class: expressway 700 m,
  arterial 260 m, causeway 450 m), the downtown grid expanded from its rule (29 streets, 9 avenues, the superblock and its
  side streets as the map says), and **local streets** made here for the suburbs (the map's are a sketch): scanlines across
  each suburb district 88 m apart (150 m for apartments), ends snapped to the arterial they meet or stopped short with a
  **cul-de-sac** (a bulb with a palm island), broken at water and at the expressway, a cross street every ~520 m in wide
  districts, never along an existing road. 679 local streets, 44 ramps, 789 roads in all.
- **Cross-sections** (`CLASSES`, building line to building line as the map's width classes): street 18 (3.5 / 11 / 3.5,
  parking lanes with bay marks), avenue 30 (5 / 20 / 5), Broadway 22 (5 / 12 / 5, exactly THE STREET's), main 20 (verge,
  bike lanes, a two-way turn lane), arterial 30 (verges, bike lanes, a 4.1 m raised planted median that ends 34 m before
  each junction in a hatched turn lane), causeway 24 (a median barrier), expressway 40 (three lanes each way, shoulders,
  jersey barriers), local 15 (verges, no lines), ramp 11.
- **Kerbs** have a real profile (a face, a rounded arris, a 0.3 m kerb stone); Florida roads add a concrete gutter pan.
- **Junctions**: every crossing and every end landing on a road. Each arm is cut back to where a **fillet** (radius by
  class: 4.5 m downtown, 12 m arterials) meets its kerb; the junction is one polygon round them, its corners walk
  polygons bounded by the kerb arc and the building lines. A local street meeting a bigger road is a **minor junction**:
  the big road is not cut (its median runs on: right in, right out), the small one gets a filleted mouth. Where Broadway
  crosses an avenue at 16° (the bow-tie squares) the two run together for ~90 m: one long junction; a numbered street that
  would cross inside it stops at the square's edge with a kerb across its end. Close junctions whose cuts overlap merge.
  Downtown junctions and arterial crossings get **signals** (mast arms over the departing lanes, a short bracket on NYC
  side streets, pedestrian heads, push buttons), continental **crossings**, stop bars, tactile pads, lane arrows;
  local approaches get stop signs; corners get **street-name signs** with the map's names (an atlas of every name).
- **The expressway passes over** everything (no junctions): an overpass deck with 4 % ramps, and a diamond of four ramps
  to the road below ("at outline level": the ramps are roads of their own, their start abutting the expressway's edge
  where its barrier opens).
- **Bridges** where a road's line crosses water (30; the map's 14 named ones among them): culverts (≤ 48 m: headwalls, a
  short slab), concrete **arch** bridges (≤ 280 m: piers and barrel arches), long **causeways** on pile bents with a
  navigation span — a **bascule** (Bayfront Bridge on the Broadway causeway, Tamarind Bridge…: leaf piers with rounded
  ends, tender houses lit at night, the leaves' seams and open-grid decks, gates) or a **hump** with twin concrete arch
  ribs and spandrel columns (Heron Bridge…) — and the expressway's **girder** bridges on hammerhead piers. Decks rise at
  4.5 % (eased) to 2.9 m, the bascule spans to 7.2 m, the humps to 12.5 m; parapets with a steel rail, lamp standards
  every 40 m; where the approach is still low over the water it is built on fill with rip-rap.
- **Water and shore**: the map's water polygons and creeks, the islands, the coastlines. Every shore edge gets a kind from
  the water beside it and the land's zone: **beach** (the gulf: a 32 m slope of sand, a dune with sea oats and a dune
  fence), **seawall** (downtown, the bayfront, the river towns, the port, ~60 % of suburban bay shore: a cast wall), and
  downtown's bayfront a **promenade** (herringbone pavers to the walk's level, a balustrade, acorn lamps, benches, royal
  palms), **mangrove** (parks, the keys' bay side: red mangroves on prop roots, mud flats), grassy banks and reeds round
  the ponds. The water is one cheap shader (three scrolling ripple samples, fresnel to the sky, sun glint, turquoise over
  the sand shoals, foam on the beaches, dark at night with the city's lights broken on it). **Marinas** at the map's three
  marina sites: a main pier from the shore, finger piers, piles, boats in ~75 % of the slips (motor yachts, sailboats,
  skiffs; shrimp trawlers at Snapper Village).
- **Ground cover** by zone: downtown paving, lawns, sand on the keys, gravel in the industrial districts; the terrain
  blends two textures per cell so a beach fades into grass.
- **Lots**: downtown's 241 blocks (pads), and — made on demand, road by road — suburban house lots (24 × 36 m, a driveway
  apron and a mailbox each), apartment lots (56 × 66 m), strip lots on the arterials in commercial districts (a car park
  in front with painted bays, palm islands, twin lamps, a hedge on the frontage; the building pad behind is the lot) and
  industrial yards (gravel, chain-link). ~100,000 lots over the city; every one clear of roads, water, parks and the
  existing street.
- **Parks**: Founders Park (both blocks: a Bryant-Park layout — a ring path, a cross to a fountain plaza, rows of plane
  trees, flower beds, an iron railing with gates), Bayfront Park (a loop path, a bandstand, a fountain, a playground,
  banyan-like live oaks and palms), a neighbourhood park in the middle of every suburb that has room (a path loop, a
  playground, picnic tables, a ball field with its clay diamond, backstop and bleachers), the two beach parks (lifeguard
  towers, umbrellas), the golf club and the two preserves (pines, sabals, saw palmetto, scrub on a stable grid).
- **Planting**: downtown street trees in pits with guards; live oaks and sabals on suburban verges; royal or sabal palms in
  arterial medians; coconut palms on the keys; open land gets a sparse scatter outside the lots. Every tree is
  instanced, sways in the wind in its shader, and has three levels (near, mid, far crossed cards).

## How it meets the existing Broadway

Nothing is built inside the street the page builds: the exclusion is THE STREET's frame from u −160 to 350 (the end
blocks' outer faces) and w −49 to 34.5 (both rows of fronts), plus the theatre superblock (`NET.exclude`; pass
`opts.existingU` to `prepare` for −130 / 320 once the end blocks go). Our Broadway stops on its middle exactly at
u −160 and u 350.7 with the same cross-section (5 / 12 / 5 m), the same levels (road 0.71, pavement 0.86, kerb 0.15) and
the same marking scheme (double yellow centre, dashed lane lines, continental crossings, the street's asphalt and flag
colours). The side streets that would run through the far row of fronts stop at the exclusion (the map's open question 4).
The terrain is not drawn under the exclusion. The preview draws the excluded area as a grey slab ("the page builds this").

## The catalogue (79 pieces)

By family: light 7, signal 4, sign 3, furniture 16, utility 1, planting 28 (10 plants; the eight trees in three levels
each, and the tree pit), fence 7, beach 2, water 6, park 5. Built in code from lathes, tubes, swept profiles and bevelled
boxes, vertex-coloured, with per-vertex roughness and metalness and a night glow; one material for the kit and one for
the trees (wind, the foliage atlas). Made per chunk instead of instanced: road surfaces, kerbs, walks, junctions, pads,
paths, the promenade, bridges (five designs), seawalls, jersey barriers, retaining walls, utility wires, street-name
blades (one instanced mesh, each its name).

| family | id | set | what | triangles |
|---|---|---|---|---|
| light | `nyc-davit` | nyc | NYC davit street light (LED cobra) | 796 |
| light | `nyc-bishop` | nyc | Bishop's crook (heritage, Broadway and parks) | 1784 |
| light | `fl-cobra` | fl | Florida cobra-head on a spun-concrete pole | 620 |
| light | `fl-cobra-twin` | fl | Twin-arm cobra-head (medians) | 1144 |
| light | `fl-acorn` | fl | Acorn post-top (Florida main streets, promenades) | 624 |
| light | `bridge-lamp` | fl | Bridge lamp standard (on the parapet) | 488 |
| light | `park-lamp` | both | Park lantern (post-top, four panes) | 168 |
| signal | `signal-mast-short` | nyc | Signal pole with bracket (NYC side streets) | 700 |
| signal | `signal-mast` | both | Signal mast arm (8 m) | 700 |
| signal | `signal-mast-long` | fl | Signal mast arm (13 m, arterials) | 700 |
| signal | `signal-head` | both | Signal head (three lenses, visors, backplate) | 528 |
| sign | `name-sign` | both | Street name sign (two blades on a post; names from the map) | 88 |
| sign | `stop-sign` | fl | Stop sign (octagon on a square post) | 88 |
| sign | `bus-stop-sign` | both | Bus stop sign | 248 |
| furniture | `hydrant-nyc` | nyc | Fire hydrant (NYC) | 440 |
| furniture | `hydrant-fl` | fl | Fire hydrant (Florida yellow, silver caps) | 384 |
| furniture | `bench-nyc` | nyc | Bench (NYC CityBench, steel) | 1212 |
| furniture | `bench-fl` | fl | Bench (slatted wood, cast ends) | 1188 |
| furniture | `bin-nyc` | nyc | Litter basket (wire, green) | 864 |
| furniture | `bin-fl` | fl | Litter bin (cast concrete with lid) | 320 |
| furniture | `bollard` | both | Bollard (steel, domed) | 368 |
| furniture | `bollard-concrete` | fl | Bollard (concrete, promenade) | 128 |
| furniture | `newsbox-row` | nyc | Newspaper boxes (a row of three) | 828 |
| furniture | `link-kiosk` | nyc | Link kiosk (Wi-Fi, screens lit at night) | 144 |
| furniture | `subway-entrance` | nyc | Subway entrance (decorative: railings, green globes, the stair well) | 1364 |
| furniture | `parking-meter` | nyc | Muni-meter (pay station) | 152 |
| furniture | `mailbox-usps` | both | Mailbox (USPS blue collection box) | 584 |
| furniture | `mailbox-post` | fl | Residential mailbox on a post | 124 |
| furniture | `bus-shelter-nyc` | nyc | Bus shelter (glass, lit advertising panel) | 792 |
| furniture | `bus-shelter-fl` | fl | Bus stop (Florida: shade roof, bench) | 516 |
| utility | `utility-pole` | fl | Utility pole (wood, crossarm, insulators, transformer, streetlight) | 764 |
| planting | `tree-pit` | nyc | Tree pit with guard (granite edge, soil, iron guard) | 172 |
| fence | `fence-picket` | fl | Picket fence (2.5 m) | 444 |
| fence | `fence-chain` | both | Chain-link fence (2.5 m) | 68 |
| fence | `fence-iron` | nyc | Iron park railing (2.5 m, finials) | 1112 |
| fence | `fence-dune` | fl | Dune fence (split slats, 2.5 m) | 344 |
| fence | `hedge` | both | Hedge (clipped, 2.5 m) | 588 |
| fence | `railing-promenade` | fl | Promenade balustrade (2.5 m, concrete posts, steel rail) | 344 |
| fence | `railing-bridge` | fl | Bridge railing on parapet (2.5 m) | 184 |
| beach | `lifeguard-tower` | fl | Lifeguard tower (stilts, ramp, painted hut) | 516 |
| beach | `beach-umbrella` | fl | Beach umbrella and two loungers | 536 |
| water | `dock-deck` | fl | Dock deck (3 m, planks on stringers) | 168 |
| water | `dock-pile` | fl | Dock piling (with a cap) | 100 |
| water | `boat-motor` | fl | Motor yacht (12 m) | 1192 |
| water | `boat-sail` | fl | Sailboat (10 m, sails furled) | 1144 |
| water | `boat-skiff` | fl | Center-console skiff (7 m) | 1108 |
| water | `boat-trawler` | fl | Shrimp trawler (18 m, outriggers) | 968 |
| park | `fountain` | both | Fountain (two basins, jets) | 4336 |
| park | `bandstand` | both | Bandstand (octagonal, domed roof) | 944 |
| park | `playground` | both | Playground (climbing frame, slide, swings) | 852 |
| park | `picnic-table` | both | Picnic table | 372 |
| park | `backstop` | both | Ball-field backstop and bleachers | 1160 |
| planting | `palm-royal` | both | Royal palm | 840 |
| planting | `palm-royal@1` | both | Royal palm (mid) | 364 |
| planting | `palm-royal@2` | both | Royal palm (far card) | 6 |
| planting | `palm-coconut` | both | Coconut palm (leaning) | 1200 |
| planting | `palm-coconut@1` | both | Coconut palm (leaning) (mid) | 276 |
| planting | `palm-coconut@2` | both | Coconut palm (leaning) (far card) | 6 |
| planting | `palm-sabal` | both | Sabal (cabbage) palm | 1240 |
| planting | `palm-sabal@1` | both | Sabal (cabbage) palm (mid) | 424 |
| planting | `palm-sabal@2` | both | Sabal (cabbage) palm (far card) | 6 |
| planting | `oak-live` | both | Live oak (spreading, Spanish moss) | 1288 |
| planting | `oak-live@1` | both | Live oak (spreading, Spanish moss) (mid) | 378 |
| planting | `oak-live@2` | both | Live oak (spreading, Spanish moss) (far card) | 6 |
| planting | `tree-street` | both | Street tree (honey locust / plane) | 320 |
| planting | `tree-street@1` | both | Street tree (honey locust / plane) (mid) | 176 |
| planting | `tree-street@2` | both | Street tree (honey locust / plane) (far card) | 6 |
| planting | `pine-slash` | both | Slash pine | 326 |
| planting | `pine-slash@1` | both | Slash pine (mid) | 174 |
| planting | `pine-slash@2` | both | Slash pine (far card) | 6 |
| planting | `mangrove` | both | Red mangrove (prop roots) | 530 |
| planting | `mangrove@1` | both | Red mangrove (prop roots) (mid) | 264 |
| planting | `mangrove@2` | both | Red mangrove (prop roots) (far card) | 6 |
| planting | `shrub` | both | Shrub (sea grape / pittosporum) | 16 |
| planting | `shrub@1` | both | Shrub (sea grape / pittosporum) (mid) | 8 |
| planting | `shrub@2` | both | Shrub (sea grape / pittosporum) (far card) | 6 |
| planting | `palmetto` | fl | Saw palmetto (low fans) | 80 |
| planting | `flower-bed` | both | Flower bed (raised planter) | 138 |
| planting | `sea-oats` | fl | Sea oats / dune grass tuft | 10 |

## Measured costs (this laptop: RTX 5060 Laptop GPU, Chrome headless with the GPU, 1600 × 1000)

The 1 km × 1 km chunk test (`CITY_STREETS.chunkTest()`: downtown x −500…500, z −700…300 — avenues, streets, Broadway,
Curtain Square, the edge of the existing street), frame time from real `requestAnimationFrame` frames over 3 s:

| lod | build | triangles | draw calls | instances | geometry | frame (mean / worst) |
|---|---|---|---|---|---|---|
| 0 | 276 ms | 1.71 M | 22 | 5,531 | 27.8 MB | 6.7 / 24 ms |
| 1 | 114 ms | 1.42 M | 20 | 5,260 | 21.2 MB | 6.1 / 12 ms |
| 2 | 124 ms | 1.06 M | 15 | 5,068 | 19.1 MB | 6.1 / 6 ms |

The frame times are at the display's 165 Hz cap (the whole chunk on screen from 450 m, no shadows). Other 1 km chunks
(the check): the bayfront and the causeway 0.72 M triangles, 34 draw calls, 494 ms; a suburb with arterials 0.97 M, 21,
255 ms. `prepare(map)` once: ~0.7 s (the network, 3,191 junctions; lots are made per road when a chunk asks).
The sample scenes (340–520 m squares) build in 10–300 ms.

## The checks (`CITY_STREETS.check()` in the preview; the page's "Run check()")

Three 1 km chunks (downtown, the bayfront with the causeway, a suburb with arterials) plus the whole map's bridges. On
this build all 13 rows **PASS**:

1. road surfaces cover every road — 42,518 samples (stations every 2 m, five across each carriageway, every junction's
   arms), 0 uncovered;
2. no overlapping carriageway at one level (z-fighting) — 9,847 triangle centres, 0 covered twice;
3. kerb heights 0.15 everywhere — 9,898 kerb faces;
4. meets the existing Broadway — ends at u −160 and 350.74 on w −11, 5 / 12 / 5 m, 0.86 / 0.15;
5. bridges clear the water — 30 bridges and culverts, 10.08 km of deck ≥ 1.4 m over the water (culverts 0.5 m), every
   channel ≥ its design clearance (bascules 5.6 m, humps 10.6 m, girders 8 m), 10 m of low approach on fill;
6. furniture never on a carriageway — 6,055 pieces, 0;
7. furniture never in the water (boats, docks, mangroves, reeds excepted) — 0;
8. building lots left empty — 270 lots returned, nothing in them;
9. deterministic — the same region twice, the same hash;
10. chunks tile — a 600 m square whole vs four 300 m chunks: the same carriageway area (50,522 m²) and furniture (1,480);
11.–13. budgets per 1 km chunk: < 3 M triangles, < 110 draw calls, < 6 s to build.

## Weak points (honest)

1. **Lamps and signals have one level of detail.** A far chunk still draws 720-triangle lamps (lod 2 is ~1 M triangles
   downtown, most of it lamps, signals and tree pits). A far variant of the lights, and dropping signal heads beyond the
   near ring, would halve it.
2. **The bow-tie squares are simplified.** A numbered street crossing inside one stops at the square's edge (a kerb across
   its end); the squares' slivers are paved pads with bollards, trees, benches. The two-road junction polygon is long
   (~180 m) and its obtuse sides follow the kerb lines' meeting point; it passes the checks but is not designed like
   Times Square.
3. **Kerb ramps are not cut.** Crossings end at a full-height kerb with a tactile pad on the walk.
4. **Local streets are a rule**, not a design: parallel streets 88 m apart, snapped to the arterials, cul-de-sacs at the
   water. Canal subdivisions, curving streets and gated entrances would read better. They are not in the map, so
   traffic.js (which builds its lane graph from the map) does not know them: `STREETS.prepare(map).roads` (with
   `local: true`) has them, their junctions and pieces, if traffic.js wants them.
5. **Arterial medians have no openings at the local streets** (right in, right out everywhere but at real junctions).
6. **Ramps are at outline level**: they leave the expressway beside its barrier and meet the road below at a T; no gore
   paint, no loops.
7. **Seawalls follow the map's coastline points** (~25 m apart): the wall bends at each one, slightly.
8. **The terrain is a 6 m grid** (lod 0): shorelines are smooth but small creeks' banks are coarse, and the water's edge
   on a beach can show the grid from high up.
9. **Trees are cards** (leaf clusters on crossed quads with crown-centred normals): good at street level and from the
   air, but the near crowns are not as dense as photo-scanned trees.
10. **No rail, runways or level crossings**: the freight railway and the airport's runways in the map are not drawn yet.
11. **Night lighting is emissive heads plus ground pools** (no real lights): nothing but the ground under a lamp is lit.

## What the map could add (for the next round)

- The local streets (or a rule the map owns), so traffic.js and the ground agree.
- Which bridges are bascules, humps or fixed (the kit chooses by name and length today).
- Marina layouts (the kit lays one pier with fingers from the nearest shore).
- Kerb-ramp and median-opening points, if traffic and people need them.
- The end blocks' removal (then `prepare(map, { existingU: [-130, 320] })`).

## What was not verified

- Not loaded in `midtown.html`; nothing here is tried against the page's own lighting, fog or walk.
- Pictures and timings are from one headless Chrome on this laptop's GPU; not in the Claude app's Browser pane, not on a
  phone, not with a streaming loader asking for many chunks at once.
- The checks sample three 1 km chunks and every bridge; the rest of the city's 3,191 junctions are built by the same code
  but were not each looked at. The overlap test samples triangle centres, not a dense grid.
- Shadows are on in the preview's sample scenes; their cost on a full streaming ring was not measured.

## Round two (2026-12-22): trees, ground detail, squares, night

What changed, after the first pictures were judged "blocky and dull" in places:

- **Trees and palms rebuilt.** Palms are built leaflet by leaflet: each of 14–18 fronds is a drooping rachis with ~56 leaflets
  in a V (the royal palm's ringed grey trunk and green crownshaft; the coconut's leaning ringed trunk, nuts and hanging dead
  fronds; the sabal's bootjacks and pleated costapalmate fans with split tips, a few brown ones hanging). Broadleaf trees
  have branched trunks (scaffold limbs and twigs) and dense crowns of 80–120 leaf clusters made of **photographed CC0 leaves**
  (Poly Haven), each cluster a different shade, the crown's normals out from its centre so it shades as a mass. Live oaks
  have wide low limbs, sub-branches, ~150 clusters and hanging Spanish moss; mangroves their prop roots; pines whorls of
  needle tufts; shrubs, hedges (leaf cards on a clipped core) and flower beds (hibiscus and bougainvillea) likewise. The
  far cards are composed from the same leaves (`tools/city-foliage-atlas.py`). Alpha-to-coverage softens the leaf edges.
- **Ground detail.** Lawns get large dry and lush patches, asphalt old and new stretches; every stretch of road gets manhole
  covers, drain grates at the kerbs and before each crossing, patches, cracks, oil in the parking lanes and at the stop lines,
  tyre marks; NYC tree pits get cast-iron grates; utility covers on the walks; **kerb ramps are cut at every crossing**
  (a sloped concrete ramp with flared sides and a yellow tactile pad); Florida bus stops get a concrete pad.
- **The promenade**: a turned-baluster stone balustrade on a plinth with coped rail and posts, acorn lamps every 18 m with a
  bench between, lit bollards, cast-stone planters with royal palms every 36 m, granite bands across the paving every 6 m,
  galvanised ladders down the seawall every 54 m.
- **The bascule bridge**: piers across the channel with rounded ends, the counterweight housings behind them, timber fender
  piles and wales along the channel faces, the leaves' seams and their meeting joint, and four tender houses designed as
  such (a stucco base on a cantilevered landing, a glazed operator's cabin with a balcony rail, deep hipped eaves, a lantern
  with its lamp; windows lit at night). Pile caps and arch piers now lie across the deck.
- **The squares** (Marquee, Curtain, Exchange): the avenue runs straight through as the carriageway (with its lane lines);
  Broadway is closed across the square, its roadway and the corners paved as one square at the walk's level, kerbed only
  along the avenue, with granite bands, planter boxes with trees, café tables under parasols, benches, lit bollards and
  bishop's-crook lamps, and a central feature each: **red steps** over a ticket booth (Marquee), a bronze **statue** on a
  granite plinth (Curtain), a four-faced **street clock** (Exchange). Streets that crossed inside a square stop at its edge.
- **Night**: the lamps' pools are 60 % wider and overlap along a street; lit bollards on the promenade and in the squares;
  the bridge houses and the red steps glow; bus shelters' panels and kiosks were already lit.
- **Far levels for the lights and signals** (`<id>@far`, 12–60 triangles) and the small things left out at lod 2.
- **`assets/city/local-streets.json`**: the 679 local streets, 44 ramps and the 2,874 junctions that involve them, as data the
  city work can share (made by `tools/city-local-streets.mjs` from `net.js`; the ground builds exactly these).
- **A new check row: stoplights and lines** — every signalled junction has a signal pole and heads, a crossing and a stop
  bar on every arm; every marked road stretch over 20 m has its lane lines (32 signalled junctions, 68 stretches: PASS).

The catalogue is now 99 pieces: light 14 (7 + their far levels), signal 8, sign 3, furniture 17, utility 2, planting 29,
fence 7, water 7, beach 2, park 5, square 5.

Costs, the same 1 km downtown chunk (RTX 5060 laptop, headless Chrome, real frames):

| lod | build | triangles | draw calls | instances | geometry | frame (mean / worst) |
|---|---|---|---|---|---|---|
| 0 | 281 ms | 2.61 M | 27 | 9,629 | 29.4 MB | 6.7 / 18 ms |
| 1 | 112 ms | 1.60 M | 25 | 9,358 | 22.7 MB | 6.1 / 6 ms |
| 2 | 112 ms | **0.17 M** | 14 | 3,082 | 19.1 MB | 6.1 / 6 ms |

(Round one: 1.71 / 1.42 / 1.06 M.) Lod 0 grew with the trees (a street tree is now ~920 triangles, a royal palm 3,100, a
coconut 4,200, a live oak 2,700) and the decals; lod 2 fell to 0.17 M. Other 1 km chunks at lod 0: bayfront and causeway
1.59 M, suburb 1.68 M. All 14 check rows pass.

Weak points of round two: the sabal's bootjacks are boxes; the squares' paved wedges are narrow (they are Broadway's
roadway, as Times Square's are) and the avenue carries the traffic, so traffic.js — which builds from the map, where Broadway
runs through — would drive through the squares unless told; the tree crowns are cards (good from the street and the air,
not leaf-for-leaf up close); the lod 0 triangle count is near the 3 M budget downtown.

