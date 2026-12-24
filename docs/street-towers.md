# The towers of Broadway

Jack, 2026-12-24: "make it so all the buildings including the trapdoor are rreally tall buildings"; "also pick some other buildigns
that i can buy floors or the entrie building."

48 towers of 15 to 40 storeys in `assets/street/towers/`: 33 over the old fronts of the two rows, 4 on the blocks that close the street's
ends, 3 over the shops east of the Van Wezel, 5 round the kart courtyard, 3 for the theatres.
The Trapdoor's own tower is NOT here (its own helper builds it). Look at them alone: `street-towers.html`.

## The lines midtown.html needs (the same three for both sides of THE SIDES)

1. In the start-up, straight after `MIDTOWN.street = STREET_API;`:

```js
  import('./assets/street/towers/index.js').then(m => m.build({ THREE, scene, side: SIDES.side, clock: hsNowMs, quality: () => PERF.lite >= 1 ? 'low' : 'high', street: stBuilt, camera, renderer })).then(T => { STREET_API.towers = T; requestRender(); }).catch(e => console.error('street towers: not built —', e));
```

2. In the frame loop, straight after the `if (ready && stTick(dt)) moving = true;` line:

```js
  if (ready && STREET_API.towers && STREET_API.towers.update(dt)) moving = true;
```

3. In the checks' list, straight after the `['street', 'both', …]` row:

```js
  ['street.towers', 'both', M => M.street.towers ? M.street.towers.check() : { pass: false, summary: 'street towers: FAIL not built' }],
```

`MIDTOWN.street.towers` is then the handle. Nothing in the page has to be hidden or shortened.

## How it sits on the old street

- `street` is `MIDTOWN.street.built`: its frame (`F.P`, `F.uw`), its `regions` (each front's plan and height), `wB`, `mats` (the light) and
  `group` (the towers are shown and hidden with it, so indoors they cost nothing). The towers are a group of their own in the scene,
  `'street towers'`: not a child of `'street'`, whose check reads a geometry off every child.
- **A shop's front** keeps its shop, sign and awning. From 5.1 m over the pavement the tower wraps the old upper floors (0.52 m proud
  of them), so the old windows are inside it and need no hiding.
- **A theatre's front** (SHUBERT and the rest) stays whole; its tower stands 5 m or more back over its roof.
- **Our three theatres**: `THEATRES_ON` at the top of `plan.js` is the one switch (also `?theatretowers=0`, or `build({ theatres: false })`).
  The Midtown block's tower stands over the block from 18.3 m, 10 m back from its front; the Van Wezel's stands on the open ground
  between the Midtown block and its stage house; Carol Morsani Hall's stands on the back of the plain wedge block west of it, clear of
  the mural. This is the assistant's reading of "all the buildings". None can be walked into.
- A lot is found by its row and its middle (`'s-41'`: south, u −41), within 3 m. If a front is not there its tower is left out and
  `check()` says so.

## The Trapdoor

Nothing stands over its footprint, or above the old roofs within 6.2 m of its west or east wall (`CORE_BAY`): the bay for its stair-and-lift
core, whichever side it takes. `buildings.json` → `trapdoor` has the footprint, both bays and the neighbours' heights. Its old
neighbour to the west ("front at u -57", roof 23.4 m) is the one low building left on the street, because it is in that bay.

## The kart courtyard

Five towers stand behind the backs already there: three to the north, one west, one east, none to the south. The tests cast rays from
24 points in the yard. With the game's own fixed sun, 71 % of the yard is sunlit (83 % before). It keeps 34 % of an open sky (55 % before).
By real suns, spring and autumn afternoons are mostly shade, as in any midtown yard; the page draws no such shadows. The Trapdoor's own tower
stands directly south and is not in these figures: the lower or slimmer it is, the better for the yard.

## What it offers

| | |
|---|---|
| `update(dt, t)` | every frame, off the frame's dt; true when the picture changed |
| `setNight(x)` | 0 to 1 by hand; `null` follows the street's own light |
| `setFloorState(id, floor, s)` | `'let'`, `'empty'`, `'yours-let'`, `'built'`, or `null` for as it was; floors 2 to the top (1 is the shop) |
| `floorStates(id)` | what has been set. Not saved: the money helper sets them again at each load |
| `buildings`, `towers` | those he can buy, with their boards; all of them |
| `check()`, `stats`, `dispose()` | |

`let`: lit and changing. `empty`: dark, no blinds, bare to its columns. `yours-let`: well lit, a thin pale line along the sill.
`built`: every window lit warm, a gold line along the sill. The lines show by day too.

**`buildings.json`** (written by `node assets/street/towers/make-data.mjs`; never by hand) has the six buildings to buy: id, name, address, side,
position, floors (count, floor to floor, square feet by band), type, age, and the board by the street door, whose lower half is blank
for a notice. No prices. The shop on floor 1 is marked not for sale.

## How it is drawn

- One shader for everything (`look.js`), unlit as the street's are, on the street's own sun, sky and night. No lights, nothing in the shadow
  pass, so the towers cannot darken the street. Windows are drawn in the shader: set back in the wall, with bars, blinds, a mirrored
  sky and skyline, and a room behind a lit one.
- At night offices go by the half floor and flats one by one; the share lit follows the show clock and the weekday, and each window thinks
  again now and then. Crowns are floodlit; towers over 118 m have a red light.
- The page's camera ends at 200 m and its sky dome (165 m) covers what is behind it, so the material is marked transparent (drawn after
  the dome, without blending) and depth past 150 m is squeezed into what is left.
- Twelve stretches, a mesh each. A stretch's piers, cornices, balconies and fire escapes are a second mesh, built one tower a frame when the eye
  comes within 165 m and let go past 215 m (45 and 70 m at low quality). Both sides of THE SIDES can be walked end to end, so both build
  the same street; the fine work is what is held back.
- An eye inside a tower (the orbit view can go there) sees through that tower.

Budget (`BUDGET` in `index.js`): 120,000 triangles and 40 draws; at low quality 45,000 and 24.

Tests: `node assets/street/towers/tests/run.mjs`. `street-ref.json` is the street as measured in the running page on 2026-12-24; measure again if
the fronts or the halls move.
