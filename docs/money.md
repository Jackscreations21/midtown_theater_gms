# The money

Jack, 2026-12-23: "add the money system back. make it so i pay a certain amount each show and make a certain amount from tickets … i only pay a
little if there is no show … make money from the trapdoor but i also pay a lot to maintain it … a report panel where i can see what i have made
and lost over time and just for that day … if i want to make any new shows from now on or expand anything i have to pay with the money from the
game", and "make the cost and money made realistic to real life".

A ledger inside the game. **No real money, no payment of any kind.** The bar's **Money** opens it: your balance; **Today** (made, spent, left over, by
theatre and by Trapdoor floor; press a line to see what it is made of); **Over time** (by day, by week, all time); **Projects** (what you can buy);
**Bought** (what you have, with the receipt codes).

## Changing a number

Every figure is in `assets/money/rates.json` with a note beside it. Change it there and nothing else. The books are worked out again from these
numbers each time, **from the first day**, so a changed price changes the past as well as the future. What you bought keeps the price you paid.

## How it works

| File | What it is |
|---|---|
| `assets/money/rates.json` | every number |
| `assets/money/ledger.js` | the books. Pure (no page, no clock): a day's figures from its date alone; the balance; the receipts |
| `assets/money/venue.js` | who came to The Trapdoor on a date, from the building's own `crowd.js`, `hours.json`, and the escape rooms' timetable and teams; nothing of the building is loaded |
| `assets/money/panel.js` | the panel |
| `midtown.html`, banner THE MONEY | the game's clock and dates handed to them, `MIDTOWN.money`, the bar's word |
| `tools/money-check.mjs` | the books checked in node |
| `tools/money-days.mjs [from] [days] [--all] [--lines]` | a look at any stretch of days |
| `tools/money-receipt.mjs MT-…` | is a receipt real |

- **The shows run on the real clock whether the page is open or not**, so the money does too. The time is the game's own (a skip to tonight's show
  counts it; back to real time takes it off again until it really plays).
- **Tickets = the people in the seats.** House 1, Theatre 2 and Carol Morsani use the game's own rule for how full they are that night (`fill`, seeded
  by the date); the Van Wezel sells the nine seats in ten the game puts there. Tickets and the show's costs are counted at curtain up.
- **A dark day** (before opening, a dark date, no opening date) costs the building's keep and earns nothing. The dates are `OPENINGS` and
  `DARK_DATES` as written: a preview, your own Play, a struck stage or Wrong Way on the stage earn and cost nothing extra, and the show on the timetable is still counted.
- **The Trapdoor's tickets are the building's own visitors**, counted as they come in. An attraction counts once it is really open
  (`venue.json`, `ready`) and from its date in `rates.json` (`opened`). Where that is null it counts from the first day this browser finds it
  open: **put the date in when laser tag and mini golf land**, so every browser agrees.
- His own play and his own booked escape rooms are free, and no team has that hour.
- Kept in the browser: `midtown.money` (the start date, purchases, those first-seen days), read as untrusted text; `midtown.money.days`, finished days' totals, only to save adding them
  up again (a day of The Trapdoor's takes about 50 ms). **Another browser or computer has its own purchases**: the receipt codes are what carries over.
- Not in it: tax, theatre bars and merchandise, touring, awards.

`MIDTOWN.money`: `balance()`, `today()`, `day(date)`, `range(from, to)`, `buy(id, { for })`, `bought()`, `receipt(code)`, `panel(tab)`, `check()` (each a Promise). `check()` is the `money` row of `MIDTOWN.checkAll()`.

## Paying for new things

Buying takes the money and gives a code, `MT-XXXX-XXXX-XXXX`, which holds the project, its price, the date and a check value. Whoever builds it runs
`node tools/money-receipt.mjs MT-…`: the item, the price and the date, or INVALID. It is an honour system: it catches a mistyped code, not a forger.
Everything built or agreed before 2026-12-23, and the whole Trapdoor (laser tag, mini golf, staff), is not charged.

## The start: a loan

$5,000,000 from the bank, the most a standard SBA 7(a) loan goes to, over ten years at prime (7.25 %) plus 3 % = **10.25 %**: $66,770 on the 1st of each month. **Recommended and
switched on**, because it is how a place like this would really start, it makes the first year matter, and it is small beside the takings. To have cash instead, set
`start.how` to `"cash"` in `rates.json`.

## Where the figures come from

Looked up 2026-12-23. "Search" marks a figure read in search results rather than on the page itself. The rest of `rates.json` (each marked by having no source here) is my own
estimate, kept in proportion to these.

| What | Figure found | Source | How it is used |
|---|---|---|---|
| Broadway's average ticket | $131.09 (2025-26), $128.90 (2024-25); seats 90.8 % sold | [BroadwayWorld, 2026-05-28](https://broadwayworld.com/article/Broadway-Set-Another-Box-Office-Record-in-2025-2026-Crossing-191-Billion-20260528), [Broadway League](https://www.broadwayleague.com/static/user/admin/media/statistics_broadway_2024-2025_detail_q215GQY.pdf) (search) | The Understudy at about half (new, unknown, 1,778 seats): average $57. The game's own 84 to 97 % full agrees with the 91 % |
| Hamilton's average ticket | $204.66 to $258.86 a week, autumn 2026 | [BroadwayWorld grosses](https://www.broadwayworld.com/article/Broadway-Grosses-Week-Ending-101826-20261020) (search) | bands from $129 to $399, average about $235 |
| A big Broadway musical's week | $650,000 to $800,000 before rent; rent 6 or 7 % of tickets | [Loeb & Loeb, 2023](https://loeb.com/en/insights/publications/2023/12/the-basics-of-investing-on-broadway) | the ceiling. No rent: he owns the theatres, so he pays their keep instead |
| The Outsiders' week | $963,000 (year to March 2026) | [BroadwayWorld, 2026-10-05](https://www.broadwayworld.com/article/Big-Hits-Small-Houses-Why-Off-Broadway-Is-Having-a-Moment-20261005) | the same |
| Operation Mincemeat's week | over $500,000 on Broadway, about $300,000 on tour; a tour's guarantee about $300,000 | [BroadwayWorld, 2026-03-16](https://www.broadwayworld.com/article/The-Business-Behind-National-Tours-and-Their-Effect-on-Broadway-20260316) | Hamilton in a 340-seat house about $490,000 a week, The Understudy about $615,000 (nine shows, a hall of 1,778, everything paid here) |
| A small off-Broadway show's week | at most about $100,000 with 174 seats; made for $500,000 | the same article as The Outsiders | The Heist: about $97,000 a week |
| Actors | $2,717 a week, $2,799 from September 2026 | [Backstage](https://www.backstage.com/magazine/article/new-actors-equity-agreement-broadway-actors-69312/) (search) | an eighth a show, plus a quarter for benefits and payroll tax |
| Musicians | $2,143 a week, undated | [Playbill](https://mobile.playbill.com/article/how-much-money-do-broadway-actors-make) (search) | about $2,300 now. I found no current stagehands' scale: $320 a show is my estimate |
| Royalties | the writer of Hamilton about $105,000 a week in 2016 (about 7 % of its tickets then); elsewhere about 40 % of the weekly profit | [Inkl](https://www.inkl.com/news/hamilton-creator-of-sold-out-musical-earns-105-000-a-week-in-royalties) (search), Loeb | 14 % of tickets to everybody on somebody else's show, 6 % on his own. The sources count it differently; a share of tickets is the plainer |
| Escape rooms | median $44.99 a player (Oct 2025 to Oct 2026); $150 a booking | [VoxBooster on Morty](https://voxbooster.com/blog/escape-room-industry-statistics-2026/) (search), [Room Escape Artist, 2025-12-29](https://roomescapeartist.com/2025/12/29/us-escape-room-industry-report-december-2025/) | $45 a player |
| Bowling | $50 an hour a lane; $8.95 to $11.95 a game a head, shoes $3 to $5 | [Atly](https://www.atly.com/united-states/new-york/best-bowling-cool), [Time Out](https://www.timeout.com/newyork/things-to-do/lucky-strike-lanes-and-lounge) (search; the second undated) | $50, $65 on weekday evenings, $80 at weekends; shoes $6 |
| Laser tag, mini golf | $10 to $15 a game; $12 to $22 for 18 holes in New York | [ThePricer](https://www.thepricer.org/how-much-does-laser-tag-cost/), [eathealthy365](https://eathealthy365.com/the-average-cost-of-mini-golf-in-nyc/) (search; weak sources) | $14; $16 for eighteen holes that glow |
| Money spent on a visit | about $35 for an afternoon | [JLL](https://www.jll.com/en-us/insights/location-based-entertainment-report) (search) | the arcade $26, the cafe $15 |
| A family entertainment company | Dave & Buster's 2025: wages 25.5 % of takings, other running costs 34.5 %, prizes and game costs 8.1 % of games, food 24.8 % of food; about $171,000 a week a store | [its 10-K, year to 2026-02-03](https://www.sec.gov/Archives/edgar/data/1525769/000152576926000008/play-20260203.htm) (the weekly figure is my sum) | prizes 9 %, food 27 %. The Trapdoor's week is about $230,000 on 87,500 square feet, near the same for its size. Its wages come out near 35 %, higher: Manhattan pay, and long quiet weekdays |
| A bowling company | Lucky Strike 2025: $1.2 billion from 370 places; wages $284m, running $376m, wear and tear $157m (13 %) | [its results, 2025](https://ir.luckystrikeent.com/news/news-details/2025/Lucky-Strike-Entertainment-Reports-Fourth-Quarter-and-Full-Year-Results-for-Fiscal-Year-2025/default.aspx) | repairs and money put by for new machines: about $4,600 to $5,000 a day, near 15 % of takings: the heavy upkeep he asked for |
| Hourly pay | New York area, May 2023: attendants $17.42, cleaners $21.29, security $21.18, cooks $20.41, supervisors $26.82; New York City's minimum $17.00 in 2027 | [BLS](https://www.bls.gov/oes/2023/may/oes_35620.htm), [State of New York](https://governor.ny.gov/new-york-state-minimum-wage-2027) (search) | about a tenth more, for three years' rises |
| Owning the building | no rent: it is his (his word, 24 December 2026). Property tax: New York's class 4 rate is given as 10.658 % of the assessed value for 2026-27 (10.848 % the year before; the source calls it provisional), and a business building is assessed at 45 % of the city's own market value; insurance: $200 to $500 a square foot to rebuild in New York | [Rosenberg & Estis](https://www.rosenbergestis.com/media/blog/nyc-property-tax/new-york-city-property-tax-levy-and-provisional-rates-for-fiscal-year-2027-final-rates-could-still-change), [Latent](https://www.latentinsure.com/nyc-commercial-property-insurance) (search) | $7.20 a square foot a year in tax (on an estimated city value of $150 a square foot), $1.40 of insurance (0.35 % of $400) and $1.50 put by for the roof and lifts: my estimates, $2,906 a day for six floors. The rent was $9,110 |
| Electricity | 28.2 cents a unit in New York City; busy buildings 15.8 units a square foot a year | [State Comptroller](https://www.osc.ny.gov/files/reports/osdc/pdf/dbnyc-report-2026-08-04-final-approved.pdf), [EIA 2018](https://www.eia.gov/consumption/commercial/data/2018/ce/pdf/c14.pdf) (search) | $4.50, and $1.50 for gas and water |
| Making a musical | $17 to $23 million; smaller ones under $10 million; some now over $25 million; Titanique off Broadway about $1 million | Loeb; [Musicals Daily](https://musicalsdaily.com/news/musicals-now-cost-25-million-and-broadway-cant-keep-up/); [Broadway Journal](https://www.broadwayjournal.com/p/titaniques-downtown-ups-and-downs) (search) | $22 million, $7.5 million, $900,000 |
| Building a theatre | 1,500 seats $146 to $158 million (Frisco, Texas); 3,000 seats $332 million to build (Portland, 2027 prices) | [Community Impact](https://communityimpact.com/frisco/development/frisco-city-council-considers-increased-costs-seating-options-for-performing-arts-center/), [City of Portland](https://www.portland.gov/arts/keller/documents/may-2024-portland-state-university-performing-arts-venue-concept-cost/download) (search) | about $100,000 a seat |
| Building and fitting out | plain halls $150 to $300 a square foot; fitting out a New York shop $181; bowling $125,000 to $150,000 a lane; an escape room's set $20,000 to $80,000 | [Nedes](https://nedesestimating.com/cost-to-build-a-bowling-alley/), [Cushman & Wakefield](https://www.cushmanwakefield.com/en/united-states/insights/us-marketbeats/new-york-city-area-marketbeats/manhattan-retail), [Financial Models Lab](https://financialmodelslab.com/blogs/startup-costs/immersive-escape-room) (search) | buildings at $600 a square foot (New York, twice the plain price), attractions from $400,000 to $2 million, an escape room $90,000 |
| The loan | SBA 7(a): up to $5 million, ten years, prime plus 3 %; prime 7.25 % (December 2026; other pages say 6.75 to 7 %) | [SBA](https://www.sba.gov/funding-programs/loans/7a-loans), [NerdWallet](https://www.nerdwallet.com/blog/small-business/sba-loan-rates/) (search) | as it stands |

**Kinder than life:** most real musicals lose money, and these play nine shows a week nearly full because the game fills their seats. The costs are real-sized; the full houses are why there is a profit.

## Not open yet, and what was charged

- **The Trapdoor before its opening** (`opens` in `assets/trapdoor/venue.json`; `null` is no date yet): it sells nothing and pays no wages. It costs what an owner pays on its six floors, the insurance, and `shutPowerPct` (25%) of an open day's power: about $4,040 a day (it was $10,170 with the rent).
- **Charged at his word:** `charged` in `rates.json` lists what he told the builder to take the money for, `{ item, price, date, note }`. Each comes off the balance from its date and is listed under Bought as charged by the builder. The first is the go-kart track, $2,000,000.
- **The Trapdoor's wages are the hours really worked**, role by role, times the rate in `assets/trapdoor/staff/roster.json`. On a quiet day some are sent home and paid until then, so a quiet Wednesday is about $9,400 in wages and a busy Saturday $19,100, payroll tax included. The game and the books ask the same function (`staff/quiet.js`). The go-kart crew are in it on the days the karts run. `rates.json`'s own `roles` are for people the roster has not got yet: the axe, climbing and virtual reality teams.

## Weekday evenings, and a week in the books

From 24 December 2026 an ordinary weekday is open 4:00 pm to 9:00 pm (`weekday` in `assets/trapdoor/hours.json`); weekends and holiday weeks are as they were. A day he marks keeps the weekend's hours, or, marked `full`, 10:00 am to 8:00 pm. The late week of January 2027, the opening pretended:

| | Mon | Tue | Wed | Thu | Fri | Sat | Sun | Week |
|---|---|---|---|---|---|---|---|---|
| Weekdays 10 to 8, rent paid | -7,447 | -9,488 | -8,509 | -8,957 | -9,937 | 18,517 | 21,231 | -4,590 |
| Weekdays 4 to 9, his building, climbing | -3,424 | -5,150 | -3,687 | -4,253 | -4,897 | 27,252 | 29,940 | 35,781 |
| With the changes below, virtual reality, and the new floors' own staff | -4,794 | -6,422 | -5,043 | -4,550 | -4,612 | 31,294 | 34,596 | 40,469 |

A holiday week (15 to 21 February 2027): 121,452, then 178,477, then 215,873. (The staff of the three new floors, once really on the roster, cost about $11,800 a week more than the figures that stood in for them. One team instead of two on a weekday evening, `oneShift` 5 in `staff/roster.json`, would save about $3,900 a week: not done.)

An evening loses about what a shut day would cost, so it pays to open. (`tools/money-check.mjs`; the figures move a little when the crowd does.)

## Ways to earn more (24 December 2026)

- **Peak prices**: an escape room is $45, and $49 on Friday from 5:00 pm, at weekends and in holiday weeks. The Escape Game at Times Square asks [$47, or $43 for bigger parties](https://theescapegame.com/times-square/parties-and-events); I found no published gap between weekday and weekend in New York, so the $4 is my estimate. The last games cannot start later inside the hours there are: on Saturday the last begins at 10:00 pm.
- **Company bookings** (`groups` in `venue.json`): 15 to 30 people on a weekday, $36 to $62 a head with a platter and a host, a least sum for the evening. New York team outings are quoted at [$40 to $60 a head](https://escapetheroom.com/corporate-events/). About two in five weekdays have one.
- **Combo wristbands** (`passes`): two things 10 % off, three 15 % off. About one party in five buys one. Every ticket counts at its full price on its own floor; what the band takes off is a line on the 1st floor.
- **The go-karts** keep their $32 (tracks round New York ask $27 to $35). They lost money because the heats were half empty: more people come for them now. A Saturday goes from $1,320 lost to $1,068 made. Their crew is as it was.
- **Party rooms** are taken more often. An evening's escape rooms are fuller (72 % against 60 %): the same teams in fewer hours.
- **Carol Morsani Hall** is filled out of the 2,551 seats people can reach, not all 3,203 modelled, in the game and here alike: about 2,300 tickets a show where nearly every night had sold out. A week keeps $671,369; it was $832,431.

## The sponsors

`assets/money/sponsors.json` (nine things, two or three invented companies each) and `sponsors.js`. The Money panel's Sponsors tab: nothing is sponsored until he chooses; a deal pays on the day it starts and on that day of each month, and when its term is over he chooses again. Kept in `midtown.money.sponsors`: `{ deals: [{ thing, offer, from }] }`. A thing with no opening date cannot be signed for yet. The names go under the marquees, on the league boards, in the passage to the track and on the board of thanks in The Trapdoor's lobby.

Sizes: small theatres ask [$2,500](https://www.playersring.org/sponsor/) for a show's sponsor, bigger ones [$5,000 to $25,000](https://www.purplerosetheatre.org/?p=453) or [$15,000 to $50,000](https://www.hartfordstage.org/production-sponsor) for a production; a local team's banner is [$250 to $1,000 a season](https://www.teamsnap.com/blog/brand-marketing/cost-to-sponsor-a-local-sports-team). I found no price for a bowling league, so those are near the team's. All of them taken together bring $17,000 to $24,400 a month.

## The 5th floor

Built without charge at his word (24 December 2026), a storey on top of the building: it costs its power, its people and its upkeep, and an owner's tax and insurance like the rest. An attraction added after the opening brings visitors of its own (`crowd.adds` in `hours.json`), or it would only take them from the other floors. On a Saturday in January it sells about 385 half hours on twelve lanes (three in ten of them full) for about $6,300; bowling takes about $10,300 the same day.
