# The city's building insides (`assets/city/interiors.js`)

Status: **a kit, its data and a preview page; `midtown.html` does not load any of it yet.** Jack: "once all the outsides of
building sare done i want you to do the insides", and "can you start an agent to do the insides of buildings int eh finnished
section". This round gives every building of the finished downtown sections an interior programme, and builds any of them on
demand behind the kit building's real doors and windows.

| file | what |
|---|---|
| `assets/city/interiors.js` | the public module: `Interiors` (the registry, `doorsNear`, `enter`/`leave`, the lift, colliders, anchors, staff), `exteriorFor` (the kit building cut for a visit), `galleryLot`, `expandAssignment` |
| `assets/city/interiors/plan.js` | the kit read back (outlines, openings, doors) and the assignment rules (`assignLot`) |
| `assets/city/interiors/build.js` | the room kit: geometry buckets, the materials, the bake, the shell (walls, floors, ceilings, mouldings, linings, vestibules, glass), doors that open (instanced) |
| `assets/city/interiors/props.js` | 73 props: furniture, fittings, lamps, clutter, cars |
| `assets/city/interiors/paint.js` | the painted patterns and the goods atlas; the per-interior lettering canvas |
| `assets/city/interiors/rooms.js` | the unit and room framework (splitting, occupancy, placing, anchors, door zones), the finishes by era |
| `assets/city/interiors/types.js` | the 29 interior generators |
| `assets/city/interiors/<section>.json` | the assignment for s01–s07 (generated; compact: rules and seeds, no geometry) |
| `tools/interiors/generate.py`, `assign.js` | writes the assignment files (headless Chrome; deterministic) |
| `tools/interiors/check.js` | the check table (`window.CITY_INTERIORS.check()`) |
| `tools/interiors/dev.py`, `shots.py`, `doorseq.py` | the driver (no-cache server on 8150, one headless Chrome on 9350) and the picture scripts |
| `city-interiors.html` | the preview: `http://localhost:8080/city-interiors.html` (`?type=cafe&size=2x3&style=tenement&seed=1`, `?visit=s02-the-exchange-south,s02-L004,d0`) |

## The kit read back (what is real)

The interiors line up with the kit's real openings because they are **read from the kit's own geometry**, not re-derived from
its rules: for a storey, every placement of the plan (`KIT.planBuilding`) on that storey's row is taken, every glass pane
(by its window id and glass kind) and every door decal of its `segmentGeometry` is transformed into the building frame and
matched to the outline edge it sits in. The outline is the tier's rectangle with the corner pieces' chamfers (2 m) and rounds
(3 m, six facets) cut in. Each opening gets its position along the edge, its height and its depth behind the face line.

- **A door** is the door decal (tenement and brownstone entries, prewar bronze doors, service doors), or a shop-kind pane that
  reaches the floor and is at most 2.7 m wide (shop doors at the back of their 0.9 m recess, deco and castiron glass doors, the
  theatre door banks). A shop door's leaf is the pane less its 0.7 m transom.
- **A glass wall** is such a pane wider than 2.7 m, or one standing 6–20 cm above the floor (a lobby's glazing, a gallery
  front): its door is **derived**, a pair of leaves 2 m wide in the middle, marked `derived` (kind 2) in the data.
- Everything else is a window: the room's wall has the hole, lined from the inner face out to the pane, with a sill board,
  casings and its own clear glass.
- A pane that stands inside the room (a recessed shop door) gets a **vestibule**: jambs, head and soffit round the recess.
- A face glazed deep and wide (Mediterranean arcades at 2.4 m, the modern glass fronts at 0.6 m) moves the room's front wall
  back behind the glass.
- The floor of a unit is its door's sill: the tenement entry halls at 0.5 m, the brownstone parlour floor at 1.7 m.

## The interior types (29)

Each is a parametric generator over any unit on the 6 m grid, seeded (layout, palette, furniture, clutter), finished by the
building's era: **tenement** (hex tile or planks, pressed tin, painted trim), **victorian** brownstones (parquet, wallpaper,
picture rail, crown), **loft** castiron (planks, exposed brick or white, cast-iron columns), **prewar** (terrazzo or parquet,
coffers), **deco** (terrazzo and checkered marble, coves, brass casings), **modern** glass (granite, dropped grid, no
mouldings), **florida** (quarry tile, stepped cornice), **midcentury** (terrazzo, vinyl).

| type | what is in it |
|---|---|
| restaurant | dining room: cloths, settings, candles; banquettes with their tables; a host stand; chandeliers or pendants, sconces, art; a kitchen behind a steel door |
| diner | a counter with stools, the pie case and the till, the back counter; booths with lamps; checker vinyl, subway tile, chrome; menu board and clock; kitchen |
| café | the counter with the espresso machine, the pastry case and the till; shelves of coffee and mugs; marble tables and bentwood chairs; a bench; plants; chalk menu |
| bar | a long bar with a brass foot rail and stools, the back bar (mirror, bottles); booths with sconces; tables; a piano for a piano bar; a stock room |
| pizzeria / deli counter | the deli case (meats or pizzas), the counter and till, a pizza oven or shelves, a drinks fridge, a window ledge with stools; kitchen |
| bodega / grocery | gondola aisles, wall shelves, fridges (beer, dairy), fruit crates by the door, the till; a wine shop variant |
| bookshop | bookcases on every wall, tables of books, a reading chair with a lamp, a rug, a window display; an office behind |
| clothes shop | rails of hung clothes, display tables of folded stock, shoes and hats, a mirror, the till; a stock room |
| record shop | record bins, album sleeves framed on the walls, the till |
| pharmacy | aisles, wall shelves, the pharmacy counter at the back, a dropped grid with light panels |
| hardware | pegboards of tools, paint shelves, aisles of bins, the counter |
| florist | flower buckets, a cooler, potting tables with plants, palms, the counter |
| bakery | cases of pastry, cakes, donuts and bagels, bread shelves, café tables; a kitchen |
| laundromat | washers and dryer stacks, folding tables, chairs, tubes |
| salon / barber | mirror stations and barber chairs, a waiting sofa, reception |
| shop | shelves and display tables by trade (souvenir mugs, tees and posters; newsstand; toys; shoes; stationery), or glass cases (jeweller, watches, optical) under chandeliers |
| bank hall | marble, a coffered ceiling, chandeliers; the teller counter with bronze grilles; the queue's stanchions and rope; writing desks; a clock |
| street office | reception, waiting chairs, desks with monitors, bookcases of binders |
| box office and souvenir shop | ticket windows, a rope queue, framed show posters, souvenir shelves |
| theatre foyer | patterned carpet, chandeliers, the concession bar, posters, the auditorium's doors (locked: the house is not built) |
| hotel lobby | reception, three lounges round rugs (sofa, armchairs, lamps), a round table of flowers, marble columns, coffers, palms, a lift bank and a stair door; a grand stair in the big hotels |
| office lobby | security desk, turnstiles, the lift bank with surrounds, indicators and call buttons, a lounge, planters and benches, a directory |
| apartment lobby and stair | mailboxes, a radiator, a mirror; a real stair flight up through the ceiling (walk-ups) or a lift |
| brownstone parlour floor | a stair hall with the flight up, the front parlour (marble fireplace with mirror, sofa, armchairs, rug, piano or bookcase, chandelier), the back parlour as a dining room |
| loft / studio / gallery | cast-iron columns on the grid; a gallery's hung art under can lights, or a studio's sofa, long table and shelves |
| parking garage level | columns, painted bays, cars nose-in either side of the aisle, tubes, a stair door |
| office floor | the core (lifts, stair) as a block in the room, rows of workstations with screens and chairs, a glass meeting room, a kitchen, plants |
| apartment floor | a corridor through the core's band; homes either side (studio, one-bed or family by size): a hall, a bathroom (tub, WC, basin), the living room with its kitchen run, table, sofa, TV, rug and lamps, one or two bedrooms |
| hotel floor | a papered corridor with sconces; guest rooms (bed, night tables and lamps, TV, armchair) each with a bathroom |

Every room also gets: skirting, a cornice (crown, cove or stepped), door and window casings, its business's **name on a
sign** (the signs kit's name), menu and hours boards where the trade has them, contact shadows under its furniture.

## The assignment (who is where)

`assignLot(lot, env)` (plan.js), deterministic, in the section's lot order with one environment across the sections (the
signs kit's own district name sets and "no two neighbours alike" memory):

1. **The building's entrance.** The street front's entrance bays (or a theatre's door bank) become its lobby: a hotel lobby
   (`hotel`), an office lobby (`office`, `civic`, and `mixed` with offices above), an apartment lobby (`apartments`, `mixed`,
   `shop`, `restaurant`), a theatre foyer (`theatre-front`), the parlour floor (`townhouse` brownstones), a garage level
   (`garage`), a loft (`warehouse`). A big hotel's or office tower's lobby takes the bays either side too (one or two each side
   from 5 and 7 bays), its depth capped (offices 3 cells, hotels 4) so the core sits behind it.
2. **The shops.** Runs of door-bearing shopfront and arcade bays on the street and side faces are cut into units of one to
   three bays (seeded; restaurants and big shops wider); a unit must have a door, else it joins its neighbour.
3. **Depth.** Each unit takes 6 m cells inward from its face, the lobby to the building's middle, a business up to three or
   four cells, keeping a strip at the back for stores and stairs (not built).
4. **The business** of each unit comes from **the signs kit's generator** (`makeBusiness`, its 130 kinds, names and hours),
   with the kinds limited to those that fit (a bank or a restaurant needs two bays; a hotel's first unit is its restaurant,
   bar or café; a restaurant building's first unit is food or drink). The kind maps onto an interior type.
5. **The doors**: every door of the storey with the unit it opens into; a door into no unit is a closed service door.
6. **Upstairs**: a plan family (office, apartment, hotel, garage, loft) from the use, its floors in bands (one band to three
   storeys, two to twelve, three above), each band with its own seed; lifts by height (none below 7 storeys, 2, 3 from 20,
   4 from 40).

**Programmes in s01–s04** (1,956 lots, 1,922 kit buildings; 1,919 enterable): 8,168 units —

| type | units | type | units | type | units |
|---|---|---|---|---|---|
| shop | 1,263 | laundromat | 232 | diner | 131 |
| street office | 781 | restaurant | 206 | box office | 117 |
| pizzeria / deli counter | 740 | hotel lobby | 198 | bank hall | 71 |
| office lobby | 732 | bodega / grocery | 196 | salon | 61 |
| apartment lobby | 714 | bookshop | 178 | hardware | 56 |
| bar | 526 | brownstone parlour floor | 175 | theatre foyer | 42 |
| café | 518 | pharmacy | 139 | record shop | 39 |
| clothes | 508 | loft / gallery | 243 | florist | 27 |
| bakery | 266 | | | garage | 9 |

Upstairs: 889 buildings with apartment floors, 774 office, 198 hotel, 20 loft, 9 garage — **24,002 upper floors reachable**
by lift or stair. Not enterable: 28 open lots, 6 landmark lots (the landmarks kit draws them), 3 buildings whose kit front has
no door (blank, service and garage bays only). 29 buildings have upper floors but no street lobby (their entrance bay went to
a theatre door bank or there is none): their upper floors are not reached. s05–s07 are assigned too (1,951 more lots;
s06's 27 whole-piece industrial sheds are not enterable: their openings are not on the bay grid).

**What is and is not enterable, honestly.** Every ground-floor unit behind a street door: yes, full walkable interiors.
Every upper floor of a building with a lobby: yes, through the lift or the stair (one floor exists at a time; the band's seed
gives its plan, the floor number its dressing only, so floors 5–12 of a tower are the same plan). Every apartment, hotel
room and office on a floor: yes (the whole floor is built). Not built: the back-of-house strips behind the shops, stairwells
and shafts (their doors are props), basements, roofs, the theatres' auditoriums (their doors are locked), landmarks, whole
pieces, the gaps where a lot has no kit building.

## Building one (the loading contract)

```js
import { Interiors } from './assets/city/interiors.js';
const I = new Interiors({ renderer, budgetMs: 6 });
I.addSection(sectionJson, assignmentJson);        // compact or expanded; returns the number of doors registered
const near = I.doorsNear([x, y, z], 6, out);       // [{ lot, door, unit, type, name, pos [x, y, z] (the leaf's centre at the sill),
                                                   //    out [nx, 0, nz] (to the street), yaw, w, h, kind, enterable, hours }]
const job = I.enter(lotId, doorId);               // job.ready: a Promise of the built interior
// each frame:
I.update(dt, camera);                              // builds a slice (≤ budgetMs), turns doors, moves the 3 real lights
renderer.render(cityScene, camera); renderer.autoClear = false; renderer.render(I.scene, camera); renderer.autoClear = true;
I.colliders();                                     // { segs: [[x0, z0, x1, z1, y0, y1]…] walls with gaps at open doors, boxes: [{ x, z, w, d, h, y, yaw }] }
I.anchors(); I.staffOf(lotId, unitId);             // the people's places and the business's staff
I.floors(); I.goFloor(n);                          // the lift (n = 0 back to the lobby)
I.setTime({ hour, day }); I.setLights(on);         // sky through the windows; lamps on or off
I.leave();                                         // disposes every geometry, the lettering texture, the door meshes
```

- **Only what you are in exists**: one unit (a shop and its back room, a lobby, a floor). Its exterior stays the engine's;
  `exteriorFor(spec, storey, { region })` is the kit building with that storey's glass and door leaves over the unit cut out
  (`group.userData.cut(true)` once the interior is in, so the street sees into it and its doors can open; until then the kit's
  own glass). The engine should do this in its pool instead (below).
- **Its own scene**, drawn after the city with the depth kept: the sun never lights the inside, the walls hide what they should,
  and the street is seen through the real windows from inside.
- **Sliced**: the build is a generator; `update` runs it for `budgetMs` a frame (performance.now(); nothing uses setTimeout).
  A café on a real lot builds in 3 frames (31 ms of work); the biggest office floor in ~0.8 s of work over ~130 frames.

## Light that looks good cheaply

Every vertex is baked twice: **DAY**, the sky through the room's real windows treated as area lights (2 × 3 samples each,
cosine at both ends), and **FIXTURES**, its lamps (pendant, school-house, dome, chandelier, sconce, tube, light panel, can,
table and floor lamps; each with a colour and a throw), plus a bounce onto ceilings from the room's light, and soft corner and
contact darkening. A vertex takes only its own room's lights (walls stop light). The shader adds `aDay · sky + aNight · lamps`
to the indirect light of a `MeshStandardMaterial`; the RoomEnvironment gives reflections; three real PointLights follow the
lamps nearest the camera. Emissive lamp shades, panels and screens dim with the lamps. Contact shadows are soft quads.

## For the people simulation (anchors)

`I.anchors()`: `{ id, kind, pos, yaw, … }` in the world — `sit` (every chair, stool, banquette and booth seat, sofa, armchair),
`stand` (folding tables, writing desks), `queue` (lines at tills, counters, tellers, turnstiles; `line` is the place in it),
`staff` (behind counters, bars, reception, tellers, security; `role`), `work` (desks), `sleep` (beds), `browse` (aisles and
cases). Opening hours: the business's `hours` (the signs kit's days, 0 = Sunday) on the unit and on its doors; `staffOf()`
gives a seeded staff list by trade (host, servers, cook; tellers, guard; reception, concierge, bellhop…).

## Measured costs

Headless Chrome (ANGLE/D3D11) on this laptop's RTX 5060, 1600 × 1000, pixel ratio 1, with other helpers running; frames are
counted `requestAnimationFrame` frames over 1.5 s (headless caps at 165). The interior alone (the street around it adds the
city's own cost).

| interior | triangles | draw calls | MB | build ms (work) | rooms | anchors | fps |
|---|---|---|---|---|---|---|---|
| café 2×3 tenement | 35,794 | 18 | 1.75 | 40 | 1 | 33 | 165 |
| restaurant 3×4 prewar | 85,406 | 24 | 4.97 | 159 | 2 | 63 | 165 |
| bar 2×4 tenement | 51,378 | 21 | 3.50 | 107 | 2 | 57 | 165 |
| grocery 2×3 tenement | 8,246 | 17 | 0.62 | 44 | 2 | 10 | 165 |
| hotel lobby 3×4 prewar | 59,006 | 25 | 2.54 | 54 | 1 | 7 | 165 |
| office lobby 4×5 deco | 85,540 | 29 | 3.67 | 90 | 1 | 7 | 165 |
| bank 3×4 deco | 47,782 | 13 | 1.77 | 22 | 1 | 14 | 165 |
| brownstone 2×3 | 14,936 | 24 | 1.16 | 36 | 3 | 6 | 165 |
| garage 3×4 castiron | 9,116 | 19 | 0.73 | 58 | 1 | 0 | 165 |
| office floor 4×5 glass | 139,278 | 24 | 11.19 | 794 | 2 | 91 | 156 |
| apartment floor 3×4 prewar | 69,784 | 37 | 5.43 | 243 | 31 | 30 | 165 |
| hotel floor 3×4 prewar | 42,376 | 26 | 3.40 | 117 | 25 | 12 | 165 |

Budgets (checked on all 420 builds): ≤ 400,000 triangles, ≤ 40 draw calls, ≤ 40 MB, ≤ 1.5 s of build work. Shared once:
about 30 materials (painted textures 256–512 px and the 2048 px goods atlas, an estimated 25 MB of GPU texture with mipmaps, not measured) and the
cached props. The assignment files: 4.1 MB for seven sections (s01–s04: 2.2 MB).

## The check (`window.CITY_INTERIORS.check()`, ≈ 50 s)

(The latest run is in the PR; every row passed.) Every type at five sizes (1×2, 2×3, 2×4, 3×4, 4×5 bays × cells) and three
seeds on real kit buildings: builds; no gaps (rooms and partitions cover the unit); no overlaps of solid furniture (a chair
tucked under its own table allowed); nothing blocks a door (a 0.75 m way between every door of every room, searched on the
0.25 m occupancy grid); inside its footprint and storey; within budget. **Every door in the assignment against the kit's
rendered geometry**: for 200 buildings over s01–s04 (1,727 doors), the door's bottom corners are found among the kit's own
glass or door-decal vertices within 2 cm (a derived door: in the plane of a pane reaching the floor). Every building of
s01–s04 has a programme. Deterministic (the same build twice; the assignment recomputed equals the committed files). Nothing
left after `leave()` (every geometry it made disposed; the GPU's geometry count back to where it was).

## Changes needed in the other kits

- **Segments kit** (`segments.js`): (1) export each ground piece's openings (the door leaf rectangle, the panes, their depth)
  so the interiors need not read them back from geometry; (2) a per-building switch in the pool to hide one storey's glass and
  door decals (an instance attribute and a discard in the glass and opaque shaders, or a `cut` mask by storey and bay), so the
  engine can open a building without `exteriorFor`'s separate copy; (3) a lobby piece wider than one bay for the towers, and
  entrance pieces in the theatre style (the theatres' fronts have no entrance tag, so their upper floors are not reached).
- **Signs kit** (`signs.js`): accept a lot's units as `[{ bays, kind, name, skip }]` (today `units` is bay counts and `kind`
  forces only the first unit), so the sign over each door is exactly the business in the interiors file; the interiors already
  call its `makeBusiness` with the same inputs (seed, zone, kinds, the district's names), but the two kits only agree if the
  engine dresses the lots in the same order. Its shop-window shader is the cheap illusion for every building you are not in;
  the interiors take over that unit's glass while you are inside.
- **Engine** (`city-engine`): call `addSection` with each section and its interiors file, offer `doorsNear` at the street, run
  `update(dt)` each frame and draw `I.scene` after the city; give the walk `colliders()`; on `leave()` restore the cut glass.
- **Streets kit**: none. **People kit**: read `anchors()` and the units' hours.

## The airport terminal (for the airport helper, `docs/city-airport.md` when it lands)

The terminal should reuse this kit, not copy it: build it as units in a `Unit` (rooms.js) over the terminal's footprint with
its own generators beside these (check-in hall: `reception`-like desks in rows with queue anchors and stanchion ropes; security:
`turnstile` lanes and trays; gates: rows of `bench`/`chair-lounge` with `sit` anchors facing the apron windows; shops and cafés:
call `GEN.cafe`, `GEN.shop`, `GEN.bar` on sub-rooms; washrooms like the apartments' baths), its glazing as openings (the area
lights of the bake), its lamps from `LIGHT`, its finishes from `finishes('modern', …)` with terrazzo and carpet, and its own
entry in `TYPES`. The loading contract, the bake, colliders and anchors then come for free.

## Weak points (honest)

- **Repetition**: a building's upper floors in a band share one plan; homes and hotel rooms on a floor share their layout.
- **Plain areas**: very wide units (offices 4×5, lobbies) still have open stretches; apartment halls and corridors are plain;
  the hotel and office core is a plain block with doors (no washrooms built).
- **Lifts and stairs are doors**: choosing a floor teleports; the cars and stairwells are not built; the ground lobby's lifts and
  the upper floors' core are in the same column of the building but not exactly the same place.
- **Partitions** are 15 cm planes inside one unit; walls between units are not shared (you never see the neighbour's side).
- **Glass**: interior panes are a transparent material; reflections are the RoomEnvironment's, not the street's.
- **Night** is the lamps' light everywhere; there is no darkness for closed businesses beyond `setLights(false)`.
- **Bake**: vertex light on coarse geometry: big floors have soft, smooth light and no sharp sun patches.
- **Props** are made in code (rounded boxes, lathes, extrusions); close up, chairs and cars are simple.
- **The whole-floor cutaway** (`buildWhole`) is an inspection view only.
- **Data size**: 4.1 MB of JSON for seven sections (door rectangles are stored so the engine needs no kit read-back).

## Not verified

- Nothing is wired into `midtown.html`; the game's own frame budget with an interior inside the city is untested.
- Not looked at in a visible window on Jack's laptop; all frame rates are headless.
- The two-pass render was tried only in the preview; the game's lighting engine and post-processing were not combined with it.
- The signs kit was not run on the same lots side by side (the business names come from its generator, the signs themselves
  were not drawn over these doors).
