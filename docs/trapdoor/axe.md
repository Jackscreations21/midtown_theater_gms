# The Bullseye: axe throwing and darts, the 5th floor

`assets/trapdoor/axe/`. Six caged axe lanes, six dart oches, a soda bar. The contract is [`floor-module.md`](floor-module.md), the room is in [`extras.md`](extras.md). To see it: `trapdoor-floor.html?floor=axe`.

## In plain English

- **What is there.** From the lifts: a check-in desk under the neon sign on a wall of logs, lockers, a lounge by the windows, and a hatchet as tall as a door stuck in a log. Round the corner the safety briefing board; in the middle the bar, The Dull Edge (sodas, shakes and snacks, nothing stronger); on the west wall the six axe lanes; along the back the six dart oches; by the street windows two long party tables and the board shop.
- **Grown-ups only in the cages.** No party with a child in it is ever given lanes 1 to 6. If one were handed over by mistake, they wait in the lounge and never go near an axe. The darts are for everybody.
- **What people do.** They check in and sign. Axe parties are briefed together by the safety coach, then go to their lane and warm up. One at a time they go through the gate, take a hatchet off the rack, throw, wait for it to land, fetch it, hang it up and come out; only then does the next go in. Ten throws each. Dart parties sit in the lounge till their time, then play 501, 301 or high score, by how many they are.
- **The axe score.** Rings 1, 2, 3 and 4, the bull 6. A blue dot is 8, but only on the fifth throw or the tenth, and only if you say so first; then anything else is nothing.
- **The boards wear.** Every axe that stays in leaves its cut. The middle block of each target is changed once in an hour and a half: a coach walks over from the board shop with a new one, and that lane waits about a minute and a half.
- **Playing it yourself.** Press E at a lane's rack, its table, a dart board, or the desk. The mouse wheel first: how many friends come. Step up (E), drag to aim, hold Space or the mouse and let go in the green. Harder goes high and turns less, softer goes low and turns more; W and S step closer or farther, which is how you cure an axe that lands on its handle. C calls the blue dot. Then fetch it: walk up and press E, or F to do it quickly. For darts 1, 2 and 3 pick 501, 301 or high score before the first dart. Your friends will not throw while you are inside the cage. Your best scores are kept.
- **It is not open yet**, like the rest of the building: you can play alone or with friends at any hour.

## For whoever works on it

| File | |
|---|---|
| `plan.js` | where everything is, its solid things, the ways people walk. Pure |
| `games.js` | how a hatchet and a dart fly, what they score, whose turn it is. Pure |
| `moves.js` | the two throws of a body, as figures (for `people.js`; `wanted.md`). Pure |
| `sessions.js` | a visit's whole half hour from its seed: every turn, then every person. Pure |
| `crew.js` | when each lane gets a new block; where the board man and the safety coach are. Pure |
| `book.js` | who may have which lane, for `crowd.js`; a made-up day for the tests and the preview. Pure |
| `his.js` | his own game |
| `look.js`, `gear.js`, `set.js` | the pictures; a hatchet and a dart; the furniture |
| `index.js` | all of it together: what moves, the screens, posts, controls, counters, the check |

**A turn** has the times that matter: `t0` up from the seat, `R` let go, `land`, `got` pulled out, `line` back behind the line, `out` of the cage, `t1` seated. The next turn's `gate` is after the last one's `out`. The change of a block (`crew.js`, `windowFor`) is a function of the clock alone, and the turns are planned round it.
**The flight.** The hatchet turns once in 4 m, less when thrown harder. It stays in when it is within 0.45 radians of edge on (`STICK`). For visitors the plan draws how far off it is; for him it comes out of his distance and his power.
**Staff posts:** `axe-desk-1`, `axe-desk-2` (busy), `axe-coach-1`, `axe-coach-2`, `axe-safety`, `axe-boards`, `axe-dart-host`, `axe-bar`, `axe-cleaner`.
**Counters:** `visitors`, `sessions`, `playing`, `axeParties`, `dartParties`, `throws`, `bulls`, `darts`, `tons`, `games`, `boards`, `his`.
**Tests:** `node assets/trapdoor/axe/tests/run.mjs`, and `TD.check()` in the page. While `venue.json` has no `axe`, the tests read it from the branch `origin/trapdoor-extras`, or from the file named in `AXE_VENUE`.
