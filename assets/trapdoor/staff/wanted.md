# What the staff need from the building

## 1. One line, or they do not come to work (nothing in the game changes until it is there)

`assets/trapdoor/venue.js`, at the end of the constructor's last-but-one line, after `addEventListener('storage', this._st); this.today();`:

```js
import('./staff/index.js').then(m => m.attach(this)).catch(e => { this.errors.push('staff: ' + e.message); console.error('trapdoor staff:', e); });
```

`attach(venue)` hangs everything on the venue's own methods, for this one venue: `posts()` gives nobody once the day is planned (the basic staff stand in until then, about two seconds), `peopleTick`, `lifts.tick`, `show`, `hit`,
`groups`, `controlsNear`, `check` and `dispose` do their own work and then the staff's. It sets `venue.staff`. If you would rather write the calls into `venue.js`, they are the ten `wrap(…)` lines at the end of `index.js`.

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

## 5. For the money

Read `roster.json` instead of `rates.json`'s `trapdoor.wages.roles`: its `roles` have the same fields (`name`, `floor`, `for`, `rate`, `weekday`, `weekend`), and `hours` where a role is one short shift (the general manager 8.5, the night cleaners 3) and not the whole day.
`makeRoster(json).hours(date, hours, openSet)` (`roster.js`) gives each role's people and paid hours on a date.
