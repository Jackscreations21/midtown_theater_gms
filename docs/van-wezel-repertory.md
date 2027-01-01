# The Van Wezel in repertory: the scene store, the load-out and the load-in

Jack (2026-12-22): "make an animation for fully taking everything for the understudy including flys off the stage and
bringing the smaller props on the pit elevator and storing them down there and making a storage place attached to the van
wezel to store the big stuff then make an animation for loading it all back on. i want to eventually be able to run shows
there in repertory." Then: "it can do the take down from either the act 1 or 2 set but it always builds the act 1 set";
"a slider to decide how fast"; "for now make it so just a cyc gets put up at mid stage".

This is what exists, how it is put together, and what a second production must give it.

## Where things are

| Place | Where (world, m) | What |
|---|---|---|
| The scene store | the back block behind the stage house, x 54.6–99.4, z 15.6–30.05, floor 2.60 | a 7 m dock door through the stage's back wall (x 73.5–80.5); **bay 1** (THE UNDERSTUDY) along the forklift lane (z 22.2–24.7); batten and pipe rack (north wall); flat rack; the cloth store and six hampers (east wall); road-case rows; bench, pegboard and tool chest; forklift, pallet truck, pallets; the crew room (south-west corner) |
| The annex | x 100.5–117.0, z 0.6–30.2 (east of the back block, behind the foyer) | the rest of bay 1 (z 9.9–29.7), **bay 2** (x 101–107.6, z 2.8–9.6: kept free for the next production; its back row an inbound pallet, empty hampers, a ladder) and **bay 3** (x 110.4–116.6, z 1–9.6: the house's stock — steel decks on dollies, chain motors, cable trunks, the black dance floor, pipe and base); a truck door north |
| The understage prop store | the trap room, x 64.9–89.1, z 0.69–13.94, floor −2.778 | shelving A/B/C (hand props, band gear, pit and house), floor areas, a prop table, a hanging rail, skips, crates; reached by the orchestra lift's bottom stop and the pit door |

Everything is baked (vertex-coloured, unlit; no light of its own) in `assets/van-wezel/storage.js` (`VW_STORE.build`), built on
the Van Wezel side's page only, after the loading card, in about 0.1 s: 46 draws, 77 k triangles. The store and the
understage are drawn only when the camera is in the Van Wezel's back of house (the same gate as its backstage); the outside
(brick, the truck dock) always.

## The data

`midtown.html`, banner **THE LOAD-OUT**:

- `LOUT.shows` — one entry per production: `{ name, bay, looks: { a1: T, a2: T }, builds: 'a1' }`. The Understudy's is
  `understudy: { bay: 'b1', looks: { a1: 0, a2: 900 }, builds: 'a1' }` — the scenery's timeline values of its two set states.
- The manifest (`MIDTOWN.vanWezel.loadout.manifest()`) is **generated** from the production's scenery module: every piece
  of `api.pieces` (its meshes, its box in both looks), classified by size, wheels and where it is:
  - `travel`: `carry`, `push` (castors), `fold` (soft goods), `roll` (the floor), `split` (a piece too long for a door or a bay:
    cut into sections where it stands);
  - `crew`: 1 for a small case or prop, 2 for long or awkward, 4 for the big;
  - `lane`: `deck` (the set, flown pieces first), `props` (small things to the understage, by the lift), `pit`/`pitbig` (the
    orchestra pit's), `house` (the auditorium's dressing, by the side aisles and the stage stair);
  - `home`: a slot in its bay (packed in rows from the side away from the lane), a hamper, a rack arm, an understage shelf.
- The **resting look** (`LO_REST`, `LO_RESTING`): what the crew leave on a struck stage. Now `'cyc'`: the house's cyc on
  lineset 29 (z 7.82), 23.2 m × 10.7 m, its pipe 4 cm off the deck. It is house stock (`LO_KEEPS`), bagged on the cloth
  store's last hamper while a show is in. Set `LO_RESTING = null` for a bare stage, or add another entry.

## The plans

`loPlan(dir, look)` — `out-a1`, `out-a2`, `in` — is a pure function of time: every piece's pose and every body's place at
second t, so seeking and playing are the same (checked). The crew: 18 — two deck gangs of four and the house crew as a
third gang on the set, two fly, four props, four house. One piece moves at a time per gang; the ways are A* on the walk's own
collision grid, round the pieces as they stand.

**Out** (either act's set; anything in between is first set to the nearer act): work lights, dock door up → the props crew
take the pit's things and the props down on the lift in loads to the understage shelves (three trips) while three gangs strike
the set (flown pieces in and unclipped first, then by depth; trusses split; wagons pushed) → the house dressing comes down by
the side aisles and the stage stair, the deck crew helping (six pairs), while the props crew roll up the ice floor → the deck
swept → the cyc hung at mid stage → the ghost light → the crew to their room, the door down.
**In** (always to Act One's top of show): the cyc struck first → the flown pieces hung and flown out → the floor → the house
dressing → the set → the props up from the understage → the pit → focus and check.

Real speed: out of Act One 2:14, out of Act Two 2:15, in 2:27 (`MIDTOWN.vanWezel.loadout.state.dur`).

## Running it

- The Set row: **Load out**, **Load in**, **Pause load**, **Cancel load** (plays back to where it began), and the speed slider
  (1× real speed to 200×, log scale, stops at 1, 5, 20, 50, 100, 200; default 30×; kept for the tab). The line beside it says
  the act, the speed, about how long is left at that speed, where it is at real speed, pieces to go and the step.
- Console: `MIDTOWN.vanWezel.loadout.out()`, `.in()`, `.speed(x)`, `.pause()`, `.cancel()`, `.seek(f)`, `.state`,
  `.manifest()`, `.plan(dir, look)`, `.check()`.
- **Now You See Me Live** has the same buttons (2027-01-01; `docs/magic-show-loadout.md`): with it on the stage Load out takes it out; on an empty stage Load in asks which show. Console: `MIDTOWN.vanWezel.loadout.visit`.
- A struck stage is a dark house: the show does not start; the Show panel and Skip to say "The stage is struck — a cyc at
  mid stage — load the show in", and Skip to offers the load-in. It survives a reload (sessionStorage).

## What a second production must provide

1. A scenery module like `assets/understudy/scenery.js` with `api.pieces` (group, zone, track, static) and the load-out
   handles: `api.loadoutParts(id)`, `api.setLoadout(on, T)`, `api.loadoutT()` (the static pieces unmerged and live while it
   runs) and a state `'loadout'`.
2. An entry in `LOUT.shows`: its bay (`'b2'` is kept free for it), its looks (the timeline values of each set it can be
   struck from) and the look it builds.
3. Its pieces must fit: bay 2 is 6.6 × 6.8 m; the packer reports overflow in `check()`'s manifest row.
4. Its pit, house dressing and props are found by where they stand (the stage, the pit, the house); nothing else to declare.

## What is missing for real repertory

- **Scheduling**: nothing yet says which production plays which night. The load-out and load-in are run by hand; the daily
  clock (THE UNDERSTUDY'S DAY) only sees a struck stage as a dark house.
- One production at a time: the plans assume the stage holds one show's set and the other is in the store. A changeover
  straight from one show to another (out of A while B comes in) is two runs back to back, not interleaved.
- The resting look is a single choice (`LO_RESTING`), not per night.
- Bay 2 has no production in it; bay 3 is house stock only.

## Checks

`MIDTOWN.vanWezel.loadout.check()` (and a `checkAll()` row): the manifest (every piece a home inside its bay, shelf or hamper;
nothing overlapping), each plan ends where it should, the stage bare but for the house's own things and the cyc, the ways on
the floors and through no wall, nothing faster than its mover (pieces 1.35 m/s carried, 1.9 flown, the lift 0.45; bodies
1.75), nobody standing in another (person-seconds within 0.45 m, 180 allowed), nobody idle on the stage (person-seconds past
20 s at a time, 900 allowed; the rest walk off to the store), seek = play, the cyc (straight, 4 cm off the deck, nothing in it,
struck before the first flown piece), the load-in ending at Act One's exact top of show and the scenery's own check after it.
`MIDTOWN.vanWezel.store.check()`: the walks from the dock door to bay 1, the crew room, the fronts of bays 2 and 3, and from
the pit door through the understage store.
