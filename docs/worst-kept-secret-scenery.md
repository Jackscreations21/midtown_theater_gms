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

## Indoors (`indoors-scenery.js`)

Finch's tea room, the town hall's function room, Dot's back garden (which turns into the Blue Lamp Club), the login screen and the falling code. Built as a real
small town (brick, quiet paint, worn boards), at the owner's word of 2026-12-30: `TOWN` in `indoors-kit.js` is the palette. `indoors-plan.js` holds
every place, store, move, trick and mark: change a move there. Look with `tools/worst-kept-secret-indoors.html` (`?both=1` adds the outdoors).

### Where it lives, and how it gets on

| Piece | Kept | Moved by |
|---|---|---|
| The tea room: one wagon, 4.0 x 2.4, 5.2 high. The street front and the inside are two sides of one wall; two side walls hinge out once it stands | plays on stage; stage-left bay 1 when off | four; it turns on `shopTurn` |
| Three tea tables, their six chairs | against the stage-left wall | two a table, one a chair |
| The hall's end wall; ceiling beam and lamps; string of flags; hatch; kitchen behind it | lines 15, 6, 4, 7, 10 | the flies |
| Twelve hall chairs | two to a stack, just off stage right | the townspeople themselves in scene 3; the crew after |
| Two folding rostra, a step, the trestle table | stage right beyond the stair hole. Rostra and table travel on edge | two each, the step one |
| What lies on the table; the map on its easel; the chair under the lamp | far right; stage-left wall | one each |
| Dot's garden: a wagon 3.7 x 1.86 | stage-right bay 1 | four |
| Washing line; club sign | lines 10 and 7, hung there in the intermission when the kitchen and hatch are let go | the flies |
| The hedge the Inspector hides in | stage left, in front of the stair hole | two; whoever is in it walks it off |
| The desk | on the hall's orchestra lift, which must stand at STAGE | the lift |
| The login gauze, the code cloth | on rollers over the opening, z 0.60 and 0.625 | rolled |

The ways on: right, a lane 0.86 m from the proscenium line (the show's screen is in at 0.60: nothing comes nearer), between the rollers and the bus shelter, for things under half a metre deep; left, a lane at 1.0 m.
In the intermission the house curtain is in and hangs across the right-hand lane: somebody holds it back while the hall's chairs go by.

### The changes (seconds of the moves; 4 before, 4 after)

| After | Indoors' part |
|---|---|
| The prologue | the login gauze up 0 to 3.5, the falling code behind it |
| The code | the code cloth up 0 to 4.2 of scene 1; the desk down on the lift, 1 to 10 |
| Act One 1 and 4 | the shop to its turn, round, in: 7 to 22; side walls open 21.4 to 24; tables 3.6 to 24 |
| 2 | tables off, the shop left; the hall's chairs, staging and table on 0 to 24, its wall in 9 to 19.5 |
| 3 | the hall out 0 to 10, its furniture off by 27, the shop round to the street 7.5 to 26 |
| 5 | the shop to its store by 14; the hall again, with the kitchen, 0 to 24 |
| The intermission | the hall struck, 0:04 to 1:12 |
| Act Two 1 | the shop from its store, half packed, 14 to 27.4 |
| 2 | the shop off by 13; the garden, washing line, hedge on, 3 to 28 |
| 3 | the garden off by 11, the line out by 8, the clothes prop off by 23 |
| 4 | the shop from its store, round, to the street, 26 to 46 |
| 6 | blackout: the gauze in, 0 to 4, the desk up |

### What works
Shop: door, bell, OPEN/CLOSED card, letterbox and the cards through it, curtains, the cake stand that is a periscope (1.22 m), the dresser that turns to its map, the
teapot that rings, the spare-room door. Hall: hatch, street door, the lamp let down and swinging, 90 pins on the map, the flags half hung, up, torn down. Garden: the club
(`garden.set(u)`: the line lifts, sheets roll into it, satin drops and is drawn, the colander is a mirror ball, lamps in the flower pots), the tub and tin, the gate.

### The two screens
`login-screen.js`: everything on it is a function of (part, t); every time is in `BEATS`, by name, `retime()` moves them. **None has been checked by ear.** The Epilogue's
come from its cues. `code-screen.js`: punched tape with a cipher of its own marks, all in the shader; `set(t)`, `beats.lines` are the sentences that can be read.
Neither changes the whole picture more than three times in a second (the login's check counts it).

### Liberties
- The script's hall is one flown piece; here the hatch is a second, nearer the house, so that Mabel has somewhere to stand.
- The flags torn down lie where they fall until the crew gather them, 34 s into the intermission: then they are simply out of sight.
- The shop is changed from full to half packed in its store, two minutes into the intermission, unseen.
- Plates, cakes and pots do not slide when the wagons roll.

### Check
`check()`: budget (100,000 triangles, 62 draws), walls, grid, stair holes, the village's ground, speeds (2 m/s on the floor), nothing through anything else on stage, every
mark, line sets, seek = play, both screens. It steps every change at half a second. It does not know the outdoors' pieces: both sets were stepped together through every change by hand (nothing touching on stage, 2026-12-30).

## The house (`house-dressing.js`)

Jack, 2026-12-30: "also decorate the poscnium and rea around the prosnoium in the house". Little Wickering spills out of the frame.

**Over the arch**: a brick front with seven windows (somebody at most of them) behind the hall's lighting pipes; the title on a sign-writer's fascia, 14.3 m, in gold leaf with a red
shade, 84 bulbs round it and four swan-necked lamps over it; the Ministry's crest at each end (an eye over crossed teaspoons, *Nihil vidimus*); a TOP SECRET label pasted on crooked;
slates, dormers and a gable with the town clock, which keeps the game's time. **At the arch**: a panelled timber column each side, ivy up it. **Up each side wall**, on a pavement over the doors:
the Listening Post, N. Parker's and the fete's notice board house left; Peep & Daughter, Twitchett's and the bus stop house right. Bulbs and flags run over the roofs along both walls.

**Watching you**: the camera on the ledge (looks at everything but the duck in dark glasses at the other end of it), the periscope in house right's hanging basket (goes down for six seconds in 41),
eyes in the post box and the litter bin, binoculars in the windows, a trench coat behind a newspaper that is a shrub, and the hedge in shoes at the stage's right-hand corner.

### The hook

`D.group` is in world metres; add it to the scene, not to the show's own group. In `wwBuild`, after `scene.add(g)`:

```js
if (two) { WW.house = (await get('assets/worst-kept-secret/house-dressing.js')).build({ THREE, MIDTOWN: window.MIDTOWN, hall: VW.root }); scene.add(WW.house.group); }
```

In `wwTick`, beside the other modules' updates: `if (WW.house) { const s = WW.show.state(); if (WW.house.update(clock.elapsedTime, { top: 'preshow', interval: 'interval', after: 'after' }[s.part] || 'playing', s.scene)) requestRender(); }`

In `wwStrike`, before the modules go: `if (WW.house) { WW.house.dispose(); WW.house = null; }`. A row for `wksCheck`: `WW.house.check()` gives `{ pass, rows, summary }`.

It reads the house light's level from `MIDTOWN.worstKeptSecret.raw.look` and goes down with it; without it, from the state alone. It hides the hall's lilac oval
(`vw: house_tex_31`, which hangs where the fascia is) while it is on, and puts it back in `setOn(false)` and `dispose()`. `update` returns true while a level is moving; the camera, the periscope and the clock only
move when the page draws.

### Light

No real lights: its own shader lights every surface by the house's level and 16 lamps (`LEVELS`, by state). Up before the show and in the interval; almost out while it plays; in `wks-a2-entracte`, `s1` and `s4`
the bulbs come up to half. The stage's own light still falls on it.

### Sight

Under y 9.5 nothing stands further off a side wall than 0.30 + 0.05 |z| m; over it no seat looks at the stage through it. Pavements are at least 0.2 m over the exit lights.
`check()` takes 403 of the hall's own seats, both ends of every row among them, and the follow-spots, and looks from each through every triangle's corners and middle: at the picture (|x| 7.6, 6.9 high, z 0.47), at the first five doors and exit
lights each side. It fails on one point. Also: over y 9 all within 0.85 m of a wall (the moving lights cross there), nothing low past the first 2.6 m, 40,000 triangles, 30 draws. About 1.2 s; not for every frame.

The hall has no balcony: "the balcony" is the last raised rows.
