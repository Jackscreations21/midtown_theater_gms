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

Hours are the building's. All three are open (in the preview, like the rest).
Files: `assets/trapdoor/axe/`, `climb/`, `vr/`. To see one: `trapdoor-floor.html?floor=axe` (or `climb`, `vr`), which shows the bare room until there is an `index.js`.

## What was built or cut for them

- **The 5th floor** is a new storey on top of the 4th, the same plate, 4.2 m floor to floor like the 3rd and 4th. The building draws the bare plate, the core, the staff area and the street windows (sill 0.9, head 3.1, a bay every 3.8 m of x: `windows.bayX`), as it does for bowling. Both lifts, the stair, the staff stair and the freight lift go up to it.
- **Climbing.** No floor has eight metres free: the escape rooms fill the 2nd floor wall to wall and bowling the 4th. So it hangs on the back of the building over the back lane, from the 3rd floor's level to 17.7 m, on iron legs along the lane's far wall. Lorries keep 9.9 m under it. What is cut is one doorway in the arcade's back wall, at its empty south-west corner.
  The long south wall is glass, x 2.0 to 20.0 and 1.0 to 7.4 m up: it looks down on the go-karts. The blind wall, z 39.6, is the ropes' wall. **The building draws the box itself**: floor, ceiling, outer walls, the glass and its iron. The module draws everything in it: the climbing walls (stand them off z 39.6 as far as you like), holds, mats, ropes, desk.
- **Virtual reality.** The room behind the cafe's counter was drawn as a kitchen and never fitted out. Its west half is the bays'; the kitchen keeps x 18.4 to 24. The building draws the four walls, floor and ceiling; the module may lay its own finish over them.

## A rooftop bar (held)

Nothing here stands in its way; the roof is one storey higher now (22.2). It would need: the public stair and lifts A and B carried one stop further into a small roof house over the core (x 24 to 34.2, z 5 to 16.6), the freight lift's tower likewise, the water tank at [12, 28] and the air units at [24, 30], [34, 24] and [30, 34] moved to the west end, and a floor finish with a rail inside the parapet, which stands 1.2 m over the roof.

## The photo wall (lobby, east wall)

`assets/trapdoor/extras/`: `index.js` the wall, the leagues' boards, the cups, the parties' doors and cakes; `studio.js` the photographs; `records.js` (in `records.worker.js`) what happened.

- Nothing on it is made up. `records.js` plays every bowling game, laser match, golf round, kart heat and escape of today and the six days before again, from the floors' own pure files and seeds, off the page's thread (about 2.5 s for a Saturday). Today's count only once they are over.
- The photographs are of the building's own people, taken one at a time in a small studio scene, 512 by 384, each once.
- His own entries come from `ctx.best` (every value a module gives it is kept, not only the best, in `midtown.trapdoor.feats`) and are drawn in gold. E on a frame reads it. Before the opening the wall holds only his.
- The wall is two canvases, drawn again when a figure changes or every five minutes of the clock.

### Asked of the modules (each works without, and gets better with it)

| Module | What | Why |
|---|---|---|
| `karts` | at the end of his race: `ctx.feat('result', place, { of, layout, type, best })` (`v` is his place, 1 first) | his league points: without it the kart league never sees him finish |
| `karts` | when he takes the podium photograph: `ctx.photo('Second in the gas heat')`, called in the frame the picture is on the screen | his own podium picture on the wall |
| `karts` | `heatOf`: carry `pace` from the visit to the driver (`{ v, i, name, …, pace: v.pace }`) | a league driver keeps his own speed from week to week; now it is drawn again every heat |
| `axe` | `ctx.best('axes', score)` and `ctx.best('darts', score)` at the end of a game of his; a pure `game(visit)` like bowling's `makeSession` | a frame each |
| `climb` | `ctx.best('climb', seconds, (a, b) => a < b)` for his fastest rope | a frame |
| `vr` | `ctx.best('<game>', score)` | a frame |

`ctx.feat(name, value, more)` and `ctx.photo(words)` exist now in `floor.js`. `ctx.player.move([x, z, y])` takes a height.

## Birthday packages

`attractions.party.packages` in `venue.json`; `extras/packages.js` says when each can begin. One attraction, the party room for about three quarters of an hour with a cake, another attraction, one price a head and a host in front of them all the way (`ways.js`, `hostWay`).

- For the website: `packageStarts(package, venue, hoursOfTheDay)` → `[{ start, room, at, legs }]`, minutes after midnight; `package.kartDays` ones only when the karts run. A booking of his goes in `midtown.trapdoor.bookings` as `{ id, kind: 'package', package: 'strike', date, start: 'HH:MM', players, team }` (`start`: the first leg's; `room`: 0 or 1, optional).
- `bookedOn(text, date, hours, venue, { H, marks, leagues })` turns it into a booking a leg (`package` and `group` set), so the lanes, the match and the room each know him. The new fifth argument lets it refuse a time a league has; without it everything else works as before.
- About three in ten parties are a package, more at weekends. A booked party's door has its balloons and a name half an hour before.

## The leagues

`leagues` in `venue.json`; `extras/leagues.js`. Bowling every Tuesday, eight teams on lanes 5 to 12 for ninety minutes; the karts on the first day of each week the track is open, eight drivers, four races half an hour apart. Fourteen weeks a season, counted from the week the building opens; in a preview before there is a date, from 30 November 2026.

- The scores are what the lanes and the track play that night (the same seeds), so the table can be worked out for any date. Bowling: a point a game, a point for the two together. Karts: 10, 8, 6, 5, 4, 3, 2, 1, the final double.
- He enters at any of the boards (lobby, bowling's floor, the passage to the go-karts): `midtown.trapdoor.leagues`, `{ bowling: { team, since }, karts: { name, since } }`. In the bowling he takes over the last team's place: three team-mates bowl on its lane, lane 3 is kept for him, his two best games that evening count, a missed game is 100 pins.
- The lanes and heats are held on the booking sheets (`holdsOf`).
- Checks: `node tools/trapdoor/extras-check.mjs`.

## Company bookings and wristbands

- `groups` in `venue.json`, `extras/groups.js`: `groupStarts(option, venue, hoursOfTheDay, size)` gives the minutes one can start (weekdays only), `legsOf` what it takes. A booking of his: `{ id, kind: 'group', group: 'lanes', date, start: 'HH:MM', players (15 to 30), team }` in `midtown.trapdoor.bookings`; one a day. It comes out of `bookedOn` as a booking a lane, `corp` and `group` set, his own lane first.
- `passes` in `venue.json`: The Double and The Triple. A party that has one carries `pass`.
- In the day written out: kind `group`.

## Pictures, lockers and socks

Small things a party pays for on the way (`sundries` in `venue.json`, `extras/sundries.js`): a **picture** $12, a **locker** $4 for the visit, a pair of **socks** $5.

- The picture machine stands between the photo wall and the leagues' boards. About one party in twenty stops at it on the way out, more with children. One in six buys a print at the kart hut, one in eight at
  the climbing desk.
- Four parties in ten use a locker (five and a half in ten when they were free), one for every three people.
- Socks go with the hired shoes: 22 % of climbers and 13 % of bowlers come without.
- Companies, birthday packages and leagues do not pay for these.

What he sees at the machine and the lockers are the parties the books charge. On the books' own weeks they add about $5,000 a week (25 January 2027: $44,026 to $49,396; 10 May 2027: $40,039 to $44,705); with the members as well, $51,790 and $45,766.
The shares are my estimates; prices looked up 24 December 2026: a single picture $16.95 at Disney's parks and $21 at Universal's, lockers $12 to $13 a day at water parks, grip socks about $5.

## Memberships

Four monthly passes, sold at the ticket desk and shown on its framed board: **Lanes** $39, **Walls** $89, **Track** $79, **The Regular** $149 for all three (`members` in `venue.json`). Nobody is a member
before The Trapdoor opens. Then people join a few a day, faster in the first three weeks, stay seven to nine months on average and leave: about 60 after a fortnight, 110 in two months, 140 in a year.
Each plan has a most, so they can never fill the building.

- **They come on quiet evenings**: most on Mondays to Wednesdays after 5:00 pm; hardly any at weekends, but for the karts before 11:00 am. They are planned after everybody with a ticket, on the places left.
- They pay on the day of the month they joined, taken at 9:00 am, whether they came or not. They pay for the cafe like anybody.
- Three of ten of their visits would have been a ticket (an estimate), so a few fewer ticket buyers come.
- **Jack's own card** is free: "Make yourself a member" in the Money panel, Today. It is kept in this browser (`midtown.trapdoor.member`).

`extras/members.js` works it all out from the date; the crowd, the books and the board ask the same function. Check: `node tools/trapdoor/extras-check.mjs`.

## A company before the doors

On a weekday a company may have its attraction from noon (`groups.earliest`, minutes after midnight), though the doors open to everybody at 4:00 pm. Never more than six hours before the doors, never at a weekend, never the go-karts.

- `groupStarts(option, venue, hours, size, { now })` gives these starts with the others. **`now`** (the second of the day) is for a booking made for the same day: it leaves out every start whose early team could not be called in, 45 minutes before the place opens. Whoever takes bookings must pass it for today, and leave it out for any other day.
- `earlyOf(steps, venue, hours)` says what has to be opened and when. `crowd.js` puts it on the day as `early` (`staff.md`), for his bookings and for the companies who come by themselves (`groups.earlyShare` of them; an estimate).
- The building goes by the same list: `venue.partOpen()` gives the places open early, from 15 minutes before. The street doors are unlocked, the lifts run, and only the lobby, that attraction and its landing are lit. The lobby's board says PRIVATE PARTY UNTIL and the hour of opening. The attraction's own clock (`ctx.clock.open`) starts early; the others stay shut.
- The money: `groups.earlyFee` ($300, an estimate: about what the early team is paid) is a line of its own, "Opening up early for them", when the company starts before the doors.
- Tests: `tools/trapdoor/extras-check.mjs`, "a company before the doors"; the staff's side `assets/trapdoor/staff/tests/early.mjs`.

## The summer

`summer` in `hours.json`: the school summer holidays, 29 June to 5 September (New York City's public schools end on 28 June 2027; Labor Day week is a holiday week with weekend hours). Their weekdays are open 10:00 am to 9:00 pm, Fridays to 11:00 pm; `H.day(key)` says `summer: true` and, on those weekdays, `curve: 'summer'`. Saturdays, Sundays and holiday weeks keep their hours. The go-karts keep their own rule: weekends, holiday weeks and his days.

- **Who comes** (`crowd.peak.summer`, `curve.summer`, `families.summer`): busiest at about 1:00 pm. Nearly half are children, against about a fifth on a weekday in May. From 4:00 pm many of the parties without small children are thirteen to seventeen (`families.teens`): everything but the axes.
- **The camps** (`camps` in `venue.json`, `extras/camps.js`): two to five a weekday from about 10:35 am, 24 to 44 children each. They go round in sixes, every other six with a leader, to two things and a slice of pizza, taking only what is free. One price a child ($24), leaders free; "Summer camps" in the books. None at a weekend or in a holiday week, never at the axes, the escape rooms, the climbing or virtual reality.
- **Their T-shirts** (`folk.js`): 26 bodies of their own, in three colours. In the summer the building keeps the same number of bodies as at other times, more of them children's. The bodies are made when the building loads: with the clock skipped into the summer from another season the camps come in their own clothes until the page is loaded again.
- **The staff** (`summer` on a role in `roster.json`): four at the front desk, three party hosts, five cleaners; two teams, as on any long day.
- **The website** needs `hours.json`'s `summer` for its calendar. `schedule.js` lists each camp (`kind: 'camp'`).
- The figures' sources are in `venue.json`'s note; the numbers of camps, their sizes and the shares are estimates.
