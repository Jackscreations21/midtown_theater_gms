# The Trapdoor

The red brick building beside the Midtown on Broadway: five levels of things to do, open every day, with its own visitors. It stands in the game (banner THE TRAPDOOR in `midtown.html`, `MIDTOWN.trapdoor`); `?trapdoor=0` puts the three empty fronts back.

## In plain English

**It opens on Friday 25 December 2026** (`"opens"` in `assets/trapdoor/venue.json`). Before that date no visitors come and nobody works the floors; the street doors, the canopy and the lobby board say "Opening soon", and the lights are low. You can walk in at any hour and play everything to try it. "Preview an open day" in the Skip to box fills it with visitors and staff until you close the tab or press "Back to the closed building". Put `null` there to close it again.

When it is open:

| Level | What is there |
|---|---|
| **6th to 20th** | Other people's offices, up the side stair and lifts west of the building; you can buy the floors in the Money menu ([`tower.md`](tower.md)) and have one fitted out as a hotel ([`hotel.md`](hotel.md)) |
| **4th** | Bowling: twelve lanes (THE LONG LANES) |
| **3rd** | The arcade (THE COIN ROOM) |
| **2nd** | The ten escape rooms, exactly as they were built, with their camera room, set store and workshop (TEN DOORS) |
| **1st** | The lobby: ticket desk, the board of what is free, the prop and prize shop, lockers and coats, the café, two party rooms, toilets; goods in and the staff at the back |
| **Underground** | A concourse, and off it laser tag (BLACKOUT) and glow mini golf (THE GLOW EIGHTEEN, eighteen holes) |

- **Getting about.** Two brass lifts and a wide stair in the middle. The left-hand buttons call lift A. Lift B goes round by itself all day, stopping at every floor: the visitors use it, and so can you. Look at a button and press E.
- **Behind the scenes.** Every level has a staff area at the back, with a kitchenette, lockers, a table and a cleaners' cupboard. A staff stair and a big freight lift join them all. "Staff areas" in Go to takes you to this floor's, then the next at every press.
- **Hours.** Weekdays 4:00 pm to 9:00 pm, Fridays to 11:00 pm (a weekday he marks `full` on the calendar: 10:00 am to 8:00 pm). Weekends 8:00 am to 11:00 pm. Holiday weeks keep weekend hours: Christmas to New Year's Day, Presidents' Day, spring break (the third week of March), Memorial Day, July 4, Labor Day and Thanksgiving. A day you mark as extended on the website keeps weekend hours too. Outside
  hours the street doors are locked and the lights are low. The doors open 20 minutes early for teams with the day's first escape games.
- **The theatres use the same holiday weeks** (`holidayWeeks` in `hours.json`): every day of one has a matinee as well as the evening show, in every house that is open, from 25 December 2026 (`matinees.from`). A week added to or taken from the list changes both. The summer holidays are not holiday weeks. For a page: `makeHours(json).matinee('2026-12-30')` gives the week's name, or null; in the game `MIDTOWN.houses.performances('h1', '2026-12-30')`.
- **Who comes.** About 450 people on a weekday and 1,000 to 1,500 on a busy day, never nobody. It is quiet at opening, fuller at lunch, fuller again after school and work, busiest at about 6:00 to 7:00 pm. They walk in off Broadway, buy a ticket, use a locker, ride or climb to what they came for, eat, and go home.
- **You can play everything**, any time it is open and something is free. No ticket needed.
- **The go-karts (THE BACK LOT)** are outdoors, in the courtyard behind the building. From the café go past the end of the counter, follow the red and white kerb to the double doors, press E, and cross the back lane to the gate. "Go-karts" in Go to takes you straight there. They run on weekends, in holiday weeks and on the days you mark, gas and electric, and until the building opens the gate says Opening soon (press E at it: it lets you through, and you can drive).
- **Three tracks.** A, The Back Lot, and B, The Long Way Back, stay in the courtyard. C, The Underground Run, goes through the garage, down a ramp, round a hall under the courtyard and up again; you can watch it from the long window in the mini golf. Saturdays are C, Sundays C every other week, other days A and B by turns. Choose another under Stage, "Go-karts: track layout", or on the website: while the track is open the crew change it over in the next open quarter hour.
- **Your bookings.** Book a lane, a match, a tee time or a party room on the website's Trapdoor page and it is kept for you here: nobody else is put on it, the lobby board shows it in gold, and somebody tells you ten minutes before and when it is time. The friends you booked for come too. Nothing to pay: you own the place.
- **The two party rooms** have parties of their own, mostly on weekends: ninety minutes each, every two hours from opening.

## For whoever works on it

| File | What it is |
|---|---|
| [`floor-module.md`](floor-module.md) | the contract for an attraction (add to it, never rename) |
| `assets/trapdoor/venue.json` | the building as data: floors, lifts, stairs, doors, staff areas, each attraction's outline and booking rule. `ready: true` opens an attraction |
| `assets/trapdoor/hours.json`, `hours.js` | opening hours, holiday weeks, extended days, the crowd's curve, peaks and shares |
| `plan.js` | walls, what a walker meets, where a point is, the ways on every level. No three.js |
| `shell.js` | what is seen of the building, a part at a time |
| `lifts.js` | the three lifts |
| `tower/` | the fifteen floors above and the side stair and lifts ([`tower.md`](tower.md)) |
| `schedule.js` | the whole day written out in time order, for the website ([`day-schedule.md`](day-schedule.md)). No three.js |
| `staff/` | everybody who works here ([`staff.md`](staff.md)) |
| `bookings.js` | his bookings from the website (`midtown.trapdoor.bookings`), read with care, and every start a lane or room has. No three.js |
| `crowd.js` | who comes on a day, and what they do and when. No three.js |
| `ways.js` | where each of them is at any second, and lift B's round. No three.js |
| `folk.js` | their bodies: two crowds of the city's people, and the staff |
| `floor.js` | runs an attraction's module |
| `venue.js` | the building running |
| `trapdoor.html`, `trapdoor-floor.html?floor=…` | the building, or one floor, without the theatres |

**How it stays the same after a reload.** `crowd.js` makes the whole day's parties from the date, `ways.js` turns each into a list of walks, waits, rides and sittings, and everything else asks "where is this person at second t". Nothing is played forward. An attraction's `pose` works the same way.

**What is drawn.** `Venue.show()` decides from where he stands. Everything not shown is taken out of the scene (TRAPS, the escape rooms' round). Off the first floor, with the back doors shut, the rest of the page is not drawn at all (`escCull`).

**To open a new attraction:** merge its module, set `ready` to `true` in `venue.json` and its first day in `assets/money/rates.json` (`trapdoor.opened`), run `MIDTOWN.trapdoor.check()`.

**For a money panel:** `MIDTOWN.trapdoor.headcount('2026-12-26')` gives the tickets sold that day by attraction (all day for another date, so far for today; a third argument to `crowd.js`'s `headcount` is a second of the day), `MIDTOWN.trapdoor.counters()` what the loaded attractions count themselves, `MIDTOWN.trapdoor.hours(date)` the day's hours.
