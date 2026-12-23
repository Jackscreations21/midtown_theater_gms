# Room 07: The Time Lock

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> You are the bank's auditors, it is Friday evening in 1934, and the vault's time lock has just closed with you inside.
> It will open by itself on Monday morning. The air is good for one hour, and old Mr Ashby always said there was a way out for people with tidy minds.

- **Difficulty:** 4 of 5. **Team:** 3 to 6 people, best with 4. **Puzzles:** 9, mostly cipher, sound and mechanism.
- **How game teams do:** about 52 % get out. A quick team takes 39 minutes, a usual one 51, a slow one 58, with 1.8 hints on average.
- **How it ends:** Nothing is stolen: the way out was built for honest people. The great bolts draw back and the night watchman raises his hat.

## The look

**1934, inside the strongroom of a small-town bank.** Engine-turned steel that catches the light in swirls, cream marble with grey veins, brass number plates rubbed bright, green glass shades, thick paper and blotters.

- **Light:** Even, cool and shadowless at first; the emergency circuit goes to four green desk lamps and a slot of light in the bolt-work window.
- **Sound:** Very quiet: the time lock's three clocks, a ventilator, the thud of the bolts far off.
- **Small things that make it real:** A bowler hat, sharpened pencils, a tea trolley forgotten in the corner, a calendar with only the date torn off.
- **Walls, floor and ceiling:** sixteen wall skins of engine-turned steel over a marble dado; the marble-look floor roll, the steel ceiling panels, the great-door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Bright steel | `#b9bec2` | the door work, box fronts |
| Oxblood | `#6b2326` | leather, ledger spines |
| Cream marble | `#e8e1d2` | floor and dado |
| Brass | `#c0973f` | numbers, hinges, lamps |
| Bank green | `#2c5140` | lampshades, baize |

## Where everything stands

![Plan of the room](07-the-time-lock.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Deposit boxes 300 to 347 | 1.2 x 2.1 x 0.45 |
| **R2** right wall, middle: the window | Glass panel over the door's bolt work | 1.2 x 1.6 x 0.4, its foot 0.4 up |
| **R3** right wall, far end | Deposit boxes 600 to 647, with key lock A | 1.2 x 2.1 x 0.45 |
| **L1** left wall, near the hallway | Ledger shelf with four red ledgers | 1.2 x 2.1 x 0.4 |
| **L2** left wall, middle: the window | Teller's grille with a lamp and specimen signatures | 1.2 x 1.7 x 0.35, its foot 0.3 up |
| **L3** left wall, far end | Deposit boxes 800 to 847, with key lock B | 1.2 x 2.1 x 0.45 |
| **B1** service wall, right of the hatch | Ventilator and pull-lamp | 0.9 x 1.9 x 0.3 |
| **B2** service wall, left of the hatch | Old iron safe with one dial | 1.1 x 1.6 x 0.45 |
| **H** the face of the hatch: light dressing only | Mr Ashby's rules, framed | 1.4 x 1 x 0.05, its foot 0.9 up |
| **F** hallway wall, between the doors | The time lock: three brass clocks | 1.4 x 1.6 x 0.3, its foot 0.4 up |
| **U3** floor unit, far right | Bullion scale with a steel plate | 1.1 x 1.2 x 0.8 |
| **U4** floor unit, far left | Bullion trolley with twelve bars | 1.2 x 0.9 x 0.7 |
| **T** table, the middle of the room | Auditor's desk with an adding machine | 1.7 x 1.1 x 0.9 |
| **C1** ceiling drop, over the table | Green-shaded pendant | 0.6 x 0.9 x 0.6 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** The Sum That Will Not Add · **5** Sign Here
2. **2** Mr Ashby's Wheel
3. **3** Seven Bars
4. **4** Listen
5. **6** Two Honest People
6. **7** Page, Line, Word
7. **8** Sixty-three Hours
8. **9** Ashby's Three Levers

### 1. The Sum That Will Not Add

*Logic, at auditor's desk with an adding machine (T). Needs: the audit slip.*

- **They see:** The audit slip: 412 + 268 + 95 + 540 = 1,642, says the clerk. The adding machine is on the desk. A rule on the wall: AN ERROR IS A NUMBER TOO.
- **They work out:** Add it properly; the difference is the box number.
- **Solution:** 412 + 268 + 95 + 540 = 1,315. 1,642 less 1,315 is 327: box 327.
- **What happens (3 s):** One small door among forty-eight springs a finger's width, and its long tin tray slides out by itself.
- **Unlocks:** a brass cipher disc.
- **Hints:** 1. "Auditors check sums. So check the sum." 2. "How far out is the clerk?" 3. "The difference is 327. Look for that number on the wall."
- **A game team:** about 5 minutes (give or take 2), 2 people: one working the adding machine's handle, one reading figures.

### 2. Mr Ashby's Wheel

*Cipher, at mr ashby's rules, framed (H). Needs: a brass cipher disc.*

- **They see:** Under the framed rules is a line of gibberish: ZLCLU IHYZ. Rule 7 is underlined, and the disc has two rings of letters.
- **They work out:** Turn the inner ring seven places and read the line back.
- **Solution:** Each letter goes back seven: SEVEN BARS.
- **What happens (3 s):** With the disc hung on its peg at seven, a spring clicks and the bullion scale's beam comes free and nods.
- **Unlocks:** puzzle 3 (Seven Bars).
- **Hints:** 1. "The disc turns. By how much?" 2. "One of the rules is underlined." 3. "Set it to seven and read the line: SEVEN BARS."
- **A game team:** about 7 minutes (give or take 2.5), 2 people: one turning the disc, one writing letter by letter.

### 3. Seven Bars

*Weight, at bullion scale with a steel plate (U3). Needs: puzzle 2 (Mr Ashby's Wheel) and twelve gold-painted bars.*

- **They see:** Twelve heavy bars on a trolley and a scale with a steel plate.
- **They work out:** Do what the line says.
- **Solution:** Exactly seven bars on the plate, stacked so the plate is level.
- **What happens (6 s):** The plate sinks a hand's breadth on its ram and a little door opens in the plinth with a lost-property bag inside.
- **Unlocks:** a doctor's stethoscope in a lost-property bag.
- **Hints:** 1. "You have a number and a noun." 2. "The scale is waiting to be asked." 3. "Put seven bars on the plate."
- **A game team:** about 3 minutes (give or take 1), 3 people: a chain of hands passing bars.

### 4. Listen

*Sound, at old iron safe with one dial (B2). Needs: a doctor's stethoscope in a lost-property bag.*

- **They see:** An iron safe with a single dial from 0 to 59. A worn card says FOUR TURNS LEFT, THREE RIGHT, TWO LEFT. A needle beside the dial jumps when the tumbler drops, for those who cannot hear it.
- **They work out:** Turn slowly and listen for the drop each time.
- **Solution:** Left to 18, right to 42, left to 27.
- **What happens (5 s):** Three wheels fall in line with a fat clunk, the handle droops, and the door rolls open on oiled hinges with a key on a velvet pad.
- **Unlocks:** bank key.
- **Hints:** 1. "What does a doctor do with that?" 2. "Listen on the door while you turn: slowly." 3. "Left to 18, right to 42, left to 27."
- **A game team:** about 7 minutes (give or take 3), 3 people: one with the stethoscope, eyes shut; everyone else frozen.

### 5. Sign Here

*Observation, at teller's grille with a lamp and specimen signatures (L2). Open from the start.*

- **They see:** Six signature cards for the same client, "R. M. Quill", and one specimen on the wall. Five are poor copies.
- **They work out:** Compare the loops, the dot and the slope with the specimen.
- **Solution:** Card four: the only one with an open Q, a square dot and a crossed double-l.
- **What happens (2.5 s):** Card four tips forward like a shutter and a flat key drops into the brass tray.
- **Unlocks:** client key.
- **Hints:** 1. "A teller knows a signature at sight. Do you?" 2. "Look at the Q, the dot and the double l." 3. "Card four."
- **A game team:** about 5 minutes (give or take 2), 2 people: noses to the cards, pointing at loops.

### 6. Two Honest People

*Teamwork, at deposit boxes 600 to 647, with key lock a (R3). Needs: bank key and client key.*

- **They see:** Key lock A is on one wall, key lock B on the other, too far apart for one pair of arms. A plate: TOGETHER.
- **They work out:** Turn both keys at the same moment and hold.
- **Solution:** Both keys turned within a second and held for three.
- **What happens (4 s):** Both locks answer with the same note; the biggest box on the wall slides out on rollers with a sealed memo under a lamp.
- **Unlocks:** ashby's sealed memo.
- **Hints:** 1. "No one person could open this bank's boxes." 2. "One key each. The locks are far apart." 3. "Count three and turn together."
- **A game team:** about 3 minutes (give or take 1), 2 people: arms out, counting across the room.

### 7. Page, Line, Word

*Cipher, at ledger shelf with four red ledgers (L1). Needs: ashby's sealed memo.*

- **They see:** The memo has only numbers: 1-2-3, 3-1-2, 4-3-1. There are four numbered ledgers with ribbon markers at their first pages.
- **They work out:** Ledger, line, word. Read the three words.
- **Solution:** Ledger 1, line 2, word 3 = PULL; ledger 3, line 1, word 2 = THE; ledger 4, line 3, word 1 = LAMP.
- **What happens (4 s):** The pull-lamp by the ventilator clicks, the room drops to green light, and the glass over the three clocks swings up.
- **Unlocks:** puzzle 8 (Sixty-three Hours).
- **Hints:** 1. "Three numbers each time: what comes in fours with ribbons in?" 2. "Ledger, then line, then word." 3. "It says PULL THE LAMP. The one by the ventilator."
- **A game team:** about 6 minutes (give or take 2), 3 people: ledgers open everywhere, one calling numbers.

### 8. Sixty-three Hours

*Logic, at the time lock: three brass clocks (F). Needs: puzzle 7 (Page, Line, Word).*

- **They see:** Three dials: HOURS TENS, HOURS UNITS, and a winder. The plate: WIND ON TO THE HOUR WE OPEN. Rule 1 on the wall: WE CLOSE FRIDAY FIVE P.M. WE OPEN MONDAY EIGHT A.M. SHARP.
- **They work out:** Count the hours from closing to opening and wind the lock forward by that many.
- **Solution:** Friday 5 pm to Monday 8 am is 63 hours: tens 6, units 3.
- **What happens (8 s):** The three clocks spin forward together, days going by in seconds, and stop with three bright chimes; the lever guard drops.
- **Unlocks:** puzzle 9 (Ashby's Three Levers).
- **Hints:** 1. "The lock thinks it is Friday. Make it think it is Monday." 2. "Friday 5 pm to midnight, two whole days, then to 8 am." 3. "7 + 24 + 24 + 8 = 63."
- **A game team:** about 5 minutes (give or take 2), 3 people: counting days on fingers, one turning dials.

### 9. Ashby's Three Levers

*Mechanism, at glass panel over the door's bolt work (R2). Needs: puzzle 8 (Sixty-three Hours).*

- **They see:** Through the glass: three bolts, all shut, and three levers. Lever 1 always moves. Lever 2 moves only while bolt 1 is shut. Lever 3 moves only while bolt 2 is shut and bolt 1 is open.
- **They work out:** Work out an order that leaves all three open. You will have to close one again on the way.
- **Solution:** 1, 3, 1, 2, 1.
- **What happens (6 s):** The third bolt draws, and then behind the glass the whole wall of steel moves: cranks, rods and a dozen bars slide back in a wave.
- **Unlocks:** the exit door.
- **Hints:** 1. "Try lever one, and see what will move after it." 2. "You must shut bolt 1 again in the middle." 3. "One, three, one, two, one."
- **A game team:** about 5 minutes (give or take 2), 3 people: one on the levers, one calling what the bolts are doing.

## The finale (18 seconds)

The lights come back up from green to white, the great wheel dressed on the exit door turns by itself, a deep bell rings once in the bank outside, a line of light runs round the door and it swings out as if it weighed ten tons, with the watchman's lamp beyond.

## The reset (5 min 20 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 30 s | Levers back to shut (1, 2, 1, 3, 1), check three bolts through the glass | ☐ |
| 0:30 | 30 s | Wind the three clocks back to Friday five o'clock, close the glass | ☐ |
| 1:00 | 20 s | Pull-lamp off; ledgers closed on their ribbons and back in order | ☐ |
| 1:20 | 35 s | Memo into the twin-lock box, slide it home, take out both keys | ☐ |
| 1:55 | 25 s | Client key behind card four, flip the card up until it holds | ☐ |
| 2:20 | 35 s | Bank key into the old safe, shut it, spin the dial four times | ☐ |
| 2:55 | 60 s | Seven bars back on the trolley, twelve in three rows; bag into the plinth, plate up | ☐ |
| 3:55 | 30 s | Disc off the peg and into box 327, push the box shut, lock the scale | ☐ |
| 4:25 | 20 s | Fresh audit slip on the blotter, clear the adding machine | ☐ |
| 4:45 | 35 s | Pencils sharpened, walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 51 minutes, in in 62 minutes** on the average route; at 30 times speed, 1 min 43 s and 2 min 4 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Scale and trolley wagon.** Bars counted into their own box. | Bullion scale with a steel plate and Bullion trolley with twelve bars | 2.2 x 1.4 x 1.2 | A | 5:00 | 9:30 | 1 |
| 2 | **Desk wagon.** Adding machine crated; the lamp rides in the knee-hole. | Auditor's desk with an adding machine, Green-shaded pendant and Mr Ashby's rules, framed | 2.2 x 1.3 x 1.2 | B | 5:00 | 10:10 | 2 |
| 3 | **Boxes wagon one.** Fronts only: steel-look on a ply carcase. | Deposit boxes 300 to 347 and Deposit boxes 600 to 647, with key lock A | 2.2 x 2.3 x 1.2 | A | 12:30 | 18:00 | 3 |
| 4 | **Boxes wagon two.** The safe is a skin over timber, 60 kg. | Deposit boxes 800 to 847, with key lock B and Old iron safe with one dial | 2.2 x 2.3 x 1.2 | B | 13:10 | 18:40 | 4 |
| 5 | **Bolt-work wagon.** Pin all rods before moving. | Glass panel over the door's bolt work and The time lock: three brass clocks | 2.2 x 1.8 x 1.2 | A | 20:59 | 27:29 | 5 |
| 6 | **Ledger and grille wagon.** Ledgers strapped in. | Ledger shelf with four red ledgers, Teller's grille with a lamp and specimen signatures and Ventilator and pull-lamp | 2.2 x 2.3 x 1.2 | B | 21:39 | 28:09 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of engine-turned steel over a marble dado, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 30:29 | 35:59 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 31:09 | 36:39 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the marble-look floor roll, the steel ceiling panels, the great-door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 38:59 | 44:59 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Ledger and grille wagon | B | 14:40 | 17:29 | 24:09 |
| 5 | Bolt-work wagon | B | 24:09 | 26:29 | 35:39 |
| 6 | Boxes wagon two | A | 24:29 | 27:09 | 34:49 |
| 7 | Boxes wagon one | A | 34:49 | 37:09 | 44:49 |
| 8 | Desk wagon | B | 35:39 | 37:59 | 43:39 |
| 9 | Scale and trolley wagon | B | 43:39 | 45:58 | 52:08 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| The audit slip | on the desk | there from the start |
| A brass cipher disc | in box 327 | puzzle 1 |
| Twelve gold-painted bars | on the trolley | there from the start |
| A doctor's stethoscope in a lost-property bag | under the scale plate | puzzle 3 |
| Bank key | in the old safe | puzzle 4 |
| Client key | behind signature card four | puzzle 5 |
| Ashby's sealed memo | in the twin-lock box | puzzle 6 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `box327` | Deposit boxes 300 to 347 | shut | open | 3 | puzzle 1 |
| `scaleArm` | Bullion scale with a steel plate | locked | free | 3 | puzzle 2 |
| `scalePlate` | Bullion scale with a steel plate | up | sunk, hatch open | 6 | puzzle 3 |
| `safeDoor` | Old iron safe with one dial | shut | open | 5 | puzzle 4 |
| `cardFour` | Teller's grille with a lamp and specimen signatures | fixed | flipped down | 2.5 | puzzle 5 |
| `twinBox` | Deposit boxes 600 to 647, with key lock A | shut | open | 4 | puzzle 6 |
| `pullLamp` | Ventilator and pull-lamp | off | on, clock case open | 4 | puzzle 7 |
| `clockRun` | The time lock: three brass clocks | running | run out | 8 | puzzle 8 |
| `bolts` | Glass panel over the door's bolt work | shut | drawn | 6 | puzzle 9 |

## Sound

- Time-lock clocks, three pitches
- Ventilator
- Tumbler drop, close-up
- Bolt-work wave
- The bank bell

## Budget

About 102 thousand triangles and 54 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
