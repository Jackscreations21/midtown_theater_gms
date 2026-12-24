# The Coin Room: the arcade on the 3rd floor

`assets/trapdoor/arcade/`. The contract is [`floor-module.md`](floor-module.md). To see it: `trapdoor-floor.html?floor=arcade`.

## In plain English

- **What is there.** Sixty machines of sixteen kinds, all made up here. Press E at one to play; Esc lets go. The card kiosks fill your card for nothing.
- **Tickets.** Machines pay tickets. A Gobbler counts them and says what they will buy. The counter has eighteen prizes in tiers, from a bag of boiled sweets (5) to the tall tin rocket (6,000), which stands on the podium with the pedal car. Look at a prize and
  press E to trade. What you win is kept in this browser and stands on YOUR SHELF; press E there to carry one about.
- **THE KEYHOLE** is the gift shop: shirts, mugs, caps, brass key rings. Visitors pay money there. You cannot buy in it yourself.
- **Visitors** feed the Gobbler, choose along the glass (children take longest), queue when it is busy, are served, and go home with a bag. About one party in six buys something at the gift shop.
- **Broken machines.** Eight on a long day, four on a short one. The sign goes dark and the screen, or a card, says OUT OF ORDER. Nobody can play it; E tells you what is wrong and when it should be running.

## For whoever works on it

| File | |
|---|---|
| `catalog.js` | what stands where, prices, prizes, his card. Pure |
| `screen-games.js`, `table-games.js` | the rules of the sixteen games. Pure |
| `outcomes.js` | how each goes for a visitor; written by `tools/trapdoor/arcade-outcomes.mjs` after a rule changes |
| `faults.js` | which machines are out of order, and when. Pure |
| `gift.js` | what the gift shop sells and takes. Pure |
| `plan.js` | the visitors' day. Pure |
| `art.js`, `machines.js`, `room.js`, `shop.js` | the pictures; the machines; the room; the counter and the gift shop |
| `index.js` | all of it together, and his own play |
| `wanted.md` | figures for the books, what the staff's plan should read, what the contract lacks |

**Near and far.** Everything that stands still is in one mesh a material a zone (`Bin`). Each machine is in it twice, whole and plain, and an index list says which is drawn: whole within about 6 m of him (hoops and roll-up 7, the wheel 9). The number of draws never changes.
Prizes near him are instances; further off they are plain blocks in the same mesh. To add something: `take(zone, owner, 0)` after building the whole shape, `take(zone, owner, 1)` after the plain one, and `own[owner] = { x, z, r }`.

| Triangles | Before | Now |
|---|---|---|
| Everything in its near shape at once (how the building counted it) | 259,210 | cannot happen |
| The worst place to stand | 191,908 | 160,072 (the check's search, by the counter) |
| The landing | 149,304 | 88,842 |
| The far build (`detail: 0`), of 30,000 | 26,374 | 29,708 |

The still parts, all machines of a kind together, whole / plain: pinball 17,298 / 2,612, roll-up 9,864 / 1,884, video (20) 11,418 / 5,418, bins 4,512 / 906, air hockey 4,320 / 1,016, hoops 4,032 / 1,824, racers 3,744 / 1,000, dance 3,612 / 928, coin shelves 3,258 / 774,
claws 2,630 / 1,040, wheel 1,400 / 1,112, lifts 952 / 368. Before, all of them were whole all the time. Prizes: 61,226 near the counter before.

**Tests:** `node tools/trapdoor/arcade-plan-test.mjs [date …]` walks whole days; `TD.check()` in the page plays every kind, tries every broken machine and looks for the dearest place to stand; `tools/trapdoor/arcade-see.mjs` takes pictures.
