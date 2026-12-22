# The city engine

Status: **a module and a test page; not in the game yet.** `midtown.html` is untouched. Jack (2026-12-22): "i want to make
this into a full city. first i want to start with the only buildings you can go inside are my theaters." The engine lets
the page hold the whole approved map: 13 × 25 km, the size of Sarasota and Bradenton together. It loads only what is near
the camera, so the four theatres keep their frame.

| file | what |
|---|---|
| `assets/city/engine.js` | the engine (an ES module, three 0.160 from the page's importmap) |
| `assets/city/travel-map.js` | the fast-travel map panel and its loading card |
| `city-engine.html` | the test page: the whole map streamed with **stand-in** content. It has walk, drive (30 / 70 mph) and fly modes, the fast-travel map, readouts, two scripted tours and `CITY_ENGINE.check()` |
| `docs/city-sections.md`, `tools/city-section.py`, `assets/city/sections/*` | the section format (v1.1), the checker and the split: on main (PRs #98, #106); sections s01–s04 and s06 are built |

Run it with any static server over the repository root, for example `python -m http.server 8080`, then open
`http://localhost:8080/city-engine.html`.

- **Keys:** 1 walk, 2 drive, 3 fly; WASD or the arrows to move; drag to look; Shift to go faster; M for the map.
- **URL options:**
  - `?time=21:00`
  - `?mode=fly`
  - `?at=x,z`
  - `?kit=0` (no building kit)
  - `?sample=0`
  - `?sections=s01-theatre-district,…` (section files to load)
  - `?reveal=built`

## 1. How the game is put together today (what the city has to fit round)

Line numbers are `midtown.html` on main at 45fee61.

- **The two sides and the reload between them.**
  - The production is picked at 584–632. `PRODUCTION_KEY` is `'sides'`, `SIDE_PRODUCTIONS = { midtown: 'hamilton-h1', vw: 'understudy' }`, and `SIDES_ON` is set at 627.
  - `bldWhere(x, y, z)` (33915) returns `cm | vw | street | lobby | h1 | t2 | backstage`. The Midtown block is pure boxes: `BLD_BLOCK` (33914) and the Van Wezel box (33910).
  - `sideOfWhere` (34023) maps `vw` and `cm` to `'vw'`, `street` to `null` (neutral), and everything else to `'midtown'`.
  - `sideTick` (34228) reads the walker's **feet**. It commits a crossing after 1.2 m or 3 s (`SIDES.commit`, `walkHold`, 34010). `sideGo` (34119) then saves the state to sessionStorage, shows the "Walking over…" card (`sideCard` 34056) and calls `location.replace` (34131).
  - `sideArriveTick` (34165) waits up to 45 s for `perfWarmReady()`.
  - **Both sides load all three building GLBs.** What differs is the production: Hamilton and its archive on one side, The Understudy and its scenery on the other. `SIDES.forbid` (34012) lists what each side must not fetch.
- **The street.**
  - `STREET` (41958) gives u −130 … 320, a 5 m walk, a 12 m road, top 0.86 and kerb 0.15. `stFrame` (42013) is the street's frame.
  - `buildStreet()` (42341) step 6 (42470–42518) packs the fronts as prisms.
  - **The end blocks** (42507–42518) are 30 m deep and 48 m tall, at u0 and u1, with billboards. They belong to the collidable `'street: fronts'` mesh, so they close Broadway.
  - **THE STREET'S FILL** (`buildStreetFill` 43172, constants 42840) covers u ≈ 112 to 154 east of the Van Wezel, the west forecourt and the furniture.
- **Walk and collision.**
  - `WALK` (802): eye 1.6, walk 3.1 m/s, run 6.4, radius 0.25, step 0.4.
  - `buildCollider()` (948) puts every triangle of the collider meshes into **one global 0.5 m grid**, rebuilt synchronously when `col.stale`.
  - `rayDown`, `rayUp` and `rayH` (1038–1069) are CPU raycasts. `groundAt` (1093) is a `rayDown`; there is no height grid. `tryMove` and `stepTo` are at 1107 and 1127.
  - **There is no bounds clamp:** only the end blocks and the fronts keep you on Broadway.
- **Camera, fog, sky, sun.**
  - The camera (746) is `PerspectiveCamera(65, 1, 0.05, 200)`. **The far plane is 200 m** and is never changed per mode.
  - `scene.background` is `0x0d0c0f`. **There is no `scene.fog`, on purpose:** it "would recompile every material in the page" (41951).
  - The street has its own fog in its own shaders (`ST_U`, 42153; `stApplyK` 42628): smoothstep from 70 − 20k to 185 m.
  - The sky is a 165 m sphere that follows the camera (42541).
  - **There is no sun light.** The sun is a fixed shader direction (−0.45, 0.78, −0.43). The houses use `MeshBasicMaterial`. The stage has its own spotlights and a hemisphere work light (1212–2007).
  - **Night is not on the game clock:** `stNightAt(new Date())` (42621) uses the real date, re-read every 20 s.
- **The renderer and shadows** (732–743): ACES, sRGB, `PCFSoftShadowMap` with **`autoUpdate = false`** (a shadow update only after `shadowsDirty()`). Drawing is on demand (`requestRender`). Pixel ratio is capped at 1, with a floor of 0.8.
- **The governor `MIDTOWN.perf`** (46123–46301):
  - It keeps an EMA of drawn-frame time. `PERF_SLOW` is 1/40 s; it holds 20 s, steps down after 4 s over and up after 15 s under 70 %.
  - The steps are `full`, `lite` and `lighter`. They change face and hand LOD distances, fur and the Understudy's air.
  - The pixel ratio drops once, to 0.8, after 60 slow frames (46399).
- **The loader:** plain `GLTFLoader` (no Draco, KTX2 or meshopt) through `load(url)` (16468). `BOOT` (46322) keeps the loading screen up until nothing is in flight.
- **The loop:** `renderer.setAnimationLoop` (46403), with `dt = min(getDelta, 0.1)`.
  - **There is no hook list.** Every system wraps `lxPanelTick` (for example at 34261), and returning true asks for a draw.
  - `MIDTOWN.frame()` (19787) draws one frame synchronously.
- **Inside or out:** `stWhere(p)` (42637, `MIDTOWN.street.where()`) returns `street`, `lobby` or `foyer` (the street visible through the doors), or `in`. `stTick` already hides the street group and the sky when it says `in` (42686).
- **What `MIDTOWN.checkAll()` assumes** (34343–34367).
  - **`street.check` (`stCheck` 42736)** tests every collider vertex against every front prism and against a corridor from `F.P(Q.u0)` to `F.P(Q.u1)`. That is O(vertices × regions). It also walks both pavements end to end, from `Q.u0 + 3` to `Q.u1 − 3`, between the end blocks, and prints fixed counts of fronts.
  - **`building.check` and `portal.check`** use fixed sample points that must come out `'street'`.
  - `perf.check` is pure.
- **The map helper's flags still stand** (`docs/city-map.md`): north is −z; the two end blocks must come out; five side streets would cut far-row fronts; the street's fill east of the Van Wezel is unmeasured.

**Frame cost of the game today:** see §6 (7.5 / 6.1 ms with the shows stopped, 11.2 / 10.0 ms with them playing).

## 2. The design

### Tiles and rings

**Tile: 250 m square.**
- A downtown block is 84 × 234 m, so a tile holds about three blocks.
- The map is 52 × 100 tiles.
- At walking speed (3.1 m/s) you cross a tile in 80 s; at 70 mph (31 m/s) in 8 s.
- Smaller tiles (100 m) would mean about 120 near tiles, each with its own ground texture and draw call. Bigger tiles (500 m) would make each build a hitch and waste the near ring's detail on ground you cannot see.
- 250 m keeps one near tile's build at about 20–40 one-millisecond steps.

| ring | radius (to the tile's nearest point) | what | drawn as |
|---|---|---|---|
| kit | 170 m | section buildings at **full detail by the building kit** (its shared `KIT.pool()`) | instanced pieces |
| near | 330 m | every lot at the near level, trees, bridge decks and piers, a 512 px ground canvas (0.49 m/px); **shadow casters**; collision | one building mesh and one ground mesh per tile |
| mid | 950 m | every lot as plain massing (houses as boxes), a 128 px ground canvas | one + one per tile |
| far | 2,700 m | buildings 7 m and taller, one prism each | **one mesh per 1 km super-tile** (4 × 4 tiles). A per-vertex tile index lets the shader hide the tiles already shown at near or mid |
| horizon | beyond 2.4 km, to 40 km | buildings 12 m and taller, the city-wide ground, the sea skirt, the sky | 28 merged 4 km blocks, built once in the background |
| collision | 420 m (+120 m to drop) | solids and walls | data only |

**Two passes, one depth split (2,400 m).**
1. **The horizon pass** draws the sky, the city-wide ground and the horizon blocks. Its camera's **near plane is the split**, so nothing closer than 2.4 km is ever drawn twice.
2. Then the depth buffer is cleared.
3. **The main pass** draws the tiles with the camera's far plane set to the split.

- Both passes split on the same plane, so every point is in exactly one of them.
- Depth precision near the camera is the same as today's, because precision depends on the near plane (0.05 in the page) and not on the far one.
- The far ring (2.7 km) always reaches past the split. When the governor shrinks the rings, the split moves in with them (`split = min(2400, far − 280)`).

**Streaming.**
- **Hysteresis.** A tile drops a level only 80 m (near), 150 m (mid) or 350 m (far) past where it rose to it, and only after at least 1.5 s.
- **Look-ahead.** Distances are taken to the segment from the camera to where the camera will be in 4 s at its smoothed velocity: 125 m ahead at 70 mph.
- **View priority.** A tile's priority is its distance × (1 − 0.45 × cos of the angle off the view direction). Near tiles come first, then collision, mid, far and the horizon.
- **The budget is milliseconds, measured.**
  - Every build is a generator whose steps are about one lot, a paint or an upload (≤ 1 ms).
  - The scheduler keeps a running estimate of each kind of step. It starts a step only if the step fits in what is left of the frame's budget: **4 ms**, or 16 ms behind the travel card.
  - It does at most one ground-texture upload a frame (with `renderer.initTexture`, so the upload is inside the measured work).
- **Memory.**
  - Every tile, super-tile, horizon block, collision tile and cached lot list carries a byte estimate: geometry plus ground canvases and textures with their mips.
  - The cap is **700 MB**.
  - Over the cap, the governor shrinks the rings, which unloads tiles. The lot cache is an LRU of 2,600 tiles.
  - Unloads dispose geometry, textures and per-tile materials.
- **The material pool.**
  - Every city mesh but the sky uses `MeshLambertMaterial` with one patch (`patchCity`). The patch adds procedural windows on 3 m bays, 5 m ground and 4 m upper storeys; lit windows hashed per window, per building and per hour; the night glow of roads from a city-wide road texture; the city's own exponential fog, computed per fragment from the world position; and the far tiles' mask.
  - So the whole city is **five programs**: building, far, horizon, ground and city-wide ground.
  - No atlas is needed for the stand-ins. The building kit brings its own 2048 px atlas (about 44 MB).

### The section format and sections

See `docs/city-sections.md`. The engine reads a section file in v1 or v1.1 (`sectionFetch` / `sectionAdd`).

- **Its listed lots replace the stand-ins** in its districts, or only in its `coverage` while it is in progress.
- **Each building** is the kit's SPEC at `at`/`rot`. The engine works out its footprint and height. Inside 170 m it is drawn by `KIT.pool()`. Beyond that it is the engine's own box at mid and far.
- **Its `rules`** are laid out by the engine, seeded: the same jittered-grid code the stand-in city uses, with the rule's pitch, setback and weighted mix of kit specs, each front turned to the nearest road, and holes left round listed lots.
- **Landmarks** with a kit stand-in (`spec` at `specAt`/`specRot`, v1.1) are kit buildings until the landmarks kit draws them; others are their footprint's prism. **Planting and places** go in. Collision lines and polygons become walls and solids.
- **Not yet used:** `parking`, `furniture` and `ground` are kept (`S.extra`) for traffic, people and dressing, but not drawn. A baked `far` GLB is not loaded either.

### Collision and walking (exterior only)

**The collision layer (`ColTile`, per tile, in 25 m cells):**
- **Solids:** a footprint ring with y0 and y1. These are the buildings, landmarks, tree trunks, the page stand-ins, and a section's `solid` polygons.
- **Walls:** segments with y0 and y1. These are:
  - the shore, kept only where one side is water, up to 1.2 m above the ground;
  - **bridge parapets** at deck height;
  - a section's walls, kerbs and fences.

**The queries:**
- **`queryCollision(x, z, r, y, h)`** returns `{ hit, push, hits, unknown, page }`. `unknown` means collision is not loaded there yet. `page` means you are in the page's own street or theatres.
- **`moveCircle(x, z, dx, dz, r, y, h)`** slides a circle with substeps.
- **`heightAt(x, z, yHint)`** returns `{ y, kind: ground | bridge | water }`. Bridges come from the map: every road crossing open water gets a deck, eased up to its clearance (2–9 m) over ramps of 18–90 m. Under a deck (a y more than 2.5 m below it) you get the ground.
- **`rayCollision`** is for cars' sensors.
- **`walkable` and `findWalkable`** test a spot and search for one.

**`inPageZone(x, z)`** covers the superblock, Broadway's built stretch, the theatres and the 45 fronts. There the page's own triangle collider rules, and the city adds nothing. This keeps the global 0.5 m grid at its present size.

### The environment

- **The sun is on the game clock and date** (`sunAt`) for Sarasota's latitude, 27.4° N; solar noon is about 12:30 EST.
  - At 12:00 on 22 December the sun is 38.7° up. At 17:40 it is 0.4° down.
- **The moon** runs a phase behind the sun (`moonAt`), and the sky draws it with a terminator.
- **The sky** is a shader dome in the horizon pass. It has zenith and horizon colours by sun height (day, golden hour, dusk, night), a sun disc and glow, stars, and a **city glow** on the horizon at night, strongest toward downtown.
- **The fog** is exponential: density 0.00026, so 92 % clear at 300 m, 53 % at 2.4 km and 35 % at 4 km, where the skyline from the keys still shows.
  - Its colour is the sky's own horizon colour, passed through ACES and sRGB on the CPU so it matches the sky exactly.
  - It brightens toward the sun.
- **The lights:**
  - One `DirectionalLight` (the sun, or the moon at night) and one `HemisphereLight`, in the city's own scenes.
  - **Shadows only near the camera:** one 2,048 px map over ±150 m, recentred on the camera and snapped to its texels.
  - Shadows are updated only when the camera moves 8 m, the sun turns, a near tile commits, or 4 s pass. This is the page's `autoUpdate = false` rule.
- **At night:**
  - windows lit by the hour (6 % by day, 42 % in the evening, 16 % before dawn);
  - roads glow sodium;
  - the kit's `setNight` and `uLit` follow the engine.

**Conflicts with the theatres' lighting:**
1. **The page's night runs on the real date; the city's runs on the game clock.** The first integration step moves the page to `MIDTOWN.clock` (`stNightAt` should take the clock's Date). Otherwise, after a skip or a `?clock=`, the street could be night while the city is day.
2. **No light or fog may go into the page's scene.** Every lit material in it would recompile. The city draws in its **own scenes**: the horizon pass, then the main pass, then the page's scene with `autoClear` off.
3. **The page's sky sphere (165 m) and street fog (70–185 m)** must hide or open out when the city is on. Otherwise the street sits in a grey box inside the city.
4. **The shadow-update flag is shared.** `renderer.shadowMap.needsUpdate` is one flag for the renderer. The city sets it only around its own pass and puts the page's value back. Each light's map updates only in the pass that holds the light.
5. **The houses are `MeshBasicMaterial`, unlit.** The city's sun does not touch them, which is fine; the street's fake sun direction will not match the city's real one.
6. **The kit is not fogged.** It uses `MeshStandardMaterial` with no fog, and the city's fog is the city's own patch. Inside its 170 m ring this costs about 4 % of fog, which nobody sees. Beyond that the engine's boxes are fogged.

### The fast-travel map

`createTravelMap({ map, index, engine, reveal, onTravel })` draws the map as the viewer does: water, keys, districts by zone, roads by class, the theatres. It shows the places as dots and labels, with the theatres first, then squares and landmarks, then districts. It has a list and **"You are here"**, an arrow along the camera's heading.

- Click a place to travel there. Shift-click anywhere travels to a point, on the test page only.
- **Reveal `'built'`** greys every district whose section is not `done` (or loaded) and hides its places.
- **Travel:**
  1. `engine.travel(place)` moves the streaming focus to the target, and the budget rises to 16 ms behind the card.
  2. `travelProgress()` counts the near tiles within 220 m, the mid tiles within 700 m, the collision within 100 m and the far super-tiles within 1.5 km.
  3. At 100 %, `findWalkable` searches out from the spot, in 2 m rings up to 90 m, avoiding avenues on a first pass, for ground that is not water, not in a solid and has collision loaded.
  4. The page places the camera there, facing the place's `facing`.
- There is no `setTimeout`: everything runs off `update(dt)`.

### The registry, for the other systems

- **Events:**
  - `onTileLoad(fn)` and `onTileUnload(fn)` fire with `{ key, ix, iz, level: 'near' | 'mid' | 'collision', bbox, lots, roads, bridges }`.
  - Traffic and people attach to the `collision` level, which loads 420 m out, ahead of the near ring.
- **Lookups:**
  - `near(x, z, r)` returns lots and places with distances.
  - `roadsNear(x, z, r)` returns road segments with their road: id, name, class, width.
  - `places`.
- **Collision:** `heightAt`, `queryCollision`, `moveCircle`, `rayCollision`, `walkable`, `inPageZone`.
- **Control:** `setTime(date)`, `setWhere('street' | 'lobby' | 'foyer' | 'in')`, `readout()`, `memMB()`, `tileHash()`.
- **Construction:** `opts.kit = { pool, planBuilding, setNight, UNI }` plugs in the building kit. `opts.adapter` replaces the stand-in builder (`build(lot, level, writer)`).
- **No ownership or for-sale hooks:** the money system was cancelled.

### The governor

It runs its own EMA of the real frame time.

- **Shrink** the rings by 10 % (down to × 0.45) after 1.5 s over **85 % of the page's own `PERF_SLOW` line** (21 ms). The city gives way before the page's governor (25 ms) does.
- **Shrink** also when the triangles drawn pass 2.2 M, or memory passes the cap.
- **Grow** by 5 % after 8 s under 60 %, with a 4 s hold between steps.
- **`opts.pageLevel()`** reads `MIDTOWN.perf`'s step and caps the scale: lite at × 0.8, lighter at × 0.6.
- **Inside** (`stWhere`):
  - `in` pauses streaming and draws no city at all. What is loaded stays loaded, so stepping out is instant.
  - `lobby` and `foyer` (the street seen through the doors) cap the rings at × 0.35.

## 3. The integration plan for `midtown.html`

Each step is its own PR, mergeable alone, with `MIDTOWN.checkAll()` run on both sides after it. **The risks to the
shows are marked ⚠.**

1. **The page's night on the game clock.** Make `stNightAt` take `MIDTOWN.clock`'s Date, not `new Date()`. This is a
   small fix, and it is needed whatever else happens. ⚠ The street's look after a skip changes: check the
   `stCheck` light-mode rows.

2. **A hook for outside modules.** Add `MIDTOWN.hooks = { tick: [], render: [] }`. It is called from the
   `setAnimationLoop` body with `dt` after the existing ticks; returning true asks for a draw. Expose `requestRender`.
   This removes the need to wrap `lxPanelTick` from outside. Nothing visible changes.

3. **The city loads behind a switch, off by default.** Add `?city=1`, banner THE CITY.
   - It dynamically imports `engine.js` and `travel-map.js` after `BOOT` is done.
   - It steps `init()` in idle frames: about 80 ms of work on this laptop, plus about 1.4 s for the kit's atlas.
   - It renders the city's two passes **before** the page's own pass: `engine.render(renderer, camera, { keepFar: true })`,
     then the page's render with `autoClear = false`.
   - The camera's far plane becomes the split (2,400 m). Depth precision near the stage is unchanged, because it depends
     on the near plane (0.05).
   - ⚠ `undMainPass` (7502) is the real render call. If it uses an effect composer (the Understudy's bloom), the city's
     passes must go into the composer's first render target, not the screen.
   - ⚠ The shadow flag: set and restore `renderer.shadowMap.needsUpdate` round the city's pass (already done in
     `engine.render`).
   - The engine's `pageStandIns` option is **false** in the game: the page draws its own theatres and fronts.

4. **The street opens up.** With the city on:
   - The **end blocks** come out of `buildStreet` step 6 (42507–42518): a flag skips them. `stCheck`'s corridor and its
     pavement walks must stop at `Q.u0` and `Q.u1` without the end blocks, or walk on into the city's streets.
   - The **sky sphere** and the **street fog** hide (`stTick` 42686–42687 has the switch already). The street's own fog
     should fade to the city's fog colour (`engine.U.uFogCol`) over the city's distance, not 185 m.
   - ⚠ `street.check` prints fixed counts of fronts: update them, or count from `regions`.

5. **Collision outside the street.**
   - In `tryMove` and `stepTo` (1107, 1127), when `!engine.inPageZone(x, z)`, also call
     `engine.queryCollision(x, z, WALK.radius, feetY, WALK.head)` and add its push.
   - In `groundAt` (1093), when `rayDown` finds nothing, use `engine.heightAt(x, z, y)` (bridges and decks included).
   - The 0.5 m triangle grid stays the page's own and does not grow.
   - ⚠ The walk past the old end blocks lands on the city's ground at y 0.71. The street's road is at 0.71 and its
     pavement at 0.86, so the kerb step is 0.15, inside `WALK.step` (0.4).

6. **The two sides.**
   - The street is already neutral (`sideOfWhere` → null). Walking out into the city does **not** cross sides.
   - Walking back in through the Van Wezel's doors crosses as today.
   - The city's loaded tiles do not survive the reload. The "Walking over…" card covers the reload, and the city reloads
     round the arrival point behind `sideArriveTick`. With the 16 ms travel budget that takes about 1–2 s of the card.
   - Later, the two sides could become one page. That is a bigger question for Jack, and it is not needed for the city.

7. **The fast-travel map and the walk out.** Add a header button, Map (M), with `createTravelMap`. Travel to a city
   place sets the walk's position after `travelState.done`. A theatre door that is on the other side goes through
   `MIDTOWN.portal.go(side)` with the place as the arrival view.

8. **The governor together.**
   - `opts.pageLevel = () => MIDTOWN.perf.state().step`, or whatever the step is called: the city gives way first.
   - `setWhere(MIDTOWN.street.where())` every frame: inside a theatre the city is not drawn at all, so **a show costs what
     it costs today** once you are in the house.
   - ⚠ The lobby and foyer views through the doors draw the city at × 0.35. Measure the Midtown lobby with the city on.

9. **`checkAll` gains `city`.** It runs the engine's checks without the tours: determinism, the collision rows, the
   sample, and travel to three places. `building.check` and `portal.check` keep their fixed points: the city does not
   change `bldWhere`.

10. **Sections arrive.**
    - Each section that is `done` is added to the engine's `sections` list. The kit pool goes in with step 3.
    - The engine's far and horizon levels for built sections come from their lots. If a baked `far` GLB proves
      necessary, it is loaded per section.

**What happens to the far-row fronts and the side streets** (the map helper's flag 4) is Jack's call. Either:
- the five side streets stop at the far building line (no change to the fronts), or
- those five fronts are re-laid round the streets.

The engine treats the fronts as the page's (`inPageZone`) either way.

## 4. The building kit at street level: the performance work (the s03 report)

Section 3, The Exchange North, measured 31–49 ms a frame at street level with full-detail towers. The engine now does
three things about it:

1. **One kit pool per tile.** The kit's `InstancedMesh`es are culled whole, by the sphere round every instance of a
   piece. With one pool per tile, the sphere is tile-sized, so a tile behind you is culled.
2. **Towers split.** A building taller than 34 m keeps full detail only for its lowest 5 storeys and its top 14 m: the
   top rows, the crown and the roof items. The shaft between is the kit's **own mid-level box**, clipped from
   `plan.boxes`, so its windows and lit share follow the kit's rule. It goes in one merged mesh per tile.
3. **A hard triangle budget.** The governor reads the kit pools' `stats()` every 0.5 s. Over **1.4 M kit triangles**, the
   kit ring shrinks by 15 %, down to 60 m. Under 60 % of the budget for 8 s, it grows back toward 170 m.

Not done: **occlusion by block** for the canyon streets (see the weak points).

**Measured on s03** (`?sections=s03-the-exchange-north&sample=0`):
- headless Chrome on the RTX 5060 Laptop, 1600 × 900, pixel ratio 1, shadows on, capped at 165 Hz;
- counted `requestAnimationFrame` intervals over 5 s, after the rings settle;
- other helpers were running on the laptop, so the frame times are noisy (two runs of one setup differed by up to 2×);
- the triangle counts and the rest are exact.

| view | before: one shared pool, whole towers, no budget | split + pools per tile, no budget | split + pools per tile + budget |
|---|---|---|---|
| Founders Park, toward Exchange Tower | **31.4 ms** (32 fps), 2.47 M tris, 22 kit bldgs | 11.1 ms, 0.49 M | **10.6 ms** (94 fps), 0.49 M |
| 9th Street canyon, looking north | **70.1 ms** (14 fps), 6.98 M tris, 111 kit bldgs | 34.5 ms, 2.14 M | **13.6 ms** (74 fps), 2.14 M, kit ring cut to 60 m |
| Palmetto Avenue, looking west | **23.3 ms** (43 fps), 3.20 M tris, 55 kit bldgs | 28.0 ms, 2.48 M | **15.6 ms** (64 fps), 1.23 M, kit ring 60 m |

Use the switches `?kitsplit=0`, `?kitpools=global` and `?kitbudget=0` to reproduce the "before" columns.

**With the built sections** (s01, s02, s03, s04 and s06 together, `?sample=0&sections=…`, after all three changes):

| view | frame | triangles | kit buildings at full detail |
|---|---|---|---|
| Broadway at Marquee Square | 27.4 ms (37 fps), p95 44.7 | 1.84 M | 196 (the kit ring is at its 60 m floor; the governor also cut the rings to × 0.6) |
| an Old Town street | 8.6 ms (117 fps) | 0.67 M | 70 |
| an aerial over downtown, 300 m up | 12.8 ms (78 fps) | 1.53 M | 332 (since then, the kit ring counts the camera's height) |

**Section 8** (format v1.2: eight street-lot rules) goes through the shared expander,
`expandSection(section, NET)` from `assets/city/street-lots.js`, followed by `NET.claim(X.claimed)`. It lays out
**7,325 houses in 941 ms**, once, when the file loads. The engine's own grid expander is kept only for rules that have no
`layout`.

## 5. `CITY_ENGINE.check()`

The full run is 9.6 minutes of driving, 5.7 minutes of walking and a 20-minute drive simulated by dt. On the final code
it was cut short by the laptop's cooling pause, so the table below is the **short run** (`check({ short: true })`: a
150 s drive, a 120 s walk, a 5-minute simulated drive) on the final code. The full run's figures on the code just before
(the kit adds not yet chunked) are given after it.

| row | result | detail (short run, final code) |
|---|---|---|
| drive: engine work never over its budget (4 ms + 1 ms) | PASS | max 4.0 ms, p99 0.1 ms over 24,712 frames |
| drive: engine work over 8 ms in under 0.01 % of frames | PASS | 0 frames |
| drive: no frame over 50 ms, under 1 % over 33 ms | **FAIL** | p50 6.1, p95 6.2, p99 6.3 ms; **1 frame of 1,666 ms** with no engine work in it (cause unknown: see the weak points); 2 over 33 ms |
| drive: no tile thrash | PASS | 0 |
| walk: engine work never over its budget | **FAIL** | max 9.5 ms (one kit step; p99 0.8 ms) |
| walk: engine work over 8 ms in under 0.01 % of frames | **FAIL** | 2 frames out of 19,742 |
| walk: no frame over 50 ms … | **FAIL** | p99 6.3 ms, max 97.5 ms; 2 frames over 50 ms |
| walk: no tile thrash | PASS | 0 |
| memory under the cap over the simulated drive | PASS | max 95 MB of 700 (the full 20-minute run: max 105 MB) |
| no thrash over that drive | PASS | 0 (the full 20-minute run: 0) |
| no thrash walking a tile edge back and forth (30 s, ±40 m) | PASS | 0 |
| tile builds deterministic (built twice, hashed) | PASS | 5 tiles: downtown, suburb, keys, water edge, north |
| sample section passes the validator | PASS | in-page subset; `tools/city-section.py check` passes 23/23 |
| a RULE lays out kit houses | PASS | 1,627 houses in Mill Creek, 0 on a road or water (the grid rule) |
| collision and height agree with the map | PASS | in a lot: hit; an empty crossing: clear; the bay: water; the causeway: a bridge deck at 7.2 m; walking off the bayfront stops at the water; inside the Midtown and the page's zone; no stand-in lot on a road (3,412) |
| fast travel lands on walkable ground | PASS | 48 places, slowest arrival 0.3 s of game time behind the card |

**The full run, the code before the kit chunking** (`check()`):
- **Drive**: 577 s, 94,910 frames at 164.5 fps. Frame time p50 6.1, p95 6.2, p99 6.3 ms, max 243.8 ms. 14 frames went
  over 50 ms. Engine work maxed at 10 ms with p99 0.1 ms; the cause was single kit calls, since chunked.
- **Walk**: 343 s. Frame time p99 6.3 ms, max 74.6 ms. 5 frames went over 50 ms. Engine work maxed at 13.7 ms.
- **The 20-minute drive by dt**: 105 MB, no thrash.
- **Other rows**: all as in the table.
- **Where the over-50 ms frames came from**: almost all landed where the engine did **no work** that frame. A repeat of
  the first 70 s of the drive, with a watch on shader programs and frame times, had none: no frame over 45 ms and no new
  program. The laptop was shared with other helpers' Chrome sessions and was running hot. Treat these frames as
  unexplained, and remeasure them on a quiet machine.

## 6. Measured numbers

**The tile size and the rings** are in §2: 250 m tiles, near 330 m, mid 950 m, far 2,700 m (1 km super-tiles), the
split at 2,400 m, horizon to 40 km, and the kit ring 170 m (down to 60 m).

**The stand-in city, on the tours** (full run). It drew 70–220 k triangles and up to 200 draw calls. Memory peaked at
158 MB (driving) and 96 MB (walking), against a 700 MB cap. Init took 62–80 ms; the kit's atlas takes about 1.4 s on
top. The horizon (28 blocks of 4 km) was built in the background within the first few seconds.

**The game today** (`midtown.html` on main):
- Headless Chrome on the RTX 5060 Laptop, 1600 × 900, capped at 165 Hz.
- 15 s of counted `requestAnimationFrame` intervals after a 10 s settle, each side at its arrival view, inside the
  building (`stWhere` says `in`).
- Other helpers were running.

| | Midtown side | Van Wezel side |
|---|---|---|
| show stopped (`?clock=18:30`) | 7.5 ms mean (134 fps), p95 9.0, p99 10.4, max 29 | 6.1 ms (165 fps: the cap), p95 6.7, p99 7.5, max 25 |
| show playing (`?clock=20:30`) | 11.2 ms (89 fps), p95 12.7, p99 13.6, max 32 | 10.0 ms (100 fps), p95 13.2, p99 18.3, max 188 |

So a show leaves about 14 ms of a 25 ms frame (the `PERF_SLOW` line) on this laptop. The city's main pass alone costs
6–8 ms at street level in the stand-in city, and 9–27 ms in the built downtown. **Downtown and a show together would
cross the line.** Inside a theatre, the city is not drawn at all (`setWhere('in')`), so a show inside costs what it costs
today. The street, the lobby and the foyer views are where the two meet. That is integration step 8, and it must be
measured there.

**Not measured:** the game's street views and its lobby views; the page and the city together (the integration is not
done); Jack's laptop in a visible window.

## 7. Weak points (honest) and questions for Jack

**Weak points:**

- **The stand-in city is boxes.** It tests the engine at full scale, not the look: the windows are drawn by the shader, the
  houses are gables, the ground is painted. The real look comes from the sections, drawn by the kit.
- **The kit's ring is only as fine as a tile.** A 250 m tile is all kit or all boxes, so the triangle budget cannot cut
  below the tiles round you. In the 9th Street canyon, 111 kit buildings stayed at full detail with the ring at 60 m.
  Per-building kit levels would fix it, at the cost of rebuilding a tile's pool as you walk.
- **No occlusion culling.** In a canyon street, the towers behind the first row are drawn although they cannot be seen.
  A per-block occluder test (block outlines as occluders, a coarse depth from the near tiles) is the next step for
  downtown.
- **The water is flat.** It is a colour on the ground at the city's datum, and the shore is a wall. There is no sea level
  below the land, no waves and no reflections. Bridges are decks over painted water.
- **The ground has no height.** The whole city is flat at y 0.71, apart from bridge ramps. There are no kerbs outside
  Broadway, and no hills (Florida, so this is mostly right).
- **Mid and far ground.** The mid tiles' ground is a 2 m-a-pixel canvas, and beyond that the ground is the 10 m raster.
  Road markings vanish past 330 m.
- **First uploads still cost.** A new tile's geometry is uploaded the first time it is drawn, outside the engine's
  measured budget. Ground textures are uploaded inside it, one a frame. The kit's first draw compiled its shaders, which
  took 400 ms, until the test page warmed them behind the card. The game must warm them the same way (`perfWarm`).
- **Frame-time spikes in the tours** that the engine's work does not explain: render stalls of 50–300 ms. They appeared
  while other helpers' Chrome sessions shared the GPU. They need measuring again in a visible window on Jack's laptop.
- **A street-lot section costs about 1 s when it loads.** s08's 7,325 houses are expanded in one go (941 ms), and the streets network is prepared on first use. It belongs behind a loading card, or in a worker.
- **One kit call cannot be split.** A pool add is chunked into 40 placements a step, but a single step still ran to 8–12 ms now and then (that, or a garbage collection), past the 4 ms budget.
- **Every tile build is generated in the page.** No baked data is used yet: the section format allows a baked `far` GLB,
  but the engine does not load it.
- **`furniture`, `parking` and `ground` from the sections are kept but not drawn.** That waits for the streets kit
  (`assets/city/streets.js`) to plug in.

**Questions for Jack:**

1. **What the Broadway far-row fronts do where the five side streets meet them.** Either the streets stop at the fronts,
   or the fronts are re-laid round the streets.
2. **Are the two "sides" one page in the city?** Walking out into the city does not reload today. Coming back in through
   the Van Wezel still reloads the page behind its card.
3. **15th Street through Founders Park.** It runs between the park's two blocks: a park drive (the default for now), a
   footpath, or a full street?
4. **The city's name.** It was still open after the map.
