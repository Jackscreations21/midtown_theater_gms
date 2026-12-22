# The city's signs and shopfront dressing

Status: **a kit and a preview page; `midtown.html` does not load it yet.** Jack (2026-12-22): "i want to make this into a full city".
This is the part that keeps the streets from being rows of blank fronts: the invented businesses, their names and signs,
billboards, neon and awnings, and the rooms behind the shop glass.

| file | what |
|---|---|
| `assets/city/signs.js` | the kit (ES module, three.js 0.160): the business generator, the dressing, the materials and shaders, the registry, the checks |
| `assets/city/signs/kinds.js` | the data: 130 kinds of business, the name words, colour schemes, lettering styles, opening-hours profiles, 36 adverts |
| `assets/city/signs/paint.js` | the canvas painters (every sign face, awning, neon, poster, advert), the emblems, text fitting, the shop interiors |
| `assets/city/signs/geo.js` | the batch (merging) and the shapes (awning cloth, blade outlines, tubes, lathes) |
| `assets/city/signs/banned.json` | names and words no business may carry (real brands, real theatres, real local businesses, rude words) |
| `assets/city/signs/fonts/`, `textures/` | 13 open-licence fonts; three CC0 textures for the preview's stand-in fronts (`assets/city/CREDITS.md`, "Signs") |
| `city-signs.html` | the preview: `http://localhost:8080/city-signs.html` (`#view=square&t=21.5` opens a view at a time) |

## Using it

```js
import { createSignKit } from './assets/city/signs.js';
const kit = await createSignKit({ renderer, map });          // map: assets/city/city-map.json (optional: street names, places)
const chunk = kit.dressLots([lotA, lotB, …], seed, { hour: 20.5, day: 5 });
scene.add(chunk.object);                                       // a THREE.LOD: near / mid / far
// each frame
kit.update(dt);                                                // neon flicker, chasing bulbs, LED boards, the ticker (from dt, no setTimeout)
kit.setTime({ hour, day });                                    // when the clock moves: night, open/closed (cheap: one small texture)
kit.setEnvIntensity(k);                                        // the page's environment map on the kit's materials (r160 has no scene-wide one)
chunk.dispose();                                               // geometry, the chunk's atlas pages, its registry entries
kit.registry.list / .near(x, z, r) / .open(time) / .isOpen(entry, time) / .toJSON()
```

`dressLot(lot, seed, time)` is `dressLots([lot], …)`. `dressFurniture([{ type: 'shelter' | 'column', x, z, yaw, id }], seed)` makes bus
shelters with poster lightboxes and poster columns. `makeBusiness(seed, zone, lot, ctx)` is the generator on its own.
Everything is deterministic: the same lots, seed and order give the same businesses, names and geometry (checked).

### The lot spec

```js
{ id, zone, district: { id, name }, street, number,            // street/number: the address (else the nearest street on the map)
  x, y = 0, z, yaw,                                            // the front's left end on the ground; yaw: its outward normal (0 faces +z)
  bays, storeys, depth = 20, roof,                             // roof: the roof's height (default 5 + 4 × (storeys − 1))
  units: [bays, …],                                            // tenants along the front (default: 1–2 bays each, by zone)
  side,                                                        // 0/1: which side of its street (for "no two neighbours alike")
  frames = true,                                               // false if the building segment draws its own shopfront frames
  kind, kinds,                                                 // force the first unit's kind / limit the kinds
  theatre: { name, rows: [3 lines], vertical: 'WORD' },        // a playhouse: marquee, vertical sign, poster cases
  gas: true, roadside: { x, z, yaw },                          // a filling station / a roadside sign (motels, diners, dealers, gas)
  mall: { name, pylon: { x, z, yaw } },                        // a strip mall's units and its pylon
  rooftop: 'billboard' | 'sign' | false,                       // default: by zone, seeded
  wall: { side: 'left' | 'right', kind: 'ghost' | 'billboard' },  // a blank side wall
  boards: 'square',                                            // a theatre square's front: LED screen, news ticker, wall board
  force: { fascia, awning, blade, neon, window, decals, abroad, menu, pole, plaque } }   // the catalogue's overrides
```

## Joining the building segments (the anchor conventions)

A front's frame: **x** along the front, to the right as you face the building from the street; **y** up from the pavement;
**z** out of the wall (the face is z 0). Bays 6 m, the ground storey 5 m, upper storeys 4 m (the map's `buildingGrid`).
`ANCHORS` in `signs.js` holds the numbers; the segments should leave these places free (or set `frames: false` and draw
their own shopfront frames):

| anchor | where | notes |
|---|---|---|
| fascia (sign band) | y 3.6–4.5, inset 0.15 from each unit end, 6 cm proud | painted, enamel, gilt-on-glass, lit box, band, or channel letters on a raceway; a small moulded cornice above |
| shop glass | y 0.55–3.3, opening x0+0.1 … x1−0.1, y 0 … 3.45 | the interiors are drawn on a plane **12 cm behind** the face; the segment's opening must be at least that deep |
| door | 1.1 m wide, 2.45 m high, 0.35 m in from one end (centred on units ≥ 9 m) | glass with a room behind it, transom above, push bar, hours card, CLOSED card |
| transom bar | y 2.55 | |
| awning | hung at y 3.5, 1.1–1.6 m out, drop 0.5–0.85, valance 0.3, clears ≥ 2.3 m | under the band |
| blade | y 4.75–6.45 at the door end, 0.4 from the unit end, arm 0.28 | second storey; downtown zones only |
| upper windows | per bay: x 0.9–2.5 and 3.5–5.1, sill 0.9, head 3.1 over each storey floor, glass at z −0.1 | gilt office lettering goes on them |
| marquee | soffit 3.75, 1.9 m tall, 3.4 m out | theatre-district marquee positions |
| vertical sign | from 5.6 m up to the roof (≤ 16 m tall), 0.6 from the unit end, 1.4 out | hotels (3+ storeys), theatres |
| roof | 1.2 m back from the front, on `lot.roof` | billboards on steel, sign frames |
| side wall | `wall.side`, along the depth | ghost signs (a transparent paint layer with the mortar knocked out, so it sits on any brick) or a wall billboard |

The segments' branch is not merged; nothing here depends on it.

## The businesses

**130 kinds** (food, drink, retail, services, offices, medical, leisure, lodging, the car and the road, industry, the theatre
district's own). Each kind carries: the zones it belongs in with weights (the map's zone types), the nouns that follow a name,
a word theme (urban, coastal, stage, country, trade), naming-pattern weights, gentle puns of its own (invented), lettering
styles, colour-scheme families, an interior type, an emblem, window-decal lines, an hours profile and sign preferences.

**Zones.** `suburb-house`, `park` and `water` get nothing. The theatre district is restaurants, bars, piano bars, ticket booths,
souvenir and costume shops, theatre bookshops, hotels and small playhouses (87 % of a 2,000 sample); downtown has delis,
banks, tailors, newsstands; the commercial strips have dealers, filling stations, motels, strip-mall trades; the beaches and the
waterfront are surf, bait, seafood, tiki, rentals. No two neighbours are alike (a street remembers the last kind on each side),
and no name repeats inside a district.

**Names** come from several patterns: a family name (*Moretti's Deli*, *Kessler & Sons Hardware*, *Orsini & Lattimore* for a law
office), a first name (*Rosa's Diner*), a place from the map (district names, the street, *Palm Court*, *Seabreeze*), an
adjective and a thing (*The Salty Pelican*, *Velvet Curtain Lounge*), the street (*Marquee Ave. Saloon*), or one of the kind's
gentle puns (*Knead to Know Bakery*, *Reel Deal Bait & Tackle*). Names are invented: surnames alone or first names alone, never a
famous person; every name is checked against `banned.json` (brands and chains, real Broadway and local theatres, real Sarasota
and Bradenton businesses, rude words) and regenerated if it hits.

**Hours** are profiles (shop, office, bank, food, dinner, late, breakfast, bakery, deli, coffee, bar, club, diner, grocery,
pharmacy, beach, dawn, dealer, gas, laundry, salon, industry, box office, gym, theatre, storage, all day) with variants, shown
12-hour only (*Mon–Fri 7:30 am – 5 pm; Sat–Sun Closed*, *Open 24 hours*, *midnight*). Open and closed drive the signs: OPEN neon,
the CLOSED card, lit windows, roll-down shutters on closed downtown shops at night.

### The registry (destinations for "people go to places and do things")

`kit.registry.list[i]` → `{ id, index, name, kind, label, cat, zone, district, districtId, street, number, address, floor, door: [x, y, z],
facing, lot, hours: [7 × [open, close] | null] (0 Sunday; close may pass 24), hoursText, hoursLines }`. `door` is a point on the pavement
0.6 m in front of the unit's middle; upper-floor offices have `floor: 2`. `registry.toJSON()` drops the internal object.

## The signs (32 types)

Fascias (painted with moulding and gooseneck lamps, enamel, gilt on black glass, lit box, plain band, channel letters with
returns on a raceway) · awnings (shed, scalloped, dome, box; striped or plain; the slope sags between ribs; lettering on the
slope or the valance) · projecting blades (rect, round, oval, arch, shield, flag; letters stacked, a name running up, or a word and
an emblem; a scrolled iron bracket) · window neon (script or inline tubes and an emblem, with a halo; some flicker) · gilt or white
window lettering on an arc · OPEN neon and the CLOSED card · the hours card · window decals · chalk A-boards · menu stands ·
brass plaques · barber poles · pennant strings · upper-floor office lettering · vertical signs with chasing bulbs · theatre
marquees (changeable letters set by hand, a name band, a lit soffit with a bulb grid, chasing bulb rows, poster cases) ·
filling-station canopies and price signs · rooftop billboards on steel with a catwalk and floodlights · wall billboards ·
ghost signs on brick · rooftop sign frames (lattice, lit letters) · LED screens that change between two adverts · a news
ticker that scrolls · illuminated wall boards · strip-mall pylons listing the tenants · roadside signs in mid-century shapes
(boomerang, arrow, starburst, circle, shield) with VACANCY or OPEN 24 HRS neon · bus shelters with poster lightboxes and route
signs · poster columns.

**Adverts: 36** (`ADVERTS` in `kinds.js`), composed in code in four layouts (show, product, travel, split) with a picture
drawn from the emblems: Jack's four productions by title, eight invented shows, invented drinks, an airline, a bank, a radio
station, the aquarium, the ballpark, the fair, a cruise line, the library, the bus… Each comes as a billboard, a poster and
(twelve of them) a screen.

**Interiors: 16 types** (counter, diner, grocery, bakery, café, dining room, bar, books, clothes rails, salon, pharmacy, office,
laundromat, display cases, hardware, florist; the rest alias onto them). One window quad per pane: the shader works out a room
behind it (back wall, sides, floor, ceiling, a furniture card at a seeded depth) from the view direction, lights it warm when the
shop is open at night and dark when it is shut, draws a part-drawn blind on some, a roll-down shutter on closed downtown
shops at night, and reflects the sky on the glass.

## Day and night

`setTime({ hour, day })`: night eases in 5:25–6:40 pm and out 6:10–7:20 am (a winter evening; pass `night` to override).
Shader glow modes per vertex (`GLOW` in `geo.js`): lit at night; lit at night while open; neon (on while open, faint by day,
some flicker by frame `dt`); OPEN sign; CLOSED card (shown only when closed); chasing bulbs; LED screen; lamps; ticker. A small
texture holds each business's open/flicker state, so the clock changes nothing else. Halos (additive quads with blurred
copies of the tubes) give the glow without bloom; they are faint by day.

## The legibility rule

The name (and every main word) of a sign has a **capital at least 19.2 cm tall: 12 px on a 1080-px-high screen from 15 m** with a
60° vertical field of view. Secondary words (awning valances, window lettering) at least 7.7 cm (12 px from 6 m); small print (door
hours, decals, A-boards, menus, plaques) at least 2.6 cm (12 px from 2 m). On the atlas a main capital is at least 9 px, the rest
6 px. Every name is fitted to its board: one line, else two, else the short name; the fit is measured (`measureText` bounds),
so nothing overflows or clips, and every fit is logged and checked.

## Costs (measured in the preview)

- **Draw calls:** ≤ 9 per chunk at full detail (worst of the ten sample streets): a chunk's sign pages, their halo pages, the
  shared pages (adverts, OPEN), the props, the windows; a chunk is ~5 lots.
- **Triangles:** about 1,560 per business at full detail over the ten sample streets (budget 3,500); three levels: near < 70 m
  (everything), mid < 220 m (no interiors or small print; flat lit glass), far (signs baked to flat colour; boards kept).
- **Atlas memory:** chunk pages are 1024 wide, cropped to what they use, owned by the chunk and freed with it: 437 KB per business
  with mipmaps over the ten sample streets (budget 464 KB); showcase views with many big signs run 700 KB+. Shared once:
  41.7 MB (adverts and small pieces 2048², the interiors 1536², the door-hours cards).
- **Build time:** about 7–15 ms a business on this laptop (canvas text dominates): a street of 20 is ~0.2 s, the wall of 200
  ~1.5 s. A streaming engine should build chunks over several frames.
- **Frame time:** headless Chrome on the RTX 5060 laptop: ~155 fps in the wall of 200, the square at night and a theatre-district
  street (counted `requestAnimationFrame` frames over 3 s; headless runs uncapped-ish, so treat as relative).

## Checks (`window.CITY_SIGNS.check()` in the preview)

No duplicate names within a district over 2,000 businesses · every name, tagline, decal and advert passes the banned list ·
no name overflows or clips its sign (2,000 × 4 boards) · every name meets the legibility rule on those boards · the drawn
text of every view built so far meets the rule, by class · the advert titles meet it on their boards · zone mix (kinds in
their zones; nothing in houses, parks, water; the theatre district ≥ 75 % its own trades; the strips have dealers, filling
stations, motels; the beaches are coastal) · no two neighbours alike · hours 12-hour · deterministic generation and
dressing · budgets over the ten sample streets (atlas, triangles, draw calls) and the shared atlases · three levels each
lighter · the registry complete with addresses and 12-hour hours · frame time measured · console clean.

## Weak points

- **Not in the game.** No streets, no segments: the preview's brick and plaster boxes are stand-ins. The joins are documented, not tried.
- **Build cost:** canvas drawing is ~10 ms a business; fine for a street, but a streaming city must spread it over frames or
  cache pages (the door-hours cards are already shared).
- **Memory:** ~0.44 MB per business; a street-load of 150 businesses is ~65 MB of sign pages plus 42 MB shared.
- **Neon is painted, not traced:** letters and emblems are the font's (or the emblem's) strokes drawn as a coloured tube with a
  hot core, plus a blurred halo; there is no tube geometry. Close up it reads as a printed neon, not bent glass.
- **Signs don't light their surroundings:** only additive pools and halos; the walls round a lit marquee stay dark unless the
  game's lighting adds something.
- **Vertical blades are edge-on from the front** (as they are in life); from straight across the street you see only the bulbs.
- **Window lettering, decals and small print sparkle a little far off** without MSAA (alpha-to-coverage is used when the renderer has it).
- **Names:** generated names are checked against a list, not against the world; an invented name may still match some real small
  business somewhere. Some combinations read oddly (*Grand Ladder Laundromat*); the word lists can be tuned.
- **The interiors are flat paintings** (16 types at 192 px a tile); fine through glass at walking distance, plain up close.
- **Frame-time figures are headless**; the Claude app's Browser pane runs ~6× slow when hidden (TRAPS).
