# The Quaverley School: a theatre school

Jack, 2026-12-24, ticking it on a list: "build all this stuff bont dont gime it to me yet. just make a tab of stuff i can buy and put it all in there." The Buy tab's theatre school, $1,200,000: built and ready, shut until he buys it.

`assets/venues/school/`. To see it on its own: `venue-school.html` (`?clock=5:20pm&date=2027-01-13&owned=0&at=street&detail=0`; in the console, `VS`). Wired into the game on 24 December 2026 (look for `SCHOOL` in `midtown.html`); what it uses of the page and the books is in [`assets/venues/school/wanted.md`](../assets/venues/school/wanted.md).

## In plain English

- **Where.** Under Alder & Vane, the glass office tower at 88 Broadway, on the Midtown side near The Trapdoor and The Crooked Stool (`front at u -73`, tower `s3`). A tiled front with a striped canopy, dancers in a lit window over the name, and a noticeboard.
- **Until he buys it** the board says "Coming soon". It earns nothing and costs nothing, and its inside is not even fetched.
- **Once it is his** he presses E at the street door, any time of day. A short dip to black and he is in reception. The rooms lie out of sight behind the building, as the clubs' do; going out is the same.
- **Ground floor**: reception, a waiting corner, noticeboards with cast lists and faces, today's classes on a screen, and the studio theatre (80 seats, black drapes, a grid of lamps).
- **First floor**: three dance studios with barres, a piano and a sound system each, and a mirror that really shows the room; a hall of cubbies and benches; the changing rooms.
- **Top floor**: two acting rooms (blocks, a costume rail, a trunk), a singing room with a riser, three practice rooms with pianos, the staff room.
- **Everybody has a reason to be there.** Pupils come in, change, take their class and go home. The little ones have a parent, who waits on the sofas or goes away and comes back. Teachers go from class to class and sit in the staff room between; a caretaker does the rounds and mops when all have gone. In term about 90 to 130 people are in at the busiest.
- **The changing rooms and toilets are doors only.** Nobody is drawn past them: pupils go in in their own clothes and come out in the school's top and long black trousers. Everybody dresses like that for class.
- **Jack** can watch any class through the glass or from inside, sit anywhere that is free (also in the showcase's audience), and read the timetable and the cast list. At the desk he sets **next** term's fee, which classes run, and which of his musicals the showcase is. A term that has begun is settled.

## The year

| | 2027 |
|---|---|
| Winter term | 4 January to 21 March, half-term 15 February |
| Spring term | 5 April to 27 June, half-term 31 May |
| Autumn term | 13 September to 19 December, half-term 25 October |
| Showcase | the last Saturday (2:00 and 6:00 pm) and Sunday (2:00 pm) of each term |
| Workshop weeks | each half-term, the week before the spring term, five weeks in July and August, three days after Christmas |
| Shut | Christmas, New Year, 4 July, Thanksgiving weekend, the rest of the holidays |

Worked out by rule for any year (`terms.js`). Classes: Monday to Friday 4:00 to 8:10 pm, Saturday 9:30 am to 4:30 pm, Sunday 9:30 am to 12:40 pm. 152 weekly classes are on offer; the director runs 102. **If he buys it on 24 to 27 December it is shut until the New Year workshop on the 28th**, and term starts on 4 January.

What a class does follows its subject: ballet has the barre, the centre, travelling across the floor in twos and threes, a dance and a bow; acting has circles, walking the space and scenes in pairs while the others watch; and so on (`lesson.js`). Feet and piano follow the same beat. **There is music**, plain tunes of our own made note by note, loud in the room and faint through the glass.

## The money

**The price buys the business and everything in it, not the space**, as with the clubs and the cinema: $1,200,000 would not buy 12,800 square feet on Broadway, so the rent is a cost every day.

| | |
|---|---|
| **Over a year** | takes $2,003,000, keeps $252,000: **about $4,800 a week**. It pays for itself in a little under five years |
| An ordinary term week | $9,600 (spring) to $13,700 (autumn) |
| A whole term | winter $125,000, spring $113,000, autumn $166,000 |
| A workshop week | $900 |
| A showcase weekend | loses $4,700 |
| A shut week | loses $20,200 |

A term's fee is counted a class at a time on the day it is taught, so it makes no odds when in a term he buys. Lower fees and more classes bring more pupils; more classes want more teachers (11 as it comes, 14 with everything on). With every class on, a spring week goes from $9,600 to $11,200.

Looked up 24 December 2026, all in search results, not on the pages themselves.

| What | Figure found | Used |
|---|---|---|
| A class | $640 for 16 classes of 45 minutes at [Mark Morris, Brooklyn](https://markmorrisdancegroup.org/the_school/adults/registration), about $53 an hour; $731 a semester at [Steps](https://www.stepsnyc.com/academy/tuition/) | $42 an hour, he can set $30 to $56 |
| A private half hour | $91 at [Bloomingdale School of Music](https://www.bsmny.org/private-lessons/); $50 to $85 elsewhere | $78 |
| Registration | $80 a year at Steps, $35 at [Martha Graham](https://marthagraham.edu/youthprogram/) | $45 a term |
| A workshop week | $900 at [NYFA](https://nyfa.edu/youth-program/1-week-musical-theatre-camp), $1,695 at Camp Broadway, $795 at another | $720 |
| Dance teachers | about $42.68 an hour, $39 to $51, in [New York](https://www.payscale.com/research/US/Job=Dance_Instructor/Hourly_Rate/d06ad424/New-York-NY) | $46 |
| A class pianist | $30 to $40 in [listings](https://www.pianoaccompanists.com/profile-julia-dusman) and a [college's rate](https://academics.hamilton.edu/music/private-lessons/staff-pianists) | $38 |
| Room for a dancer | advice from 25 to 100 square feet each | 14 at most in 1,100 square feet |

**My own estimates**: rent of $72 a square foot a year, how full the classes are (about 69 %), what a dearer fee loses, showcase tickets at $18, the tops, the exams, insurance, licences, the other wages. Not in it: tax.

## For whoever works on it

| File | |
|---|---|
| `data.json` | groups, subjects, the week's grid, teachers, every figure |
| `terms.js`, `timetable.js` | the year; classes, rolls, teachers, private lessons, workshops, showcases. Pure |
| `money.js` | `makeBooks(data)`: `day`, `groups` for the ledger, `forecast` for the fees screen, `year`. Pure |
| `plan.js` | walls, doors, what is solid, the ground, the ways people walk, each room's own frame. Pure |
| `lesson.js`, `flow.js` | where everybody is in a class at any second; everybody's whole day. Pure |
| `moves.js`, `folk.js` | the movements as figures; the city's bodies with them, grown and children |
| `furniture.js`, `set.js`, `look.js` | pianos, barres, cubbies …; the rooms; everything printed |
| `mirror.js`, `sound.js` | the studios' mirrors; the piano |
| `school.js`, `street.js`, `desk.js`, `page.js` | the running school; the front; the fees screen; the way into the game |

- `setOwned(on, since)` is the only switch. His choices are in the browser (`midtown.school.terms`, by term id); the books read the same key.
- **Movements the city's people do not have**, made here for now: barre work (pliés, tendus, port de bras), arms and rise, waltz, warm-up, stretch, groove, routine, taps, two travelling steps, bow, sing, sway, conduct, scene, sit on the floor, piano, desk, mop. A leap, a turn and a partnered lift would be worth having captured.
- Rooms are drawn a zone at a time: his floor, or the corridors either side of the stair. The studio theatre is drawn only from inside it or by its doors.

## What it costs to draw

Budget: 100,000 triangles and 60 draws for the rooms on show; the street door 3,000 and 4. All three floors stay in memory once built (about 243,000 triangles in all); what counts against the budget is what is on show at once.

| Where he is | Rooms, full | Rooms, low |
|---|---|---|
| The street door | 1,742 and 2 draws | the same |
| Reception | 48,600 and 21 | 14,700 and 21 |
| The studio theatre | 61,100 and 6 | 9,100 and 6 |
| The first floor | 83,600 and 31 | 16,200 and 29 |
| The top floor | 91,500 and 41 | 22,700 and 41 |
| The stairs, at worst | 99,600 and 33 | 21,600 and 33 |

People are over and above that. Whole pictures at 1280 × 720, mirror included: 140,000 to 260,000 triangles and 20 to 50 draws; a full showcase 380,000 and 26. Its own work is 0.3 to 1.8 ms a frame. In the game: 6 ms a frame inside; built in slices over 13 to 26 s once he is near its door (longest while The Trapdoor is loading too), the longest stop of its own 0.35 s, and none on going in.

Tests: `node assets/venues/school/tests/run.mjs` (21 checks). In the page, `MIDTOWN.venues.school.check()`.

### Traps met

- **`people.js` painted everybody's legs as skin at its far level**, whatever they wore. Mended there since.
- Set by hand with `setOwned(true)`, the school is taken back when the books load and say otherwise, even with him inside (he is put on the pavement). To try it, buy it.
- **The first moment inside stood still for a second**: everything went to the graphics card at once. It is now drawn once while it is built, a place at a time, in a corner of the picture the next frame covers (`firstDraw` in `page.js`).
- The closest detail of `people.js` took 2.8 s to make ready, in one frame. The school does without it, as the rink does.
- Which seat he means goes by where he looks along the floor: looking steeply down at one used to find none.
- A line of dancers going down a room must join the end of the queue as it will be when they arrive, not as it was when they left.
