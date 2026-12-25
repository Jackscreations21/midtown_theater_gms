# The Trapdoor's staff

`assets/trapdoor/staff/`. Everybody who works in the building: 50 people on an ordinary weekday evening, one team; 67 places on a weekend, holiday week or extended day, each filled by an early and a late person; about ten more places when the go-karts run (`kartWeekday` in `roster.json` is one more at the front desk on a weekday, to stand in); and 4 night cleaners. 284 people are employed; a name keeps its face and uniform every day.

## In plain English

- **They come in** by the back lane 30 minutes before opening, up the step by the staff entrance, clock in, change at a locker, and go to work by the staff stair or the staff lift.
- **Each team has a uniform:** teal waistcoats at the front desk, plum polos in the escape rooms, red for bowling, blue for the arcade, green for laser tag, pink for golf, brown waistcoats and aprons in the café and tan ones for the technicians, navy for the axes and darts (an amber shirt for the one who changes the boards), orange T-shirts for the climbing hall, violet for virtual reality, yellow for party hosts, aqua tunics for cleaners (blue at night), dark jackets for security, orange overalls for maintenance.
- **Every post in every attraction** has somebody at it while it is open. Each gets a break in a staff room, and somebody stands in (a little early or late if need be, so that no counter is left empty: the check fails if one is). Teams change over at different times round the middle of the day.
- **On an ordinary weekday evening, Fridays too, one team works it**: 50 people, in 30 minutes before the doors and there till everything is shut. Everybody has a real break (20 minutes, 30 on a Friday) with somebody standing in, so no counter is left empty. Full weekdays, weekends and holiday weeks have an early and a late team. (`oneShift` in `roster.json`: a day open 7 hours or fewer.)
- **A company in before the doors.** When one attraction is opened early for a group, its own team comes in 30 minutes before that, with the duty manager, security and one at the front desk, and they are paid for it.
- **The 5th floor, the climbing hall and virtual reality** have people of their own: coaches on the axe lanes and one at the briefing board, a desk, a bar and a host for the oches, somebody who carries new blocks to the lanes and changes them; two instructors and a desk for the climbers; a desk and three hosts who fit and clean the headsets.
- **Things go wrong and somebody comes:** spills, full bins, arcade machines, stopped pinsetters, a lift button, a flickering lamp. The nearest free person goes. Escape rooms are briefed and reset by the game masters and the set crew. When the ticket queue grows, another till opens.
- **They go round people.** Somebody of the staff who would walk into a visitor steps aside, to their own right when they meet head on, and is back on their way a moment later. No counter is left empty while the building is open: whoever has a break has somebody standing in.
- **When it is quiet, some go home.** Every team looks at what is on its sheet and who is about for the next 75 minutes. Under a third full, it comes down to a few; with nothing booked for an hour and a half, to one person at the desk, with a small sign, "Quiet just now. Ask at the desk". Those wanted again later wait in the staff room, on call. Those not wanted again today are sent home, one of a team every quarter of an hour, after an hour and a half's work at least. The duty manager goes to tell those he can reach, the others hear it on the radio. Their pass says so, and the staff board lists who was sent home and when. If you book or walk in, those on call come back; those gone home do not.
- **The go-kart crew** come only on the days the track is open: weekends, holiday weeks and days you mark for it. A track manager, four marshals in orange with hi-vis tabards (one of them stands in for breaks), a gas and an electric mechanic in red overalls, a helmet desk and a cleaner. They come straight in at the gate 30 minutes before opening and get the karts out; with nobody booked for an hour and a half it comes down to the desk, one marshal and one mechanic, and all are back for the last heats and to put the karts away.
- **At closing** they see the last guests out, wipe down, count the tills and go home; the night cleaners go over every floor from the 5th down and leave at about midnight on a weekday, 2:00 am on a weekend night.
- **Look at anybody and press E** for their pass: name, job, what they are doing now, their hours, their break. **The staff board** is in the manager's glass office, in the 1st floor's staff area: who is on, where, until when. Press E on it to read it close up.
- **The staff lift** goes up and down with them. Call it or step in and it is yours: those who were waiting for it wait a moment on the landing and go by the stair, a little brisker afterwards till they have caught up. A cleaner's cart stays on the landing meanwhile.

## For whoever works on it

| File | |
|---|---|
| `roster.json` | **who and how many**: teams, places on a weekday and a weekend, wages, change-over times. The one list; change numbers here |
| `roster.js` | who is on, on a date |
| `quiet.js` | who is stood down or sent home, and the hours worked. Pure; the figures are in `roster.json`, `quiet` |
| `nav.js` | each level as a grid from the building's own walls and furniture; the shortest clear way |
| `plan.js` | the whole day, planned from the date: posts, stand-ins, breaks, jobs, what goes wrong, closing, the night |
| `inputs.js`, `worker.js` | what the plan needs, gathered (15 ms) and planned off the page's thread (0.7 to 2.5 s) |
| `yard.js` | the go-kart crew: who has which of the track's posts, and when they change over |
| `posts.js` | the posts that move by a function of the clock (the axe floor's coach and board technician, the climbing instructors, the headset hosts), from the modules' own pure files: for the plan and the tests |
| `at.js` | where somebody is at a second, and where the staff lift is. Nothing is played forward |
| `floors.json`, `floors.js` | each attraction's solid things and staff posts, written down by `tests/bake.mjs`. A loaded module that says otherwise wins, and the day is planned again: **a new or changed post needs no code** |
| `look.js` | uniforms, bodies, their things |
| `office.js` | the office and the board |
| `give.js` | the step aside round visitors: a function of the second asked for, added to the plan's place, only for those being drawn |
| `index.js` | `attach(venue)`: running in the building. `venue.staff`: `list(t)`, `pose(id, t, out)`, `day`, `controls()`, `readBoard()`, `check()` |
| `check.js` | the rules a day must keep |
| `wanted.md` | what the building must call, and what would be better done there |

**A post** (`staffPosts`, `floor-module.md` section 5) goes to its attraction's team by its `role`: `tech` and `mechanic` to the technician, `cleaner` to the cleaners' rounds, the rest to the floor's hosts. More posts than places adds a place by itself. Axes: `marshal` to the coaches, `tech` to the board technician, the rest to the desk, darts and bar; climbing: `marshal` to the instructors, the rest to the desk; virtual reality: all to its hosts.

**A post with a `pose(t, out)`** is drawn exactly where its function says, since the module draws what is in its hands (a headset, a block, the hatchet). It is handed over only while it stands still at its home place, and `check.js` fails if nobody holds it. **Levels** are numbers: 0 underground to 5, and `YD` (6) the courtyard. The climbing hall is on level 3, z over 39.4.

**A loaded module knows only the visitors of the moment** (`floor.js`, `sync`), and nobody at all while the building has not opened to the public. So `day.pure` keeps the functions the plan was made with (`posts.js`): they are what is drawn until the opening, and what `check()` walks the whole day with. Its row "the posts that move are where the plan has them now" compares the loaded modules with them at this second. (`axe-coach-early-2` is the second coach of the ordinary morning shift, not of a company's early team: those have `open`.)

**An attraction opened early** (for a company: `extras/groups.js`). The building puts it on the crowd's day, before anybody reads the day:

```js
day.early = [{ place: 'bowling', open: 14 * 3600 }];      // crowd.js's day, the object day(key) returns; seconds after midnight; one entry an attraction
```

Nothing else is to be called: the plan (`gather`), the hours paid (`demandOf`, which the money reads too) and the pass all take it from there, and today is planned again when it changes. In 30 minutes before `open` come that attraction's early team and who `roster.json`, `early`, says a part-open building must have; on a day with two teams they stay to the end of their shift; on an evening with one they are a crew of their own, and go home when the evening's team has taken over at the doors. Not more than `shifts.earlyMost` (6) hours before the doors, not for the go-karts or the escape rooms: such an entry sends nobody. It must be on the day before those people are due in, so take a booking for today only when it is more than about 45 minutes before `open`. The doors, the lights, the lifts and letting the group in are the building's. Test: `tests/early.mjs`.

**The arcade's broken machines** come from the arcade's own list (`arcade/faults.js`): each is an appointment of its technician's, given out before the breaks, there when the work may begin and gone when the machine runs again.

**The figures for a quiet day** (`roster.json`, `quiet`). `below` 0.33 is "quiet". The least a team comes down to, quiet / nothing booked: escape rooms 3 / 1 (desk, screens, one to brief) and set crew 1; bowling 2 / 1 (the counter and a host; the pinsetter technician always stays); arcade 2 / 1 and its technician; laser tag 3 / 1 (desk, referee, a marshal); mini golf 1; café by steps of how full its tables are (1 under 15 %, 2 under 33 %, 3 under 50 %, 4 under 65 %, 5 under 80 %; never more than two on a weekday evening: `evening`); front desk 2 / 1; a party host for each party; axes: coaches 2 / 1 and desk, darts, bar 2 / 1, its technician always; climbing 2 / 1 and its desk; virtual reality all 4 / 2; cleaners 3 for the six levels; go-karts: three marshals, both mechanics, the manager and the desk whenever a heat is booked, which is all the marshals the track has (`karts/day.js`, the same three on every layout), the spare one home when it is under 60 % full, and one marshal, one mechanic and the desk with nothing booked for 45 minutes. Managers, security, maintenance, technicians and the night always stay.
**Paid hours by the hour of a day:** `node assets/trapdoor/staff/tests/busy.mjs 2027-08-04 2027-01-19 2027-01-09`; `--scan 2027` a whole year.
**His bookings** count from five minutes after the building knows of them, and change nothing that has already happened (`tests/his.mjs`).

**Tests.** `node assets/trapdoor/staff/tests/run.mjs 2027-01-06 2027-01-09` walks whole days second by second (a `+` after a date: an extended day; `k`: the go-karts on the calendar; `f`: a full weekday, 10 to 8). `tests/evening.mjs` plans ordinary weekday evenings and a 4-hour day with everything open. `--over folder` looks in a scratch copy first (a `venue.json` with a room switched on). `tests/give.mjs 2027-01-09` counts how often one of the staff and a visitor are in one place, before and after giving way (in the page, every floor: `venue.staff.crowding({ from, to, step })`). `tests/bake.mjs` writes `floors.json` again; `tests/see.mjs steps.json --url "trapdoor.html?…"` opens a page in a headless Chrome of its own and photographs it. In the game: `MIDTOWN.trapdoor.check()`, rows "staff: …".

**Cost.** 0.1 to 0.3 ms a frame. Everybody not in sight is a look-up and no more; people beyond 13 m are the crowd's far bodies, the nearest four full ones.
