# Room 03: The Last Tick

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> Old Mr Pellam mended every clock in town for fifty years, and at noon today every clock in his shop stopped at once.
> Start the great clock again within the hour, and time will let you out.

- **Difficulty:** 3 of 5. **Team:** 2 to 5 people, best with 4. **Puzzles:** 9, mostly alignment, mechanism and logic.
- **How game teams do:** about 75 % get out. A quick team takes 33 minutes, a usual one 46, a slow one 57, with 1.9 hints on average.
- **How it ends:** The great clock strikes twelve, every clock in the shop joins in, and Pellam's last message is a wish for more time.

## The look

**About 1895, a clockmaker's back workshop.** Oiled oak with tool scars, brass with fingerprints, enamel dials with hairline cracks, blued-steel hands, green baize, brown paper labels in copperplate.

- **Light:** A low gas-style lamp over the bench, raking light across the clock wall, a tall backlit skeleton dial glowing like a moon.
- **Sound:** At first, silence: that is the joke. Each solve adds one more tick, so the room fills with ticking as they win.
- **Small things that make it real:** A magnifier on a brass arm, jars of screws, a cold pipe in a dish, a cat's cushion on the stool, brass dust in the grain of the bench.
- **Walls, floor and ceiling:** sixteen wall skins of blue plaster over oak panelling; the board-look floor roll, beam ceiling panels, the door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Honey oak | `#a8753c` | bench, drawers, clock cases |
| Brass | `#c39a45` | every wheel and pendulum |
| Prussian blue | `#22394f` | walls above the panelling |
| Enamel white | `#f1ede2` | dials |
| Lamp amber | `#f2b661` | the light |

## Where everything stands

![Plan of the room](03-the-last-tick.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Wall of twelve clocks | 1.2 x 1.9 x 0.25, its foot 0.2 up |
| **R2** right wall, middle: the window | The great skeleton dial, backlit | 1.2 x 1.9 x 0.45 |
| **R3** right wall, far end | Tool wall and pendulum bench | 1.2 x 2 x 0.4 |
| **L1** left wall, near the hallway | Gear board with five pegs | 1.2 x 1.6 x 0.3, its foot 0.4 up |
| **L2** left wall, middle: the window | Shadow window: three glass discs before a lamp | 1 x 1.5 x 0.4, its foot 0.5 up |
| **L3** left wall, far end | Cabinet of twenty-four small drawers | 1.2 x 1.8 x 0.45 |
| **B1** service wall, right of the hatch | Longcase clock with a painted moon | 0.6 x 2.1 x 0.4 |
| **B2** service wall, left of the hatch | Longcase clock with a ship | 0.6 x 2.1 x 0.4 |
| **H** the face of the hatch: light dressing only | Row of four hanging chime rods with the bird house | 1.8 x 1.5 x 0.15, its foot 0.7 up |
| **F** hallway wall, between the doors | Ledger shelf and Pellam's portrait | 1.4 x 1.8 x 0.3 |
| **U2** floor unit, near left | Work stool and parts chest | 0.9 x 0.8 x 0.5 |
| **U3** floor unit, far right | Brass orrery on a column | 0.8 x 1.5 x 0.8 |
| **T** table, the middle of the room | Watchmaker's bench | 1.7 x 1.1 x 0.9 |
| **C1** ceiling drop, over the table | Bench lamp | 0.5 x 0.9 x 0.5 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** Three Still Going · **3** The Shadow · **5** Gains Five Minutes A Day
2. **2** A Train Of Five
3. **4** The Moon Clock
4. **6** In Step
5. **7** Four Birds
6. **8** The Fourteenth Of June
7. **9** Start Her Up

### 1. Three Still Going

*Observation, at wall of twelve clocks (R1). Open from the start.*

- **They see:** Twelve clocks, all stopped at noon, or so it seems. Each has a repair number on a brass plate. Three of them are still moving, very slightly.
- **They work out:** Find the three whose second hands still tremble and read their numbers left to right.
- **Solution:** The moving clocks carry 4, 7 and 2: drawer lock 472.
- **What happens (2.5 s):** One small drawer slides out past all the others with five gears on green baize, and the first tick starts in the room.
- **Unlocks:** five brass gears.
- **Hints:** 1. "Did every clock stop?" 2. "Watch the second hands. Three are trembling." 3. "The three moving clocks are numbered 4, 7 and 2."
- **A game team:** about 5 minutes (give or take 2), 2 people: faces close to the clock wall, one with a hand up for silence.

### 2. A Train Of Five

*Mechanism, at gear board with five pegs (L1). Needs: five brass gears.*

- **They see:** Five pegs in a crooked line, a crank at one end and a shutter at the other. Five gears of different sizes, with 12, 16, 20, 24 and 30 teeth. Between the pegs the spacings are engraved 14, 18, 25 and 27.
- **They work out:** Two neighbouring gears mesh when half their teeth added together equal the spacing.
- **Solution:** From the crank: 12, 16, 20, 30, 24 teeth (half of 12 + 16 is 14, half of 16 + 20 is 18, half of 20 + 30 is 25, half of 30 + 24 is 27). It is the only order that fits.
- **What happens (6 s):** Turn the crank and the whole train runs, the last wheel lifts a brass shutter tooth by tooth, and a steel minute hand is waiting behind it.
- **Unlocks:** a blued-steel minute hand.
- **Hints:** 1. "Every gear must touch its neighbours: neither jam nor gap." 2. "Start at the crank with the two smallest." 3. "From the crank: 12, 16, 20, 30, 24 teeth."
- **A game team:** about 7 minutes (give or take 2.5), 2 people: swapping gears, spinning the crank, groaning when it jams.

### 3. The Shadow

*Alignment, at shadow window: three glass discs before a lamp (L2). Open from the start.*

- **They see:** Three painted glass discs turn one behind another in front of a lamp. Alone each throws scribble on the wall.
- **They work out:** Turn each disc until the shadows join into one picture.
- **Solution:** All three at their engraved star: the shadow becomes a clock face reading twenty-five to five, 4:35.
- **What happens (3 s):** The three shadows slide together and snap sharp, and the shadow clock's hands seem to settle at 4:35.
- **Unlocks:** puzzle 4 (The Moon Clock).
- **Hints:** 1. "It is a lantern show, and it is out of focus." 2. "Get the outer ring right first, then the middle one." 3. "When the picture is a clock, read it: 4:35."
- **A game team:** about 5 minutes (give or take 2), 2 people: one turns, one stands back and says stop.

### 4. The Moon Clock

*Mechanism, at longcase clock with a painted moon (B1). Needs: a blued-steel minute hand and puzzle 3 (The Shadow).*

- **They see:** The painted-moon clock has an hour hand and an empty spindle.
- **They work out:** Fit the minute hand and set the time from the shadow.
- **Solution:** 4:35, with the hour hand a little past half way from four to five.
- **What happens (4 s):** The moon rolls round to a smiling face, the clock strikes once, and its long door opens on a brass bob hanging inside. A second tick joins the first.
- **Unlocks:** a brass pendulum bob.
- **Hints:** 1. "One clock is missing a hand." 2. "The shadow showed a time." 3. "Set the moon clock to 4:35."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one fits the hand, one checks against the shadow.

### 5. Gains Five Minutes A Day

*Logic, at longcase clock with a ship (B2). Needs: a travelling clock with a tag and the repair ledger.*

- **They see:** A ticking travelling clock reads 3:20. Its tag says No. 88. The ledger says: "No. 88 gains five minutes a day. Set right four days ago." The ship clock's dial plate says SET ME TRUE.
- **They work out:** Work out the true time and put it on the ship clock.
- **Solution:** Five minutes times four days is twenty minutes fast: true time 3:00.
- **What happens (4 s):** The painted ship rocks, three bells ring, and the ship clock's door opens on a felt mallet. Another tick.
- **Unlocks:** a felt mallet.
- **Hints:** 1. "The clock on the bench is not telling the truth." 2. "Look number 88 up in the ledger." 3. "It is twenty minutes fast. Set the ship clock to three o'clock."
- **A game team:** about 6 minutes (give or take 2.5), 2 people: one reads the ledger aloud, one counts on fingers.

### 6. In Step

*Sound, at tool wall and pendulum bench (R3). Needs: a brass pendulum bob.*

- **They see:** A metronome on the tool wall ticks and winks a lamp. Beside it hangs a bare pendulum rod with a sliding clip and five notches.
- **They work out:** Hang the bob and move it until it swings in time with the metronome.
- **Solution:** The fourth notch from the top: the two stay in step for ten swings.
- **What happens (4 s):** The two ticks become one, a wire runs along the wall, and the bird house opens its little doors.
- **Unlocks:** puzzle 7 (Four Birds).
- **Hints:** 1. "Two things in here could keep the same time." 2. "Lower is slower, higher is faster." 3. "Hang it on the fourth notch."
- **A game team:** about 5 minutes (give or take 2), 2 people: everyone nodding in time, one sliding the bob.

### 7. Four Birds

*Sequence, at row of four hanging chime rods with the bird house (H). Needs: a felt mallet and puzzle 6 (In Step).*

- **They see:** Birds pop out of the house one at a time on four perches, high to low, and go back. The chime rods hang in four lengths, long to short.
- **They work out:** Play the rods in the order the perches are used: high perch, short rod.
- **Solution:** Perches 3, 1, 2, 4, 1: strike rods 3, 1, 2, 4, 1.
- **What happens (4 s):** All the birds come out and sing together, and across the room the orrery's arms drop free and start to drift.
- **Unlocks:** puzzle 8 (The Fourteenth Of June).
- **Hints:** 1. "The birds are showing you something. Watch which perch." 2. "Perch one is the lowest, and so is rod one." 3. "Strike 3, 1, 2, 4, 1."
- **A game team:** about 5 minutes (give or take 2), 3 people: one calls the perches, one plays, one shushes.

### 8. The Fourteenth Of June

*Search, at brass orrery on a column (U3). Needs: puzzle 7 (Four Birds).*

- **They see:** The orrery has a date ring for month and day. Pellam's portrait is inscribed on its frame: "To E., for the best day, 14 June".
- **They work out:** Turn the ring to the day he cared about.
- **Solution:** 14 June.
- **What happens (5 s):** The planets whirl and slow into one straight line, and the brass sun splits like an orange with the winding key standing in it.
- **Unlocks:** the great winding key.
- **Hints:** 1. "It shows the sky on any day. Which day mattered to him?" 2. "Look closely at the portrait's frame." 3. "Set the ring to 14 June."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one at the portrait, one turning the ring.

### 9. Start Her Up

*Mechanism, at the great skeleton dial, backlit (R2). Needs: the great winding key.*

- **They see:** The great dial has one square hole and a plate: TWELVE TURNS, AND NOT TOO FAST. A lamp on the dial lights at each good turn.
- **They work out:** Wind it twelve turns at an even pace.
- **Solution:** Twelve slow, even turns with the great key.
- **What happens (8 s):** The big escapement rocks once, twice, and catches; the wheels behind the dial begin to walk.
- **Unlocks:** the exit door.
- **Hints:** 1. "The big one has been waiting for that key." 2. "Count the turns aloud and keep them even." 3. "Twelve slow turns; if the lamps go out, begin again."
- **A game team:** about 3 minutes (give or take 1), 3 people: everyone counting aloud.

## The finale (22 seconds)

The great dial's hands sweep to twelve, and every clock on the wall runs up to meet it; the moon clock, the ship clock and the birds strike together, twelve times getting louder, the portrait's lamp warms, and on the twelfth stroke the exit door unlatches with one last tick.

## The reset (6 min, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 40 s | Stop the great wheel with the brake lever, unwind the key, set the dial to noon | ☐ |
| 0:40 | 25 s | Key into the orrery's sun, close it, ring to 1 January, engage the arm lock | ☐ |
| 1:05 | 30 s | Close the bird house, hang the mallet in the ship clock | ☐ |
| 1:35 | 25 s | Set the ship clock to noon and shut its door | ☐ |
| 2:00 | 35 s | Bob off the rod and into the moon clock | ☐ |
| 2:35 | 40 s | Take the minute hand off the moon clock, set noon, shut its door | ☐ |
| 3:15 | 25 s | Minute hand behind the shutter, wind the shutter down | ☐ |
| 3:40 | 45 s | Five gears off the pegs, count them on to the baize in drawer 472, close and scramble | ☐ |
| 4:25 | 20 s | Turn all three shadow discs off their stars | ☐ |
| 4:45 | 35 s | Travelling clock wound and set to 3:20; ledger open at the ribbon | ☐ |
| 5:20 | 40 s | Check three clocks tremble and nine do not; walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 49 minutes, in in 62 minutes** on the average route; at 30 times speed, 1 min 39 s and 2 min 3 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Orrery wagon.** The arms fold up and pin. | Brass orrery on a column and Work stool and parts chest | 2.2 x 1.7 x 1.2 | A | 5:00 | 10:00 | 1 |
| 2 | **Bench wagon.** Bench top clears first, jars into the crate. | Watchmaker's bench and Ledger shelf and Pellam's portrait | 2.2 x 2 x 1.2 | B | 5:00 | 10:40 | 2 |
| 3 | **Window and chimes wagon.** Glass discs travel in slotted foam. | Shadow window: three glass discs before a lamp, Row of four hanging chime rods with the bird house and Bench lamp | 2.2 x 1.7 x 1.2 | A | 13:00 | 17:30 | 3 |
| 4 | **Great dial wagon.** Lock the escapement before it moves. | The great skeleton dial, backlit and Wall of twelve clocks | 2.2 x 2.1 x 1.2 | B | 13:40 | 19:40 | 4 |
| 5 | **Longcase wagon.** Weights out first, into their felt box. | Longcase clock with a painted moon, Longcase clock with a ship and Tool wall and pendulum bench | 2.2 x 2.3 x 1.2 | A | 20:29 | 25:29 | 5 |
| 6 | **Drawer wagon.** A strap round all twenty-four drawers. | Cabinet of twenty-four small drawers and Gear board with five pegs | 2.2 x 2 x 1.2 | B | 22:39 | 27:09 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of blue plaster over oak panelling, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 28:29 | 33:59 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 30:09 | 35:39 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the board-look floor roll, beam ceiling panels, the door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 36:59 | 42:59 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Drawer wagon | B | 14:40 | 17:29 | 23:39 |
| 5 | Longcase wagon | B | 23:39 | 25:59 | 33:09 |
| 6 | Great dial wagon | A | 24:29 | 26:49 | 35:29 |
| 7 | Window and chimes wagon | B | 33:09 | 35:29 | 42:09 |
| 8 | Bench wagon | A | 35:29 | 37:49 | 43:59 |
| 9 | Orrery wagon | B | 42:09 | 44:28 | 51:38 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| Five brass gears | in drawer 472 | puzzle 1 |
| A blued-steel minute hand | behind the gear board's shutter | puzzle 2 |
| A brass pendulum bob | in the moon clock | puzzle 4 |
| A felt mallet | in the ship clock | puzzle 5 |
| A travelling clock with a tag | on the bench | there from the start |
| The repair ledger | on the shelf | there from the start |
| The great winding key | in the orrery's sun | puzzle 8 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `drawer` | Cabinet of twenty-four small drawers | shut | open | 2.5 | puzzle 1 |
| `shutter` | Gear board with five pegs | shut | open | 6 | puzzle 2 |
| `shadowSharp` | Shadow window: three glass discs before a lamp | scribble | clock face 4:35 | 3 | puzzle 3 |
| `moonDoor` | Longcase clock with a painted moon | shut | open | 4 | puzzle 4 |
| `shipDoor` | Longcase clock with a ship | shut | open | 4 | puzzle 5 |
| `birdHouse` | Row of four hanging chime rods with the bird house | shut | open | 4 | puzzle 6 |
| `orreryLock` | Brass orrery on a column | locked | free | 4 | puzzle 7 |
| `sunOpen` | Brass orrery on a column | shut | open | 5 | puzzle 8 |
| `greatWheel` | The great skeleton dial, backlit | stopped | running | 8 | puzzle 9 |

## Sound

- Nine separate ticks that build
- Gear train
- Three bells
- Chime rods
- Birds
- The great strike of twelve

## Budget

About 98 thousand triangles and 60 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
