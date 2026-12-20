# The Understudy: scenery (`assets/understudy/scenery.js`)

This is the set and the house's dressing for *The Understudy* on the Van Wezel's stage. It is one classic script: no
imports, no bundler, and three.js is passed in. `understudy-preview.html` shows it on the real hall
(`assets/van-wezel-hall.glb`, placed where `midtown.html` places it). The design data comes from
`docs/superpowers/specs/2026-12-19-the-understudy-design.md`, `assets/understudy-set.json` and
`assets/understudy-house-dressing.json`. The house plan in the dressing file is replaced where it is wrong: see
"The house" below.

## Wiring (midtown.html)

```html
<script src="assets/understudy/scenery.js"></script>
```

```js
const und = window.UNDERSTUDY_SCENERY.build(THREE, {
  gltfLoader: new GLTFLoader(),  // optional: two props become CC0 models when they load
  renderer,                      // optional: builds a small PMREM environment so metal and gloss read
  realLights: 0,                 // optional: how many real Spot/PointLights the practicals may add (the preview uses 10)
  shadows: false,                // optional: real shadow maps (off by default; soft contact-shadow blobs stand in)
  // also optional: base 'assets/understudy/', textures true, beams true, freeze true, house { floorY(x, z) }
});
und.group.position.set(77.0, 2.557, 0);  // no rotation and no scale
scene.add(und.group);
// every frame: und.tick(dt)
```

`build()` returns a complete, hand-built set at once. Image textures and the two GLB props arrive later, and
`und.ready` (a Promise) resolves when they have all landed. A missing file is not an error: it adds a line to
`und.warnings`.

## The frame

The api-local frame has its origin at the middle of the proscenium line, on the deck. The axes are:

- +x is stage right, which is house left and the world's +x.
- +z is upstage; the house is at −z.
- +y is up. Units are metres.

The stage is authored in the set file's own frame. That frame is one child group at (0, 0, 5.71), turned 180° about
y, so the numbers in `understudy-set.json` go in unchanged: x is stage left +, z is toward the house +. The house is
authored in api-local coordinates, which are world − (77, 2.557, 0).

## API

These names are what the game is wired against: keep them.

| Member | What it does |
|---|---|
| `group` | The root group. It holds the stage and the house. |
| `setState(s)` | One of `'preshow'`, `'act1'`, `'trussFall'`, `'intermission'`, `'act2'`, `'bows'`, `'bare'`. |
| `intermissionProgress` | 0..1: one 900 s timeline for every mover, on stage and in the house. It applies while the state is `intermission`. |
| `tick(dt)` | Advances the truss fall and its sparks, the dock snow, the LED walls, the movers' sweep, the goal light, the disco ball and the snowflakes. |
| `trussFall()` | The same as `setState('trussFall')`: the fall plays out over 1.2 s of ticks. `setTrussFall(u)` poses the fall directly, and `setTrussTrim(y)` sets the trim height (events.truss: 7.4 → 3.4). |
| `platform(name, top)`, `platformTop(name)` | `name` is `'plat-sr'`, `'plat-c'` or `'plat-sl'`; `top` is metres over the deck (events.platforms). The names follow the act: each name answers to whichever physical platform stands at that act's place. |
| `setDock(u)`, `dock` | The roll-up door: 0 shut, 1 open. Snow blows in while it is open. |
| `setPlow(u)` | The plow outside the dock: 1 parked, 0 driven away. |
| `setWagon(id, u)` | `id` is `'wagon-crawl'`, `'wagon-locker'` or `'wagon-truck'`; `u` is 0 stored, 1 playing. `setState` puts the wagons back in their stores. |
| `setTruckDoor(u)` | Truck six's roll door. |
| `setClock(t)`, `setPeriod(t)`, `setScore(h, a)` | The scoreboard. Act Two sets PERIOD 2 and 20:00. |
| `setLectern(u)` | The lectern, from the stage-left wing (0) to its place down left (1). |
| `setXmasTruss(u)` | The encore's lights wound round the fallen truss, paid out from 0 to 1. |
| `lights[]`, `light(id)`, `setChannel(ch, level, colour)` | Lamp entries: `{ id, kind, channel, mesh, colour, level, set(colour, level), position() }`. |
| `movers[]` | `{ id, piece, who, how, window: [t0, t1], show, path }`: 140 timeline tracks, with crew ids from the design files. |
| `pieces` | Every piece by id: `{ group, a1, a2, zone, track }`. |
| `autoMovers`, `autoHouseLights`, `beams`, `freezing` | All true by default. Set `autoMovers` false if the lighting engine drives the heads, and `autoHouseLights` false if it owns channels 131/132 and the house movers during the interval. |
| `stats()` | Triangles, meshes drawn, texture count, and an estimate of GPU texture MB. |
| `check(o)` | Runs the checks described below and returns `{ ok, errors, warnings, stats, draws, timeline, channels }`. |
| `dispose()` | Removes the group and frees every geometry, material and texture the script made. |

## Practical lamps (channels 101–141 of `assets/understudy-lighting.json`)

| Channel | Lamp ids |
|---|---|
| 103 | `dock-headlight-1`, `dock-headlight-2` |
| 104 | `truss-a-lamps`, `truss-b-lamps` (30 PAR lenses and their glows) |
| 105 | `scoreboard-face` (the LED face dims with the level) |
| 106 | `locker-tube` |
| 107 | `locker-mirror` |
| 108 | `fx-button-green` |
| 109 | `fx-button-red` |
| 110 | `truck-light` |
| 112 | `xmas-amps` |
| 113 | `xmas-truss` |
| 114 | `goal-light` (a turning red beam) |
| 115 | `disco-ball` |
| 116 | `hd-headlights-1..4` |
| 117 | `zam-light-1`, `zam-light-2` |
| 118 | `crawl-ceiling` (bars of light through the planks) |
| 121–128 | `hd-mover-121..128` (the house trusses' heads) |
| 131 → 132 | `hd-work-1..6`, `hd-back-1/2`, `hd-festoon-L/R`, `hd-hanging-lamps`. At 12:30 of the interval their `channel` changes from 131 to 132 and their colour changes to the concert's. |
| 133 | `hd-xmas-pit` |
| 134 | `hd-rack-1`, `hd-rack-2` (the merch signs) |

There is no lamp for channels 101, 119 or 141: those are props in the blocking file.

These lamps have no channel, and are driven by `light(id).set()`:

- `zam-beacon`, `scaffold-lamp-1..3`, `a1-worklight`, `sm-desk-lamp`, `dock-bulkhead`
- `led-sr`, `led-sl`, `led-header`
- `a2-truss-front-pars`, `a2-truss-mid-pars`, `a2-truss-*-mover-1..4`
- `plat-a1-*-edge`, `hd-foh-lamp`, `hd-snowflakes`

## The interval (Jack's rule: nothing pops)

Every piece that exists in only one act travels in or out: it is rolled, carried, flown, unrolled, folded or laid. The
only thing that changes without moving is colour, when a lamp warms up.

On stage:

| Time | What happens |
|---|---|
| 0:30–2:40 | The cases, mats, cables, clutter and pallet go to the wings; the carpet is rolled up and carried off. Road-case 6 comes on. The dock wall flies out. |
| 1:20–3:00 | The banner and the ten amps fly out. |
| 3:00–4:24 | The concert deck flies out in three sections. |
| 3:05–5:00 | The platforms lower and roll 2.9 m downstage. |
| 4:30–8:10 | The scaffold is struck tube by tube and carried to a pile in the stage-right wing. |
| 5:10 | The amps are turned round while they are flown out. |
| 7:00–9:00 | The amps fly in on the ice. |
| 7:14 | Black vinyl is rolled out under the band. |
| 7:30–9:30 | The drum kit and keys roll on. The LED towers, the LED header, the trusses and the disco ball fly in, and the banner flies in the right way round. |
| 9:00–11:30 | Posts and tape, the cone, the mic stand, the goal light and the gong come on. The Christmas strings are paid out and the floor cables run. Then the pyro pots, guitars, wedges and strings section, and the platform skirts are fixed on. |

In the house, over the same 15 minutes:

- The pit's cases become a line of subs under the lip, and the prop table's sign is turned round.
- The mixer, the FOH desk and the confetti cannons come out of the pit door. The FOH desk is carried up the
  house-left side aisle to the first cross aisle.
- The racks become merch stands, the ladder is folded, and the hanging lamps are hauled up.
- The trusses and line arrays come down, banners unroll on all 24 wall bays and over the arch, and the snowflakes fly
  in.
- At 12:30 the work lights turn to colour.

## `check()`

`check()` steps the whole timeline every 0.5 s. It fails if:

- a piece's visibility changes while it is in sight;
- anything moves faster than 1.4 m/s;
- in the house, anything stands on a seat or in a side aisle, leaves a cross aisle narrower than 1.1 m, or stands in
  the pit more than 0.45 m over the deck;
- the budgets are broken: more than 400k triangles, more than 80 MB of textures, or more than 500 draws in an act.

It also checks the ids, the practical channels, and that every one-act piece has a track. The last run was `ok`:

- 1801 steps, 140 tracks, 0 pops, 0 jumps
- about 361k triangles and 78 MB of textures
- draws: about 440 in Act One, 495 in Act Two, and about 1140 during the interval (see Performance)

## The house

The house was measured off the GLB. It is a fan of 31 stepped rows about (0, 13.41), with radial side walls at
32.1°, three cross aisles, and side aisles only 1.3–1.4 m wide. The dressing file put its "rear zone" on the seats, so
the dressing lives in four places instead:

- **The pit** (the lift lowered to the stalls). Everything stays under the deck's height: a rink-board rail with the
  town's ads, cases, racks, the table, the ladder, work lights and the confetti cannons.
- **The cross aisles.** Nothing is deeper than 0.45 m, and things are clamped to the risers: trunks, hung coils,
  signs, tape arrows, clamp lights and the FOH desk.
- **The side walls, above the doors.** Rink ads, signs, bunting, festoons, cable swags and 24 tour banners.
- **Overhead.** The hanging lamps, two trusses with movers, two line arrays, the proscenium banner and the
  snowflakes.

If the page's floor differs from the model's, pass `opts.house.floorY(x, z)`, returning y over the deck in api-local
coordinates.

## Performance

These steps keep the draw calls down:

- **Per piece:** each piece is merged into one mesh per material. Moving sub-parts are merged inside themselves.
- **Static pieces:** pieces that never move are merged across pieces into one group for the stage and one for the
  house.
- **Freezing:** outside the interval, the tracked pieces are frozen. On `setState`, their meshes are merged once per
  look and the originals hidden; anything flown out of sight is not drawn. The interval shows the originals, which
  is about 1100 draws while the curtain is in. Hiding the stage group during the interval would remove most of them.
- **Decals:** printed faces share an atlas, a 2048 px page plus a few 1024 px pages.
- **Repeated items:** bulbs, pennants, platform scissor arms, hanging lamps and snowflakes are instanced. Glows are
  `Points`.
- **Textures:** image maps are cut to 512 px for colour and 256 px for detail, and model maps to 256 px.
- **Shadows:** real shadow maps are off unless `opts.shadows` is set.

## Assets used

- **Models** (CC0, Poly Haven, credited in `assets/understudy/CREDITS.md`): `metal_office_desk` and
  `plastic_monobloc_chair_01`. No other model in `assets/understudy/models/` is used, so the others can stay out of
  the repository.
- **Texture sets fetched:** `plywood`, `black_painted_planks`, `wood_floor_worn`, `painted_metal_shutter`,
  `acg_Bricks088`, `hessian_230`, `dirty_carpet`, `velour_velvet`, `rubber_tiles`, `acg_Metal009`, `acg_Rubber004`,
  `acg_SheetMetal001`, `acg_Snow014`.
- Everything else is hand-built from rounded boxes, lathes, extrusions, tubes and canvas textures.

## Preview

1. Serve the repository root: `python -m http.server 8080`.
2. Open `http://localhost:8080/understudy-preview.html`.

The page has buttons for the states, an interval slider with a ×20 player, the truss fall, the dock door, and camera
presets. Add `?w=1600&h=900&clean=1` for fixed-size pictures without the controls, and `&shadows` for shadow maps.
`PREVIEW.shot(cam, { state, ip })` returns a PNG data URL.

To match the game, the preview also:

- cuts the quad that the hall's shell carries across the opening;
- lowers the orchestra lift to the stalls;
- dims the hall's baked colours.
