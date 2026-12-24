# The bars, the merchandise stands, and premium and rush tickets

Jack ticked these on 24 December 2026 from a list of new ways to make money: bars and snacks, merchandise stands, premium seats and boxes. They are his for free.
Everything is in `assets/foh/sales/`; `foh-sales.html` shows each lobby's stands on their own (`?lobby=midtown|vw|cm`, `&clock=7:45pm`, `&dark=1`, `&ww=1`). **Until the lines in
`assets/foh/sales/wanted.md` are in `midtown.html` and in the money books, nothing of this is in the game.**

## What each lobby has

| Stand | Where, and why there | Who serves |
|---|---|---|
| **The Fly Floor Bar** (Midtown) | the bar that was there, past Theatre 2: new shelves of bottles, panels, a shutter | 3 |
| **The Founders' Bar** (Midtown) | against the house-side wall between house 1's left-hand door and the founders' wall: nobody's way in or out passes there | 2 |
| **Sweets and Interval Orders** (Midtown) | the same place on Theatre 2's side of the founders' wall; the shelf where ordered drinks wait | 1, and 1 at the shelf |
| **Hamilton** merchandise | on the entrance wall just east of house 1's street doors. Not round the old shallow cabinet west of them: the stair to the projection room leaves one way past, and a stand would shut it | 2 |
| **The Heist at Pemberton's** merchandise | round the shallow cabinet just east of Theatre 2's street doors | 2 |
| **The Van Wezel's two bars** | the ones that were there, one each side: now with staff, tills, taps, a case of chocolates, a shelf for interval orders, a shutter | 3 and 1 at each |
| **The Understudy** merchandise | the table that was there, house left: a panelled front, a lit sign, tills, a dust sheet when shut. With Wrong Way on the stage it is Wrong Way's sign | 2 |
| **Maestro's Cafe** (Carol Morsani) | the counter that was there: a canopy, taps, glasses, the interval shelf in the middle | 4 and 1 |
| **The Riverside Bar, The Palm Bar** (Carol Morsani) | on the open floor west and east, clear of every way from the street doors to the doorways and the stairs | 3 each |
| **Beetlejuice** merchandise, **Sweets** (Carol Morsani) | either side of the middle stair, between the ways to the orchestra's doors | 2 each |

Small standing tables stand where nobody walks. Each lobby is inside 40,000 triangles and 25 draws.

## How it runs

- **By the game's clock.** The staff come in 70 minutes before the curtain, the shutters go up at 44, the bars serve from the doors to a minute before the curtain, at the interval, and
  clear up after it. The merchandise stands open again as the house goes home. A dark night, or a day before an opening, everything is shut.
- **The people are the audience's own.** Some of those who would have stood about in the lobby go to a counter instead, in the same minutes; at the interval some come out of their
  seats for it and go back in. They stand in a lane, move up, are served, and carry what they bought. The one rule: **nothing open goes into the house**. A drink is finished in the lobby and
  the glass left on a table; sweets and bags go in with them.
- **What he sees is what is counted.** `takings.js` works out every order of a performance from the date; the lobbies hand those same orders to the people. Not every order has a
  person: at Carol Morsani most of the house is upstairs and the lobby shows about one order in three.
- **The same night always gives the same figures.** Everything is seeded by the date.

## Changing a number

All in `assets/foh/sales/rates.json`, each with a note: prices, how many people buy, how fast a bartender is, the premium rows, the rush tickets.

## Where the figures come from (looked up 24 December 2026)

| What | Found | Used |
|---|---|---|
| Bar takings a head | No theatre company on Broadway publishes it. One analysis works back from a contract to about **$4.54** a head, about **$6.13** in 2026 money, and calls it an estimate ([The Residual](https://jharbour.substack.com/p/the-residual), search). West End: programme, drinks and ices **£4 to £6** a head ([West End Best Friend](https://www.westendbestfriend.co.uk/news/a-webf-article-risk-and-reward-in-theatrical-venues), search). A council theatre's bar about £2.60 a head ([Chesterfield](https://chesterfield.moderngov.co.uk/documents/s18344/Appendix%20F%20-%20Winding%20Wheel%20Foyer%20Bar%20Income%20and%20Expenditure.pdf), search) | about $4.30 to $5.20 a head where there is an interval, $2.50 at Theatre 2, which has none |
| Ordering ahead | a supplier says interval takings rose 32% over 11 West End theatres once people could order ahead ([Dines](https://dines.co.uk/newsroom/delfont-mackintosh-17-minute-interval), search; its own advertising) | 7% of the audience orders ahead; the shelf takes a quarter of the time of the bar |
| Merchandise a head | **nothing found**: the published weekly figures are tickets only | my estimate: about $5 at Hamilton, under $2 at the others |
| Premium seats | usually at least $200, up to $500 for popular shows, the centre of the orchestra ([Broadway.com](https://www.broadway.com/broadway-guide/49/broadway-premium-tickets), search); Hamilton's highest $1,525.50 in September 2025 ([BroadwayWorld](https://www.broadwayworld.com/article/HAMILTON-Premium-Tickets-Rise-To-Record-1525-As-Leslie-Odom-Jr-Returns-20250909), search); what share of a house: not found | Hamilton $499, Beetlejuice $229, The Understudy $139, The Heist $99, on 6 to 10% of the seats |
| Rush tickets | most $35 to $50 ([Broadway.com](https://www.broadway.com/broadway-guide/64/cheap-broadway-tickets-guide/), [Playbill](https://playbill.com/article/broadway-rush-lottery-and-standing-room-only-policies-com-116003), search); how many a show lets go: not found | $49, $25, $35 and $39; 12, 14, 60 and 60 at most, and never more than 70% of what is unsold |

"Search" marks a figure read in search results rather than on the page itself. Everything else is my own estimate.

**What the premium seats really earn.** The money books already sell the best stalls in a dearer band, so only the difference counts: a premium seat at Hamilton is $499 instead of $399.

**Boxes.** Only Carol Morsani Hall has any: one each side, twelve seats each, $189 instead of $75.

## What it is worth

Worked out with the money books' own code on the week of 25 to 31 January 2027, all four shows playing:

| | Left over before | With these | More |
|---|---|---|---|
| House 1 (Hamilton) | $147,680 | $182,391 | $34,711 |
| Theatre 2 (The Heist) | $40,443 | $47,269 | $6,826 |
| The Van Wezel (The Understudy) | $196,839 | $302,524 | $105,685 |
| Carol Morsani (Beetlejuice) | $671,369 | $851,625 | $180,256 |
| **All four** | **$1,056,331** | **$1,383,809** | **$327,478** |

## Checks

`node assets/foh/sales/tests/run.mjs` (no browser), and `MIDTOWN.foh.sales.check()` in the game.
