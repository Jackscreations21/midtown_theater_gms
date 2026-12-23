# The Trapdoor's staff

`assets/trapdoor/staff/`. Everybody who works in the building: 34 places on a weekday and 47 on a weekend, holiday week or extended day, each filled by an early and a late person, and 3 or 4 night cleaners. 174 people are employed; a name keeps its face and uniform every day.

## In plain English

- **They come in** by the back lane from about 50 minutes before opening, up the step by the staff entrance, clock in, change at a locker, and go to work by the staff stair or the staff lift.
- **Each team has a uniform:** teal waistcoats at the front desk, plum polos in the escape rooms, red for bowling, blue for the arcade, green for laser tag, pink for golf, brown waistcoats and aprons in the café and tan ones for the technicians, yellow for party hosts, aqua tunics for cleaners (blue at night), dark jackets for security, orange overalls for maintenance.
- **Every post in every attraction** has somebody at it while it is open. Each gets a break in a staff room, and somebody stands in (on a busy weekday now and then nobody is free, and one counter shuts for twenty minutes: the check says which). Teams change over at different times round the middle of the day.
- **Things go wrong and somebody comes:** spills, full bins, arcade machines, stopped pinsetters, a lift button, a flickering lamp. The nearest free person goes. Escape rooms are briefed and reset by the game masters and the set crew. When the ticket queue grows, another till opens.
- **At closing** they see the last guests out, wipe down, count the tills and go home; the night cleaners go over every floor from the 4th down and leave at about 11:00 pm on a weekday, 1:20 am on a weekend night.
- **Look at anybody and press E** for their pass: name, job, what they are doing now, their hours, their break. **The staff board** is in the manager's glass office, in the 1st floor's staff area: who is on, where, until when. Press E on it to read it close up.
- **The staff lift** goes up and down with them. Call it or step in and it is yours; theirs waits.

## For whoever works on it

| File | |
|---|---|
| `roster.json` | **who and how many**: teams, places on a weekday and a weekend, wages, change-over times. The one list; change numbers here |
| `roster.js` | who is on, on a date |
| `nav.js` | each level as a grid from the building's own walls and furniture; the shortest clear way |
| `plan.js` | the whole day, planned from the date: posts, stand-ins, breaks, jobs, what goes wrong, closing, the night |
| `inputs.js`, `worker.js` | what the plan needs, gathered (15 ms) and planned off the page's thread (0.7 to 1.5 s) |
| `at.js` | where somebody is at a second, and where the staff lift is. Nothing is played forward |
| `floors.json`, `floors.js` | each attraction's solid things and staff posts, written down by `tests/bake.mjs`. A loaded module that says otherwise wins, and the day is planned again: **a new or changed post needs no code** |
| `look.js` | uniforms, bodies, their things |
| `office.js` | the office and the board |
| `index.js` | `attach(venue)`: running in the building. `venue.staff`: `list(t)`, `pose(id, t, out)`, `day`, `controls()`, `readBoard()`, `check()` |
| `check.js` | the rules a day must keep |
| `wanted.md` | what the building must call, and what would be better done there |

**A post** (`staffPosts`, `floor-module.md` section 5) goes to its attraction's team by its `role`: `tech` and `mechanic` to the technician, `cleaner` to the cleaners' rounds, the rest to the floor's hosts. More posts than places adds a place by itself.

**Tests.** `node assets/trapdoor/staff/tests/run.mjs 2027-01-06 2027-01-09` walks whole days second by second (a `+` after a date: an extended day). `tests/bake.mjs` writes `floors.json` again; `tests/see.mjs steps.json --url "trapdoor.html?…"` opens a page in a headless Chrome of its own and photographs it. In the game: `MIDTOWN.trapdoor.check()`, rows "staff: …".

**Cost.** 0.1 to 0.3 ms a frame. Everybody not in sight is a look-up and no more; people beyond 13 m are the crowd's far bodies, the nearest four full ones.
