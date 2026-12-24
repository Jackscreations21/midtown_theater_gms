# The Trapdoor's day, written out

`assets/trapdoor/schedule.js` gives everything that happens in the building on a date, in time order. The website's schedule page and the game read the same function, so the times are the game's.

## In plain English

The staff arrive, the street doors unlock, the building opens. Every escape room's games and resets are listed one by one. Bowling, laser tag, mini golf, the party rooms and the go-karts are one line each: the first start, how often, the last. Then glow bowling, the change of shifts, the cleaners' rounds, the last starts, closing, lock-up, and the night clean.

## For whoever uses it

```js
import { daySchedule, loadSchedule, isOpenOn, kartsOn } from './assets/trapdoor/schedule.js';
const data = await loadSchedule();                 // reads the JSON files next to it; loadSchedule(read) to read them another way (read(path) → parsed JSON)
daySchedule('2027-01-06', data, { extended, kartDays, preview });
```

In the game: `await MIDTOWN.trapdoor.daySchedule('2027-01-06')` (today when left out).

No DOM, no clock, no three.js: node and the site can import it. It imports `hours.js`, `bookings.js`, `staff/roster.js` (and its `util.js`) and `../escape-rooms/timetable.js`, and reads `venue.json`, `hours.json`, `staff/roster.json`, and the escape rooms' `schedule.json`, `rooms.json`, `complex.json`: copy those if the site keeps its own.

| Option | |
|---|---|
| `extended` | the extended days, `['YYYY-MM-DD', …]`. Left out: `midtown.trapdoor.extended` in this browser, when there is one |
| `kartDays` | the days he marks for the go-karts (`midtown.trapdoor.kartDays`). Karts also run on weekends and in holiday weeks; an extended day alone does not open them. |
| `kartLayouts` | his own choice of layout, `{ 'YYYY-MM-DD': 'A' \| 'B' \| 'C' }` (`midtown.trapdoor.kartLayouts`). Left out: what this browser keeps, and the rule: Saturdays C, Sundays C every other week from 27 December 2026, other days A and B by turns |
| `preview` | `true`: give the day as if the building were open. Without it, a date before `venue.json`'s `opens` (or any date while that is `null`) is the one entry of kind `closed` |

An entry: `{ start, end, floor, floorName, what, kind }`, and sometimes:

| Field | |
|---|---|
| `start`, `end` | `HH:MM`, 24-hour, the device's own clock. Show them as am and pm. Some entries are a moment and have no `end` |
| `nextDay`, `endNextDay` | the start (and end), or only the end, is after midnight |
| `floor` | `b1`, `f1` to `f4`, `yard` (the go-karts' courtyard), or `all` |
| `kind` | `closed` `staff` `doors` `open` `cafe` `arcade` `escape` `reset` `bowling` `lasertag` `minigolf` `party` `package` `group` `league` `axe` `climb` `vr` `karts` `heat` `change` `glow` `last` `cleaning` `garage` `lockup` `night` |
| `room` | the escape room, 1 to 10 |
| `layout` | on a `heat` and a `change`: the track's layout, `A`, `B` or `C`. A `change` is the crew moving the barriers from one to another |
| `kart` | on a `heat`: `gas`, `electric` or `open` (time trials). The `karts` entry is the rule, the heats are listed one by one as well |
| `every`, `last`, `count` | a rule: minutes between starts, the last start, how many starts in all. Its `end` is when the last one is over |

A weekday has about 170 entries and a weekend 250; all but about 25 of them are the escape rooms' games and resets.

Check: `node tools/trapdoor/schedule-check.mjs` (add a date to print that day). It holds the schedule against the crowd's own plan: every visitor's start is one the schedule gives.
