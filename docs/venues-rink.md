# The Cold Shoulder: the ice rink

Jack, 2026-12-24, on a ticked list of things to buy: "build all this stuff bont dont gime it to me yet. just make a tab of stuff i can buy and put it all in there." An ice rink, $3,500,000.
Everything is in `assets/venues/rink/`. Alone: `venue-rink.html` (`?clock=2:45pm&date=2027-01-09&owned=0|1&at=street|in|ice&detail=0`). Tests: `node assets/venues/rink/tests/run.mjs`. Wired in on 24 December 2026; what it uses of the game: `assets/venues/rink/wanted.md`.

## Where it is

**2 Broadway: the two lowest storeys of the block that closes the street's west end**, under Westgate One, on the Midtown side. It is the only place on Broadway a sheet of ice fits: that block is 84 m long and 30 m deep, and everything else on the street is a lot 10 to 21 m wide or somebody's already.
It is not one of the six buildings for sale, a theatre, The Trapdoor or its yard. Its face shows between the two rows for 22 m, at the end of the road, so the sign closes the view down the street; it covers an old blank yellow billboard. The doors are at the end of the south pavement.

**The sheet is 44 by 20 m (144 by 66 feet). It had to be shrunk**: a full NHL sheet is 61 by 26. This one is 55 % of that, a real size for a small city rink. So the league plays four a side and a goalkeeper, as small rinks do. Lines, circles and creases are in proportion.

The hall stands in its real place inside the block, but the door is a short dip to black, as the clubs' are: while he is in there nothing else of the page is drawn.

## Until it is his

A shut front: dark sign, whitewashed windows with "Coming soon", the case saying what is to come. The hall is not even fetched. It earns and costs nothing. `setOwned(true, date)` opens it from that date.

## The week

`data.json` has the timetable, `week.js` works a day out from its date. One booking at a time, at least 15 minutes between, and the resurfacer out in every gap (five minutes for this sheet, at 1.75 m a second: single machines on full sheets take [seven to ten](https://patents.justia.com/patent/9512579)).

| | |
|---|---|
| Weekday mornings from 6:00 | figure skaters' practice ice; a class; stick and puck |
| Weekday afternoons | a public session, learn to skate after school, youth hockey clubs |
| Monday and Wednesday nights | **The Late Ice League**: two games each, 7:30 and 8:50 pm |
| Tuesday, Thursday, Friday evenings | public skating; private hire late; Friday 8:30 pm the lights go down |
| Saturday | figure, classes, two games of **The Saturday Sixes** (the youth league), four public sessions, lights down at 8:30 pm |
| Sunday | the youths' third game, a club, three public sessions, stick and puck, private hire |
| Holiday weeks | public skating from 10:15 am to 10:00 pm, no league |
| May to September | mornings of skating camp, fewer sessions, a shorter day |

How many come follows the month (December the most, June the fewest), the weekday, the weather of that date, and holiday weeks (The Trapdoor's). At most 100 tickets a session, 80 on the ice at once.

**The leagues.** Eight teams and six, all invented, everybody against everybody, home and away by turns; seasons from October (24 weeks) and April (18), holiday weeks off. A game is planned face-off by face-off from its date and teams (`league.js`): three periods of fifteen minutes run straight through, 53 or so
face-offs, lines changing, penalties, who scored and who passed. `match.js` moves twenty people through that plan, so what is on the scoreboard is what went in the net, and the table adds up. Any second of any game can be jumped to.

## The people

- **Everybody who skates has a ticket and everybody with a ticket skates** (now and then one or two find no way on to a full sheet). They queue at the hire counter, lace up on a bench, skate, perhaps have something at the snack bar and go again, hand the skates back and leave. `people.js` plans a session once, in slices.
- **Nobody meets anybody on the ice.** A public session is five lanes all going to the left: by the boards beginners with a hand on them and children pushing penguins, then the unsteady, then faster and faster. Each lane goes at one speed. Joining, leaving, falling and turning in the middle are each tried against everybody else before they are agreed.
- Falls: down, sat a moment, a knee, up, and the time made good. The people behind had been kept clear.
- Classes go to and fro in rows with a coach each. Stick and puck: a square of ice each, a goalkeeper at the far net.
- Working there: tickets and hire, guards on the ice, the snack bar, a manager, a cleaner, coaches, two referees, a scorekeeper, a party host, the driver, and the two who wheel the nets out and away.
- They are the city's own bodies with fifteen new movements (`moves.js`): a skater pushes out sideways and glides on the other leg; nobody walks on the ice.

## What he can do

| | |
|---|---|
| Skate | hire a pair at the counter (free), through the gate marked TO THE ICE. **W** push, **A D** lean on an edge, **S** dig in and stop, the mouse looks. Speed is kept; too tight a turn too fast and he falls. E or Esc at any time to come off |
| Best lap | round to the left, past both ends, over the red line on the benches' side. Kept in this browser |
| Stick and puck | in those sessions he has a stick and a puck: hold the mouse to load a shot, let go; R a fresh puck. The goalkeeper stops what comes at them |
| Drive the resurfacer | at the garage, in any gap. Asked for while people are still skating, it is kept for him. Space lowers the blade; what he cuts is clean and wet; the share cut is on the screen. If time runs out the crew finish |
| The league | the board by the door has the tables, and he can enter a team of his own (a name, its colours, $640 of jerseys). It takes The Understudies' place, and its next game is shown |
| Sit | in the stands or on a bench |

**Not there:** he cannot play in a league game himself, only in stick and puck; his team plays without him. Other skaters do not notice him: he goes round them, or into them, and it is he who falls.

## The money

**The price buys the business** (the refrigeration, boards, machine, fitting out), **not the space**, which is rented, as the clubs' and the cinema's are. (e) is the assistant's own estimate.

| What | Used | Where from |
|---|---|---|
| Admission | $16 and $12; $20 and $15 at weekends and in holiday weeks | lower Manhattan from $16, others from $22 to over $47 ([Time Out](https://www.timeout.com/newyork/things-to-do/ice-skating-in-new-york-city-this-christmas?package_page=36013), search) |
| Skate hire | $10 | $12 lower Manhattan, $10 Brooklyn, $6 to $7 Queens and Staten Island ([MTA](https://away.mta.info/articles/your-complete-guide-to-outdoor-ice-skating-rinks-in-nyc), [Time Out](https://www.timeout.com/new-york-kids/things-to-do/learn-to-skate), search) |
| Ice by the hour | $460; $290 on a weekday before 4:00 pm | $240 and $140 at [SUNY Broome](https://sunybroome.edu/icecenter/available-ice-time/), 367 Canadian dollars in [Winnipeg](https://www.winnipeg.ca/recreation-leisure/arenas-rinks/ice-rentals) (search). I found no Manhattan rate: doubled, a little off for the smaller sheet (e) |
| A class | $34 | $418 to $770 a term at the city's best known rink ([Time Out](https://www.timeout.com/new-york-kids/things-to-do/learn-to-skate), search) |
| A party | $640 for up to 14 | (e); an old Queens price was $23 to $28 a child |
| Figure or stick and puck $24, camp $78 a morning, snack bar $5.60 and shop $1.90 a head | | (e) |
| Electricity | about 950,000 units a year at 24 cents, more in summer | community rinks use 600,000 to 2,000,000 ([University of Illinois](https://smartenergy.illinois.edu/ice-arenas/), search); a third again under for the size. The rate (e) |
| The machine | $95 a day put by | an electric one is $160,000 to $198,000 ([Coon Rapids](https://minneapolimedia.town.news/g/coon-rapids-mn/n/353668/coon-rapids-city-council-approves-new-ice-resurfacer-safeguard-operations), [Nanaimo](https://www.nanaimobulletin.com/news/city-approves-electric-zamboni-purchase/), search) |
| Rent | $29 a square foot on 26,200 | (e): a deep hall behind a small front at a dead end. **This one figure moves the profit most** |
| Wages | $18.50 to $34 an hour, hours really worked, 11 % on top | near the game's own rates |

**A week** (`node assets/venues/rink/tests/run.mjs` prints it): the week of 28 December about $68,800 clear, an ordinary January week $16,900, spring $1,600 lost, summer $3,100 lost, autumn $7,700. Over 2027 about **$9,100 a week**, $474,000 the year: seven and a half years to pay for itself. The Buy tab's $9,000 a week stands.
Over the year the public brings $1,371,000, the snack bar and shop $712,000, classes and practice ice $508,000, ice hired by the hour $446,000, parties $184,000. Most real rinks live on ice hired to leagues and clubs; this one is a small sheet on Broadway, so the public comes first, and the hired ice (about $12,000 in a January week) second only with the classes. In summer the refrigeration and the rent go on whatever comes in.

## How it is drawn

- `set.js` in the escape rooms' kit, one mesh a part of the building. `ice.js` is the ice: its lines drawn by distance under the surface; a picture of the hall taken once when it is built, laid on the hall's own walls, for what it mirrors; scores and snow that grow through a session and go as the machine passes (a still map of when it passes each spot, and one
small moving texture, 176 by 80, for the marks of the moment). People are mirrored as soft streaks of their own colours, one draw for all.
- `folk.js`: one crowd for everybody, two heads of hair a body. Nobody is drawn in the city's closest detail (fingers, faces that move): making that ready froze the page for 2.5 seconds as he came up the street. The far bodies are the city's halved. Trousers: see `wanted.md`, 5.
- Measured on 24 December 2026 in headless Chrome at 1280 by 720 on this laptop (figures in the pull request). Budget in `rink.js`: 120,000 triangles and 70 draws; the light version 50,000 and 50. The front: 904 triangles, 2 draws.

In the game: `RINK` in `midtown.html`, `MIDTOWN.venues.rink`. The page asks the books whose it is once a second (`owner`), from the moment they are in, and the hall is not built while the loading screen is up (`wait`).

Keys kept in the browser: `midtown.rink` (best lap, goals, his team), read as untrusted text.
