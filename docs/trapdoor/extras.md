# The Trapdoor's extras

Three new attractions: a whole 5th floor for axes and darts, and two with a room each. The contract for a module is [`floor-module.md`](floor-module.md), unchanged; the figures are in `assets/trapdoor/venue.json`.

## The rooms, at a glance

| | `axe`: THE BULLSEYE | `climb`: THE OVERHANG | `vr`: ELSEWHERE |
|---|---|---|---|
| What | six caged axe lanes, six dart oches, a bar-rail | auto-belay ropes and a bouldering wall | six roped virtual reality bays |
| Floor frame | `f5`, a new storey (y 0 is 18.0 m up) | `f3` (y 0 is 9.6 m up) | `f1` (y 0 is the lobby's floor) |
| Outline | the whole plate, the same as bowling's: `outline` in `venue.json` | x 1.4 to 20.6, z 39.6 to 45.9 | x 7.3 to 18.2, z 29.4 to 39.0 |
| Size | about 1,290 m2, 3.9 m high | 19.2 by 6.3 m, 121 m2, **8.1 m high** | 10.9 by 9.6 m, 105 m2, 4.4 m high |
| Way in | the lifts and the stair, like the 3rd and 4th floors | from the arcade, a door 2.0 m wide at [4.0, 39.3] | from the cafe, a door 1.8 m wide at [10.4, 29.3] |
| `entry`, `exit` | [38.6, 13.6], [38.6, 15.4] | [4.0, 40.3] | [10.4, 30.3] |
| Staff corner (`yours`) | f5: x 34.6 to 40.6, z 29.6 to 32.6 | f3: 41.0 to 44.6, 29.6 to 31.2 | f1: 42.1 to 44.4, 29.6 to 31.0 |
| Budget | 200,000 triangles, 120 draws | 90,000 triangles, 60 draws | 90,000 triangles, 60 draws |
| Booking | a lane for half an hour, parties of 2 to 6 | a session of 45 minutes, 12 on the wall at most, parties of 1 to 6, 1.10 m and up for the ropes | a bay for 20 minutes, parties of 1 to 4 |
| `visit.unit`, `visit.slot` | the lane, 0 to 5 axes (grown-ups only), 6 to 11 darts; `axe|<unit>|<start>` | 0; `climb|<start>` (several parties share a slot) | the bay, 0 to 5; `vr|<bay>|<start>` |

Hours are the building's. All are `"ready": false` until their module is merged.
Files: `assets/trapdoor/axe/`, `climb/`, `vr/`. To see one: `trapdoor-floor.html?floor=axe` (or `climb`, `vr`), which shows the bare room until there is an `index.js`.

## What was built or cut for them

- **The 5th floor** is a new storey on top of the 4th, the same plate, 4.2 m floor to floor like the 3rd and 4th. The building draws the bare plate, the core, the staff area and the street windows (sill 0.9, head 3.1, a bay every 3.8 m of x: `windows.bayX`), as it does for bowling. Until the lifts and stairs reach it, its entry is under `coming` in `venue.json`; it moves to `floors` then, unchanged.
- **Climbing.** No floor has eight metres free: the escape rooms fill the 2nd floor wall to wall and bowling the 4th. So it hangs on the back of the building over the back lane, from the 3rd floor's level to 17.7 m, on iron legs along the lane's far wall. Lorries keep 9.9 m under it. What is cut is one doorway in the arcade's back wall, at its empty south-west corner.
  The long south wall is glass, x 2.0 to 20.0 and 1.0 to 7.4 m up: it looks down on the go-karts. The blind wall, z 39.6, is the ropes' wall. **The building draws the box itself**: floor, ceiling, outer walls, the glass and its iron. The module draws everything in it: the climbing walls (stand them off z 39.6 as far as you like), holds, mats, ropes, desk.
- **Virtual reality.** The room behind the cafe's counter was drawn as a kitchen and never fitted out. Its west half is the bays'; the kitchen keeps x 18.4 to 24. The building draws the four walls, floor and ceiling; the module may lay its own finish over them.

## A rooftop bar (held)

Nothing here stands in its way; the roof is one storey higher now (22.2). It would need: the public stair and lifts A and B carried one stop further into a small roof house over the core (x 24 to 34.2, z 5 to 16.6), the freight lift's tower likewise, the water tank at [12, 28] and the air units at [24, 30], [34, 24] and [30, 34] moved to the west end, and a floor finish with a rail inside the parapet, which stands 1.2 m over the roof.
