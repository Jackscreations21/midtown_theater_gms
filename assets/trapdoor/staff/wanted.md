# What the staff need from the building

## 1. The hook

Done in `venue.js`: `import('./staff/index.js').then(m => m.attach(this))`. The ten `wrap(…)` lines at the end of `index.js` are everything it hangs on the venue. It reads `dayKey`, `shut`, `mine` / `day.his`, `X.books.ok`, `floors[a].held`.

## 2. Worked round, better done properly

| | What | Now |
|---|---|---|
| a | **The escape rooms' own staff** (`complex.js`: a desk, three game masters, two resetters) | `attach` drops those six from `X.set`; the set crew at a transport, and a reset he orders himself, are still the complex's |
| b | **The outer shell shows indoors.** With the staff entrance open, the `front` part (brick) is drawn over the freight lift's doorway and the lockers' wall, seen from the staff area | `attach` hides `front` while he is behind the scenes on the 1st floor |
| c | **The toilet doors never open** (`kind: 'away'`) | cleaners do the toilets from the doorway |
| d | **All four tills are used in turn** (`ways.js`, `desk`), on a weekday with two people behind them | `venue.staff.day` has who is at which till when; `ways.js` could use tills 1 and 2 until the queue is long |
| e | **House lights after closing** are low everywhere | the night cleaners work in the half light; the level they are on could be lit |
| f | **A kitchen** behind the café is not built | the cook works at the counter's end; nobody goes through the kitchen doors |
| g | **The escape rooms' staff room** on the 2nd floor has no chairs told in `complex.json` | breaks there are taken standing |

## 3. Events the attractions could expose

Made here from the date meanwhile (`plan.js`, "what goes wrong"): **arcade machines out of order** (8 on a busy day, 4 on a weekday: the technician goes and kneels at it, but the machine itself still looks and plays as usual), **spills**, **full bins**, **a lift button that sticks**, small repairs.
Used as they are: bowling's machine faults (the technician's `pose`), the escape rooms' starts and finishes, parties, the desk's queue.
Asked for: `events(date) → [{ t, kind, at, until }]` on an attraction's module, so that a broken cabinet can go dark and a jammed phaser reach the marshal.

## 4. For bowling

`pinsetter-tech`'s `pose` can move him faster than a walk (up to 2.3 m/s, "back to his round") and, when two machines stop close together, once in a while across the room in a second (seen in tests on 2027-01-10, 3:41 pm, before laser tag and golf were counted in). It is reported by `checkDay` and not failed.
Who that technician is changes in the middle of the day and at a break, always while he is at his bench.

## 5. For the money: wages by the hours really worked

Since 2026-12-23 some go home when it is quiet, so a role's hours change from day to day. The ledger's wages line (`assets/money/ledger.js`, "the wages: through the paid hours of the day") takes `places x rate x paid hours`; it should take `hours[role] x rate`:

```js
import { makeRoster } from '../trapdoor/staff/roster.js'; import { demandOf, hoursWorked } from '../trapdoor/staff/quiet.js';
const R = makeRoster(rosterJson);                                          // assets/trapdoor/staff/roster.json
// in money/venue.js, where the crowd's day D is made (open: the attractions open that day; hours: { open, close, type } in minutes):
const H = hoursWorked(R, { key, hours, open: open.filter(k => k !== 'escape'), ...demandOf(D, open) }, t);      // t: the second of the day, left out for the whole of it
// -> { 'front-desk': 33.5, 'lane-staff': 40.8, … }: H[role.id] * role.rate, for every role of roster.json (its `id`, not its name, is the key)
```

Pure, no three.js, about 5 ms a day. In the running game `MIDTOWN.trapdoor.v.staff.hoursWorked(date, t)` is the same sum with his own bookings counted. People and hours before and after opening are in it already (30 minutes before, 35 after): `aroundHours` is not to be added.
The go-karts' people are not in the roster: their rows stay as they are.
