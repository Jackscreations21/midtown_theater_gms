# What the arcade would like from the contract, and what it does meanwhile

1. **Screens.** Section 3 allows four redraws a second in all. Visitors' screens keep to it (one live screen, about four a second; the rest show moments of the game from one sheet, by moving texture
   coordinates, which costs nothing). **His own game is drawn every frame**: an arcade game at four pictures a second cannot be played. One 448 × 560 canvas, only while he plays.
2. **Staff posts in the staff area.** `baseChecks` wants every post inside the attraction's outline, so the technician's post is on the floor (`route`) and the workbench is a field added to it:
   `bench: { at: [39.0, 30.9], yaw, pose: 'reach' }`, in `venue.staffAreas.f3.yours.arcade`. The staff helper can send the technician there between rounds.
3. **`ctx.hold(null, …)`** cannot work for a place with no units (somebody is always in), so the arcade does not call it. He takes one machine; a visitor whose turn on it comes up while he plays stands a step behind
   and watches.
4. **Money.** Machines run on the card's credits and the kiosks fill it for nothing: no real money anywhere. For the books, see below.
5. **The bodies' hands** do not reach the sticks exactly (one `reach` clip for every height), and a `pinball` pose (both hands at the sides of the table) would look better than `reach` there.

---

# For the books (`assets/money/`): the prize counter and the gift shop

**The prize counter changes nothing.** `stock.arcade` ("Prizes", 9 % of the play-card money) is already the cost of what goes over the counter. Checked against the machines: on four days they paid out 11.0 to 12.2 tickets for
every dollar the books take (`node tools/trapdoor/arcade-plan-test.mjs`). At a cent a ticket that is 11 to 12 %; trade writers put a ticket between half a cent and a cent of prize cost, so 6 to 12 %. Dave & Buster's pays 8.1 %. Leave the 9.
Do not add an income line for prizes: they are paid for with tickets.

**The gift shop, THE KEYHOLE, is new money.** It is not the lobby's Prop Shop (`sales.shop`), which stays as it is.

| Line | Floor | Figure |
|---|---|---|
| Income: "The Keyhole, the arcade's gift shop" | `f3` | `giftShop(key, visits.arcade, t).takings`: exact for the day, `t` seconds after midnight or left out |
| Cost: "Things for the gift shop" | `f3` | 45 % of it (`STOCK_PCT`; the same as `stock.shop`) |
| Wages | | none to add: `hoursWorked` gives the same arcade hours with the new posts as without (19.9 on 2027-01-06, 50.0 on 2027-01-09) |

```js
import { giftShop } from '../trapdoor/arcade/gift.js';      // pure: no three.js, no clock, no page
giftShop('2027-01-09', visits.arcade)      // visits: [{ at (seconds), size }], as money/venue.js has them → { takings, stock, heads, buyers, perHead, sold: { shirt: 9, … } }
```

A party's purchase comes from the date, its time and its size alone, so the books and the people seen at the till are the same people. About a tenth of the buyers run out of time before they reach the till: the money is counted, the walk is not seen.

Every second day of 2027 worked out (182 days): **weekday $167 on average ($27 to $478), weekend or holiday $823 ($346 to $1,322); $1.24 and $1.28 a head; one party in six buys, $25 a sale.** After stock: about $92 and $453 a day.

| Figure | Found | How it is used |
|---|---|---|
| How many buy | London Transport Museum: 29 % of visitors, £20 a group ([Attractions Management](https://www.attractionsmanagement.com/attractions-news/UK-cultural-attractions-earning-%C2%A3100m-a-year-from-retail/305065), read in search results) | about half that, 15 to 16 % of parties: this is a corner, and the lobby has a shop too |
| What merchandise costs | 30 to 50 % of its price ([Attractions Management](https://www.attractionsmanagement.com/Attractions-Management-magazine/Analysis-Part-5-Driving-Revenues/31736), search) | 45 % |
| What a ticket is worth | a cent, or half ([RePlay](https://www.replaymag.com/?p=19879), [Party Center Software](https://www.partycentersoftware.com/hubfs/Arcade%20Profitability%20Toolkit.pdf), search) | the check on the 9 % above |
| Prices | mine: stickers $5, key ring $9, pin $9, mug $15, bag $18, cap $24, T-shirt $28, hoodie $55 | no source; ordinary New York shop prices |

I found no published gift-shop figure for a family entertainment centre.

---

# For the staff: machines out of order

`assets/trapdoor/arcade/faults.js` is the one list (pure, safe in the worker): eight on a long day, four on a short one, one at a time.

```js
import { faultsOn } from '../arcade/faults.js';
faultsOn(key, { open: O, close: X })      // seconds → [{ machine, kind, from, work, to, what, at: [x, z], yaw }]
```

It dies at `from`, the technician may start at `work` (three to seven minutes later), it runs again at `to`. On the module: `faults(date, hours)`, `events(date, hours)` (`{ t, kind, at, until, … }`, the form section 3 of the staff's file asks for), `outOfOrder(t)`.

**Until the staff's plan reads it, their technician still kneels at machines of their own choosing.** In `staff/plan.js`, "what goes wrong", the arcade's line becomes:

```js
if (A.open.includes('arcade')) for (const f of faultsOn(key, { open: O, close: X })) { const q = nav.snap(3, ...f.at, 1); if (q) events.push({ kind: 'machine', role: 'arcadetech', lv: 3, x: q[0], z: q[1], yaw: f.yaw, t: f.work, dur: f.to - f.work, what: `${f.machine}: ${f.what}`, machine: f.machine }); }
```

(It takes fewer random numbers than the line it replaces, so the lift and lamp faults after it move to other times.)

**Bake `floors.json` again** (`bake.mjs --only arcade`): 89 solids and 8 posts now, 81 and 6 before. Two new posts: `gift-1` (the gift shop's till, all day) and `prizes-stock` (fills the shelves, `busy`). `roster.json`, `quiet`, `arcade-staff`, `order` could take `gift-1`, last.

# For the photo wall

`ctx.best(<the machine's name>, score)` for every game but the claws and the wheel; `ctx.feat('jackpot', tickets, { machine })` from 100 tickets, `ctx.feat('claw', 1, { machine, toy })`, `ctx.feat('prize', cost, { prize })` from 900 tickets; `ctx.photo(words)` for the five hundred on the wheel and for a
prize of 2,000 or more. The wall has no frame for the arcade yet, and "The owner's bests" no line.
