# Carol Morsani Hall — the back of house

Jack (2026-12-22): *"start a helper to build out the backstage area of the Carol Morsani hall."* Beetlejuice goes on this
stage next (the Beetlejuice preparation is on branch `beetlejuice-prep`, `docs/beetlejuice-production.md`); this file is
what that wiring job needs: the stage's real measurements, the space built for the set, the line sets and their API.

Code: `assets/carol-morsani/backstage.js` (a plain script, three.js handed in, no imports) builds it; `midtown.html`
section **THE FOURTH HOUSE: BACKSTAGE** loads it, cuts the model, hangs the doors, gates the drawing and checks it.
Console: `MIDTOWN.carolMorsani.backstage` (`.built`, `.api`, `.flies`, `.curtain`, `.iron`, `.check()`, `.gate()`, `.view(id)`).

## The frame

Everything here is in the hall's own **turned** frame — the frame of `CMH.root` and of every mesh of the model, the frame
`beetlejuice/scenery.js` also uses (no offset): the proscenium's middle on the stage floor at the origin, **deck y 0**,
**upstage +z**, the house −z, **+x stage right** (house left), metres. Put anything under `CMH.root` and these numbers hold.

## What the model had (measured with rays, 2026-12-22)

| | measured |
|---|---|
| proscenium opening | x ±9.15 (**18.3 m**) × **12.2 m** |
| proscenium wall | **z 1.2 … 2.2** (1.0 m thick), running out to x ±20.3 |
| stage house inside | x ±16.75 (**33.5 m**), z 2.2 (the wall's upstage face) … 16.15 (back wall's inside), **13.95 m deep** |
| stage house walls | 0.5 m (outside x ±17.25, back z 16.65); roof underside **y 29.75** (top 30.25) |
| deck | a solid slab y −1.6 … 0, x ±17.0, z −2.2 (apron edge) … 16.2; nothing under it |
| the house | front aisle y ≈ −0.9; its side walls x 17.6 … 18.0 up to z 1.2; the lobby's back face z −2.0 (|x| ≤ 29.5, from y 2.9) |
| around it | nothing at all beside or behind the stage house: no ground, no walls (the street's wedge blocks end at x ±29.55, z 16.7) |
| no pit | the front row is about a metre from the lip; no orchestra pit or lift was added |
| grid | **not modelled** — built here at **y 27.5** (channel tops; head blocks 27.62). Not 27 as the Beetlejuice doc assumed. |

`docs/beetlejuice-production.md`'s own measurements agree on the opening (±9.15 × 12.2), the deck and the walls, **with one
correction that matters**: it treats the proscenium as a plane at z 1.2 and puts the sign at z 1.6 and the show curtain at
z 2.0. Those are *inside the proscenium wall* (z 1.2 … 2.2): nothing can fly there. The first line set is at **z 2.75**
(line 1; the iron and its smoke pockets take z 2.26 … 2.56). See "What has to move" below.

## Which side of the street

Carol Morsani Hall is on **THE SIDES' Van Wezel side** (it stands past the Van Wezel). `bldWhere` says `'cm'` anywhere in it
(lobby, hall, stage, the new back of house, the lane) and `sideOfWhere('cm')` is `'vw'`: its views carry a ↗ on the Midtown
page and walking into it from Midtown crosses. **The backstage is built only on a page that is not the Midtown side** (the
Van Wezel's, and the fixed `?production=` pages); `?cmback=0` never builds it. On the Midtown page the hall stands as before.
A Beetlejuice production would load on the Van Wezel side the same way (or the wiring job gives the hall a side of its own).

## What was built

Everything wraps the stage house inside the lobby's own width (|x| ≤ 29.5): a side block each side (z −2 … 16.65), a rear
block behind (z 16.65 … 28.65) with the **rear stage** standing out of it to z 31.35 and 14.55 m tall, two floors (stage
level y 0, first floor y 4.5, roof 9.8), a basement under the stage (y −4.2), and a **back lane** at the truck's level
(y −1.2; the site falls to the river behind, as the real Straz's does), walled, a gate at its east end.

**Stage house**: walls lined in black-painted block; the deck (black boards, spike marks, the centre line, glow tape, the
wagon's and the attic's lanes taped); the **iron** (safety curtain) in its smoke pockets, stored up, its line painted; a
**fly gallery** stage left at y 8.3 with the locking rail on its edge (double purchase: the arbors travel half the battens'
travel, all above the gallery), a caged ladder up; the **loading gallery** at 25.2 with stacked bricks; the **grid** at 27.5
(channels, loft-block wells, head blocks); **53 line sets** (below); work lights hung under the grid; blue running lights on
the walls; the **prompt desk** (standing; monitors, cue-light station, prompt book, headset, lamp) down stage left against the
proscenium wall; prop tables (stage left upstage; stage right in the side stage); a road case, the ghost light, cable along
the walls; QUIET PLEASE, SL/SR, IRON LINE, PASS DOOR signs. Openings cut in the model: the back wall (rear stage), stage right
(side stage), stage left (the bay), two upstage corner doors to the crossover, a pass door each side.
**Rear stage and scene dock** (x ±10, z 16.71 … 31.05, 13.95 high, black deck): two roll-up dock doors in its back wall (dock 1
open onto a 48 ft trailer, dock 2 shut), dock plates, bumpers; road cases, a genie lift, a pipe rack, counterweight bricks on
pallets, a pallet jack — all in the 3 m strips each side; the middle (x ±7) kept clear and marked WAGON PARK.
**Side stage** (stage right, x 17.31 … 29.2, z 2.26 … 16.71, 9.2 high): a stored wagon, a rack of flats, a stair unit.
**Stage-left bay** (x −24.25 … −17.31, z 2.4 … 13.6, 6.9 high): empty, for the attic; the toilets' doors and the quick-change
room's door in its west wall. **Crossover** (z 16.71 … 18.65, the full width; its middle is the rear stage's mouth) with the
call board; **a crossover under the stage** when the rear stage is full: a stair down each side (24 risers) and a passage
into the **trap room** (posts, the deck's joists, four traps seen from below, a scissor trap lift, stored risers, a bench).
**Stage-level rooms**: the **stage door** (street door and stoop onto the lane, the doorman's booth with its window and
monitors, the company sign-in board, call board, mail cubbies, bench), the **green room** (sofas, rug, coffee table,
kitchenette, the show relay on the wall, a table, a plant), the **crew room** (lockers, table, couch, kitchen corner, duty
board), the **electrics shop and dimmer room** (five dimmer racks, workbench, fixtures on shelves, cable reels, a ladder),
the **prop room** (shelving, a prop table with taped outlines, a cart; doors to the stage-left wing and the crossover), the
**quick-change room** (two curtained booths, a rack), two stairs up (switchbacks, 26 risers). **First floor**: dressing rooms
1–4 (bulb-ringed mirrors, counters with their clutter, rails, sofas, basins), the **women's and men's chorus rooms** (five
places each, a long rail, lockers), **wigs and make-up** (heads on shelves, two places, the drying cabinet), **wardrobe**
(three sewing machines, cutting table, racks, washer and dryer, dress forms, bolts), the **production office** (desks and
screens, a production table, the load-in whiteboard, printer, shelves), the **band room** (an upright piano, chairs and
stands, cases, lockers), corridors with rails, route signs, posters (made-up shows), extinguishers. **Front**: a pass door each
side through the proscenium wall (x ±13.55 … 14.45), a landing and five steps down to the front aisle on the house side. The
spot booth (the model's, built in THE SPOT BOOTH) stays the follow-spot and control position; no FOH mix position was added.

Looks: one unlit material per texture (the CC0 library in `assets/understudy/textures-s/`: black painted planks, plywood,
sheet metal, brushed metal, velvet, carpet, worn wood floor, painted shutter, hessian, fabric, leather, cherry, brick, painted
wood, rubber; plus painted block, concrete, vinyl tile and velour drawn on canvases), the light baked into the vertex colours
per room (ceiling tubes, mirror bulbs, work lights, wall packs, blue running lights; a corner shade), bevelled boxes for
furniture. Nothing was downloaded.

## The space for Beetlejuice (asked → built)

| asked (`beetlejuice-production.md`) | built | margin |
|---|---|---|
| rear stage 14.4 w × 13.4 d × 13.6 h | **20.0 w** (x ±10) × **14.34 d** (z 16.71 … 31.05; 14.9 from the back wall's inside) × **13.95 h** clear (lights hang to 13.65) | w +5.6, d +0.9, h +0.05 under the lights |
| its opening 13.9 w × 13.1 h | **14.0 w** (x ±7.0) × **13.15 h**, through the back wall z 16.15 … 16.65 | +0.1, +0.05 |
| house wagon parked z 17.0 … 29.98 (13.6 w × 12.76 h) | fits; to z 31.05 | 1.07 behind it (0.47 if the set line moves to 3.6, below) |
| stage-left bay 7.0 deep (x −17.25 … −24.25), z 2.8 … 13.3, 6.6 tall | bay **x −17.31 … −24.25**, z 2.4 … 13.6; **opening in the wall z 2.8 … 13.3, 6.6 tall**; bay ceiling 6.9 | attic parked x −11.0 … −24.06, z 3.0 … 13.0, 6.30 tall: 0.19 to the bay's wall, 0.3 under the opening's head |
| stage-right bay 1.4 deep, z 2.8 … 13.0 | the **side stage** (x 17.31 … 29.2) behind an opening **z 2.8 … 14.5, 9.0 tall** | closet to x 18.32 and bedroom to 17.92 go 1.1 / 0.7 into it |
| four electrics at 13.6 | lines 3, 13, 26, 39 (z 3.25, 5.75, 9.0, 12.25) in at **13.6** | their units hang ~0.75 under the pipe: **0.09 m over the houses' 12.76** — tight; 13.8 would give 0.3 |
| grid ≈ 27 | **27.5**; battens fly 1.0 … 26.0 | a cloth 11.5 tall out at pipe 26 has its bottom at 14.5 |

**Nothing had to be shrunk.** Two things in the Beetlejuice doc **do not fit as written**:
1. **The sign (z 1.6) and the show curtain (z 2.0)** are inside the proscenium wall. The first places they can fly are line
   1 (z 2.75 — the house curtain's: take it, the Palace replaced the house curtain anyway) and line 2 (z 3.0). Then **every
   set's downstage face moves from z 3.0 to about z 3.6** (+0.6): the houses then run z 3.6 … 16.58, 0.43 m into the back
   wall's opening (free: it is open), and park at z 17.6 … 30.58 (inside 31.05).
2. **The 1st electric at z 2.6** is downstage of line 1: it goes on line 3 (z 3.25). The others are within 0.05 of where the
   doc put them.
The show portal at z 0.5 … 1.1 is *downstage* of the wall, on the apron: it can stand there (on the deck, in front of the iron).

**What the house hang does that Beetlejuice must change** (all through the API below): the legs (lines 4, 15, 28, 41: x ±8.3 …
11.5 when in) stand in the attic's lane — fly them out, or re-hang; the borders (lines 5, 16, 29, 42) come in to 9.6, under the
houses — out or ≥ 13.9; the upstage black (line 49, z 14.75) is inside the houses' depth — out; the rear stage's black is line
53 (z 15.75, 15 m wide, 13.5 tall, out by default) — **the doc's drape at z 16.1 can't be hung there** (the back wall's inside
is 16.15): use line 53. The doc's one masking leg at z 7.85 SR: line 22 (z 8.0) or 21 (7.75).

**The people's ways round the set**: the crossover behind the stage runs through the rear stage's mouth (z 16.71 … 18.65); with
the wagon parked there it is blocked, and the signs on the crossover say so — **the crossover under the stage** (stairs down at
x ±15.8 behind doors off the crossover, passages under it, the trap room) is the way round. The corner doors (x ±15.0) open
into the stage (out of the crossover). The prompt desk is a standing desk at x −12.3 … −10.5, z 2.27 … 2.97 — downstage of
the attic's lane (z 3.0 …); the stage-left prop table is upstage of it (z 14.85 … 15.75); stage right's prop tables are in the
side stage past its bay (x ≥ 18.95). The **tapes on the deck**: the wagon's edges at x ±6.85 from z 3.6 to 30.95 (white), the
attic's lane edges at z 3.0 and 13.0 from x −6.8 to −24.2 (yellow).

## The line sets (`MIDTOWN.carolMorsani.backstage.flies`)

53 single-purchase counterweight sets, double-purchase arbors on the stage-left wall, the locking rail on the fly gallery.
Line *n* (1-based) at **z = 2.75 + 0.25 (n − 1)** (2.75 … 15.75); batten a 48 mm pipe **20 m** long (x ±10); pipe height
from **1.0** (or its load's own lowest: its bottom on the deck) to **26.0**; default speed 1.2 m/s; nominal 450 kg a set.

| line | z | hung (house hang) | in (pipe) | starts |
|---|---|---|---|---|
| 1 | 2.75 | HOUSE CURTAIN (red velvet, 19.8 × 13.0) | 13.03 | out (26.0) |
| 2 | 3.00 | GRAND BORDER (red velvet, 2.2, gold fringe) | 13.4 | in |
| 3 | 3.25 | 1ST ELECTRIC (27 profile spots, a multicable) | 13.6 | in |
| 4 | 3.50 | LEGS 1 (black velour, 3.2 × 12.0, x ±8.3 … 11.5) | 12.03 | in |
| 5 | 3.75 | BORDER 1 (black, 22 × 3.0) | 12.6 | in |
| 13 | 5.75 | 2ND ELECTRIC | 13.6 | in |
| 15, 16 | 6.25, 6.50 | LEGS 2, BORDER 2 | 12.03, 12.6 | in |
| 26 | 9.00 | 3RD ELECTRIC | 13.6 | in |
| 28, 29 | 9.50, 9.75 | LEGS 3, BORDER 3 | | in |
| 39 | 12.25 | 4TH ELECTRIC | 13.6 | in |
| 41, 42 | 12.75, 13.00 | LEGS 4, BORDER 4 | | in |
| 49 | 14.75 | UPSTAGE BLACK (21 × 12.5) | 12.53 | in |
| 51 | 15.25 | CYC (21 × 12.5) | 12.53 | out |
| 53 | 15.75 | REAR STAGE BLACK (15 × 13.5) | 13.53 | out |
| the rest | | empty pipes | | out (26.0) |

```js
const F = MIDTOWN.carolMorsani.backstage.flies;
F.lines            // [{ n, z, label, kind, y, in, out, low, group, ... }]
F.fly(n, y, speed) // → Promise, resolves on arrival; moved by the frame's dt (api.tick, never a timer)
F.flyIn(n), F.flyOut(n), F.set(n, y)   // n a number or the label ('HOUSE CURTAIN')
F.hang(n, object3D, inTrim)            // object's position: x along the batten, y from the pipe (negative below), z 0 at the pipe
F.state(), F.spec                       // { count, firstZ, spacing, batten, inMin, outMax, grid, speed, rated }
MIDTOWN.carolMorsani.backstage.curtain.open() / .close() / .state
MIDTOWN.carolMorsani.backstage.iron.drop() / .raise() / .state
```

Hung objects and flown goods are `userData.noCollide` (the walk passes through soft goods; the pipes are not walls). The
battens, lift lines and arbors are instanced meshes updated as lines move.

## Cost

Built once at load on the Van Wezel side: the script is fetched beside the models (~110 KB); the build ~0.3 s and the model's
cuts ~0.08 s on this machine; 274k triangles, ~91 meshes (one a zone and material, plus the flown goods and instanced
pieces). Drawn by zone — `stage` (the stage house and the open spaces off it: also seen from the hall), `back` (the rooms),
`under` (the basement), `shell` (the outside: from the lane, or from over its roof out of doors) — each on camera layer 0
only where it can be seen and layer 31 otherwise; the doors' leaves by `visible` (TRAPS). While the camera is inside the hall
or its back of house, CAROL MORSANI'S CULL hides the rest of the street for the frame (as HOUSE 1'S CULL).

## The check (`MIDTOWN.carolMorsani.backstage.check()`, a row in `MIDTOWN.checkAll()`)

Every room's floor under the walk; every room reached on foot from the stage door (and the stage from the house through each
pass door) with the walk's own step, doors open — and each route stopped with its own door shut; the crossover under the stage
walked end to end; all 53 lines flown to both ends inside the stage house and under the grid; one flown by `tick(dt)`; the
house curtain in and out; the iron down and up; every vertex of the build inside its volumes (the side and rear blocks, the
rear stage, the stage house, the lane, the pass doors' steps); nothing of the model, the street or the other houses (what the
walk collides with) inside any room; the zones drawn from Broadway, house 1, the Van Wezel's hall (none), the hall (stage),
the crossover, the trap room. On the Midtown page it says it is not built there.

## Weak or not done

- No orchestra pit or pit lift (the model has none; the front rows are a metre from the lip).
- The fly gallery and the loading gallery are reached by caged ladders the walk cannot climb; no lift between floors.
- The roll-up doors don't move; dock 1 is open, dock 2 shut. The toilets are shut doors.
- The lane is a sunken yard that ends at walls and a gate (the world has nothing behind the north row).
- The stage's light is baked (work lights on); a show's rig will want the real lights (the models are MeshStandard).
- Nobody walks here yet (the crew and company of a production are the wiring job's).
