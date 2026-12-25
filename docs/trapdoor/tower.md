# The Trapdoor's tower

Fifteen floors of offices over the five that are his: the 6th to the 20th, 80 metres to the roof (about 260 feet), 88 with its water tank. They belong to a landlord and
are let to invented firms. Jack can buy them in the Money menu; a bought floor is an empty shell he can rent out or have something built in. `?trapdoor=0` takes it away with the building.

| File | What |
|---|---|
| `assets/trapdoor/venue.json`, `tower` | the floors: `level`, `sqft`, `owner` (`landlord` or `him`), `tenant`, `people` who work there. The money's Buy tab reads the same block |
| `assets/trapdoor/tower/plan.js` | the shape, the core, where a point is, what the walk stands on and meets. No three.js |
| `assets/trapdoor/tower/outside.js` | how it looks from the street, the yard and above, and the glazed core with its stair |
| `assets/trapdoor/tower/life.js` | the tenants' day and their lift. No three.js |
| `assets/trapdoor/tower/inside.js` | the side lobby, the lift lobbies, his lift, the empty floors, doors, words, and its check |
| `assets/trapdoor/tower/tests/run.mjs` | the tests, without a browser |

## The shape

Red brick and pale stone like the podium, in three steps: floors 6 to 9 (11,920 sq ft each), 10 to 15 (6,220), 16 to 20 (3,460). It steps back mostly on the courtyard side, because it stands
south of the go-karts. **The courtyard's sun**, by the street towers' own ray test on 280 points: 76 % with no towers, 59 % with the neighbours alone, 35 % with this one (of an open sky 30 %,
from 33 %). Six other shapes were tried: 18 floors would keep 39 %, 22 floors 32 %; the core alone costs about 9 points.

**The core is on the west side**, over the lot of the low shop that stood there ("front at u -57", which the page no longer builds; `assets/street/towers/street-ref.json` still lists it).
East is house 1's own wall, its openings and lane. The back of the old lot keeps a low brick house, so nothing changed at the courtyard's wall or gate.

Budget: 32,000 triangles and 9 draws (12,800 and 8 now), no lights, no shadows, nothing in the page's build before the street's towers are up. It borrows the street towers' material, windows and uniforms
(sun, night, haze). The stair and the stonework are built when the eye is within 120 m.

## Whose floor it is

A floor is `let` (somebody else's), `empty` (his, bare), `yours-let` (his, with a tenant who pays him) or `built` (his, with something in it): the street towers' words. The page asks the
money once a second (`escFloors` in `midtown.html`, `own.look(now).trapdoor`) and dresses the front's windows, the board in the lobby, the plate by the door and the door itself. By hand, for
a test: `MIDTOWN.trapdoor.tower.setFloorState(7, 'empty')`; the money is then not asked again until the page reloads.

## The way up

The side door on Broadway is always open to him, whether The Trapdoor is open or not. Inside: the tenants' board, two lifts, the stair. **The left-hand lift is his**: it comes when he calls
and goes where he presses. The other carries the tenants by the clock. The stair goes the whole way; between the ground and the 6th it has no doors, since those floors are The Trapdoor's.
On each floor there is a lift lobby with a glazed corner over the street, a plate with the tenant's name, and a double door: locked unless the floor is his and not let.
The Trapdoor's own lifts still go from the underground to the 5th floor only.

Tenants: 215 people on a weekday, 660 trips; in from about 7:40 am, out and back at lunch, home from 4:30 pm; about 33 people on a Saturday. At most 14 are drawn at once and they share the
building's budget of bodies. The same date always gives the same day.

## Building something on a floor he owns

What can be built so far: a hotel ([`hotel.md`](hotel.md), `tower/hotel/`) and an office ([`office.md`](office.md), `tower/office/`; `fits[level]` is `'office'`, or `'office-part'` for the starter office). The hotel is the pattern for the next one. `inside.js` keeps `fits[level]` (what is built there: `'hotel'`), given by the
money (`own.look(now).fits`) through `escFloors` in `midtown.html`. A fitted floor asks for the part `side-hotel-<level>` instead of the empty shell's `side-floor-<size>`, and answers `tick`, `hit`,
`controls` and `people` for that level; guests who use the lift are handed to `life.js` as trips with a `tail` from the floor's door. `plan.js` has the floor's plan (`tiers[tier].P`) and an empty
floor's columns (`columns(tier)`, solid only while it is empty); 3.5 m clear. An attraction's own module (`docs/trapdoor/floor-module.md`) is still loaded only for the five floors in `floors`.

The roof is the tower's now, so the rooftop bar that was put on hold would go on one of the terraces (floor 10's or 16's) or not at all.

## Checks

`node assets/trapdoor/tower/tests/run.mjs`; in the game `MIDTOWN.trapdoor.tower.check()`, a row of `checkAll`.
