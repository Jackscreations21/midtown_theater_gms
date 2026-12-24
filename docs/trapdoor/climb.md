# THE OVERHANG: the climbing hall

`assets/trapdoor/climb/`, attraction `climb`. The contract is [`floor-module.md`](floor-module.md); the room's figures are in `venue.json` (branch `trapdoor-extras`). Preview: `trapdoor-floor.html?floor=climb`.

| File | What |
|---|---|
| `plan.js` | the shape of the walls (`Face`), the twelve lines, the furniture, solids, the ways between places. No three.js |
| `routes.js` | 24 routes, 545 holds, and `beta(route, height)`: which hand or foot goes where, for a body that tall. No three.js |
| `climb.js` | one go, second by second: `makeGo`, `goAt(go, seconds, state, height)`. No three.js |
| `day.js` | `Session` (everybody on one slot), `Book`, the two instructors, `featsOf`. No three.js |
| `rules.js`, `his.js` | his climb: the rules; the camera, hands and screen |
| `body.js` | the bodies on the wall |
| `look.js`, `set.js`, `index.js` | the paint; the building of it; the module |
| `tests/run.mjs` | `node assets/trapdoor/climb/tests/run.mjs [folder of a building's assets/trapdoor that knows climb]` |

## The hall
Lines 1 to 8 are ropes along z 39.6, 7.5 m high: a slab (1, 2), a prow (3), upright (4), then steeper to line 7, which leans out nearly two metres. Boulders 1 to 4 (4.2 m) are in the east corner over 0.3 m pads. Two routes a line, by colour, 5.4 to 5.12a and V0 to V5.

## A session (seconds from its start)
-540 in at the door, a head of each party to the desk; -436 harnesses, two at a time; -178 to -36 the briefing; 0 climbing, with rests on the benches or at the glass; +2675 nobody is on the wall any more; harnesses in, out by +3060.

Rules kept in `day.js` and checked by the tests: at most 9 visitors on the wall (12 is the house's limit, he is on top of the 9), 6 of them on ropes; one to a line; no two side by side on the boulder; under 1.10 m only on boulders 2 to 4, with a grown-up of the party standing by; clipped in before the first hold and until the feet are down; nobody on the floor within 0.62 m of a climber's plumb line. Two rope lines in turn are always left for whoever walks up.

## The bodies
`folk.js` has no climbing clip. While somebody is on the wall `visitors.pose` gives the true `x`, `z` of where they will come down and `y` -700, which hides the building's body but keeps its place in the crowd; `body.js` finds that place in the crowd's own table and draws the same person, same clothes, with the crowd's mesh and shader and bones posed here. `visitors.up(visit, i, t)` gives where they really are. It leans on `folk.js`'s group names (`trapdoor: visitors`, `trapdoor: children`), its seed (90210, and one more for the children) and `people.js`'s `peopleLib`, `makeLook`, `_internal`: change one of those and check this hall.

## He climbs
At a line (E) or at the desk: 1 and 2 choose the route, E clips in, look at a hold and click, or W for the next one up; Space held shakes out; Q lets go; Esc leaves. Grip goes with every reach and every second, faster on small holds and under the roof. If a visitor is booked on his line he is told when, and is let down in time. Off the rope he falls half a metre and is lowered; off the boulder he lands on the pads.

Kept: `ctx.best('time <route>', s)`, `ctx.best('climb', s)` (his fastest rope), `ctx.feat('top', s, { route, grade, … })` and `ctx.photo` on a first or a better time. The last two are used only if they are there. `ctx.feat` is for what he does; for a visitor's notable climb use `featsOf(visitsOfOneSlot)` in `day.js`, pure: `[{ k: 'climb', v, who, more, route, grade, hard, rope, t, seed, i, kid }]`.

`play.units()` has one unit, 0, like the booking. `play.start({ line: 0 … 11, route, go })` picks a line; without one it finds a free one. Companions asked for in `play.start({ party })` are not made up; friends on a website booking come as visitors.

## Not done
The staff corner on the 3rd floor (`staffAreas.f3.yours.climb`) is not dressed.
