# The Worst-Kept Secret: the sets

The owner's spy comedy, for the Van Wezel's stage. Two modules drive its scenery, to one plan (`assets/worst-kept-secret/plan.js`: the stage's
sizes, the line sets, the stores, the running order, who has the floor in each change, the look). Look at them with
`tools/worst-kept-secret-see.html` (a plain box of the stage, stand-in light; `?both=1` adds the indoors) or
`node tools/worst-kept-secret-see.mjs steps.json` (headless, port 9387, server 8387).

## Outdoors (`outdoors-scenery.js`)

The square, the bus stop, the fete, the fete after dark. `outdoors-plan.js` holds every place, move, cue and mark: change a move there.
`outdoors-fete.js` builds what moves, `kit.js` the materials, plants and geometry (both modules may use it).

**The look** is a real small English market town (the owner, 2026-12-31: "more like a small town then a village"): `outdoors-town.js`, photographed brick, slate and
paving. The first design, a storybook village, is `outdoors-village.js`, which also still builds the sky, moon, postbox, phone box and duck; `build({ look: 'village' })`
puts it back. Both stand on the same places and footprints, under the same ids, so nothing else changes:

| id | village | town |
|---|---|---|
| thatched | thatched cottage | Hartley's Bakers |
| gabled | gabled house | Parrish & Son, ironmongers |
| row | almshouses | a terrace |
| church | church tower | the town hall, with the clock |
| inn | the Tired Duck | the Tired Duck |
| stores | village stores | the post office |
| pond | duck pond | a stone basin, with the duck |
| yew, cherry | yew, apple tree | plane trees |
| hills | hills | the town's roofs |
| woods | woodland | brick side streets |
| leavesA, leavesB | leaf borders | a black border with two boughs; a sky border |
| portal | two oaks | a moulded frame |

`look: 'main-street'` is an American version made for a picture; `tools/worst-kept-secret-looks.js` holds two more (a surveillance board, a video wall).

### What never moves
Sky cloth (line 47), the roofs' cut cloth (43), two borders (12, 24), the portal (z 0.47 to 0.55, in front of the house curtain), brick cloths tied over the house's
black legs, the ground cloth, the five buildings and the town hall with its working clock, two trees, the basin, postbox, phone box, bus shelter. All of it is
upstage of z 4.6, but for the shelter. The moon box (line 46) waits behind the roofs and rises on its line.

### Where the rest lives, and how it gets on

| Piece | Kept | Moved by |
|---|---|---|
| Four hedges (one hollow, with shoes) | stage-right bay 3; from the intermission, the upstage right corner | one each, by the gap right of the bakery |
| The bus | stage-right bay 2 | drives itself |
| Cake, jam | upstage right corner | two each |
| Tombola, hoopla, coconut shy | stage-left bay 2 | two each |
| Bandstand | stage-left bay 2 | four |
| Tea tent | stage-left bay 3 | four, by the gap left of the post office |
| Bouncy church | rolled up on its trolley, upstage right | two; a blower lets it up where it stands |
| Marquee; bunting and lamps | lines 18 and 22; lines 8 and 17 | the flies |
| Trestle and chair; the packed pile | upstage right corner | two each |

### The changes (seconds of the moves; add 4 before for the actors and 4 after for the crew)

| After | Outdoors' part | Whole change |
|---|---|---|
| Act One 1 | the hedges off, 0 to 21 | 24 |
| 2 | nothing | 24 |
| 3 | one hedge on, 11 to 30; night to morning | 30 |
| 4 | the hedge off, 0 to 19 | 24 |
| 5 | nothing | 24 |
| the intermission | the fete built, 1:40 to 5:22, behind the curtain | 15 minutes |
| Act Two 1 | five stalls off, 0 to 24; the tent slid right, 7 to 13.5 | 28 |
| 2 | the tent across to the left, 10 to 18 | 28 |
| 3 | the tent back; tombola, coconut shy, trestle, packed pile on, 3 to 28; the lamps lit | 28 |
| 4 | the strike: flown things out by 10, the church let down by 13, everything off by 33; the hedge on, 31 to 54 | 54 |

The bus takes 8.5 s to come on after its cue and 10 s to back away; its doors are open 9.8 s after the cue.

### Liberties
- The bus is a whole short coach (4.1 m), not a cut-off front half: from the side seats the cut would show. Its door is on the side the house sees; an
  English bus has it on the other.
- The figure on the town hall roof is a cut-out on a hinge behind the battlements, with a real lamp.
- After dark there is one coconut because the others were taken off in the wings.

### Check
`check()`: the budget (120,000 triangles and 60 draws a scene, this module's part), nothing through a wall, over a stair hole, through anything else on stage, or
through the places where the indoors' wagons stand; no push faster than 1.7 m/s; every mark on a floor and clear; free line sets; seek = play. It steps every
change at half a second. It does not know the indoors' wagons WHILE THEY MOVE. Things that brush in the wings are listed and do not fail.
