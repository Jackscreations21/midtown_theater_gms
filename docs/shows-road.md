# Tours and filmings you can see

Jack, 2026-12-24: "make it so stuff playing at your theater ca tour but you have to pay to make a full new set of it to tour." The money for it was there already (Money, Tours; Money, Buy, "Film …"). This is what you see.

Look at it alone: `shows-road.html` (`?dock=lane`, `bay` or `yard`; `?film=h1`, `t2`, `vw` or `cm`; `&clock=8:40am`). In the game: `MIDTOWN.shows.road`. Wired in on 24 December 2026: seven places in `midtown.html` (look for `ROAD`); what it uses of the page is in `assets/shows/road/wanted.md`.

## A tour

**From the day after he buys it**, pieces arrive at 10 each morning until the set is ready (four to eight weeks, the books' own time): flight cases, trunks two high, hampers, costume rails, crates, flats on carts, rolled floor, truss, racks of lanterns, and a wagon with one simplified piece of the show (Hamilton a timber stair, Beetlejuice striped doorways, The Understudy a scoreboard, The Heist a safe, Wrong Way a road sign). All are stencilled with the show's title and TOUR. The set on the stage is never touched.

| Show | Where its touring stock stands | Pieces | Trucks | The load-out |
|---|---|---|---|---|
| Hamilton | the lane behind the Midtown, under a scaffold roof, east of the passage | 34 | 9 | 8:00 to 9:13 am |
| The Heist | the same lane, nearer the passage | 8 | 2 | 8:00 to 8:24 am (after Hamilton's, if both leave that morning) |
| The Understudy, Wrong Way | bay 2 of the Van Wezel's scene store, which was kept free for it | 13 | 4 | 8:00 to 8:58 am |
| Beetlejuice | the back lane behind Carol Morsani Hall, under a scaffold roof: its own house set parks on the rear stage | 39 | 10 | 8:00 to 9:22 am |

**The morning it leaves** is the Monday the books start it. The trucks back in, two docks at a time where there is room; ramps down, doors back; two loaders to a dock push each piece out and up; doors shut, and away. The dock is then empty while the tour is out. **The Monday after its last week** the trucks come home and it all goes back in its place, the load-out run backwards, and waits for the next tour.

**How many trucks.** First tours with big sets can take more than 20 trucks and smaller or second tours six to eight ([FreightWaves](https://www.freightwaves.com/news/freight-all-kinds-getting-the-show-on-the-road)); Beautiful came to Salt Lake City in seven ([KSL](https://www.ksl.com/article/42228052)). Both were read in search results, not on the pages. So 9 and 10 for the two famous shows, 4 for his own full-length ones, and 2 for The Heist, which is what the books say of it. Nothing was found for Hamilton's or Beetlejuice's own tours. The load is a token one: three or four big pieces to a truck, where a real one has dozens, and it takes about an hour where a real one takes a night.

**The way out.** The lane behind the Midtown has no way out for a truck, and a tower stands at its east end. On a load-out morning a gate stands open in its far wall, with a yard and a street behind; the rest of the time the wall is as it was. He can walk out through it (`grid.js` takes the wall out of the walk's grid while it is out of the picture); if he is out there when the loading is over, the gate waits until he is back. The Van Wezel's truck door rolls up onto its own yard. Carol Morsani's back lane has a gate in its back wall for the day.

**The street festival** shuts Broadway on four weekends. Tours leave and come home on Mondays and by the back, never nearer than 54 m to Broadway's building line (a test holds it).

## A filming

On the evening the books name (`own.filmingOn`), counted from the curtain: the lorry comes 5½ hours before, the platform 5, the seat covers and cable after it, a camera every quarter of an hour, the notices at 3½. The crew eat, and are back 40 minutes before. It comes down from 25 minutes after the end, and the lorry goes a little over two hours after it. By morning nothing is left. Seven cameras a house:

| | House 1 and Theatre 2 | The Van Wezel | Carol Morsani |
|---|---|---|---|
| 1, 2: the platform | over the last two rows' middle, either side of the centre followspot | behind the cross aisle | in the back stalls, under the mezzanine |
| 3, 4: each side | the front corners. The side aisles are the way out and too narrow | on the end three seats of row 14 each side: every bay of its side walls is a door | the side aisles, clear of the exits |
| 5: the jib, its arm over people's heads | front corner, house left | the pit floor, house right | front corner, house left |
| 6: the remote head | on the sill of the followspot booth: there is no balcony | on the front of the tech booth: there is no balcony | the mezzanine's rail |
| 7: hand-held, crouching | below the middle of the stage: the front corners are ways out | the pit floor, house left | the front aisle |
| Seats held | 18 and 18, all under the platform | 52, most under black covers | 47, most under black covers |
| The lorry | the east end of the lane, a cable to the stage door | the yard behind | the back lane |

During the show the cameras follow a made-up point of interest that moves every 11 seconds or so, each a little differently; the jib swings and rises. **They do not follow the real performers.** In the lorry two people sit before a wall of screens: drawn scenes in the colours of stage light, framed by where each camera looks, not live pictures.

People who would have had the held seats do not come that night. The books still count them as sold.

## How it is made

`plan.js`, `film.js`, `books.js`, `when.js` are pure: the date and the second give everything, so a skip lands exactly. `data.json` has every measure. `stock.js`, `truck.js`, `rig.js`, `feeds.js` make the shapes with `kit.js`; `cuts.js` opens the wall for the day, `grid.js` for the walk; `bodies.js` draws the crew; `page.js` is the way into the game. It asks the books once a second. With no tour and no filming on the side he is on, it fetches and draws nothing.

`node assets/shows/road/tests/run.mjs` checks the plans. `MIDTOWN.shows.road.check()` checks the page.

## What it costs

Measured in the game on 24 December 2026, 1280 × 720, on the laptop's RTX 5060.

| | Triangles | Draws | Asked for |
|---|---|---|---|
| The lane with Hamilton's and The Heist's stock, full | 35,986 | 13 | 40,000 and 20 |
| Carol Morsani's lane, full | 32,946 | 12 | |
| The Van Wezel's bay, full | 11,678 | 11 | |
| Hamilton's load-out as seen, with crew | 45,000 to 60,000 | 20 to 21 | 90,000 and 40 |
| The most a load-out could be: full stock, three trucks, the crew beside him | 87,453 | 23 | |
| The cameras: house 1, the Van Wezel, Carol Morsani | 15,812, 19,356, 18,594 | 16, 19, 17 | 40,000 and 25 |
| …with their crew close by, at most | 36,044, 39,588, 38,826 | 20, 23, 21 | |

A frame during the show, from the back of the house, the middle of 140 frames: house 1 10.6 ms without the cameras, 11.6 with; the Van Wezel 24.9 without, 26.8 with. The module's own work each frame is about 0.1 ms. With tours out and nothing in the docks it is 0.05 ms, and nothing is fetched beyond the plans.

## What it does not do

- The cameras do not follow the performers, and the lorry's screens are drawings.
- When he first comes near a crew, they appear after up to about six seconds: their bodies are being prepared.
- The trucks leave at the end of a short street and are gone; they do not drive through the city.
- If The Understudy and Wrong Way were ever both on tour, their stock would stand in the same bay. Wrong Way cannot be sent out yet.
- It has no sounds.
