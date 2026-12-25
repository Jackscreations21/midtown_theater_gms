# The street festival

Jack, 2026-12-24, on a ticked list of things to buy: "build all this stuff bont dont gime it to me yet. just make a tab of stuff i can buy and put it all in there." A street festival, $150,000: "a few weekends a year the street closes for a festival: stalls pay pitch fees and crowds come".
Everything is in `assets/venues/festival/`. Alone: `venue-festival.html` (`?date=2027-06-19&clock=2:30pm&owned=0|1&low=1`). Tests: `node assets/venues/festival/tests/run.mjs`. The lines the game needs: `assets/venues/festival/wanted.md`.

## Until it is his, and on every ordinary day

Nothing. Once a second the page asks the books whose it is and looks at the date. No file of the fair itself is fetched, nothing is built, drawn, earned or paid.

## Where it is

**The road of Broadway from in front of the Midtown to the far side of the Van Wezel: street u 0.8 to 166.0**, 165 m. (The street's own frame, `MIDTOWN.street.built.F`: u along it, w across it. The road is w −5 to −17.)

| | w |
|---|---|
| The theatres' pavement | 0 to −5: left free the whole way |
| A row of stalls, facing the middle | −5.25 to −7.95 |
| **The clear way, 4.6 m** | −8.05 to −12.65: nothing that cannot walk away stands in it but, at each end, one light barrier on wheels with two stewards |
| Where people queue and look | to −14.05 |
| The other row: stalls, the stage, tables, toilets | −14.05 to −16.75 |
| The other pavement | −17 to −22: left free |

New York asks for [a 15-foot emergency lane](https://www.nyc.gov/assets/cecm/downloads/pdf/newyorkcity-sapo-rules-2026.pdf) (4.57 m) wherever a street is shut. It runs along the front of the theatres' row. People stroll in it, as they do.

There are no stalls on the theatres' side before Midtown's doors, Theatre 2's or the Van Wezel's three. The closure begins east of The Trapdoor's doors and ends 1 m short of Carol Morsani Hall's nearest pair. The Trapdoor's side core (u −57), the kart yard's gate, the school (−73), the comedy club (−103), the music club (220), the cinema (286) and the rink are all outside it. The tests hold all of this.

50 stalls (three of them charities), an information tent, a first-aid tent, a stage on a trailer, eight picnic tables, bins, ten toilets and two generators.

## The festivals

| | Usual weekend | |
|---|---|---|
| The Blossom Market | fourth Saturday of April | pastel tents, flowers, seedlings, kites |
| The Long Evening | third Saturday of June | bright tents, paper lanterns, parasols |
| The Harvest Mile | second Saturday of October | pumpkins, straw, pies, cider |
| The Lantern Weekend | second Saturday of December | timber huts under snow, a 7 m tree, stars, cocoa and chestnuts |
| The Curtain-Up Fair | third Saturday of September, **only if he adds it** | theatre red and gold, masks and puppets |

**Four a year, one a season, and at the most five.** The city hands out street-fair weekends sparingly, and always [the same weekend in the same place as the year before](https://www.nyc.gov/site/cecm/permitting/permit-types/street-festivals.page); a street of theatres could not be shut much more often; and each is worth going to because it is not always there.

Never in January or February, at Christmas and New Year, on the Fourth of July weekend, Thanksgiving, the weekend of the marathon, the 11th of September or an opening night. The opening nights are read from the page (`OPENINGS` in `midtown.html`, and The Trapdoor's own date) through the books, so nobody has to copy them; one put later on a festival's weekend sends the festival to the next free one. Three weeks at least between two.
The first can be held three weeks after he buys it.

**The day.** The road shuts at 4:30 am on the Saturday. Three convoys of vans come in the dark, unload and are gone by 9:20 am. Tents go up one by one, are stocked from 8:00 am, and it opens 10:00 am to 8:00 pm, lamps on at dusk. The tents stand over the night with their sides down. On the Sunday they come down, the vans return, the road is swept from 10:00 pm and open at 11:00 pm.

**The stage** has seven acts a day, all invented: a brass band, a dance school, a folk duo, a choir, a band, a children's entertainer. They play without sound.

## The people

The real crowd is ten to thirteen thousand a day. **At most 228 visitors are drawn, 320 people in all** with the stallholders, stewards and acts. They are a part of the crowd, not all of it.
`crowd.js` plans every group's day once from its date, so any second can be jumped to. The strollers are two streams that keep to the right, everybody in a stream at one pace in a place of their own. A group steps out to a counter, a queue, a table or the stage on its own side, and waits there until a free place comes by. Queues are real: first come, first served, and they move up.
They come out of doors along the pavements and go in at others, The Trapdoor's among them. Theatre audiences are the page's own and keep to their pavement.

## What he can do

- Walk it. He cannot buy anything and nobody notices him.
- **The festival screen**: E at the information tent, or "Festival dates" in the menu. The dates this year and next, what each made; move one to another free weekend ($2,500, once each, two weeks ahead); add the fifth ($4,500); and look at any of them at once, free and earning nothing.

Kept in the browser: `midtown.festival`, read as untrusted text.

## The money

(e) is the assistant's own estimate.

| What | Used | Where from |
|---|---|---|
| A pitch for a day | $420 hot food, $340 sweets or drinks, $290 makers, $240 to $260 the rest, charities nothing | [Grand Bazaar NYC](https://grandbazaarnyc.org/wp-content/uploads/2026/07/GBNYC-Pricing-2026-2027-2.pdf), an ordinary weekly market, asks $185 for 10 by 10 feet and $225 to $230 for food. Half as much again and more for Broadway (e) |
| A share of food and drink | 15 % on top of the pitch | 15 % at [Jacksonville's city events](https://events.jacksonville.gov/special-events/become-a-vendor), 18 to 25 % at others (search) |
| The permit | 20 % of the pitch fees, and $25 | [the city's own fees](https://www.nyc.gov/site/cecm/permitting/fees.page) |
| The stage and its sound | $2,000 and $900 a day | [Clark County, Nevada](https://www.clarkcountynv.gov/government/departments/parks___recreation/events/mobile-stage) (search) |
| Toilets | $260 each for the weekend, serviced | [$80 to $175 for one day](https://www.fixr.com/costs/portable-toilets) (search) |
| Guards $31, stewards $21.50, cleaners $21, first aid $38 an hour, 11 % on top | | guards $25 to $30 [in California](https://calexpostatefair.com/wp-content/uploads/2025/01/Cal-Expo-Reimbursable-Rates-2025.pdf) (search); the rest (e) |
| Sponsors $12,500 a weekend; barriers, generators, insurance, lamps, posters, the organiser; what people buy; how many come; weather | | (e) |
| People who go on to The Trapdoor or a theatre | 1.1 % of the visitors, $13.50 each, 38 % of it cost | (e). Restaurants and bars on streets shut to cars took [19 % more than before](https://www.nyc.gov/html/dot/downloads/pdf/streets-for-recovery.pdf) while nearby ones took less; this is far more careful. Their own books are not touched |

"(search)" means the figure was read in a search result, not on the page itself.

**A weekend clears about $8,900 on average**, from about $1,500 in the rain to $17,000 (2027 to 2040, 70 weekends). The Long Evening and The Lantern Weekend make about $12,000 each, The Blossom Market about $5,000. **Four a year, less the storeroom: about $30,000.**
In 2027: 85,000 visitors, $276,000 in, $248,000 out.

**The Buy tab said "about $25,000 clear each time". That is too much for what was built:** most of what a street fair takes goes on closing and guarding a street. `wanted.md` has truer words. **The price, $150,000, is about right**: some five years to pay for itself, as the cinema's does. At $25,000 a time it would have been cheap.

## How it is drawn

- `geo.js`: one store of triangles; every corner knows whose state it follows (a small table of up, stocked, sides down, lit), so stalls go up one at a time with nothing rebuilt. `stalls.js` what is on them, `set.js` the rest and the shaders, `paint.js` one picture of 2048 by 1216 for all that is written or printed.
- Drawn as the street is: its own light, night and mist (`ST_U`), no lamps added to the page, nothing in the shadow pass. The light of each stall's lamp and the shade under its roof are worked out once when it is built.
- Ten stretches, whole within 6 m of the eye, plain further off. Four sizes of body.
- Budget: 110,000 triangles, 50 draws. `?festival=0` turns it off.

Measured on 24 December 2026 in headless Chrome at 1280 by 720 on this laptop, in the game itself with `wanted.md`'s lines in a scratch copy:

| | with the fair | the same view with it hidden |
|---|---|---|
| Midtown side, from the west end of the fair | 13.8 to 15.0 ms a frame | 12.7 ms |
| Midtown side, from the stage | 14.7 to 15.5 ms | 13.7 ms |
| Van Wezel side, from the west end | 6.8 ms | 6.4 ms |
| Van Wezel side, from the stage | 9.3 to 9.7 ms | 9.0 ms |

Of that, 0.3 to 0.4 ms is working out where everybody is. The worst of 372 views along the fair (three festivals) had 108,275 triangles and 39 draws at the most. It is built in 12 to 27 seconds once he is near, in slices; most were under 30 ms, one was 44.
