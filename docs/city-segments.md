# The city's building segments (`assets/city/segments.js`)

A kit of building pieces for the invented city around the theatres: a New York-style downtown, with Florida suburbs and
main streets around it, about the size of Sarasota and Bradenton together. Jack's words: "make a downtown that is like nyc
style then have suburbs and places like bradenton or sarasota around it". All of these buildings are exterior only: the
theatres are still the only buildings you can go into. This is a design deliverable. **Nothing here is wired into
`midtown.html` yet.**

- The module: `assets/city/segments.js`, an ES module that takes `three` from the page's importmap.
- The preview: `city-segments.html` at the repository root. It has three modes. *Catalogue* shows every piece with a
  label. *Streets* has a street for each of the 11 zones, each of the 13 styles and the whole pieces. *1 km district* is
  10 x 10 blocks of 100 m with levels of detail per block. The preview also has Night, New seed, Check and Labels buttons,
  and a readout of triangles, draw calls and counted frames per second. `window.CITY_SEGMENTS` is the console API:
  `check()`, `catalogue()`, `mode()`, `street(k)`, `night(v)`, `view(pos, target)`, `settle()` and `measure(ms)`.
- The check: `python -I tools/city-segments-check.py` (add `--all` for every row of the table). It serves the
  repository on port 8132, opens the preview in a headless Chrome on port 9332, runs `KIT.checkKit()`, prints a pass/fail
  table and stops the two processes it started.

## The grid (shared with the city map)

| | |
|---|---|
| bay | **6 m** along a face |
| ground storey | **5 m** |
| upper storey | **4 m** |
| top row | the cornice or parapet; its height is per piece (0.8 to 3.4 m) |
| depth | free: the kit makes facades, corners, side walls, party walls and roofs; no interiors |

**The segment frame.** x runs along the face (0 to 6 per bay), y runs up from the bottom of the row, and z points out of
the face. The wall's plane is z = 0. Reveals go back to −z. Mouldings, balconies and signs come out to +z.

**The corner frame.** A corner piece is one bay on each of the two faces it joins. In the frame of the face it ends, its
path runs (0,0) → (6,0) and then turns to (6,−6). There are three types:

- **square**: two straight legs; quoins where the style has them.
- **chamfer**: a 2 m cut, about 2.83 m of face, where the corner door or window goes.
- **round**: a 3 m radius in 6 facets. On glass towers and condos the arc is glazed.

**The building frame.** The footprint is x 0..W and z 0..D, with the front on z = 0 facing −z (the street). The faces run
front, west, back, east: (W,0)→(0,0)→(0,D)→(W,D).

**Zone tags** (every piece carries at least one): `downtown-tower`, `downtown-midrise`, `theatre-district`,
`downtown-shopfront`, `fl-commercial-strip`, `fl-civic`, `fl-waterfront`, `fl-resort`, `suburb-house`,
`suburb-apartment`, `industrial`. `park` and `water` have no buildings.

## How it draws

The whole city uses three materials:

- **OPAQUE**: one `MeshStandardMaterial` over one 2048 px canvas atlas. The atlas has colour, a normal map from painted
  height, and per-cell roughness and metalness from a uniform table. Vertex colours carry the building's palette.
  Channel 0 is the wall, 1 the trim and 2 the accent; channel 3 is a fixed colour. An emissive channel lights signs,
  bulbs and the lit soffits at night.
- **GLASS**: one material. Its shader draws a blind or curtain in every pane, a shop interior or a dark door, and lit
  rooms at night. Each window gets its own seeded random, the lights come in warm, neutral and cool, and the night
  turns down the reflections.
- **BOX**: for the mid and far levels of detail.

`setNight(0..1)` is the only state. Nothing uses `setTimeout`, and nothing does any work per frame.

**The atlas** (unchanged in round two apart from the roof membrane) is painted in code when the page loads, about 1.4 s headless, once; nothing is downloaded or stored. It holds
51 tiled materials:

- **Masonry:** brick (running bond, American common bond, painted), ashlar, smooth limestone, rusticated stone, coquina.
- **Renders and concrete:** stucco (rough and smooth), board-formed concrete, precast panels, terrazzo, breeze block.
- **Roofs:** barrel tile, asphalt shingle, standing seam, corrugated metal, slate, roof membrane, gravel.
- **Metals:** spandrel glass, granite, travertine, painted metal, bronze, copper verdigris, diamond plate.
- **Openings and screens:** roller shutter, louvre, vent, slats, glass block.
- **Ornament and fabric:** terracotta ornament, deco chevron, three awning stripes.
- **Ground:** paving, pool water, mosaic tile, grass, asphalt, leaves, sand.

It also holds about 10 decals (six-panel door, sectional garage door, theatre posters, marquee bulbs, a reader board,
a medallion, two billboards, a neon script) and 32 lettered sign boards (DELI, PIZZA, PHARMACY, SURF SHOP, BAIT &
TACKLE, LYRIC, ROYALE …). The tiled cells repeat inside a 16 px wrap-around gutter. The shader takes the fraction of
the tile and samples with `textureGrad`, which uses the unwrapped uv's derivatives, so there are no seams at the tile
edges and no wrong mip levels.

**A building is a list of placements** of cached segment geometry (`planBuilding(spec)`). A `Batch` merges any number of
buildings into one opaque and one glass mesh. The vertex data is compact: Int8 normals, Uint8 colours, and the cell and
emissive values packed into 2 bytes.

## The styles and what each is modelled on

Described in words only; no images were copied.

| style | zones | modelled on |
|---|---|---|
| `tenement` | downtown-midrise, downtown-shopfront, theatre-district | Lower East Side and Hell's Kitchen walk-ups, 1880-1910: brick, stone lintels and sills, sash windows, iron fire escapes, a cast-iron shopfront, a pressed-metal bracketed cornice |
| `brownstone` | downtown-midrise | Brooklyn and Upper West Side brownstones, 1860s-1890s: a nine-step stoop to the parlour floor, hooded and pedimented windows, bays and oriels, a modillion cornice or a slate mansard with dormers |
| `castiron` | downtown-midrise, downtown-shopfront | SoHo and Tribeca cast-iron lofts: Corinthian columns between tall arched or square sash windows, entablatures, loading docks, a heavy cornice with a pediment |
| `prewar` | downtown-tower, downtown-midrise | Manhattan apartment houses and office blocks of 1905-1930: a rusticated base, an arched entrance with a doorman's canopy, brick with limestone and terracotta, balconettes, a cornice or balustrade, setbacks, a tank house |
| `deco` | downtown-tower, theatre-district | Midtown towers of 1927-1935: granite and bronze base, a stepped entrance, unbroken brick piers with recessed chevron spandrels, stepped parapets, a ziggurat or spire crown |
| `glass` | downtown-tower | Park Avenue to Hudson Yards curtain walls: a tall lobby under a thin canopy, unitized panels with fins, ribbon windows, punched precast grids, louvred plant screens, a sloped or masted crown |
| `theatre` | theatre-district | The Broadway houses of 1903-1928: glazed terracotta or brick, brass door banks, lit poster cases, a box office, tall arched lounge windows, medallion panels, a name parapet; plus a marquee, blade sign and billboard (signs) |
| `medrev` | fl-civic, fl-waterfront, fl-resort, downtown-shopfront | Florida boom-time building of 1922-1929 (Sarasota's and Bradenton's downtowns): stucco in cream, peach, butter and rose; arched windows and loggias; cast stone; wrought-iron balconies; barrel-tile eaves; Mission parapets; bell towers |
| `modern` | fl-civic, fl-commercial-strip, suburb-apartment, fl-waterfront | The Sarasota School, 1941-1966: thin cantilevered slabs, floor-to-ceiling glass in slim aluminium, jalousies, sun fins, breeze-block screens, coquina feature walls |
| `strip` | fl-commercial-strip | The plazas along the Tamiami Trail, Cortez Road and Manatee Avenue: tan stucco, aluminium storefronts under a covered walk, sign bands, false shingle mansards, a raised entry tower |
| `condo` | fl-resort, fl-waterfront, suburb-apartment | Gulf-front condos and resort hotels (Siesta Key, Longboat Key, the Bradenton bayfront): white and pastel stucco, a balcony for every unit with glass rails, curved corner balconies, a screened parking podium, a porte-cochère, a pool deck on the roof |
| `civic` | fl-civic | Gulf-town courthouses, city halls and libraries, 1925-1960: limestone and coquina, a rusticated base, tall windows behind bronze grilles between pilasters, an attic frieze, plus a two-storey portico (whole piece) |
| `industrial` | industrial | Rail and waterfront works: common-bond brick, steel factory sash, roll-up doors with bollards, loading docks with bumpers and canopies, stepped parapets or metal eaves |

The **whole pieces** are for places where tiling does not fit:

- Houses (`suburb-house`): ranch (shingle hip), ranch (barrel tile), craftsman bungalow, cracker house (raised, metal
  roof, wraparound porch), Sarasota School house, two-storey Mediterranean, colonial, duplex.
- Apartments: townhouse row, garden apartments.
- Commercial: a Tamiami Trail motel, a petrol station canopy with a store, an outparcel store.
- Industrial: a steel warehouse shed, a sawtooth factory, storage tanks.
- Civic: the civic portico.

The **roof items** are:

- New York: water tower, brick tank house, stair bulkhead, elevator house.
- Plant: small and large HVAC, a cooling tower.
- Masts and decks: antenna mast, helipad, flagpole, a billboard on a steel frame.
- Smaller items: chimney, skylight, solar array, condo pool deck, cupola, vent stack.

The **crowns** are parametric over the top tier's size: pre-war penthouse, deco spire, deco ziggurat, sloped glass,
glass mast, Mediterranean tile hip roof, campanile, condo fin crown.

The **signs** are:

- Awnings in three stripes.
- Doorman's canopies in three colours.
- 32 lettered sign bands.
- A blade sign, a two-bay theatre marquee (reader boards, chasing bulb rows, a bulb-lit soffit), a neon sign and a pole
  sign.

## Counts

There are **364 segments in all**. Round two added four roof items: hatch, vents, duct and drains.

**Row pieces** (ground, upper, top, corner-ground, corner-upper, corner-top), per style:

| style | pieces |
|---|---|
| tenement | 30 |
| brownstone | 16 |
| castiron | 20 |
| prewar | 28 |
| deco | 19 |
| glass | 25 |
| theatre | 20 |
| medrev | 28 |
| modern | 20 |
| strip | 17 |
| condo | 20 |
| civic | 15 |
| industrial | 16 |

Each style also has a `basic` ground and upper piece, the plain fallback that the corner legs reuse.

**The rest:**

| kind | count |
|---|---|
| crowns | 8 |
| whole pieces | 17 |
| roof items | 21 |
| signs (including the 32 sign bands) | 42 |
| fillers (party wall, flat roof; sized per building) | 2 |

Each corner-top piece exists once per top-row design, so a style with three cornices has three corner-top pieces for
every corner type.

## `buildBuilding(spec)` and `planBuilding(spec)`

```js
import * as KIT from './assets/city/segments.js';
KIT.materials();                                    // builds the atlas once
const lod = KIT.buildBuilding({ style: 'prewar', w: 5, d: 4, storeys: 16, seed: 42 }, { x: 0, z: 0, rot: 0 });
scene.add(lod);                                     // a THREE.LOD: full (2 meshes) 0 m, mid 180 m, far 600 m

// many buildings, few draw calls:
const b = KIT.batch();
b.add(KIT.planBuilding({ zone: 'downtown-midrise', w: 3, d: 4, seed: 7, faces: ['street', 'party', 'back', 'party'] }), x, z, rot);
scene.add(b.buildFull(), b.buildBoxes(false) /* mid */, b.buildBoxes(true) /* far */);
KIT.setNight(1);                                    // lit windows and signs
```

**SPEC**, every field optional except one of `style`, `zone` or `piece`:

| field | meaning |
|---|---|
| `style` | one of the 13 styles above |
| `zone` | picks a style or a whole piece for the zone, from the seed |
| `piece` | a whole piece by id, e.g. `house/cracker` |
| `w`, `d` | bays on the front and back, and on the sides (at least 2) |
| `storeys` | including the ground storey; defaults to a seeded value in the style's range |
| `seed` | everything that varies comes from this: palette, patterns per bay column, entrances, signs and their words, fire-escape bays, top design, tiers, crown, roof items. The same seed always builds the same building |
| `corner` | `square`, `chamfer` or `round`, where the style has it |
| `faces` | `[front, west, back, east]`, each `street` (shopfronts, the entrance in the middle bay, signs), `side`, `back` or `party` (a plain coped wall where a neighbour abuts; the corners next to a party face are plain) |
| `variant` | a palette index (each style has 3 to 7 colour sets) |
| `top` | a top-row design by name, e.g. `cornice`, `mansard`, `mission` |
| `tiers` | `[[storeys, insetBays], …]` for setbacks; automatic for pre-war, deco and glass at 14 storeys or more |
| `crown` | a crown id, or `false` |
| `roofItems`, `signs` | `false` to leave them out |
| `lettering` | `false`: none of the kit's own lettering (sign bands, the marquee and blade names, the whole pieces' signs); the anchors stay |
| `landscape` | `true`: the kit's own palms and shrubs round the houses (off by default) |
| `words` | the sign words to choose from |

`planBuilding` returns `{ placements, boxes, anchors, footprint: [W, D] metres, height, info }` and draws nothing.
`Batch.add(plan, x, z, rot)` places it: `rot` turns about y, and at 0 the front faces −z.

## Levels of detail and their costs (round two: shared geometry)

All numbers below are measured in headless Chrome (D3D11 on the RTX 5060 Laptop) at 1600 x 1000, pixel ratio 1, with
shadows on. Frame rates are counted `requestAnimationFrame` frames; headless caps at 165 per second. Other helpers were
running on the laptop during these runs, so treat the frame rates as rough; the memory figures and draw calls are exact.

**FULL** is every segment, instanced from the **shared pool**:

- Each distinct piece (segment id plus its parameters) is stored once on the GPU and drawn as an `InstancedMesh`: an
  opaque one, plus a glass one if the piece has glass.
- Every building that uses a piece adds one instance. The instance carries the transform, the building's palette
  (wall, trim, accent, glass), the face it stands on and that face's seed, and its offset along the face.
- Party walls, flat roofs and crowns are keyed by their size, so identical sizes share too.
- Draw calls equal the number of distinct pieces in view (twice for those with glass), whatever the number of buildings.

**MID** is one box per tier and per crown. The windows are drawn by the shader. It has a **cornice band** 0.45 m proud in
the trim colour at the top of every tier, and the parapet zone has no windows.

**FAR** is the same boxes, without the cornice band, in a flat tint.

**Before and after.** Downtown, at street level, on the same blocks in the same session (`CITY_SEGMENTS.mergedCompare()`):

| | full-detail geometry | draw calls (frame) | triangles drawn | frames/s |
|---|---|---|---|---|
| round one: every building merged (copies) | **208.4 MB** for the 6 loaded blocks (the earlier figure: 276 MB for 10) | 78 | 2.19 M | 109 |
| round two: the shared pool | **6.8 MB** for the same 6 blocks (41 buildings, 10,752 instances of 167 pieces) | 220 (231 instanced meshes) | 2.90 M | 97-114 |

The pool draws a few more triangles because an `InstancedMesh` is culled as a whole, by the sphere round all of its
instances. The frame time is about the same.

**The 1 km x 1 km test district** (100 blocks, 898 buildings, seed 1), at its mixed levels:

| view | full blocks | full geometry (pool) | mid + far geometry | draw calls | frames/s |
|---|---|---|---|---|---|
| from 900 m up | 0 | 0 MB | 7.1 MB | 202 | 165 (cap) |
| street level downtown, full ring 150 m (out at 185 m) | 6 (41 buildings) | 6.8 MB | 7.1 MB | 220 | 97-114 |
| roofscape, 150 m up over downtown | 7 (71 buildings) | 9.7 MB | 7.1 MB | 282 | 121 |
| every block forced to full (a stress test, not a real view) | 100 (898 buildings) | 17.6 MB | 7.1 MB | 510 | 27 |

The targets were a full-detail ring of about 150 m downtown under 40 MB, and the whole district under 120 MB at mixed
levels. Both are met with room to spare: **6.8-9.7 MB** for the ring, and **about 14-17 MB** of geometry for the
district.

- **Textures, on top of the geometry:** the two 2048 px atlases are about 44 MB of GPU texture memory with their mips,
  shared by everything.
- **JS heap:** 51-68 MB, against 614 MB before.
- **Adding and removing blocks:** adding a block's buildings to the pool takes milliseconds. Removal is a swap per
  instance.
- **Pieces nobody uses any more** stay resident until `pool.trim()`.
- **The level between full and mid** that the brief allowed for was **not needed**, and was not built.

**Single pieces (full detail):**

| piece | triangles |
|---|---|
| a bay | 70-1,400 |
| a corner | up to 2,800 |
| a crown | up to 13,400 (the deco spire, with its fanlights) |
| a house | 630-5,100 |

**Lit windows match between levels.**
- **The rule.** A window is lit by `hash(the face's seed, floor(s / 3 m), storey row) < uLit`. Here `s` is the distance
  along the face from its start corner, and the row is counted from the 5 m ground storey in 4 m steps. The light's
  colour comes from the 6 m bay and the row.
- **Full level.** The glass shader takes `s` from the instance's offset along the face plus the window's own centre,
  which every window now stores (`aWinC`). Corner pieces pass windows past their 6 m leg to the next face.
- **Mid level.** The box shader takes `s` and the row from the face it is drawing.
- **Exceptions.** Whole pieces (houses, the motel, the petrol station) and crowns keep a per-window random, so their
  lights can still change at the switch.

## The shared pool (for a streaming engine)

```js
const pool = KIT.pool(); scene.add(pool.group);
const h = pool.add(KIT.planBuilding(spec), x, z, rot, groundY);   // h.anchors: the building's sign anchors in the world
pool.remove(h);
pool.flush();          // once per frame at most, after adds and removes: counts and bounding spheres
pool.stats();          // { pieces, drawCalls, instances, buildings, triangles, MB }
pool.trim();           // give back pieces no building uses
pool.dispose();
// buildBuilding(spec, { pool, x, z, rot }) -> { handle, plan, mid, far }: full detail into the pool, mid and far as meshes
```

`buildBuilding(spec)` without a pool still returns a `THREE.LOD`. Its full level is a merged copy, which is fine for one
building and wrong for a city.

## Sign anchors and the lettering flag

Every plan has `plan.anchors`: rectangles that a signs kit fills.

**What an anchor holds**, in the building's frame: `{ type, face, pos, normal, along, width, height, y0, y1, ...extra }`.

- `pos` is the centre of the rectangle, 0.14 m in front of the wall plane.
- `normal` points out to the street, and `along` points along the face, to the building's right as you face it.
- `y0` and `y1` are heights above the building's ground.
- `pool.add` returns them in the world as `h.anchors`, or call `KIT.anchorsToWorld(plan.anchors, x, z, rot, y0)`.

**The types:**

| type | where | size |
|---|---|---|
| `fascia` | every shopfront or arcade bay on a street or side face (`bay`), and every entrance bay (`entrance: true`) | 4.8 m wide (3.0 m at entrances), **0.9 m tall from 3.6 to 4.5 m** above the pavement |
| `projecting` | the left end of every shopfront bay: a blade or bracket sign standing out along `normal` | 0.9 m wide, 3.2-5.2 m up, `reach` 1.1 m |
| `marquee` | the two bays from a theatre's door bank | 10.4 m wide, 3.6-5.3 m up, `depth` 3.4 m |
| `vertical` | a theatre's tall vertical sign at the street front | 1.4 m wide, from 5.5 m up, about 8.4 m tall, `reach` 1.8 m |
| `rooftop` | the front edge of the roof of a street building of 6 storeys or fewer | up to 12 m wide, 3 m tall |
| `wall` | the upper part of an exposed party wall over 9 m tall (painted advertisements) | up to 14 m wide, from 6 m up |
| `pole` | the pole sign at the motel and the petrol station | |

Whole pieces with a sign carry fixed anchors: the motel's gallery fascia, the canopy and store fascias of the petrol
station, and the outparcel store's parapet.

**`spec.lettering: false`** leaves out every piece of the kit's own lettering:
- no sign bands;
- the marquee keeps its bulbs but gets plain white boards;
- the blade sign gets plain dark faces;
- the motel, petrol station and outparcel signs are blank.

Every anchor is kept. The `signs.js` kit supplies the business names.

**`spec.landscape: true`** puts back the kit's own palms and shrubs round the houses. They are **off by default**, because
the streets-and-landscape kit provides the trees.

## Round two's looks

**The eight houses** were rebuilt with:
- casings round every window and door;
- muntin grids on the older styles;
- louvred shutters standing proud with rails and hold-backs;
- recessed sectional garage doors in cased openings with coach lamps;
- panelled front doors with stoops and porch lights;
- porches on based and capped posts with baluster rails;
- boxed eaves with fascia, gutters and downpipes;
- shingled gable ends and knee braces on the bungalow;
- a lattice skirt on the cracker house;
- a brick wainscot on the ranch;
- a cast-stone base on the Mediterranean house;
- corner boards and a pedimented portico on the colonial;
- brick chimneys with caps and pots;
- driveways with control joints, and front walks.

**Roofs seen from above** now have:
- a darker membrane in 1 m rolls with lapped seams and patches;
- small things on every flat roof that has room: a hatch on a curb with a ladder rail, plumbing vents and an exhaust
  mushroom, a duct run on sleepers, and drains with a walkway of pads.

**Arched windows** have a frame following the head and three radiating glazing bars (a fanlight).

**Columns** have fluted shafts: 24 or 16 facets alternating arris and flute, with entasis.

## Credits

Every texture is painted in code, in `segments.js`, by its painters (value noise, brick and block layouts, stripes,
lettering in Georgia from the system). **Nothing was downloaded and nothing was reused** from the repository's CC0
folders. The coordinator's later go-ahead to download CC0 material from Poly Haven, ambientCG, Kenney and Quaternius
was not used: the painted atlas held up in the renders, and there was no time to swap it.
`assets/city/CREDITS.md` records this. Three.js 0.160 (MIT) loads from jsDelivr as in the game.

## Weak points (honest)

**Draw calls and culling.**
- The pool trades memory for draw calls: 220-340 in a downtown view, against 78 for merged geometry.
- An `InstancedMesh` is culled as a whole, so pieces behind the camera are still drawn when the same piece is in view.
  Per-chunk pools, or the multi-draw `BatchedMesh` of a newer three.js, would cut both.
- The pool does not shrink an `InstancedMesh` once it has grown. When it grows it replaces the instance buffers, and the
  old GPU buffers are freed only when the geometry is disposed.

**Lights at the level switch.**
- Whole pieces (houses, the motel, the petrol station) and crowns still use a per-window random for night lights, so
  their lights can change at the full/mid switch. Row-built buildings match by construction, and side by side they
  look matched.
- The rule floors `s` to 3 m cells, so two narrow windows in one cell are lit together.

**Mid and far levels.**
- They are boxes with the cornice band; they are meant for 150 m and beyond, and look plain up close (see
  `city-seg2-levels-day.jpg`).

**Houses.**
- Better, but they are still hand-placed boxes and planes: no bevelled trim profiles, no roof thickness. A roof seen
  edge-on from the side shows its barge board alone.
- Houses face one way only; the map has to turn them.

**Anchors.**
- Anchors are rectangles only. The signs kit must decide brackets and lighting.
- Projecting anchors are on every shop bay, including bays that also get an awning.

**Carried over from round one.**
- Pediments, dormer cheeks and the Mission parapet are plain polygons.
- Balusters are 6-sided.
- The painted atlas reads a little flat on roofs from far away.
- No CC0 downloads were used this round either, so all textures are still painted in code.

**Not verified.**
- Nothing is wired into `midtown.html`, so the game's own frame budget with the city around it is untested.
- Not tested on Jack's laptop in a visible window.

## The catalogue

**`under`**: a row piece sits under the next row of its own style (ground → upper or top; upper → upper or top), and a
top piece sits under roof items, crowns and the flat roof.

**`beside`**: a row piece sits beside any piece of its edge group, and beside the corner pieces of its style and row.

The **edge group** is what the check compares. Every member presents the same profile at both edges, so any two
members of a group meet cleanly. Top designs are their own groups, because a building uses one top all round.

`catalogue()` returns the same rows with the `beside` and `under` lists and the style's description.

| id | style | role | row | bays | storeys | height m | tris | zones | edge group |
|---|---|---|---|---|---|---|---|---|---|
| `tenement/ground/shop` | tenement | shopfront | ground | 1x0 | 1 | 5 | 280 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/ground/shop2` | tenement | shopfront | ground | 1x0 | 1 | 5 | 338 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/ground/entry` | tenement | entrance | ground | 1x0 | 1 | 5 | 518 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/ground/service` | tenement | blank | ground | 1x0 | 1 | 5 | 88 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/ground/closed` | tenement | shopfront | ground | 1x0 | 1 | 5 | 218 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/ground/basic` | tenement | shopfront | ground | 1x0 | 1 | 5 | 280 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/upper/pair` | tenement | windows | upper | 1x0 | 1 | 4 | 186 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/upper/triple` | tenement | windows | upper | 1x0 | 1 | 4 | 248 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/upper/pair-fe` | tenement | fire-escape | upper | 1x0 | 1 | 4 | 930 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/upper/pair-ac` | tenement | windows | upper | 1x0 | 1 | 4 | 234 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/upper/arched` | tenement | windows | upper | 1x0 | 1 | 4 | 536 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/upper/basic` | tenement | windows | upper | 1x0 | 1 | 4 | 186 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/top/cornice` | tenement | cornice | top | 1x0 | 0 | 1.7 | 224 | downtown-midrise downtown-shopfront theatre-district | tenement/top/cornice |
| `tenement/top/parapet` | tenement | parapet | top | 1x0 | 0 | 1.7 | 158 | downtown-midrise downtown-shopfront theatre-district | tenement/top/parapet |
| `tenement/top/plaque` | tenement | cornice | top | 1x0 | 0 | 1.7 | 242 | downtown-midrise downtown-shopfront theatre-district | tenement/top/plaque |
| `tenement/corner-ground/square` | tenement | corner-square | corner-ground | 1x1 | 1 | 5 | 524 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/corner-upper/square` | tenement | corner-square | corner-upper | 1x1 | 1 | 4 | 372 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/corner-top/square-cornice` | tenement | corner-square | corner-top | 1x1 | 0 | 1.7 | 406 | downtown-midrise downtown-shopfront theatre-district | tenement/top/cornice |
| `tenement/corner-top/square-parapet` | tenement | corner-square | corner-top | 1x1 | 0 | 1.7 | 292 | downtown-midrise downtown-shopfront theatre-district | tenement/top/parapet |
| `tenement/corner-top/square-plaque` | tenement | corner-square | corner-top | 1x1 | 0 | 1.7 | 442 | downtown-midrise downtown-shopfront theatre-district | tenement/top/plaque |
| `tenement/corner-ground/chamfer` | tenement | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 526 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/corner-upper/chamfer` | tenement | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 282 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/corner-top/chamfer-cornice` | tenement | corner-chamfer | corner-top | 1x1 | 0 | 1.7 | 398 | downtown-midrise downtown-shopfront theatre-district | tenement/top/cornice |
| `tenement/corner-top/chamfer-parapet` | tenement | corner-chamfer | corner-top | 1x1 | 0 | 1.7 | 266 | downtown-midrise downtown-shopfront theatre-district | tenement/top/parapet |
| `tenement/corner-top/chamfer-plaque` | tenement | corner-chamfer | corner-top | 1x1 | 0 | 1.7 | 434 | downtown-midrise downtown-shopfront theatre-district | tenement/top/plaque |
| `tenement/corner-ground/round` | tenement | corner-round | corner-ground | 1x1 | 1 | 5 | 416 | downtown-midrise downtown-shopfront theatre-district | tenement/ground |
| `tenement/corner-upper/round` | tenement | corner-round | corner-upper | 1x1 | 1 | 4 | 200 | downtown-midrise downtown-shopfront theatre-district | tenement/upper |
| `tenement/corner-top/round-cornice` | tenement | corner-round | corner-top | 1x1 | 0 | 1.7 | 598 | downtown-midrise downtown-shopfront theatre-district | tenement/top/cornice |
| `tenement/corner-top/round-parapet` | tenement | corner-round | corner-top | 1x1 | 0 | 1.7 | 396 | downtown-midrise downtown-shopfront theatre-district | tenement/top/parapet |
| `tenement/corner-top/round-plaque` | tenement | corner-round | corner-top | 1x1 | 0 | 1.7 | 634 | downtown-midrise downtown-shopfront theatre-district | tenement/top/plaque |
| `brownstone/ground/stoop` | brownstone | entrance | ground | 1x0 | 1 | 5 | 1191 | downtown-midrise | brownstone/ground |
| `brownstone/ground/garden` | brownstone | shopfront | ground | 1x0 | 1 | 5 | 946 | downtown-midrise | brownstone/ground |
| `brownstone/ground/bay` | brownstone | shopfront | ground | 1x0 | 1 | 5 | 270 | downtown-midrise | brownstone/ground |
| `brownstone/ground/shop` | brownstone | shopfront | ground | 1x0 | 1 | 5 | 276 | downtown-midrise | brownstone/ground |
| `brownstone/ground/basic` | brownstone | shopfront | ground | 1x0 | 1 | 5 | 294 | downtown-midrise | brownstone/ground |
| `brownstone/upper/tall` | brownstone | windows | upper | 1x0 | 1 | 4 | 284 | downtown-midrise | brownstone/upper |
| `brownstone/upper/pediment` | brownstone | windows | upper | 1x0 | 1 | 4 | 186 | downtown-midrise | brownstone/upper |
| `brownstone/upper/oriel` | brownstone | bay-window | upper | 1x0 | 1 | 4 | 250 | downtown-midrise | brownstone/upper |
| `brownstone/upper/balcony` | brownstone | balcony | upper | 1x0 | 1 | 4 | 323 | downtown-midrise | brownstone/upper |
| `brownstone/upper/basic` | brownstone | windows | upper | 1x0 | 1 | 4 | 284 | downtown-midrise | brownstone/upper |
| `brownstone/top/cornice` | brownstone | cornice | top | 1x0 | 0 | 1.6 | 284 | downtown-midrise | brownstone/top/cornice |
| `brownstone/top/mansard` | brownstone | parapet | top | 1x0 | 0 | 3.4 | 175 | downtown-midrise | brownstone/top/mansard |
| `brownstone/corner-ground/square` | brownstone | corner-square | corner-ground | 1x1 | 1 | 5 | 766 | downtown-midrise | brownstone/ground |
| `brownstone/corner-upper/square` | brownstone | corner-square | corner-upper | 1x1 | 1 | 4 | 726 | downtown-midrise | brownstone/upper |
| `brownstone/corner-top/square-cornice` | brownstone | corner-square | corner-top | 1x1 | 0 | 1.6 | 598 | downtown-midrise | brownstone/top/cornice |
| `brownstone/corner-top/square-mansard` | brownstone | corner-square | corner-top | 1x1 | 0 | 3.4 | 462 | downtown-midrise | brownstone/top/mansard |
| `castiron/ground/shop` | castiron | shopfront | ground | 1x0 | 1 | 5 | 268 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/ground/dock` | castiron | garage-door | ground | 1x0 | 1 | 5 | 164 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/ground/entry` | castiron | entrance | ground | 1x0 | 1 | 5 | 330 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/ground/gallery` | castiron | shopfront | ground | 1x0 | 1 | 5 | 458 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/ground/basic` | castiron | shopfront | ground | 1x0 | 1 | 5 | 212 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/upper/arch3` | castiron | windows | upper | 1x0 | 1 | 4 | 1111 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/upper/rect3` | castiron | windows | upper | 1x0 | 1 | 4 | 694 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/upper/arch2` | castiron | windows | upper | 1x0 | 1 | 4 | 728 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/upper/rect3-fe` | castiron | fire-escape | upper | 1x0 | 1 | 4 | 1422 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/upper/basic` | castiron | windows | upper | 1x0 | 1 | 4 | 694 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/top/cornice` | castiron | cornice | top | 1x0 | 0 | 2 | 594 | downtown-midrise downtown-shopfront | castiron/top/cornice |
| `castiron/top/pediment` | castiron | cornice | top | 1x0 | 0 | 2 | 265 | downtown-midrise downtown-shopfront | castiron/top/pediment |
| `castiron/corner-ground/square` | castiron | corner-square | corner-ground | 1x1 | 1 | 5 | 372 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/corner-upper/square` | castiron | corner-square | corner-upper | 1x1 | 1 | 4 | 1306 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/corner-top/square-cornice` | castiron | corner-square | corner-top | 1x1 | 0 | 2 | 1146 | downtown-midrise downtown-shopfront | castiron/top/cornice |
| `castiron/corner-top/square-pediment` | castiron | corner-square | corner-top | 1x1 | 0 | 2 | 488 | downtown-midrise downtown-shopfront | castiron/top/pediment |
| `castiron/corner-ground/chamfer` | castiron | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 494 | downtown-midrise downtown-shopfront | castiron/ground |
| `castiron/corner-upper/chamfer` | castiron | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 892 | downtown-midrise downtown-shopfront | castiron/upper |
| `castiron/corner-top/chamfer-cornice` | castiron | corner-chamfer | corner-top | 1x1 | 0 | 2 | 938 | downtown-midrise downtown-shopfront | castiron/top/cornice |
| `castiron/corner-top/chamfer-pediment` | castiron | corner-chamfer | corner-top | 1x1 | 0 | 2 | 438 | downtown-midrise downtown-shopfront | castiron/top/pediment |
| `prewar/ground/archentry` | prewar | entrance | ground | 1x0 | 1 | 5 | 189 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/ground/rustic` | prewar | blank | ground | 1x0 | 1 | 5 | 330 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/ground/shop` | prewar | shopfront | ground | 1x0 | 1 | 5 | 276 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/ground/service` | prewar | blank | ground | 1x0 | 1 | 5 | 140 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/ground/basic` | prewar | shopfront | ground | 1x0 | 1 | 5 | 188 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/upper/pair` | prewar | windows | upper | 1x0 | 1 | 4 | 206 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/upper/triple` | prewar | windows | upper | 1x0 | 1 | 4 | 248 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/upper/balconette` | prewar | balcony | upper | 1x0 | 1 | 4 | 570 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/upper/terracotta` | prewar | windows | upper | 1x0 | 1 | 4 | 226 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/upper/basic` | prewar | windows | upper | 1x0 | 1 | 4 | 206 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/top/cornice` | prewar | cornice | top | 1x0 | 0 | 1.8 | 584 | downtown-tower downtown-midrise | prewar/top/cornice |
| `prewar/top/balustrade` | prewar | parapet | top | 1x0 | 0 | 1.8 | 1046 | downtown-tower downtown-midrise | prewar/top/balustrade |
| `prewar/top/terrace` | prewar | parapet | top | 1x0 | 0 | 1.3 | 518 | downtown-tower downtown-midrise | prewar/top/terrace |
| `prewar/corner-ground/square` | prewar | corner-square | corner-ground | 1x1 | 1 | 5 | 518 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/corner-upper/square` | prewar | corner-square | corner-upper | 1x1 | 1 | 4 | 574 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/corner-top/square-cornice` | prewar | corner-square | corner-top | 1x1 | 0 | 1.8 | 1198 | downtown-tower downtown-midrise | prewar/top/cornice |
| `prewar/corner-top/square-balustrade` | prewar | corner-square | corner-top | 1x1 | 0 | 1.8 | 2144 | downtown-tower downtown-midrise | prewar/top/balustrade |
| `prewar/corner-top/square-terrace` | prewar | corner-square | corner-top | 1x1 | 0 | 1.3 | 1072 | downtown-tower downtown-midrise | prewar/top/terrace |
| `prewar/corner-ground/chamfer` | prewar | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 512 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/corner-upper/chamfer` | prewar | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 292 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/corner-top/chamfer-cornice` | prewar | corner-chamfer | corner-top | 1x1 | 0 | 1.8 | 838 | downtown-tower downtown-midrise | prewar/top/cornice |
| `prewar/corner-top/chamfer-balustrade` | prewar | corner-chamfer | corner-top | 1x1 | 0 | 1.8 | 1382 | downtown-tower downtown-midrise | prewar/top/balustrade |
| `prewar/corner-top/chamfer-terrace` | prewar | corner-chamfer | corner-top | 1x1 | 0 | 1.3 | 820 | downtown-tower downtown-midrise | prewar/top/terrace |
| `prewar/corner-ground/round` | prewar | corner-round | corner-ground | 1x1 | 1 | 5 | 512 | downtown-tower downtown-midrise | prewar/ground |
| `prewar/corner-upper/round` | prewar | corner-round | corner-upper | 1x1 | 1 | 4 | 220 | downtown-tower downtown-midrise | prewar/upper |
| `prewar/corner-top/round-cornice` | prewar | corner-round | corner-top | 1x1 | 0 | 1.8 | 938 | downtown-tower downtown-midrise | prewar/top/cornice |
| `prewar/corner-top/round-balustrade` | prewar | corner-round | corner-top | 1x1 | 0 | 1.8 | 1052 | downtown-tower downtown-midrise | prewar/top/balustrade |
| `prewar/corner-top/round-terrace` | prewar | corner-round | corner-top | 1x1 | 0 | 1.3 | 838 | downtown-tower downtown-midrise | prewar/top/terrace |
| `deco/ground/entry` | deco | entrance | ground | 1x0 | 1 | 5 | 288 | downtown-tower theatre-district | deco/ground |
| `deco/ground/shop` | deco | shopfront | ground | 1x0 | 1 | 5 | 278 | downtown-tower theatre-district | deco/ground |
| `deco/ground/blank` | deco | blank | ground | 1x0 | 1 | 5 | 302 | downtown-tower theatre-district | deco/ground |
| `deco/ground/basic` | deco | shopfront | ground | 1x0 | 1 | 5 | 178 | downtown-tower theatre-district | deco/ground |
| `deco/upper/piers2` | deco | windows | upper | 1x0 | 1 | 4 | 186 | downtown-tower theatre-district | deco/upper |
| `deco/upper/piers3` | deco | windows | upper | 1x0 | 1 | 4 | 268 | downtown-tower theatre-district | deco/upper |
| `deco/upper/piers1` | deco | windows | upper | 1x0 | 1 | 4 | 104 | downtown-tower theatre-district | deco/upper |
| `deco/upper/ornate` | deco | windows | upper | 1x0 | 1 | 4 | 196 | downtown-tower theatre-district | deco/upper |
| `deco/upper/basic` | deco | windows | upper | 1x0 | 1 | 4 | 186 | downtown-tower theatre-district | deco/upper |
| `deco/top/stepped` | deco | parapet | top | 1x0 | 0 | 2.6 | 118 | downtown-tower theatre-district | deco/top/stepped |
| `deco/top/setback` | deco | cornice | top | 1x0 | 0 | 1.4 | 234 | downtown-tower theatre-district | deco/top/setback |
| `deco/corner-ground/square` | deco | corner-square | corner-ground | 1x1 | 1 | 5 | 324 | downtown-tower theatre-district | deco/ground |
| `deco/corner-upper/square` | deco | corner-square | corner-upper | 1x1 | 1 | 4 | 346 | downtown-tower theatre-district | deco/upper |
| `deco/corner-top/square-stepped` | deco | corner-square | corner-top | 1x1 | 0 | 2.6 | 216 | downtown-tower theatre-district | deco/top/stepped |
| `deco/corner-top/square-setback` | deco | corner-square | corner-top | 1x1 | 0 | 1.4 | 448 | downtown-tower theatre-district | deco/top/setback |
| `deco/corner-ground/chamfer` | deco | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 430 | downtown-tower theatre-district | deco/ground |
| `deco/corner-upper/chamfer` | deco | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 266 | downtown-tower theatre-district | deco/upper |
| `deco/corner-top/chamfer-stepped` | deco | corner-chamfer | corner-top | 1x1 | 0 | 2.6 | 244 | downtown-tower theatre-district | deco/top/stepped |
| `deco/corner-top/chamfer-setback` | deco | corner-chamfer | corner-top | 1x1 | 0 | 1.4 | 476 | downtown-tower theatre-district | deco/top/setback |
| `glass/ground/lobby` | glass | entrance | ground | 1x0 | 1 | 5 | 106 | downtown-tower | glass/ground |
| `glass/ground/retail` | glass | shopfront | ground | 1x0 | 1 | 5 | 98 | downtown-tower | glass/ground |
| `glass/ground/stone` | glass | shopfront | ground | 1x0 | 1 | 5 | 106 | downtown-tower | glass/ground |
| `glass/ground/vent` | glass | blank | ground | 1x0 | 1 | 5 | 52 | downtown-tower | glass/ground |
| `glass/ground/basic` | glass | shopfront | ground | 1x0 | 1 | 5 | 98 | downtown-tower | glass/ground |
| `glass/upper/unitized` | glass | windows | upper | 1x0 | 1 | 4 | 100 | downtown-tower | glass/upper |
| `glass/upper/flush` | glass | windows | upper | 1x0 | 1 | 4 | 76 | downtown-tower | glass/upper |
| `glass/upper/ribbon` | glass | windows | upper | 1x0 | 1 | 4 | 90 | downtown-tower | glass/upper |
| `glass/upper/louvred` | glass | windows | upper | 1x0 | 1 | 4 | 110 | downtown-tower | glass/upper |
| `glass/upper/grid` | glass | windows | upper | 1x0 | 1 | 4 | 118 | downtown-tower | glass/upper |
| `glass/upper/basic` | glass | windows | upper | 1x0 | 1 | 4 | 100 | downtown-tower | glass/upper |
| `glass/top/screen` | glass | parapet | top | 1x0 | 0 | 3.2 | 56 | downtown-tower | glass/top/screen |
| `glass/top/flat` | glass | parapet | top | 1x0 | 0 | 1.3 | 22 | downtown-tower | glass/top/flat |
| `glass/corner-ground/square` | glass | corner-square | corner-ground | 1x1 | 1 | 5 | 188 | downtown-tower | glass/ground |
| `glass/corner-upper/square` | glass | corner-square | corner-upper | 1x1 | 1 | 4 | 200 | downtown-tower | glass/upper |
| `glass/corner-top/square-screen` | glass | corner-square | corner-top | 1x1 | 0 | 3.2 | 100 | downtown-tower | glass/top/screen |
| `glass/corner-top/square-flat` | glass | corner-square | corner-top | 1x1 | 0 | 1.3 | 36 | downtown-tower | glass/top/flat |
| `glass/corner-ground/chamfer` | glass | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 246 | downtown-tower | glass/ground |
| `glass/corner-upper/chamfer` | glass | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 212 | downtown-tower | glass/upper |
| `glass/corner-top/chamfer-screen` | glass | corner-chamfer | corner-top | 1x1 | 0 | 3.2 | 120 | downtown-tower | glass/top/screen |
| `glass/corner-top/chamfer-flat` | glass | corner-chamfer | corner-top | 1x1 | 0 | 1.3 | 50 | downtown-tower | glass/top/flat |
| `glass/corner-ground/round` | glass | corner-round | corner-ground | 1x1 | 1 | 5 | 324 | downtown-tower | glass/ground |
| `glass/corner-upper/round` | glass | corner-round | corner-upper | 1x1 | 1 | 4 | 220 | downtown-tower | glass/upper |
| `glass/corner-top/round-screen` | glass | corner-round | corner-top | 1x1 | 0 | 3.2 | 220 | downtown-tower | glass/top/screen |
| `glass/corner-top/round-flat` | glass | corner-round | corner-top | 1x1 | 0 | 1.3 | 120 | downtown-tower | glass/top/flat |
| `theatre/ground/doors` | theatre | entrance | ground | 1x0 | 1 | 5 | 556 | theatre-district | theatre/ground |
| `theatre/ground/boxoffice` | theatre | shopfront | ground | 1x0 | 1 | 5 | 345 | theatre-district | theatre/ground |
| `theatre/ground/posters` | theatre | shopfront | ground | 1x0 | 1 | 5 | 204 | theatre-district | theatre/ground |
| `theatre/ground/exit` | theatre | blank | ground | 1x0 | 1 | 5 | 126 | theatre-district | theatre/ground |
| `theatre/ground/basic` | theatre | shopfront | ground | 1x0 | 1 | 5 | 102 | theatre-district | theatre/ground |
| `theatre/upper/archwin` | theatre | windows | upper | 1x0 | 1 | 4 | 349 | theatre-district | theatre/upper |
| `theatre/upper/panel` | theatre | windows | upper | 1x0 | 1 | 4 | 78 | theatre-district | theatre/upper |
| `theatre/upper/pilaster` | theatre | windows | upper | 1x0 | 1 | 4 | 222 | theatre-district | theatre/upper |
| `theatre/upper/loggia` | theatre | windows | upper | 1x0 | 1 | 4 | 379 | theatre-district | theatre/upper |
| `theatre/upper/basic` | theatre | windows | upper | 1x0 | 1 | 4 | 134 | theatre-district | theatre/upper |
| `theatre/top/cornice` | theatre | cornice | top | 1x0 | 0 | 1.9 | 484 | theatre-district | theatre/top/cornice |
| `theatre/top/nameplate` | theatre | cornice | top | 1x0 | 0 | 1.9 | 499 | theatre-district | theatre/top/nameplate |
| `theatre/corner-ground/square` | theatre | corner-square | corner-ground | 1x1 | 1 | 5 | 164 | theatre-district | theatre/ground |
| `theatre/corner-upper/square` | theatre | corner-square | corner-upper | 1x1 | 1 | 4 | 228 | theatre-district | theatre/upper |
| `theatre/corner-top/square-cornice` | theatre | corner-square | corner-top | 1x1 | 0 | 1.9 | 926 | theatre-district | theatre/top/cornice |
| `theatre/corner-top/square-nameplate` | theatre | corner-square | corner-top | 1x1 | 0 | 1.9 | 956 | theatre-district | theatre/top/nameplate |
| `theatre/corner-ground/chamfer` | theatre | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 320 | theatre-district | theatre/ground |
| `theatre/corner-upper/chamfer` | theatre | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 312 | theatre-district | theatre/upper |
| `theatre/corner-top/chamfer-cornice` | theatre | corner-chamfer | corner-top | 1x1 | 0 | 1.9 | 718 | theatre-district | theatre/top/cornice |
| `theatre/corner-top/chamfer-nameplate` | theatre | corner-chamfer | corner-top | 1x1 | 0 | 1.9 | 698 | theatre-district | theatre/top/nameplate |
| `medrev/ground/arcade` | medrev | arcade | ground | 1x0 | 1 | 5 | 244 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/ground/shop` | medrev | shopfront | ground | 1x0 | 1 | 5 | 401 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/ground/entry` | medrev | entrance | ground | 1x0 | 1 | 5 | 573 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/ground/blank` | medrev | blank | ground | 1x0 | 1 | 5 | 249 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/ground/basic` | medrev | shopfront | ground | 1x0 | 1 | 5 | 231 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/upper/archpair` | medrev | windows | upper | 1x0 | 1 | 4 | 444 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/upper/balcony` | medrev | balcony | upper | 1x0 | 1 | 4 | 451 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/upper/shutters` | medrev | shutters | upper | 1x0 | 1 | 4 | 266 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/upper/loggia` | medrev | windows | upper | 1x0 | 1 | 4 | 967 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/upper/basic` | medrev | windows | upper | 1x0 | 1 | 4 | 444 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/top/eave` | medrev | cornice | top | 1x0 | 0 | 1.2 | 126 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/eave |
| `medrev/top/mission` | medrev | cornice | top | 1x0 | 0 | 1.6 | 106 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/mission |
| `medrev/top/coping` | medrev | parapet | top | 1x0 | 0 | 1.2 | 32 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/coping |
| `medrev/corner-ground/square` | medrev | corner-square | corner-ground | 1x1 | 1 | 5 | 448 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/corner-upper/square` | medrev | corner-square | corner-upper | 1x1 | 1 | 4 | 888 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/corner-top/square-eave` | medrev | corner-square | corner-top | 1x1 | 0 | 1.2 | 246 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/eave |
| `medrev/corner-top/square-mission` | medrev | corner-square | corner-top | 1x1 | 0 | 1.6 | 208 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/mission |
| `medrev/corner-top/square-coping` | medrev | corner-square | corner-top | 1x1 | 0 | 1.2 | 56 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/coping |
| `medrev/corner-ground/chamfer` | medrev | corner-chamfer | corner-ground | 1x1 | 1 | 5 | 649 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/corner-upper/chamfer` | medrev | corner-chamfer | corner-upper | 1x1 | 1 | 4 | 649 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/corner-top/chamfer-eave` | medrev | corner-chamfer | corner-top | 1x1 | 0 | 1.2 | 198 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/eave |
| `medrev/corner-top/chamfer-mission` | medrev | corner-chamfer | corner-top | 1x1 | 0 | 1.6 | 216 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/mission |
| `medrev/corner-top/chamfer-coping` | medrev | corner-chamfer | corner-top | 1x1 | 0 | 1.2 | 72 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/coping |
| `medrev/corner-ground/round` | medrev | corner-round | corner-ground | 1x1 | 1 | 5 | 568 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/ground |
| `medrev/corner-upper/round` | medrev | corner-round | corner-upper | 1x1 | 1 | 4 | 458 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/upper |
| `medrev/corner-top/round-eave` | medrev | corner-round | corner-top | 1x1 | 0 | 1.2 | 218 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/eave |
| `medrev/corner-top/round-mission` | medrev | corner-round | corner-top | 1x1 | 0 | 1.6 | 256 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/mission |
| `medrev/corner-top/round-coping` | medrev | corner-round | corner-top | 1x1 | 0 | 1.2 | 152 | fl-civic fl-waterfront fl-resort downtown-shopfront | medrev/top/coping |
| `modern/ground/glass` | modern | shopfront | ground | 1x0 | 1 | 5 | 98 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/ground/breeze` | modern | shopfront | ground | 1x0 | 1 | 5 | 46 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/ground/entry` | modern | entrance | ground | 1x0 | 1 | 5 | 96 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/ground/jalousie` | modern | shopfront | ground | 1x0 | 1 | 5 | 98 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/ground/basic` | modern | shopfront | ground | 1x0 | 1 | 5 | 98 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/upper/fins` | modern | windows | upper | 1x0 | 1 | 4 | 128 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/upper/ribbon` | modern | windows | upper | 1x0 | 1 | 4 | 98 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/upper/screen` | modern | windows | upper | 1x0 | 1 | 4 | 46 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/upper/balcony` | modern | balcony | upper | 1x0 | 1 | 4 | 204 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/upper/basic` | modern | windows | upper | 1x0 | 1 | 4 | 88 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/top/slab` | modern | cornice | top | 1x0 | 0 | 0.9 | 50 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/slab |
| `modern/top/fascia` | modern | parapet | top | 1x0 | 0 | 1.3 | 32 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/fascia |
| `modern/corner-ground/square` | modern | corner-square | corner-ground | 1x1 | 1 | 5 | 188 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/corner-upper/square` | modern | corner-square | corner-upper | 1x1 | 1 | 4 | 168 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/corner-top/square-slab` | modern | corner-square | corner-top | 1x1 | 0 | 0.9 | 80 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/slab |
| `modern/corner-top/square-fascia` | modern | corner-square | corner-top | 1x1 | 0 | 1.3 | 52 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/fascia |
| `modern/corner-ground/round` | modern | corner-round | corner-ground | 1x1 | 1 | 5 | 316 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/ground |
| `modern/corner-upper/round` | modern | corner-round | corner-upper | 1x1 | 1 | 4 | 316 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/upper |
| `modern/corner-top/round-slab` | modern | corner-round | corner-top | 1x1 | 0 | 0.9 | 260 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/slab |
| `modern/corner-top/round-fascia` | modern | corner-round | corner-top | 1x1 | 0 | 1.3 | 172 | fl-civic fl-commercial-strip suburb-apartment fl-waterfront | modern/top/fascia |
| `strip/ground/store` | strip | shopfront | ground | 1x0 | 1 | 5 | 184 | fl-commercial-strip | strip/ground |
| `strip/ground/wide` | strip | shopfront | ground | 1x0 | 1 | 5 | 128 | fl-commercial-strip | strip/ground |
| `strip/ground/anchor` | strip | shopfront | ground | 1x0 | 1 | 5 | 202 | fl-commercial-strip | strip/ground |
| `strip/ground/vacant` | strip | shopfront | ground | 1x0 | 1 | 5 | 132 | fl-commercial-strip | strip/ground |
| `strip/ground/service` | strip | blank | ground | 1x0 | 1 | 5 | 186 | fl-commercial-strip | strip/ground |
| `strip/ground/basic` | strip | shopfront | ground | 1x0 | 1 | 5 | 184 | fl-commercial-strip | strip/ground |
| `strip/upper/office` | strip | windows | upper | 1x0 | 1 | 4 | 136 | fl-commercial-strip | strip/upper |
| `strip/upper/band` | strip | windows | upper | 1x0 | 1 | 4 | 90 | fl-commercial-strip | strip/upper |
| `strip/upper/basic` | strip | windows | upper | 1x0 | 1 | 4 | 74 | fl-commercial-strip | strip/upper |
| `strip/top/parapet` | strip | parapet | top | 1x0 | 0 | 1.2 | 32 | fl-commercial-strip | strip/top/parapet |
| `strip/top/tower` | strip | cornice | top | 1x0 | 0 | 1.2 | 56 | fl-commercial-strip | strip/top/tower |
| `strip/top/mansard` | strip | parapet | top | 1x0 | 0 | 1.9 | 34 | fl-commercial-strip | strip/top/mansard |
| `strip/corner-ground/square` | strip | corner-square | corner-ground | 1x1 | 1 | 5 | 336 | fl-commercial-strip | strip/ground |
| `strip/corner-upper/square` | strip | corner-square | corner-upper | 1x1 | 1 | 4 | 144 | fl-commercial-strip | strip/upper |
| `strip/corner-top/square-parapet` | strip | corner-square | corner-top | 1x1 | 0 | 1.2 | 52 | fl-commercial-strip | strip/top/parapet |
| `strip/corner-top/square-tower` | strip | corner-square | corner-top | 1x1 | 0 | 1.2 | 100 | fl-commercial-strip | strip/top/tower |
| `strip/corner-top/square-mansard` | strip | corner-square | corner-top | 1x1 | 0 | 1.9 | 60 | fl-commercial-strip | strip/top/mansard |
| `condo/ground/lobby` | condo | entrance | ground | 1x0 | 1 | 5 | 98 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/ground/garage` | condo | garage-door | ground | 1x0 | 1 | 5 | 44 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/ground/porte` | condo | entrance | ground | 1x0 | 1 | 5 | 188 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/ground/amenity` | condo | shopfront | ground | 1x0 | 1 | 5 | 212 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/ground/basic` | condo | shopfront | ground | 1x0 | 1 | 5 | 80 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/upper/balcony` | condo | balcony | upper | 1x0 | 1 | 4 | 104 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/upper/curve` | condo | windows | upper | 1x0 | 1 | 4 | 242 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/upper/lanai` | condo | balcony | upper | 1x0 | 1 | 4 | 420 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/upper/shutters` | condo | shutters | upper | 1x0 | 1 | 4 | 186 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/upper/basic` | condo | windows | upper | 1x0 | 1 | 4 | 104 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/top/wave` | condo | cornice | top | 1x0 | 0 | 1.6 | 90 | fl-resort fl-waterfront suburb-apartment | condo/top/wave |
| `condo/top/flat` | condo | parapet | top | 1x0 | 0 | 1.6 | 32 | fl-resort fl-waterfront suburb-apartment | condo/top/flat |
| `condo/corner-ground/square` | condo | corner-square | corner-ground | 1x1 | 1 | 5 | 156 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/corner-upper/square` | condo | corner-square | corner-upper | 1x1 | 1 | 4 | 208 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/corner-top/square-wave` | condo | corner-square | corner-top | 1x1 | 0 | 1.6 | 176 | fl-resort fl-waterfront suburb-apartment | condo/top/wave |
| `condo/corner-top/square-flat` | condo | corner-square | corner-top | 1x1 | 0 | 1.6 | 52 | fl-resort fl-waterfront suburb-apartment | condo/top/flat |
| `condo/corner-ground/round` | condo | corner-round | corner-ground | 1x1 | 1 | 5 | 300 | fl-resort fl-waterfront suburb-apartment | condo/ground |
| `condo/corner-upper/round` | condo | corner-round | corner-upper | 1x1 | 1 | 4 | 336 | fl-resort fl-waterfront suburb-apartment | condo/upper |
| `condo/corner-top/round-wave` | condo | corner-round | corner-top | 1x1 | 0 | 1.6 | 224 | fl-resort fl-waterfront suburb-apartment | condo/top/wave |
| `condo/corner-top/round-flat` | condo | corner-round | corner-top | 1x1 | 0 | 1.6 | 172 | fl-resort fl-waterfront suburb-apartment | condo/top/flat |
| `civic/ground/tall` | civic | shopfront | ground | 1x0 | 1 | 5 | 370 | fl-civic | civic/ground |
| `civic/ground/entry` | civic | entrance | ground | 1x0 | 1 | 5 | 272 | fl-civic | civic/ground |
| `civic/ground/plaque` | civic | blank | ground | 1x0 | 1 | 5 | 66 | fl-civic | civic/ground |
| `civic/ground/rustic` | civic | blank | ground | 1x0 | 1 | 5 | 472 | fl-civic | civic/ground |
| `civic/ground/basic` | civic | shopfront | ground | 1x0 | 1 | 5 | 208 | fl-civic | civic/ground |
| `civic/upper/tall` | civic | windows | upper | 1x0 | 1 | 4 | 232 | fl-civic | civic/upper |
| `civic/upper/pair` | civic | windows | upper | 1x0 | 1 | 4 | 216 | fl-civic | civic/upper |
| `civic/upper/clerestory` | civic | windows | upper | 1x0 | 1 | 4 | 238 | fl-civic | civic/upper |
| `civic/upper/basic` | civic | windows | upper | 1x0 | 1 | 4 | 134 | fl-civic | civic/upper |
| `civic/top/attic` | civic | cornice | top | 1x0 | 0 | 2.2 | 484 | fl-civic | civic/top/attic |
| `civic/top/balustrade` | civic | parapet | top | 1x0 | 0 | 2.2 | 1086 | fl-civic | civic/top/balustrade |
| `civic/corner-ground/square` | civic | corner-square | corner-ground | 1x1 | 1 | 5 | 576 | fl-civic | civic/ground |
| `civic/corner-upper/square` | civic | corner-square | corner-upper | 1x1 | 1 | 4 | 372 | fl-civic | civic/upper |
| `civic/corner-top/square-attic` | civic | corner-square | corner-top | 1x1 | 0 | 2.2 | 1016 | fl-civic | civic/top/attic |
| `civic/corner-top/square-balustrade` | civic | corner-square | corner-top | 1x1 | 0 | 2.2 | 2222 | fl-civic | civic/top/balustrade |
| `industrial/ground/rollup` | industrial | garage-door | ground | 1x0 | 1 | 5 | 126 | industrial | industrial/ground |
| `industrial/ground/dock` | industrial | garage-door | ground | 1x0 | 1 | 5 | 84 | industrial | industrial/ground |
| `industrial/ground/office` | industrial | shopfront | ground | 1x0 | 1 | 5 | 262 | industrial | industrial/ground |
| `industrial/ground/blank` | industrial | blank | ground | 1x0 | 1 | 5 | 44 | industrial | industrial/ground |
| `industrial/ground/basic` | industrial | shopfront | ground | 1x0 | 1 | 5 | 296 | industrial | industrial/ground |
| `industrial/upper/sash` | industrial | windows | upper | 1x0 | 1 | 4 | 286 | industrial | industrial/upper |
| `industrial/upper/wide` | industrial | windows | upper | 1x0 | 1 | 4 | 214 | industrial | industrial/upper |
| `industrial/upper/blank` | industrial | windows | upper | 1x0 | 1 | 4 | 38 | industrial | industrial/upper |
| `industrial/upper/clerestory` | industrial | windows | upper | 1x0 | 1 | 4 | 130 | industrial | industrial/upper |
| `industrial/upper/basic` | industrial | windows | upper | 1x0 | 1 | 4 | 286 | industrial | industrial/upper |
| `industrial/top/parapet` | industrial | parapet | top | 1x0 | 0 | 1.5 | 84 | industrial | industrial/top/parapet |
| `industrial/top/eave` | industrial | cornice | top | 1x0 | 0 | 0.8 | 34 | industrial | industrial/top/eave |
| `industrial/corner-ground/square` | industrial | corner-square | corner-ground | 1x1 | 1 | 5 | 588 | industrial | industrial/ground |
| `industrial/corner-upper/square` | industrial | corner-square | corner-upper | 1x1 | 1 | 4 | 572 | industrial | industrial/upper |
| `industrial/corner-top/square-parapet` | industrial | corner-square | corner-top | 1x1 | 0 | 1.5 | 150 | industrial | industrial/top/parapet |
| `industrial/corner-top/square-eave` | industrial | corner-square | corner-top | 1x1 | 0 | 0.8 | 60 | industrial | industrial/top/eave |
| `house/ranch` | whole | whole | whole | 3x2 | 1 | 5.4 | 1692 | suburb-house |  |
| `house/ranch-tile` | whole | whole | whole | 3x2 | 1 | 5.8 | 1227 | suburb-house |  |
| `house/bungalow` | whole | whole | whole | 2x2 | 1 | 6.6 | 1442 | suburb-house |  |
| `house/cracker` | whole | whole | whole | 2x2 | 1 | 7.6 | 3250 | suburb-house |  |
| `house/midcentury` | whole | whole | whole | 3x2 | 1 | 3.8 | 630 | suburb-house |  |
| `house/mediterranean` | whole | whole | whole | 3x2 | 2 | 8.8 | 4321 | suburb-house |  |
| `house/colonial` | whole | whole | whole | 3x2 | 2 | 9.2 | 5105 | suburb-house |  |
| `house/duplex` | whole | whole | whole | 3x2 | 1 | 5 | 1732 | suburb-house suburb-apartment |  |
| `apartment/townhouses` | whole | whole | whole | 4x2 | 2 | 9.5 | 2210 | suburb-apartment |  |
| `apartment/garden` | whole | whole | whole | 5x2 | 2 | 9.2 | 6398 | suburb-apartment |  |
| `commercial/motel` | whole | whole | whole | 5x2 | 2 | 8 | 3306 | fl-commercial-strip fl-waterfront |  |
| `commercial/gas-station` | whole | whole | whole | 4x3 | 1 | 5.6 | 404 | fl-commercial-strip |  |
| `commercial/outparcel` | whole | whole | whole | 3x3 | 1 | 5.6 | 230 | fl-commercial-strip |  |
| `industrial/shed` | industrial | whole | whole | 5x4 | 1 | 9 | 444 | industrial |  |
| `industrial/sawtooth` | industrial | whole | whole | 5x4 | 1 | 10.5 | 5310 | industrial |  |
| `industrial/tanks` | industrial | whole | whole | 2x2 | 1 | 11 | 914 | industrial fl-waterfront |  |
| `civic/portico` | civic | whole | whole | 3x1 | 2 | 12.5 | 1229 | fl-civic |  |
| `roof/water-tower` | roof | roof | roof | 0x0 | 0 | 9 | 652 | all |  |
| `roof/water-tank-house` | roof | roof | roof | 0x0 | 0 | 6 | 1378 | all |  |
| `roof/stair-bulkhead` | roof | roof | roof | 0x0 | 0 | 3 | 32 | all |  |
| `roof/elevator-house` | roof | roof | roof | 0x0 | 0 | 4.5 | 82 | all |  |
| `roof/hvac-small` | roof | roof | roof | 0x0 | 0 | 1.6 | 132 | all |  |
| `roof/hvac-big` | roof | roof | roof | 0x0 | 0 | 2.8 | 248 | all |  |
| `roof/cooling-tower` | roof | roof | roof | 0x0 | 0 | 5 | 362 | all |  |
| `roof/antenna` | roof | roof | roof | 0x0 | 0 | 14 | 288 | all |  |
| `roof/helipad` | roof | roof | roof | 0x0 | 0 | 1.2 | 104 | all |  |
| `roof/chimney` | roof | roof | roof | 0x0 | 0 | 2.2 | 128 | all |  |
| `roof/skylight` | roof | roof | roof | 0x0 | 0 | 1 | 16 | all |  |
| `roof/solar` | roof | roof | roof | 0x0 | 0 | 1.2 | 96 | all |  |
| `roof/pool-deck` | roof | roof | roof | 0x0 | 0 | 3.2 | 576 | all |  |
| `roof/flagpole` | roof | roof | roof | 0x0 | 0 | 9 | 44 | all |  |
| `roof/cupola` | roof | roof | roof | 0x0 | 0 | 6 | 798 | all |  |
| `roof/vent-stack` | roof | roof | roof | 0x0 | 0 | 6 | 90 | all |  |
| `roof/billboard` | roof | roof | roof | 0x0 | 0 | 9 | 246 | all |  |
| `roof/hatch` | roof | roof | roof | 0x0 | 0 | 1 | 44 | all |  |
| `roof/vents` | roof | roof | roof | 0x0 | 0 | 1 | 160 | all |  |
| `roof/duct` | roof | roof | roof | 0x0 | 0 | 1 | 122 | all |  |
| `roof/drains` | roof | roof | roof | 0x0 | 0 | 0.2 | 128 | all |  |
| `crown/prewar-penthouse` | prewar | crown | crown | 4x4 | 0 | 9 | 6580 | downtown-tower downtown-midrise |  |
| `crown/deco-spire` | deco | crown | crown | 4x4 | 0 | 40 | 13376 | downtown-tower |  |
| `crown/deco-ziggurat` | deco | crown | crown | 4x4 | 0 | 18 | 4220 | downtown-tower theatre-district |  |
| `crown/glass-slope` | glass | crown | crown | 4x4 | 0 | 16 | 84 | downtown-tower |  |
| `crown/glass-mast` | glass | crown | crown | 4x4 | 0 | 40 | 338 | downtown-tower |  |
| `crown/tile-hip` | medrev | crown | crown | 4x4 | 0 | 6 | 6 | fl-civic fl-waterfront fl-resort downtown-shopfront |  |
| `crown/campanile` | medrev | crown | crown | 4x4 | 0 | 16 | 1388 | fl-civic fl-resort fl-waterfront |  |
| `crown/condo-crown` | condo | crown | crown | 4x4 | 0 | 9 | 428 | fl-resort fl-waterfront |  |
| `sign/awning-red` | sign | awning | sign | 1x0 | 0 | 1.6 | 55 | all |  |
| `sign/canopy-red` | sign | awning | sign | 1x0 | 0 | 1 | 28 | downtown-tower downtown-midrise theatre-district fl-resort |  |
| `sign/awning-green` | sign | awning | sign | 1x0 | 0 | 1.6 | 55 | all |  |
| `sign/canopy-green` | sign | awning | sign | 1x0 | 0 | 1 | 28 | downtown-tower downtown-midrise theatre-district fl-resort |  |
| `sign/awning-blue` | sign | awning | sign | 1x0 | 0 | 1.6 | 55 | all |  |
| `sign/canopy-blue` | sign | awning | sign | 1x0 | 0 | 1 | 28 | downtown-tower downtown-midrise theatre-district fl-resort |  |
| `sign/band-deli` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-pizza` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-bar` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-hotel` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-drugs` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-cafe` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-liquors` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-diner` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-books` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-bank` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-market` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-laundromat` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-hardware` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-florist` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-salon` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-tailor` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-pharmacy` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-surf-shop` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-bait-tackle` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-tacos` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-motel` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-gas` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-cinema` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-parking` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-open` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-theatre` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-lyric` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-royale` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-empire` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-grand` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-bijou` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/band-seafood` | sign | sign-band | sign | 1x0 | 0 | 0.55 | 12 | all |  |
| `sign/blade` | sign | blade-sign | sign | 1x0 | 0 | 9 | 64 | theatre-district downtown-shopfront |  |
| `sign/marquee` | sign | marquee | sign | 2x0 | 0 | 2.2 | 106 | theatre-district |  |
| `sign/neon` | sign | neon | sign | 1x0 | 0 | 1.4 | 32 | theatre-district downtown-shopfront fl-commercial-strip fl-waterfront |  |
| `sign/pole` | sign | pole-sign | sign | 1x0 | 0 | 8 | 32 | fl-commercial-strip |  |
| `fill/party-wall` | fill | party-wall | fill | 1x0 | 1 | 4 | 20 | all |  |
| `fill/flat-roof` | fill | roof-surface | fill | 1x1 | 0 | 0 | 2 | all |  |
