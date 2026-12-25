# The money

Jack, 2026-12-23: "add the money system back. make it so i pay a certain amount each show and make a certain amount from tickets … i only pay a
little if there is no show … make money from the trapdoor but i also pay a lot to maintain it … a report panel where i can see what i have made
and lost over time and just for that day … if i want to make any new shows from now on or expand anything i have to pay with the money from the
game", and "make the cost and money made realistic to real life".

A ledger inside the game. **No real money, no payment of any kind.** The bar's **Money** opens it: your balance; **Today** (made, spent, left over, by
theatre and by Trapdoor floor; press a line to see what it is made of); **Over time** (by day, by week, all time); **Buy** (what stands in the city and is for sale), **Property**, **Bank**, **Tours** (below); **Projects** (what you can ask to have made); **Sponsors**;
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
| `assets/money/panel.js`, `panel-own.js` | the panel; its Buy, Property, Bank and Tours tabs |
| `assets/money/catalogue.json` | everything in the Buy tab, and the numbers of property, bank and tours |
| `assets/money/own.js` | what he owns and owes: floors, tenants, loans, savings, tours. Pure but for reading and writing his choices |
| `assets/money/own-check.js` | its checks, on books of their own (his are never touched) |
| `assets/money/boards.js` | his floors and the door boards on the street |
| `assets/money/online/` | the office and the online businesses: numbers, books, the Online tab |
| `assets/money/wanted.md` | the lines other files should get |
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
- Not in it: tax, awards.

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

From 24 December 2026 an ordinary weekday is open 4:00 pm to 9:00 pm, a Friday to 11:00 pm (`weekday` in `assets/trapdoor/hours.json`); weekends and holiday weeks are as they were. A day he marks keeps the weekend's hours, or, marked `full`, 10:00 am to 8:00 pm. The late week of January 2027, the opening pretended:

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

## The Trapdoor's members (24 December 2026)

A line, Members, on the 1st floor's list, and a card under Today and Over time. The books' own weeks, The Trapdoor open since 18 January 2027:

| Week of | Without members | With | More |
|---|---|---|---|
| 25 January 2027 (59 members) | $44,026 | $46,751 | $2,725 |
| 10 May 2027 (about 130) | $40,039 | $40,819 | $780 |

About $11,500 a month comes in once there are 140, but some of them would have bought tickets, so far less is left over than they pay; a week also moves by a thousand or two on its own. Prices: New York climbing gyms ask $100 to $140 a month
and $30 to $35 a day (search results, 24 December 2026); a university's bowling pass $35 a month; no karting club's price was found.

## The sponsors

`assets/money/sponsors.json` (nine things, two or three invented companies each) and `sponsors.js`. The Money panel's Sponsors tab: nothing is sponsored until he chooses; a deal pays on the day it starts and on that day of each month, and when its term is over he chooses again. Kept in `midtown.money.sponsors`: `{ deals: [{ thing, offer, from }] }`. A thing with no opening date cannot be signed for yet. The names go under the marquees, on the league boards, in the passage to the track and on the board of thanks in The Trapdoor's lobby.

Sizes: small theatres ask [$2,500](https://www.playersring.org/sponsor/) for a show's sponsor, bigger ones [$5,000 to $25,000](https://www.purplerosetheatre.org/?p=453) or [$15,000 to $50,000](https://www.hartfordstage.org/production-sponsor) for a production; a local team's banner is [$250 to $1,000 a season](https://www.teamsnap.com/blog/brand-marketing/cost-to-sponsor-a-local-sports-team). I found no price for a bowling league, so those are near the team's. All of them taken together bring $17,000 to $24,400 a month.

## The theatres' bars, stands, premium and rush seats

From `assets/foh/sales/` (its figures and sources: `docs/foh-sales.md`); `venue.js` hands them to the ledger, so nothing in the page has to. Each performance has lines of its own: Bar and snacks, Merchandise, Premium seats (only what they bring over the price already counted), Rush tickets, and the cost of running it all. None on a dark day, none before `opened` in its `rates.json`.

With four shows a week leaves about $299,000 more: house 1 $35,034, Theatre 2 $3,788, the Van Wezel $84,598, Carol Morsani $175,269 (25 to 31 January 2027). Held against what I could find:

- **The bar**, $2.21 to $5.29 a head: fair, if anything low. One estimate from a Broadway bar contract makes it [$6.13 in 2026 money](https://jharbour.substack.com/p/the-residual); a cinema chain reported $7.99 a head in 2023 (search).
- **Merchandise**, about $1.85 to $4.50 a head: careful. I found no published figure either. One thing is kinder than life: at Hamilton and Beetlejuice, other people's shows, part of the merchandise would go to their owners. A 15 % share would take about $7,600 a week off.
- **Premium seats** go as well as each show draws (`premiumSells` in `assets/money/rates.json`; `venue.js` hands them to the bars' own sums). At first every show sold 82 to 100 % of them. Now Hamilton sells 85 to 100 %, Beetlejuice 75 to 97 %, The Heist 30 to 60 % and The Understudy 25 to 55 %; the rest go at their ordinary price. That week they brought $189,583 before, $157,452 now, and the whole week left $327,478 before, $298,689 now. The shares are my estimates.

## The arcade's gift shop

The Keyhole, in the arcade's corner (`assets/trapdoor/arcade/gift.js`; reasons and sources in the `wanted.md` beside it): what each party at the arcade buys comes from the date and the party, so the till and the books agree. Over the year about $167 a weekday and $823 a weekend day, less 45 % for stock. The prizes' 9 % is unchanged.

## The hours planner

Jack, 25 December 2026: "make it so i can buy a system that estimates if i will lose money or make money and figures out the best time to open and close the trapdoor each day and it automatically does that and opens and closes it. make it cost 200k."

In Buy, under The Trapdoor, for $200,000. From the day after he buys it, it settles The Trapdoor's hours for today and the six days after. For each day it tries thirty to fifty openings and closings on the books' own sums and takes the one that leaves most, or loses least (on two January days, trying every one there is, it had 99 % of the best gain: `tools/trapdoor/planner-check.mjs`). It says so when a day loses money whatever the hours. It may leave the building shut for a day, but on every day tried that was worse: a shut day costs about $7,600 (tax, insurance, a quarter of the power, looking after the building, and the money put by for new machines; no wages and no mending).

- **Limits**, in `assets/trapdoor/extras/planner.json`: not before 8:00 am, not after 11:00 pm, opening on the hour or half hour (on the hour when the go-karts run) and closing on the hour, at least four hours, seven days ahead, and no change for less than $25.
- **Kept**: his bookings to the minute, his own league night to the minute, everybody's league night and a company's evening (they may move with the hours), the summer camps at the time each comes. A day he marked on the calendar (extended, full, or for the go-karts) is left as he set it.
- **The staff** on a long planned weekday have one more maintenance hand (`planned` in `staff/roster.json`), to stand in at the counters while the rest have their breaks.
- **A day that has begun keeps its hours.** A booking for a day to come has that day worked out again. Days that pass while the page is shut are planned, the next time it is opened, as they would have been.
- **Off** puts the ordinary hours back from tomorrow, but for a day somebody has booked.
- The doors, the staff (30 minutes before), the crowd, the boards and the books follow, because `hours.js` gives the planned hours to whoever asks. Kept in `midtown.trapdoor.planned`, past days too: the books need them.

What it is worth: the week of 18 January 2027 leaves $51,644 by the ordinary hours and $64,470 planned, **about $13,000 more**; a week of July about $7,000 more, since its ordinary hours are longer. Weekends mostly stay as they are. Most of it comes from weekday daytimes: the building's upkeep is paid whether it is open or not, so a slow afternoon that covers its own wages is worth having. At that rate it pays for itself in about four months.

It knows more than a real one would: it reckons with the very people the game will send that day, so its estimate comes true to the dollar unless something changes afterwards. A weekday opened early is taken to have a full weekday's people until 8:00 pm, not the fuller evening of a short day.

## The 5th floor

Built without charge at his word (24 December 2026), a storey on top of the building: it costs its power, its people and its upkeep, and an owner's tax and insurance like the rest. An attraction added after the opening brings visitors of its own (`crowd.adds` in `hours.json`), or it would only take them from the other floors. On a Saturday in January it sells about 385 half hours on twelve lanes (three in ten of them full) for about $6,300; bowling takes about $10,300 the same day.

## An office, and businesses online (24 December 2026)

Jack: "make it so i can use a floor i buy for an office and i can make money online and its a lot cheaper then the other stuff to do the online stuff". Every number is in `assets/money/online/online.json`; the books are `assets/money/online/books.js`; the Money menu's **Online** tab is `panel-online.js`; the place itself is [`trapdoor/office.md`](trapdoor/office.md).

**First an office.** None is his until he buys it.

| | To start | A month | Desks |
|---|---|---|---|
| A small leased office, 600 sq ft, not a floor of his | $10,000 | $3,500 rent, $200 internet | 5 |
| A starter office on part of a floor he owns | $65,000 | $850 | 9 |
| The whole of a floor he owns | $110 a square foot: $105,000 (the Halvorsen's top floors) to $1,310,000 (tower floors 6 to 9), less the $65,000 if the starter is there already | $850 and $1.50 a square foot a year | 11 to 36 |

An office on a floor of his has no rent, but the floor's own tax, insurance and upkeep go on (Property): about $2,000 a month for the Halvorsen's top floors, $7,200 for the tower's smallest. So a floor bought only to be an office does not pay; it is for a floor he wants anyway, or for the place itself.

**The leased office was the assistant's idea, not his**: the cheapest floor is $675,000 and the tower's from about $2.9 million, so without it "a lot cheaper" would not be true for him. It goes back at the end of a month once there are desks enough elsewhere. A floor made into an office cannot be let, emptied or made a hotel. Flats (Tamsin Court) cannot be offices. A whole floor earns nothing more than a starter office, but for its proper studio: videos, podcast and lessons do 10 % better. The Buy tab says so.

**Then what runs from it.** Each needs desks (one or two), begins the day after it is bought, grows by itself towards a ceiling, and comes from its date, the day and his choices alone. Bought on 28 December 2026, before the office's own costs:

| | Price | Desks | First year, left over | A month after that | Price earned back in |
|---|---|---|---|---|---|
| Newsletter | $4,000 | 1 | $33,100 | $4,100 | 3 months |
| Podcast | $4,000 | 1 | $16,400 | $2,300 | 6 |
| Gift vouchers | $7,000 | 1 | $24,100 | $2,500 | 6 |
| Fan club, $7 a month | $10,000 | 1 | $15,500 | $3,700 | 10 |
| Video channel | $12,000 | 2 | $18,600 | $3,400 | 10 |
| Dancing and singing lessons | $18,000 | 1 | $21,200 | $2,600 (more with the theatre school) | 11 |
| Online shop | $20,000 | 2 | $31,500 | $3,700 | 11 |
| Ticket website | $40,000 | 2 | $62,400 | $8,600 | 9 |

**The cheapest way in:** the leased office at $10,000 and businesses for its five desks. **One alone does not pay**: the newsletter in its second year brings $4,100 a month and the office costs $3,700. The newsletter and the vouchers ($21,000 with the office) are ahead from June and have paid everything back, rent included, after 16 months, then leave about $2,900 a month. All five one-desk businesses ($53,000 with the office) lose $1,000 to $3,700 a month until about March, have paid everything back after about 11 months, and leave about $11,600 a month in the second year. All eight on a starter office (with the lease kept, so that there are desks enough) bring about $20,000 to $30,000 a month in the second year, before the floor's own tax and upkeep. The theatres leave about a million a week.

- **Small lifts, as their own line.** The channel and the newsletter sell a few more tickets (at most 5 in 10,000, never more than the empty seats), after royalties and fees. The people themselves are not added to the seats in the game. The ticket website's income is the 0.6 % the ticket company no longer keeps; vouchers count only what is never used and visits that would not have happened, because the visits themselves are in the books already.
- **His two choices:** which shows the shop stocks ($250 a month each), how many videos a week (1, 2 or 4, nine hours of work each). A choice counts from its day on.
- Kept with the rest in `midtown.money.own`: `company`, `suiteEnd`, `choose`. Receipt numbers: 650 to 659, and 730 to 999 for the offices (two a floor, `slots`).
- Today has a heading "Your other businesses" now. The hotel, the clubs, the rink, the cinema, the school and the festival had been in the day's total but in no list.

### Where these figures come from

Looked up 24 December 2026, read in search results rather than on the pages. Whatever is marked (est) in `online.json` is my estimate: above all how many people come, how fast it grows and where it stops.

| What | Found | Used |
|---|---|---|
| Fitting out an office | New York about $213 a square foot of building work, about $331 all in; a medium one in the region $230 to $375 ([Hubble](https://hubblehq.com/blog/tenant-improvement-allowance), [JLL](https://www.jll.com/en-us/guides/us-canada-office-fit-out-costs-guide)) | $110, a plain refit of a floor that has its windows, air and toilets; $46 for the starter: both cheap (est) |
| A small office to rent | Midtown Class B $65.94 a square foot a year, Q3 2026 ([Lee & Associates](https://www.lee-associates.com/new-york/wp-content/uploads/sites/42/2026/10/Q3-2026-Office-Market-Report.pdf)) | $70 |
| How many visitors buy | all Shopify shops 1.3 to 1.4 %, clothes 1.1 to 1.9 % ([Shopify](https://www.shopify.com/blog/ecommerce-benchmarks), [Triple Whale](https://www.triplewhale.com/blog/ecommerce-benchmarks)) | 1.7 %: they know the shows. $62 an order, goods 42 % (est; I found no figure for clothes) |
| Video adverts | a median of $2.30 a thousand views over 300 channels; $2 to $4 for entertainment ([AIR](https://air.io/en/air-data-findings/youtube-monetization-statistics-2026), [vidIQ](https://vidiq.com/blog/post/how-much-does-youtube-pay-per-view/)) | $2.80 |
| Members | 4.14 % leave a month on average for digital media; a membership site keeps about 10 %, cards 2.9 % and 30 cents ([VoxBooster](https://voxbooster.com/blog/patreon-creator-retention-membership-statistics-2026), [Ruzuku](https://www.ruzuku.com/learn/articles/patreon-pricing)) | 5 % leave; the same fees |
| Podcast adverts | $25 to $40 a thousand, read by the host in the middle ([Shopify](https://www.shopify.com/blog/podcast-sponsorship-rates), [Podder](https://www.podderapp.com/post/podcast-cpm-benchmarks)) | $25, seven in ten sold |
| Newsletter adverts | no usable figure | $34 a thousand opened (est) |
| Vouchers never used | 2.5 to 5 % of their worth; one restaurant company 8 % ([GCN](https://gcn.com/gift-cards-sitting-forgotten-drawers-across/21233/), [Axis](https://axis-intelligence.com/gift-card-statistics/)) | 4 % |
| Booking fees | buyers paid $14.50 to $16.50 a ticket in 2023 ([BroadwayWorld](https://broadwayworld.com/article/Ticketmaster-Broadway-Direct-Ticket-Fees-and-the-Truth-20230925)); what a theatre itself pays is not published | the books take 3 % of tickets for cards and ticketing; his own site saves 0.6 of it (est), and charges buyers nothing |
| Pay | the game's rates ($17 to $27 an hour) | $24 to $30 an hour and 12 % payroll tax |

## Buying, renting, borrowing and touring (24 December 2026)

Jack: "make it so i dont own any of the higher floors in teh trapdoor but can buy them"; "it is just an empty buillding when i buy a floor and i can either rent it to someone for money or i can have you build something"; "just make a tab of stuff i can buy"; "add a bank tab where you can take loans"; "popular actual shows like hamilton and beeteljuice make a lot from tours like an actual blockbuster tour does".

**Buy and Projects.** Buy is for what is already in the city (a floor, a building, a tour's second company) and works the moment it is paid for. Projects is as it was: he pays for something to be made and sends the code. Each thing in Buy is `ready`, `coming` (price shown, button dead) or his. A Buy receipt is the same `MT-…` code, and `tools/money-receipt.mjs` says which floor of which building it was. To add a thing: a line in `catalogue.json`. The comedy club and the music club, their nights' takings and where their figures come from: [`venues-clubs.md`](venues-clubs.md). The cinema, its days' takings and where its figures come from: [`venues-cinema.md`](venues-cinema.md). The ice rink, its days' takings and where its figures come from: [`venues-rink.md`](venues-rink.md). The theatre school, its fees and costs and where its figures come from: [`venues-school.md`](venues-school.md). The street festival, its weekends and where its figures come from: [`venues-festival.md`](venues-festival.md).

**What is counted where.** Rent, owner's costs, loan payments, interest and each week of a tour are in the days, under their own headings. The price of something bought and the money a loan brings are not earnings: they change the balance and are listed under Today as "not counted as made or spent". The balance is the starting money, every day's left over, less what was bought, plus what was borrowed.

Kept in `midtown.money.own`: `{ buys, acts, loans, extras, savings, trips }`, only his choices and their dates; per browser, like the rest. A receipt code carries what was bought, its price and date to another browser's builder; it does not carry tenants, loans or tours.

### Property

A floor comes empty. **Rent it out**: a tenant (invented) moves in 14 to 45 days later by the game's calendar, pays the rest of that month on the day and then on every 1st, 3 % more each year. The agent keeps one month. Ending a let takes 60 days' notice. **Build here** keeps it for a commission or a fit-out. Tax, insurance and upkeep are paid from the day after buying, let or empty. A **whole building** is 92 % of what its unsold floors add up to, and brings the ground-floor shop and its rent, which cannot be bought alone. There is no selling back.

| | a square foot | Floor 9 | Rent a month | Whole building |
|---|---|---|---|---|
| The Halvorsen Building, 1926 offices | $620 | $2,160,000 | $17,700 | $52,430,000 |
| The Corrigan Loft Building, 1909 | $640 | $2,380,000 | $19,600 | $40,080,000 |
| Ostrander House, 1961 offices | $520 | $2,045,000 | $18,400 | $51,265,000 |
| The Larkspur Tower, 2011 glass | $980 | $2,755,000 | $19,600 | $97,395,000 |
| Tamsin Court, 1998 flats | $1,100 | $4,270,000 | $24,700 | $102,970,000 |
| The Quillfeather Building, 1907 | $560 | $1,535,000 | $12,800 | $27,975,000 |

The figure a foot is for the 2nd floor; each floor up is 0.6 % more (flats 0.9 %). After costs a let office floor clears about 6 % of its price a year, flats about 5 %: 16 to 21 years to pay for itself. The cheapest thing on the street is the small top floors of the Halvorsen, about $675,000.

### The bank

The loan he started with is first, then any new ones; all are paid on the 1st at 9:00 am. Paying extra shortens a loan, and the payment stays the same. The rule, as the tab says it: (1) a year's profit before loan payments must be 1.25 times a year's payments on everything; (2) a mortgage (6.75 %, 5 to 25 years) goes to 60 % of what he owns in floors and buildings; (3) business loans (9.75 %, 1 to 10 years) together, the first loan included, go to half a year's profit and never over a quarter of what his theatres are worth. The profit is that of his last 28 finished days. Until there are 28, the timetable fills in the days ahead and he may borrow only that share of (3), never less than about a third. Savings: 3.5 % a year on each day's closing balance, paid on the 1st, off until he switches it on.

### Tours

He pays once for a second set and company, waits while it is built and rehearsed (4 to 8 weeks, shortened: months in life), and sends it out for 13, 26 or 52 weeks, again and again. The show must have opened at his theatre. Cities and halls are invented. The week is settled on Sunday at 10:30 pm.

| | Set and company | A week at the doors | He keeps a week, after costs | Pays for itself in |
|---|---|---|---|---|
| Hamilton | $15,000,000 | about $2.9 million | about $740,000 (one 13-week trip in the checks: $656,000) | 20 to 23 weeks |
| Beetlejuice | $11,000,000 | about $1.8 million | about $340,000 | 32 weeks |
| The Understudy | $4,500,000 | a fee of about $330,000 | about $60,000 now, $150,000 after a year at home | |
| The Heist at Pemberton's | $900,000 | a fee of about $95,000 | about $15,000, up to $42,000 | |
| Wrong Way (not until it opens at home) | $4,300,000 | a fee of about $320,000 | about $50,000 | |

A blockbuster: tickets, less 10 % for taxes and fees; he keeps 80 % and the local theatre 20 %; then the company's running costs and 14 % royalties. A new show is paid a weekly fee instead. **The assistant's idea, not his**: that fee grows with the weeks the show has played at home, up to 30 % after a year (`homeRunHelps` in `catalogue.json` turns it off).

### Films and licences

**Licensing** ($50,000, once): schools, colleges and community theatres put on The Understudy and The Heist themselves, and Wrong Way once it has opened at his theatre. Not Hamilton or Beetlejuice: not his to license. The first can open 45 days after he buys it. Each production is worked out from the show and the month alone: a royalty a performance (14 % of its tickets, never under $165 to $210) and $395 or $595 for hire of the scripts and scores, about $2,000 in all, paid on its opening day; 20 % goes on handling. How many: 12 a year for The Understudy and 10 for The Heist when they have only just opened, three and a half times that after a year at home, 1.4 times more once a show has toured. Spring and November are full, late summer is nearly empty. The two shows bring about $40,000 a year at the start of February 2027 and about $120,000 by the end of that year. In life a show is seldom let to schools while it still plays on Broadway; here it is.

**Films**, one a show a year:

| | A filming | In the cinemas, all takings | What he keeps in its first year |
|---|---|---|---|
| Hamilton | $3,500,000 | about $16 million | about $5.1 million |
| Beetlejuice | $2,000,000 | about $8 million | about $2.5 million |
| The Understudy | $300,000 | about $520,000, up to 60 % more after a year at home | about $290,000, then $420,000 |
| The Heist at Pemberton's | $300,000 | about $340,000, the same | about $180,000, then $280,000 |
| Wrong Way (once it has opened) | $300,000 | about $460,000, the same | |

Two tiers: the two famous titles cost and earn like the real cinema releases of Broadway shows; his own cost what he was quoted and earn little until they are known, so **a film of a new show can lose money**, and the tab says so. The film is made on the first Tuesday, Wednesday or Thursday evening it plays from three weeks after he buys it, comes out on the first Friday of a month at least 12 weeks later, is in cinemas for two months (82 % of the money in the first), then sells for ten years to watch at home, a little less every month. Each film does up to 12 % better or worse than the figures here. Each month is paid on the 1st of the next. The cinemas keep 50 %, the distributor 25 % of the rest; then 35 % goes to the owners, writers and cast of somebody else's show, or 12 % to his own director and company. A second film of the same show earns 55 % of the first.

### Where these figures come from

Looked up 24 December 2026; nearly all were read in search results rather than on the page itself, so treat them as good guides, not proof. **My own estimates**: which end of a range each building sits at, the rise by floor, the shop, the owner's costs' split, waiting and notice times, the business loan's rate and its limits, a theatre's worth ($50,000 a seat, half of what one costs to build), every tour's running cost and set price but as compared below, and every "a week" of a new business.

| What | Figure found | Source | How it is used |
|---|---|---|---|
| Manhattan offices, sold | $567 a square foot on average in Q2 2026 (from $189 to $2,739); $804 in Q3; $705 in 2025, under $300 for the plainest and over $1,800 for the best; a tower's offices at $360, another at $903 | Avison Young [Q2](https://www.avisonyoung.us/documents/d/new-york/q2-2026-manhattan-psr) and [Q3 2026](https://www.avisonyoung.us/documents/d/us/new-york-city-property-sales-report-q3-2026), [GREA](https://grea.com/?p=4772), [Commercial Search](https://www.commercialsearch.com/news/realm-jv-buys-office-component-at-midtown-tower/), [Lee & Associates](https://www.lee-associates.com/wp-content/uploads/2026/07/2026-Q2-New-York-NY-Office.pdf) | $520 to $640 for the old buildings, $980 for the glass one |
| Office rents | Midtown Class B $65.94 a square foot a year, Class A $101.50 (Q3 2026); Times Square B $57.86, A $82.57 (end of 2025) | [Lee & Associates](https://www.lee-associates.com/wp-content/uploads/2026/10/2026-Q3-New-York-NY-Office.pdf), [Transwestern](https://transwestern.com/Upload/MarketResearchFactsheet_PDF/639047956236255256.pdf) | $57 to $64, and $84 |
| Owners' costs | a Midtown Class B building's about $24 to $26 a square foot a year, as I read a garbled table | [NYC Tax Commission, 2025/26](https://www.nyc.gov/assets/taxcommission/downloads/pdf/2025-2026%20MANHATTAN%20OFFICE%20USE.pdf) | $25 let, $16.20 empty |
| What buildings earn | sold at 5.98 % to 6.83 % of their price a year (2026) | Avison Young, as above | let floors clear about 6 % |
| Flats | a Manhattan condo $1,768 a square foot (2026); I found no figure for a let block | [Miller Samuel's figures](https://datawrapper.dwcdn.net/JkmOj/91/) | $1,100, since a let floor sells for less than a flat to live in; rent $78 is my estimate |
| Mortgages | office loans from 6.5 %; blocks of flats from 6.19 %; lent up to 55 to 59 % of value; 1.25 times cover preferred | [Small Business Trends](https://smallbiztrends.com/commercial-mortgage-loan-rates/), [Select Commercial](https://selectcommercial.com/commercial-mortgage-rates-added-rates.php), [Commercial Observer](https://commercialobserver.com/2026/09/cmbs-conduit-multifamily-office-cred-iq/), [CRE Daily](https://www.credaily.com/briefs/office-loan-ltvs-rebound-but-stay-below-pre-pandemic-highs/) | 6.75 %, 60 %, 1.25 |
| Business savings | 3.25 to 3.91 % a year, large balances included | [Airwallex](https://www.airwallex.com/en-us/blog/best-business-savings-accounts), [NerdWallet](https://www.nerdwallet.com/business/banking/best/business-savings-accounts) | 3.5 % |
| Hamilton on tour | the Kennedy Center paid its producer $50.4 million for 112 performances ($450,000 each, $3.6 million a week of eight); Hartford expected up to $12 million at the doors; 26,928 people in two weeks in Sarasota (2024), 88,000 in Pittsburgh | [BroadwayWorld, 2020](https://www.broadwayworld.com/washington-dc/article/The-Kennedy-Center-Paid-50-Million-for-112-Performances-of-HAMILTON-20200908), [Hartford Business](https://hartfordbusiness.com/article/as-hamilton-opens-in-hartford-the-bushnell-sees-a-financial-boost/), [Herald-Tribune](https://www.pressreader.com/usa/herald-tribune/20240416/281930253022833), [Trib Live](https://triblive.com/features/hamilton-plays-to-more-than-88k-during-pittsburgh-run) | about $2.9 million a week at the doors: under those best years, about what it takes on Broadway now |
| Beetlejuice on tour | over 800,000 people in 11 months (about 17,000 a week); its cost paid back after 37 weeks; among the best-selling tours | [BroadwayWorld, 2023](https://www.broadwayworld.com/article/BEETLEJUICE-North-American-Tour-Recoups-After-Only-37-Weeks-On-The-Road-20231030) | 17,000 a week at about $102; paid back in about 32 weeks |
| What a tour costs to put out | The Outsiders $11 million, back in 29 weeks (at least $380,000 a week clear); Pretty Woman $4.7 million, back in 39 weeks | [Playbill, 2026](https://playbill.com/article/the-outsiders-on-tour-has-recouped), [BroadwayWorld forum](https://forum.broadwayworld.com/thread/PRETTY-WOMANTHE-MUSICAL-recoups-on-the-road) | $11 and $15 million for the two big ones, $4.5 million for The Understudy |
| How the money is split | a fee of $250,000 to $400,000 a week; or shares of 75/25 or 80/20 after some costs | [Ken Davenport](https://kendavenport.com/at-the-broadway-league-conference-day-2whats-the-deal-with-the-road/), undated and some years old; it does not say who gets which | 80 % for a blockbuster's producer, a fee of $330,000 for a new musical |
| School and amateur licences | a royalty and hire of the materials, the royalty the greater of a share of the tickets or a least sum; A$247.50 or 14 % for one title, A$313.50 or 16 % for another (about US$160 to $205); materials A$594 for up to ten performances. An old forum post (2004) has $70 to $150 a performance and $300 to $400 for the materials. **No American rate card is published**: each production is quoted for | MTI [UK](https://www.mtishows.co.uk/node/18387477) and [Australia](https://www.mtishows.com.au/price/469), [Straight Dope](https://boards.straightdope.com/t/how-much-do-theater-companies-pay-in-royalties-to-put-on-a-play/315799) | 14 % of tickets, least $165 to $210 a performance; $395 and $595 for materials |
| How many schools take a show | beyond the ten favourites another 140 musicals get at least a couple of productions a year, among about 3,000 schools that answered; how popular a show is follows closely on when it can be licensed | [NPR, on the EdTA survey](https://www.npr.org/sections/ed/2019/07/31/427138970/the-most-popular-high-school-plays-and-musicals) | 10 to 60 productions a year for each of his. The numbers and the seasons are my estimates |
| Filming a Broadway show | Hadestown about $2 million to film, about $18 million in cinemas in two weeks; Hamilton $10.1 million in its first weekend and $20.9 million in cinemas worldwide, and $75 million from Disney for its streaming; Waitress $6.1 million in cinemas, $2.8 million of it in the first weekend | [OnStage Blog](https://www.onstageblog.com/editorials/2026/8/5/the-hadestown-proshot-was-a-success-but-can-other-shows-afford-to-follow) (read), [Playbill](https://playbill.com/article/hadestown-film-grosses-over-8-million-in-2nd-week), [Forbes Argentina](https://www.forbesargentina.com/lifestyle/el-nuevo-negocio-broadway-musicales-saltan-cine-recaudan-millones-dolares-n99390), [Box Office Mojo](https://www.boxofficemojo.com/title/tt15477042) | $16 million for Hamilton and $8 million for Beetlejuice in cinemas. I left out a deal like Disney's: it happened once |
| Who keeps a cinema ticket | agreed film by film, from 90/10 to 50/50 for the distributor; one book has the distributor taking 25 % after its costs | [Stephen Follows](https://stephenfollows.com/how-a-cinemas-box-office-income-is-distributed/), [The Gotham](https://thegotham.org/?p=16649) | 50 % and 25 %. What streaming pays, how it fades and the owners' shares are my estimates |
