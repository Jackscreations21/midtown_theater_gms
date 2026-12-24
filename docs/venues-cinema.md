# The Persimmon, a cinema

Jack, 2026-12-24: "build all this stuff bont dont gime it to me yet. just make a tab of stuff i can buy and put it all in there." The Buy tab's Cinema, $4,000,000: built and ready, shut until he buys it.

**Where**: under Harbinger Square, a glass office tower near the east end of the south side (410 Broadway; `front at u 286`, tower `s23`). The front hall is inside the tower's lot; the six screens are behind the row, where nothing else stands.
Look at it alone: `venue-cinema.html` (`?clock=19:20&date=2027-01-23&view=1&owned=0`). In the game: `MIDTOWN.venues.cinema`. The lines that join it to the page and the books are in `assets/venues/cinema/wanted.md`.

## The files (`assets/venues/cinema/`)

| | |
|---|---|
| `films.js` | the 78 made-up films, the weekly slate, the manager's pick, the distributor's share. Pure |
| `times.js`, `rates.json`, `books.js` | the day's showings, seats and orders; every number; the money. Pure |
| `plan.js` | every measure: seats, walls, floors, ways. Pure |
| `visitors.js`, `staff.js` | where everybody is at any second of a day. Pure |
| `film-art.js` | what is on the screens, and the posters |
| `front.js`, `inside.js`, `bodies.js` | the street front; the rooms; the people drawn |
| `index.js`, `page.js`, `desk.js` | the running building; the game's way in; the programming screen |
| `tests/run.mjs` | `node assets/venues/cinema/tests/run.mjs` |

## The films

One or two come out each Friday, in a fixed order: 78 in 52 weeks, then round again. A film can be had for nine weeks. Unless Jack chooses, the manager puts the biggest on the biggest screens, a new big one on two, and two small ones share screen 6 (day and evening).

**What plays.** Slides from the doors; six adverts for made-up local businesses (40 seconds each; one is The Trapdoor); trailers for up to four of the other films (2 min 20 s each); "phones to sleep"; the dark; the company's card; then scene after scene, 14 to 34 seconds each, drawn from ten kinds
(hills and sky, a street in the rain, two people at a window, a road, a sea, stars, a corridor, dancers, paper creatures, a close head, an object in the light) in the film's own colours, its title over the second scene, and four and a half minutes of credits. It is moving illustration, not video, and there is no story to follow.
The light on the seats is worked out from the scene's colours. The sound is a soft four-note chord that changes every 4.5 seconds; there is no speech.

## The day

24 to 33 showings. First film between 10:40 am and 12:20 pm, last begun by 10:45 pm, all over by 1:15 am; the small hours belong to the day before. 16 minutes of adverts and trailers before each film; at least 20, 17 or 15 minutes between films for a large, medium or small screen. No two begin within five minutes of one another.
Who comes, where they sit and what they eat come from the date, so what is seen is what is counted. Everybody leaves through the hall; the doors beside each screen are emergency exits and only look the part. The toilets are doors only.

## Jack

Walk in when it is open; **E** beside a free seat sits, **E** or a walking key stands. **E** at the ticket desk opens the programming screen for the coming week, with what each choice would sell and what is left. **E** at the staff door in the corridor goes up to the projection corridor. Choices are kept in this browser
(`midtown.cinema.films`), a week at a time; a week that has begun cannot be changed.

## The money

**The $4,000,000 buys the business and everything in it (screens, seats, projectors, the front), not the space.** At $560 a square foot the 20,947 square feet alone would be about $12 million, so the space is rented.

A year from 1 January 2027: 291,429 people (5,604 a week), 19.0 % of the seats, $15.37 a ticket, $7.72 a head at the stand, 52.9 % of tickets to the distributors. **About $16,000 a week clear**; the worst week loses $3,300, the best makes $59,600. It pays for itself in a little under five years. Tuesdays to Thursdays usually lose money.

Looked up 24 December 2026, nearly all in search results rather than on the page itself.

| What | Figure found | Source | How it is used |
|---|---|---|---|
| Tickets | a chain's average $12.09 in 2025; $16.08 across the US by another's guide; big cities' evenings "$18 to $25"; Film at Lincoln Center $14 | [AMC, reported](https://247wallst.com/companies/amc/earnings/2025/Q4), [Cinemark](https://www.cinemark.com/movie-news/articles/movie-ticket-prices-guide), [Pulse](https://pulserevops.com/movies/mv52) (weak), [Film at Lincoln Center](https://help.filmlinc.org/hc/flc-help-center/articles/1778699548-what-are-ticket-prices) | $19 evening, $15 before 5:00 pm, less for children and over-65s, $10 on Tuesdays |
| Popcorn and drinks | $8.57 a head in the US in 2025 (AMC); what is sold cost 19.6 % of what it brought | [AMC Q4 2025](https://finance.yahoo.com/news/amc-entertainment-holdings-inc-q4-133000625.html), [its Q3 2025 10-Q](https://investor.amctheatres.com/sec-filings/all-sec-filings/content/0001411579-25-000073/0001411579-25-000073.pdf) (the share is my sum) | $7.72 a head, stock 20 %: a little careful |
| The distributor's share | 48.6 % of tickets over nine months of 2025 | the same 10-Q (my sum) | 62 % for the biggest film's first week down to 35 %; 52.9 % over the year, because he keeps films a shorter time |
| Seats sold | nothing dependable found | | 19 % over the year: **my estimate** |
| Row spacing | 36 to 40 inches is comfortable; about 47 where people pass; the front row 4.5 m or more from the screen | [SMPTE EG 18 (withdrawn)](https://pub.smpte.org/doc/eg18/19940325-pub/eg0018-1994_withdrawn2003.pdf), [EDCF](https://edcf.net/edcf_docs/EDCF_ABestPracticesGuide_Architecture_Seating.pdf) | 45 inches. The front rows are 4.1 to 5.6 m from the screen |
| Building one | $750,000 to $2.5 million a screen | [Fox Blocks](https://www.foxblocks.com/blog/how-much-does-it-cost-to-build-a-movie-theater) (a vendor) | $4,000,000 for six is about $670,000 a screen, fitting out only: just under |
| Pay, power, card fees | the game's own | `docs/money.md` | the same |

**My own estimates**: rent of $48 a square foot a year for deep space behind an office tower, the distributor's share week by week, the crowd by day and hour, advertisements at 28 cents a head, repairs and money put by ($1,015 a day), insurance. Not in it: tax.

## What it costs to draw

Budgets: 120,000 triangles and 70 draws for the rooms on show, the front 4,000 and 5. Only the hall, the corridor and the one screen he is in or beside are built; the rest does not exist until he comes near, and is let go when he leaves. The picture is one small canvas (768 × 358 at most), drawn 14 times a second (7 at low quality).

Measured at 1280 × 720 on this laptop, headless, 24 December 2026 (a Saturday evening, the busiest sort):

| Where he is | Rooms: triangles, draws | People: triangles, draws | All of the picture |
|---|---|---|---|
| The front (always there within 190 m) | 1,890, 5 | | |
| The front hall, with the corridor behind | 92,216, 14 | 18,700, 8 | 146,000, 34 (the rest is the street and its towers through the glass) |
| Screen 1, 115 in it | 60,130, 9 | 19,100, 5 | 79,000, 20 |
| Screen 1 on its fullest day of 2027, 195 in it | 60,130, 9 | 29,900, 4 | 90,000, 19 |

The cinema's own, people and all, stays under 120,000 everywhere measured. Whoever is within a few metres has a whole body; the rest of an audience are plain figures, plainer still past 6 m. Its own work is 0.2 to 0.4 ms a frame. In the game the longest pause when it first loads was 170 ms, and 240 ms going into a screen; the pause of 3 to 5 seconds on the first visit to Broadway was there without it.
The low-detail version is the front with a painted picture of the hall behind its doors. Until it is his nothing else is built. Memory: one 2048 × 1024 sheet for the front (8 MB), a 2048 page of prints each for the hall and the corridor.
