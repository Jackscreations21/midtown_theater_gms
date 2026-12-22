# The auditoriums' detail

Jack (2026-12-22): "i also want to make the theaters more detailed" — he picked the auditoriums among the areas; his standing
note is that generated 3D reads "blocky and dull". This round replaced every house's seats, the worst offender in all four,
and lit the aisles and exits. Branch `auditoriums-detail`.

## What is where

| File | What |
|---|---|
| `assets/auditoriums/common.js` | the shared kit: THE CHAIR, row ends, plates, aisle lights and their pools, EXIT signs, row finding |
| `assets/auditoriums/van-wezel.js` | the Van Wezel's 1,778 stalls seats; the model's arm blocks out of a drawn copy of `house_lit`; EXIT over its 26 stalls doors |
| `assets/auditoriums/carol-morsani.js` | Carol Morsani's 3,203 seats (THE CHAIRS' boxes hidden once shown); rows lettered per tier |
| `assets/auditoriums/midtown-scan.js` | house 1 and Theatre 2 (the same scan): chairs over the scan's lumps on the audiences' seat maps; EXIT over the house doors |
| `assets/auditoriums/textures/` | `fabric.jpg`, `wood.jpg`, `carpet-*.jpg` (512 px), made by `tools/auditoriums-textures.py` from the CC0 library already in the repository |
| `assets/auditoriums/CREDITS.md` | where each texture came from |

In `midtown.html`: THE AUDITORIUMS' DETAIL: THE LOADER and the Van Wezel's registration at the end of THE THIRD HOUSE: THE
HOUSE AS IT IS; Carol Morsani's at the end of THE FOURTH HOUSE: THE CHAIRS; house 1's and Theatre 2's just before THE FOURTH
HOUSE: CAROL MORSANI HALL (after THEATRE 2'S AUDIENCE — they read THE MIDTOWN AUDIENCES' seat maps).

## How it loads

`audDetailHouse(key, { file, near(p), ctx(), dim(b), sync(b), taken() })` registers a house. `audDetailTick` (on every drawn
frame, through `lxDrawn`) asks for the module the first time `near` is true for the camera (the Van Wezel: the building's box;
Carol Morsani: `cmhWhere`; house 1 / Theatre 2: `bldWhere`). The module's `build(THREE, ctx)` returns `{ group, lamps, dimmed,
textures, tick, swap, stats }`; the loader waits for the textures, compiles both groups with `renderer.compileAsync` BEFORE they
are in the scene (no program is compiled in a frame), adds them, then calls `swap()` (the model's seat boxes made collision only
— `VW_GLASS_BLOCK`, `visible: false` material — or THE CHAIRS' group hidden) so there is never a frame with no seats.

`MIDTOWN.auditoriums.state()` lists each house's state, its build stats and its error; `.load(key)` loads one by hand.

## The chair

Its own frame: the origin on the floor under the middle of the seat pan, +z to the stage, +x the sitter's right. A curved padded
back (an extrusion of a band concave to the sitter, bevelled top and bottom, raked 0.2 rad) in a thin shell; the left end
standard (a side elevation with rounded corners, bevelled) with a wooden armrest (the neighbour's left one is this seat's
right one); the seat pan (a bevelled rounded rectangle) and its shell on a hinge, 1.38 rad up when the seat is empty and down
when someone sits. About 2,050 triangles; six instanced draws a house (backs, frames, armrests, pans, pan shells, and the
mirrored pair of end panels), plus one draw of plates, one of lamps, one of pools.

A row's end gets an end panel (taller, capped in wood) on its aisle side, the row's letter on a brass plate, an amber aisle
light low on its face and a soft pool on the aisle's floor (additive, `forceSinglePass`). Every seat has its number on a plate on
the back of its shell, for the row behind. Rows are chains of lateral neighbours (`rowsOf`); lettered from the stage back (per
tier at Carol Morsani; no I), numbered from house right (the Van Wezel's 101 on, as continental rows run wall to wall).

## Light

The halls are drawn unlit with their light baked in (the GLBs' vertex colours, the scan's photographs). The detail is drawn the
same way: `MeshBasicMaterial`, the CC0 textures, the light baked into vertex colours off the normals (the halls' `VW_LIGHT`) and
an occlusion toward the floor. It dims with each house's own house lights: the Van Wezel's `vwHam.dims`, Carol Morsani's
`BJS.hallMats` (bjHouseDim), house 1's and Theatre 2's `houseMats` (the House light slider and the shows' fades). The aisle
lights, their pools and the EXIT faces are in materials none of those see: they glow with the house out. No show's cues or rig
were touched.

## Rules kept

Seat positions, facings and widths are the seat maps' (the Van Wezel's cushions via `vwAudSeats`, Carol Morsani's seat table,
the Midtown audiences' maps): the audiences sit in them. The walk's grid is unchanged: the model's seat boxes stay in it, none of
the detail is in it (`userData.noCollide`, top-level names no regex of `colliderMeshes` takes). The Van Wezel's `house_lit` keeps
its own mesh (collision only); a copy without the 21,336 triangles of its arm blocks is what is drawn.

## Not done yet (next)

- Room surfaces: balcony-front rails and mouldings at Carol Morsani, the Van Wezel's door canopies (still plain boxes), carpets
  (the patterned textures are made but not laid: the aisles' outlines need measuring), handrails at the steps.
- Light from real fixtures: warm pools from the downlights/coves at house half.
- The scan's front-row lumps show under the pans in house 1 / Theatre 2 (a riser kick panel would hide them).

## Cost (measured 2026-12-22)

Headless Chrome, 1600 × 900, pixel ratio 1, uncapped rAF, `?production=none&openings=0`, Chrome at below-normal priority, the
detail toggled off and on in ONE page (`MIDTOWN.auditoriums.show(key, on)`), median ms a frame over 2.5 s, twice each:

| House (rear stalls) | off | on | draws off → on | triangles off → on (both passes) |
|---|---|---|---|---|
| Van Wezel | 14.4, 13.1 | 14.1, 13.0 | 401 → 411 | 9.5 M → 13.1 M |
| Carol Morsani | 6.7, 7.4 | 7.0, 7.3 | 196 → 204 | 7.0 M → 13.3 M |
| House 1 | 21.2, 21.1 | 21.0, 20.1 | 564 → 576 | 11.8 M → 12.6 M |
| Theatre 2 | 17.4, 20.8 | 22.2, 23.8 | 579 → 591 | 11.9 M → 12.7 M |

Theatre 2's pair is noisy (its "off" runs differ by 3.4 ms on their own; its set was loading in that page). Memory: the four
modules' geometry is one chair (~2,050 triangles, five parts) instanced per house plus merged plates and lamps; textures 5 × 512 px
JPEGs (~0.2 MB on disk, ~5 MB on the GPU with mipmaps) shared by all houses, and a plate atlas per house. Not measured: with a full
audience and a show playing (the numbers above are empty, show stopped).
