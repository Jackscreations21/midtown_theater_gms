# The front of house, dressed (2026-12-22)

The owner: "i also want to make the theaters more detailed" — he picked the lobbies and front of house, and the outsides on
the street. This round dresses the Midtown lobby, the Van Wezel's foyer, Carol Morsani Hall's lobby and the four street
fronts (house 1, Theatre 2, the Van Wezel, Carol Morsani).

## How it is built

- **Modules, not the page.** Everything bulky is in `assets/front-of-house/`:
  - `kit.js` — the shared kit: physically based materials with Poly Haven CC0 textures (`tex/`, `CREDITS.md`) and an
    environment map of their own (three's `RoomEnvironment` through PMREM, on these materials only); a builder that files
    pieces by material in the world frame and merges one mesh per material (bevelled boxes, lathes, rods); an atlas that packs
    every print of a place on one canvas (one material, one draw); additive warm pools for floors and walls; and the type:
    original typographic posters, today's boards, signs, lists, seating plans, merchandise prints.
  - `lobby-midtown.js`, `lobby-vanwezel.js`, `lobby-carolmorsani.js` — a lobby per building.
  - `fronts.js` — the four fronts.
- **midtown.html** has one new banner, `HOUSE WORKS: THE FRONT OF HOUSE` (after THE LOBBY): `FOH.places` (each place's box and
  `when`), `fohTick(dt)` (in the animation loop: imports a place the first time the camera is near, compiles it with
  `compileAsync` before showing it, shows it only while the camera is near, redraws boards when the day's line changes, eases the
  fronts with the street's night `ST_U.k`), `fohCheck()` and `fohOccupancy()`. In THE STREET, `stFohFronts()` gives the fronts
  their frames from the street's own numbers (each marquee's `stFrameAt`, its box, blade, doors) and the queues' lines
  (`fillQueues`). `MIDTOWN.foh = { spec, built, load(key), check(), occupancy(box, cell) }`. `?foh=0` turns it all off
  (for measuring).
- **Nothing is in the walk's grid.** The doors and their logic, the audiences' ways and queues, the walls, the collision and
  the portal are as they were. Pieces that stand on a floor are listed as `footprints`; everything else is on a wall, on an
  existing counter, on an existing stand (the Van Wezel's merchandise cabinets stand exactly on the poster stands by its bars,
  which are in the grid already) or over heads.

## What each place has

- **The Midtown lobby**: bronze poster cases with picture lights over the old plain panels (Hamilton in house 1's half, The
  Heist in Theatre 2's, The Understudy and Beetlejuice across the street); today's boards on both projection rooms; the box
  office's numbered window, WILL CALL, speaking grilles, deal trays, a seating plan and a queue sign; the bar's tap towers,
  glasses, till, mirror strip and two price boards (invented names); a merchandise stand beside each street door (shirts in
  frames, mugs, programmes, a lit header); a cloakroom on Theatre 2's half; toilet doors (doors only) past the bar; EXIT over the
  street doors and the glazed doors; hanging signs (box office; cloakroom and toilets); a donor wall and two history panels; a
  ticket scanner on a wall bracket at each house door; the four benches given velvet seats and buttoned backs; two planters
  inside the glazed doors; three chandeliers; brass trims on every downlight with a warm pool under it; sconces with their
  wash; moulded heads over the house doors; a carpet border and a richer carpet weave (on THE LOBBY's own material, the same map
  slot: no new program).
- **The Van Wezel's foyer**: a shell-fan carpet on its own material; along both glass walls cream pilasters with brass capitals
  and sconces, and lit poster cases between them; warm pools and wall scallops under the galleries (the band read black); pools
  under its downlights; the box office's windows, WILL CALL, grilles, today's board and a seating plan; The Understudy's
  merchandise cabinets by both bars; a donor wall house right and toilet doors house left on the stage house's front; EXIT over
  the three street doors.
- **Carol Morsani's lobby**: Maestro's Cafe given tap towers, an espresso machine, glasses and a cake stand, a menu board and a
  price board hung over it, today's board on the counter's front; four double-faced show banners hung inside the glass over
  heads (read from Broadway too); soft pools on its pale floor; EXIT over its street doors.
- **The fronts**: a moulded marquee round each of the street's own (the old one inside, unseen) with a lit soffit of bulbs, a
  changeable-letter board saying what plays tonight (title, then tonight's curtain or the opening date, from `MIDTOWN.houses`),
  the house's name band and sides; a blade sign (round the street's own on the Midtown block; new ones off the Van Wezel's and
  Carol Morsani's glass); brass lanterns either side of every street door pair; brass thresholds and coir mats; four lit
  poster cases per front; brass stanchions and a rope on the building side of each queue's first 14 m, and a QUEUE HERE sign
  with the show and when its doors open. Each house its own: house 1 red and gold with a cresting, Theatre 2 green and brass
  with stepped fins, the Van Wezel lilac and steel, Carol Morsani black and steel with white LED dots.

## Times and words

Every time is read from the game's own timetable (`MIDTOWN.houses.table`, the opening dates, the clock's date) and shown
12-hour; boards redraw when the day's line changes (checked every 5 s of frame time). Titles are the productions' own; every
other name (drinks, donors, history) is invented. No artwork of any real production is used: the posters are type.

## Checks

`MIDTOWN.foh.check()`: every standing piece against every planned body of each Midtown house's performance (tonight's and the
audience check's ten dates), every 2 s from the first arrival on Broadway to the last going home; a body (0.22 m round) never
inside a piece. It covers the Midtown lobby and the Midtown queues' posts. The Van Wezel and Carol Morsani have their own
audience engines and are not walked by it: nothing new stands on their floors except the queue posts on Broadway (see "Open").
`MIDTOWN.foh.occupancy([x0, x1, z0, z1], cell)` maps where those bodies go (for placing a piece where nobody does).

## Open

- The Van Wezel's and Carol Morsani's queue posts are on the building side of their lines but are not walked against their
  audiences by a check.
- Not by eye or by ear on his machine; judged from stills.
