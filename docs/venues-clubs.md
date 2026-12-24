# The Crooked Stool and The Humming Wire: a comedy club and a live music club

Jack, 2026-12-24, ticking both on a list: "build all this stuff bont dont gime it to me yet. just make a tab of stuff i can buy and put it all in there."

`assets/venues/clubs/`. To see them on their own: `venue-clubs.html?venue=comedy` or `?venue=music` (`&clock=8:30pm`, `&date=2027-01-09`, `&owned=0`, `&act=doris`, `&at=street`, `&detail=0`; in the console, `VC`). The lines the game and
the books need are in [`assets/venues/clubs/wanted.md`](../assets/venues/clubs/wanted.md); until they are in, the game does not load any of this.

## In plain English

- **Where.** The Crooked Stool is in the cellar of Dunmore Chambers, 64 Broadway, on the Midtown side, west of The Trapdoor: a brick building of 1912, so a brick cellar. The Humming Wire is half a floor down in The Merrow Hotel, 345 Broadway, on the Van Wezel's side, across from Carol Morsani Hall: the widest front of the two rows that is free. Neither building is one of the six he can buy, and there is one on each side.
- **Until he buys one**, its door is shut and dark with "Coming soon" in the case. It earns nothing and costs nothing, and its inside is not even fetched.
- **Once it is his** he presses E at the street door, any time of day. There is a short dip to black and he is inside the door: the room itself is not joined to the street (it lies out of sight behind the building). Going out is the same.
- **The Crooked Stool**: 120 seats, Tuesday to Sunday, two shows a night (7:30 and 9:45 pm; Friday and Saturday 8:00 and 10:30 pm). A host with a mic and three comics. People come down the stair, are met, are walked to their table, order; three servers carry trays; they laugh, clap, drink, pay and go. It says nothing: there are no jokes to hear, only applause.
- **The Humming Wire**: room for 250, Tuesday to Sunday. The van comes at 4:00 pm, a soundcheck, doors at 7:30 pm, a support act, the main act at 9:25 pm, and the gear goes out again (half an hour or so later on Fridays and Saturdays). Coats, drinks, booths, a crowd that hangs back until the main act and then fills the front. **The bands play without sound**: they move on the beat of songs nobody hears.
- **He books the acts** at the sound desk (or `MIDTOWN.venues.music.booking()`): the next seven nights, four acts free on each, each with a fee, a ticket price, how many they bring, and what the night should leave. If he does nothing, the club's booker chooses. He may also book nobody. A night can be changed until the van arrives.
- **In either room** he can walk about, sit on any free seat, pour himself something at the bar, and ask at the door how tonight is going.
- Shut on Mondays, Christmas Eve and Christmas Day.

## The money

**What the price buys: the business, not the walls.** The name, the fittings, the stage, the licences and the lease. $800,000 would not buy 2,850 square feet on Broadway (the Buy tab's own floors are $520 to $1,100 a square foot), so the rent is a cost here, every day, open or shut. Everything is in `data.json`.

| An ordinary week | The Crooked Stool | The Humming Wire |
|---|---|---|
| People | 817 | 1,112 |
| Comes in | $38,400 | $56,400 |
| **Left over** | **about $4,300** | **about $5,900** with the club's booker; about $11,000 if he always takes the best forecast |
| Worst and best week of 2027 | −$5,700 to $7,700 | −$2,800 to $14,000 |
| Pays for itself in | about 3½ years | about 5 years, or 2½ |

Early in the week both lose money; Fridays and Saturdays carry them. That is how such places are.

| What | Figure used | From |
|---|---|---|
| Cover, comedy | $15 to $25; two drinks each at least | [Time Out on two New York clubs](https://timeout.com/newyork/comedy/comedy-cellar) ($10 to $15, two drinks), [another](https://timeout.com/newyork/music/greenwich-village-comedy-club) ($15 to $20, two drinks) (search; undated, so a little more now) |
| Let in free, comedy | a third in the week, 8 % at weekends | my estimate |
| A drink | $11.50 on average; 24 % and 27 % of it is the stock | my estimate; the first is the theatres' bars' own share |
| The comics | $40 to $150 a set in the week, $90 to $450 at weekends | my estimate: I looked and found no published figure |
| The bar, music | $21 a head | a [worked example of a 300-place room](https://www.hypebot.com/the-rooms-before-the-roar/) has $14 a head and a $25 ticket; half as much again for Broadway is my estimate |
| Bands | $250 to $7,000, tickets $14 to $38 | my estimate. In that example the artist gets 70 % of the tickets; here it works out between about 20 and 65 % |
| Does it pay? | thin, and not every night | the same article: 64 % of America's independent stages lost money in 2024 (a study for their association; I have not seen the study itself) |
| Wages | servers $11.35 and bartenders $14.15 an hour before tips, others $18 to $32, 12 % payroll tax | [New York State's tipped rates for 2026](https://dol.ny.gov/minimum-wage-tipped-workers) (search); the rest beside the game's own rates (docs/money.md) |
| Rent | $820 a day for the cellar ($105 a square foot a year), $770 for the hall ($75) | my estimate: no basement rents are published. The street's shops are $160 in the Buy tab |

Kinder than life, like the rest of the game: no bad year, no broken boiler, no lawsuit.

## For whoever works on it

| File | |
|---|---|
| `data.json` | hours, prices, wages, rents, every comic and band |
| `when.js`, `walks.js` | dates and chance; where somebody is at any second. Pure |
| `plan-comedy.js`, `plan-music.js` | where everything stands, what is solid, the ways people walk. Pure |
| `comedy.js`, `music.js` | a whole night from its date (and what he booked): bills, songs, laughs, everybody's evening. Pure |
| `money.js` | `makeBooks(data)`: `takings`, `groups` for the ledger, `expect` for the booking screen, `week`. Pure |
| `moves.js` | how the musicians, the comic, the crowd and the servers move, as figures. Pure |
| `folk.js` | the city's own bodies (`assets/city/people.js`) with those movements, lit by the room's lamps |
| `gear.js`, `parts.js`, `look.js` | instruments and furniture; vaults, stairs, neon; posters |
| `set-comedy.js`, `set-music.js` | the two rooms, with the escape rooms' kit |
| `club.js` | one club running |
| `street.js` | the two street doors and what hangs in their cases |
| `booking.js` | the booking screen |
| `page.js` | all of it in the game: `attach(host)` |

- **A night belongs to the date it starts on**: its seconds run past 86400, and until 6:00 am the clubs are still in last night (`nightAt`).
- **Hands and what they hold cannot come apart**: a clip is made from `moves.js`, and the guitar, the sticks, the mic and the cup are placed from the same figures at the same beat.
- **The clips live in a private view of the people's library** (`view()` in `folk.js`), with a bone picture of their own; nothing of the page's other crowds is touched. Both clubs share it.
- **Bookings** are kept in the browser (`midtown.clubs.bookings`, a date to an act's id); the books read the same key, so a past night stays as he booked it.
- `setOwned(on, since)` is the only switch. The page asks the books whose they are once a second (`owner` in `page.js`), from the moment the books are in. `MIDTOWN.venues.comedy` and `.music`: `setOwned`, `enter`, `leave`, `night(date)`, `takings(date)`, `week()`, `check({ inside: true })`; `.music` also `booking()`, `book(date, id)`, `offers(date)`.

**Budget**, measured: a room is 90,000 triangles and 60 draws at most.

| | Room, full | Room, low | Street door |
|---|---|---|---|
| The Crooked Stool | 86,100 and 26 draws | 32,400 and 26 | 326 and 2 draws |
| The Humming Wire | 77,300 to 88,000 and 38 draws | 28,600 and 37 | 642 and 2 draws |

The people are over and above that, as in The Trapdoor: with a full room in view the whole picture was 300,000 to 480,000 triangles and 40 to 56 draws. Built in slices in about 8 s, in the real page the longest stop was 0.16 s; each frame's own work 0.4 to 0.9 ms.

Tests: `node assets/venues/clubs/tests/run.mjs` (28 checks: the same night twice, nobody in a table or a wall, never over the room's number, every night of 2027 inside its hours, the takings to the dollar).

### Traps met

- `Crowd.warmNear` drapes the clothes of everybody it looks at until it has met four kinds: with 250 people of two kinds it stood still for four seconds. `folk.js` shows it five people.
- A knee that is nearly straight has no side to bend to: give the leg a forward pole, or a crouching comic goes bow-legged.
- The page moves the camera in the frame after `walk.move`: a check for "he has left the room some other way" has to wait a few frames.
