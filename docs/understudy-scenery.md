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
| `setPassDoor(u)`, `passDoor` | The dock wall's hinged personnel door: 0 shut .. 1 open (100°, into the wing). See "Stage management notes". |
| `_atlasInfo()` | Debugging only: each decal-atlas page's size, fill and materials. |
| `setLoadIn(map)`, `loadIn()` | The Overture's load-in (2026-12-21). In Act One's look (`preshow`, `act1`) each piece named in `{ id: T }` stands where its own interval track has it at T (its strike run backwards is how it comes on); `null`/0 is its Act One place. The first non-empty map fixes the set of pieces kept out of a second Act One merge (`'a1li'`), drawn live while any is off its place. `setState` puts them back on the timeline. `loadIn()` → `{ on, pieces: { id: [x, y, z] } }`. The page (`midtown.html`, THE OVERTURE'S LOAD-IN) drives it from the show's clock and, for the preset strike before the house opens, the day's. |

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

It also checks the ids, the practical channels, and that every one-act piece has a track. The last run (after the detail
pass, 2026-12-19) was `ok`:

- 1801 steps, 140 tracks, 0 pops, 0 jumps
- about 348k triangles (Act One) and 350k (Act Two); textures 76 MB (Act One) and 77.5 MB (Act Two)
- draws: 396 in Act One, 430 in Act Two, and about 1300 during the interval (see Performance); after the SM's notes
  (2026-12-20): 403, 438 and about 1316, about 348k triangles
- the decal atlas: the 2048 page and the first 1024 page are full, the second 1024 page about 80% (`api._atlasInfo()`)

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
- **Chamfered boxes:** `rbox(..., r, 1)` (and `seg` 2 under 3 cm) is a single chamfer whose normals come from the faces either
  side, so it shades as a rounded edge at 44 triangles (a three-step rounded box is 108). This paid for the detail pass.
- **Settled live parts:** a static piece with `pc.freezeExtra` has its live parts marked `userData.freeze` merged into the
  act's frozen meshes too: the banners' cloth and rolls, the house work lights' yokes and heads, the turning signs, the
  concert's floor cables. They only move during the interval, where the originals are shown.
- **Shared banner prints:** the side walls' 24 banners use four printed materials (one per design) and unroll by their UVs;
  the two truss banners share one.
- **The dock door's slats** are merged into one mesh; a mover head's lens and its LED ring are one lamp mesh.

The detail pass's own budget rules, for whoever adds more: reuse a material the piece's zone already draws (the static
stage and house merges, the frozen act merges) and nothing costs a draw; a new material costs one draw in every merge it
lands in. New printed decals go to the atlas's last page (about 20% left); a new 1024 page costs 5.3 MB, which Act Two
does not have (77.5 of 80).

## Stage management notes (2026-12-20)

World metres (the hall's frame: +x stage right, +z upstage). The stage-right stair hole is x 90.70–92.50, z 2.50–9.20.

- **Act Two stores, stage right**, moved off the company's entrance mark (88.5, 6.71) to the wing beyond the stair hole:
  drum-kit at (94.65, 8.9) (footprint x 93.3–96.0, z 7.8–10.0), keys-sr at (94.4, 6.2) (93.0–95.3, 5.6–7.1), strings-sr at
  (94.6, 3.9) (93.1–96.7, 2.8–4.6), road-case-6 at (94.6, 1.4). Wedge-1 and the stage-right pyro pots wait at x 90.2 (was
  89.2). In the interval they leave in order (road-case-6 3:30, drum 7:30, keys 7:50, strings 10:20) north round the
  hole's upstage end along a corridor at z 9.4–11.7, then down the wing to their old lanes (`wRoute`, each leg timed by
  length, peak push 0.7–0.8 m/s). To keep that corridor clear the scaffold pile now forms against the wing's upstage wall
  (z 13.3–13.6, x 88.05–94.7; tubes carried along z 13.0) and the pallet ends in the far corner (95.8, 13.15).
- **The pass door:** a 1.15 m bay of wall beyond the dock's downstage pier holds a hinged steel door, 0.90 m clear by
  2.08 m, opening into the wing, with an EXIT sign over it. Hinge at (86.23, 3.06); the leaf's centre, shut, at
  (86.47, 2.67); the door's wing side at (87.15, 3.09), its stage side at (85.79, 2.25). The way on from the stage-right
  wing: from the mark (88.5, 6.71) to (89.1, 5.6), (89.0, 4.0), (88.2, 3.3), through the door, out at (85.79, 2.25), then
  up onto the stage. The SM's desk moved 0.3 m downstage (set z 4.4) to clear it. The roll-up stays the story's door; do
  not walk through it (the night outside is built behind it).
- **Stage-left crossover lane:** x 60.25–61.45, the full depth of the wing (z 0.5–14.0), between the stage house's wall
  and the stage-left stair hole (x 61.5–63.3); the wagons' stores stay offstage of x 62.67. strings-sl's store moved 0.3 m
  onstage to clear it. Only the Act One cable bundle crosses it, for a few seconds at 1:09, as it is struck.
- **No snaps into the interval:** whatever the act left out (a wagon rolled on, the dock door open, a platform set by
  `api.platform`) is brought home over the interval's first seconds (wagons 6–20 s, the door 25 s, platforms 20 s)
  instead of jumping when the state changes. Stepped at 0.25 s, nothing on the floor passes 1.25 m/s and nothing flown
  passes 0.55 m/s.
- **The keyboards** face the audience correctly: keys on the player's (upstage) side, the upper tier beyond, the laptop's
  screen to the player.
- **The fallen truss:** at 3:56–4:10 the crew lift the stage-right length's high end (about the joint) onto a crushed case
  that rides in on road-case-6, so in Act Two it sits at 14°. What hangs on it (two cans, the DANGER tag, tape) rides in
  its frame. Three of its lamps on channel 104 flicker and stutter with their own glow, and every 3.7 s a short shower of
  sparks falls from the torn multicore at the joint; both follow channel 104's level (dark at 0).
- **Keep-clear floor, checked:** `check()` now fails if anything stands (3 cm–2 m over the deck) at rest in the landing at
  the top of the house-right stage stair (world x 68.6–70.4, z 0–2; the only stage stair: there is none on the other
  side), in the stage-left lane, or within 0.4 m of the pass-door walk (the dock itself excepted). "At rest" means in
  either act, with every wagon rolled on and the lectern set, or in the same place on two samples 5 s apart in the
  interval; things carried across are not counted. To pass it road-case-5 (with road-case-5b on it) moved into the
  stage-left wing's downstage corner, stage frame (9.0, 5.05), world (68.0, 0.66), footprint x 67.55–68.45, z 0.36–0.96,
  and 5b is lifted down to world (68.0, 1.61) before it is rolled off; a1-clutter-dsl moved 0.7 m onstage (stage frame
  x 5.0, world 72.0); the SM's first-aid stand went behind the desk.
- Known, not changed: wedge-1's carry lane (z 4.5) passes through road-case-6's place under the truss; the crawl wagon's
  store sits under the drum riser's Act Two place; the prop table and clutter cross on their way to the wing at 1:20.

## The detail pass (2026-12-19): what was added, piece by piece

Everything rides on an existing piece (so it travels with it through the interval) or on a static piece that is in both
acts; nothing new appears or vanishes. Close-ups, before and after: `.claude/progress-shots/details/`.

- **The ice cover (floor):** repainted as charcoal 1 m moulded panels: per-panel tone, a few replaced panels, seams and
  dog-bone joints, a maker's mark; the crew's worn paths, wet patches and salt rings by the dock and a trail of wet boot
  prints; caster and rubber scuffs; torn spike tape and adhesive ghosts; a white centre line with metre numbers and glow
  tape along the edge. A tiling panel relief (non-slip grid, bevelled seams) and a per-panel roughness map; a physical
  material with its sheen turned down so the dark floor stays dark under the keys. The oversized "ICE COVER" stencil is
  gone. Only the visible strip of the bare ice's painting is kept.
- **The fallen truss (after the landing):** three cans knocked off and lying on their bonds (one still lit, on channel
  104), two hanging off the high end on their safety bonds, the joint's chords sheared and bent out, a snapped diagonal, a
  cracked spigot coupler and spilt pins, six gel frames with their gels skating off, the electrician's DANGER tag, caution
  tape bows on the chords.
- **Platforms:** scissor arms as channels with pivot bosses, cross shafts at every joint, a hydraulic ram (barrel and rod)
  that follows the lift; the base's channel rim, swivel castors with brakes, the power pack's fins and lead, hazard
  chevrons and a pinch-point label; the Act Two skirt box-pleated on all three show sides and clipped to the rim.
- **Amps:** cab backs re-skinned in places, screwed, with jacks, speaker leads up to the head and tour stickers; the heads'
  open backs with glowing valves behind a guard, mains leads, console-tape labels.
- **Zamboni:** conditioner side plates and adjuster wheels, the horizontal auger's housing, the blade, the vertical auger's
  tube, hydraulic lines, a dash with gauges, pedals, armrests, lug nuts, mud flaps, fill caps, a broom and a shovel in
  clips, an extinguisher on its bracket, DO NOT RIDE and HOT WATER stickers, unit numbers, road dirt.
- **Guitars:** A-frame stands with padded cradles and rubber neck yokes, pickguards, output jacks, strap buttons, leads to
  pedalboards (four pedals, footswitches, patch leads, a power brick). **Wedges:** handles, steel corners, a stencil, the
  set list gaffered to the floor. **Mic stands:** leads clipped down the stands; the curtain mic's puck taped to its base.
- **Drum kit:** a worn rug, kick and hi-hat pedals, snare tripod, tom arms, clip mics and an overhead boom with leads to a
  stage box, sticks, a towel, a bottle, the drummer's set list, nosing tape, and on the riser a ridiculous tam-tam ("DO NOT
  HIT (UNTIL THE END)"). **Keys:** pedals and leads, tier arms, a mug, the patch list, nosing tape.
- **Strings:** cushioned chairs with leg rings, stands with ledges, printed parts and clip lights, a cello with scroll,
  pegs, bridge, strings and f-holes, a pedal timpani (stage right) and a wind machine (stage left). The gong's beater.
- **Pyro pots:** mortar tubes in cages, 1.4G warning cards, hazard tops, red flags, firing-lead plugs.
- **Road cases (every one):** butterfly latches (dish, wing, keeper), tour stickers. **Scaffold:** forged double couplers,
  screw jacks and wing nuts, green SCAFFTAGs, hazard tape on the standards.
- **Act One cables:** a multicore snake in from the dock with its stage box, an orange coil, sandbags, dropped gaffer. The
  concert's dance vinyl has old confetti and spike tape trodden into it.
- **Backstage life:** the SM's corner (coffees, clipboard with the running order, torch, bottle, gaffer, the call sheet, a
  mop bucket and mop, a broom, a first-aid box and a tagged extinguisher on a stand, a tool bag, a bin); the crew's coffee
  station on the crate (urn, kettle, cups, sugar, milk, a note); the dock wall's fire exit plan, no-smoking disc, heat
  notice and call sheet; the fog duct from LOW-LYING LOUISE with a sandbag, the fluid transfer hose.
- **Rink life (new static piece `rink-life`):** a goal on its pads with its net, a stick rack, a bench with a helmet,
  skate guards and a towel, a carrier of water bottles, a lost glove downstage. The penalty box's press row (laptop,
  thermos, score sheets, bottles, a stick, the gate's latch, a PRESS card).
- **The town's ads** (rink boards, pit boards, wall ads): drawn as a sign shop would, with a border, a picture (fish and
  ring, hammer, car, moose, sticks, pie, curling stone, flame), the name, the line under it, and an address and number.
- **House:** banners have grommets, rigging lines with shackles and hem-bar end caps; the wall signs are on screwed boards;
  the rink ads have screws and brackets; the cable swags have S-hooks, ties and loose tails; the festoons have brackets
  and hooks where they hang clear of heads (new static piece `hd-fixings`, which also bolts the pit boards' cap); the FOH
  position has a rack case with lit gear, a second (lighting) screen, a talkback mic, gaffer, a coffee, a stool beside it
  and its snake run along the riser's foot; the merch racks have a price board on their turning sign (the racks' signs now
  read WARDROBE to the house in Act One and turn to the merch side for Act Two); a programme stand with ushers' torches in
  the first cross aisle (`hd-programmes`); a bake sale with a 50/50 sign in the pit, house right (`hd-bakesale`).
- **Fixed on the way:** the pit prop table's sign read MONITOR WORLD to the house in Act One (swapped); the riser work
  lights' heads did not tilt with their lamps (now live); gongs and cymbals were one-sided lathes (now closed).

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

Its stage lights were turned down about 40% in the detail pass: at the old levels every dark surface (cases, the floor)
read pale grey from its reflection alone.
