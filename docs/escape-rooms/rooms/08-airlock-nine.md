# Room 08: Airlock Nine

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> Station Nine has been hit by a shower of dust, and you are the repair crew sealed in its outer lock.
> There is one hour of clean air. Mend the lock, bring the shuttle in by hand, and cycle the door.

- **Difficulty:** 5 of 5. **Team:** 3 to 6 people, best with 5. **Puzzles:** 9, mostly teamwork, communication and logic.
- **How game teams do:** about 51 % get out. A quick team takes 39 minutes, a usual one 50, a slow one 58, with 2 hints on average.
- **How it ends:** The shuttle docks with a gentle bump, the pressures match, and the crew step through to a warm cabin and a view of home.

## The look

**About 2090, a lived-in orbital station.** Moulded composite panels with bolt covers and labels, quilted thermal blankets, webbing and cargo nets, brushed aluminium rails, thick double glazing with tiny pits, rubber-edged screens.

- **Light:** Low amber emergency strips, then clean white panel light section by section; the Earth turns slowly outside and its light moves over the walls.
- **Sound:** Fans, pumps in the walls, a calm station voice, radio crackle from the shuttle.
- **Small things that make it real:** Photographs taped by the consoles, a floating-looking pen on a wire, a child's drawing of the station, name patches with no names, spare socks in a net.
- **Walls, floor and ceiling:** sixteen wall skins of white composite wall panel; the grid-look floor roll, the ceiling light panels, the round-lock door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Shell white | `#dfe3e6` | wall panels, scuffed at hand height |
| Safety orange | `#e8702a` | handles, suits, stripes |
| Graphite | `#33383d` | frames, consoles |
| Earth blue | `#3f8fd0` | the view, status glow |
| Leaf green | `#5fa35a` | the garden |

## Where everything stands

![Plan of the room](08-airlock-nine.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Power board: sixteen turning tiles | 1.2 x 1.7 x 0.25, its foot 0.3 up |
| **R2** right wall, middle: the window | Window on the Earth | 1.2 x 1.2 x 0.4, its foot 0.8 up |
| **R3** right wall, far end | Repair handbook, printed on the wall | 1.2 x 1.8 x 0.1, its foot 0.3 up |
| **L1** left wall, near the hallway | Hatch panel: four symbol buttons behind a hood | 1 x 1.7 x 0.45 |
| **L2** left wall, middle: the window | Docking window with a cross-hair | 1.2 x 1.3 x 0.4, its foot 0.7 up |
| **L3** left wall, far end | Air scrubber rack | 1.2 x 2 x 0.45 |
| **B1** service wall, right of the hatch | Suit locker with two orange suits | 1.1 x 2.1 x 0.45 |
| **B2** service wall, left of the hatch | Station garden: four trays under four lamps | 1.2 x 2 x 0.4 |
| **H** the face of the hatch: light dressing only | Cargo nets and stowage bags | 2 x 2 x 0.12 |
| **F** hallway wall, between the doors | Airlock controller and four grab-bars | 1.8 x 1.9 x 0.3 |
| **U1** floor unit, near right | Console A: up and down | 0.9 x 1.2 x 0.8 |
| **U2** floor unit, near left | Console B: left and right | 0.9 x 1.2 x 0.8 |
| **U4** floor unit, far left | Camera mast and duct monitor | 0.7 x 1.6 x 0.7 |
| **T** table, the middle of the room | Science bench with five toggle switches | 1.6 x 1.1 x 0.9 |
| **C2** ceiling drop, over the far end | Overhead harness with five loose leads | 0.9 x 1.3 x 0.8 |
| **P** floor hatch, between the near units | Clear-lidded floor duct | 0.8 x 0.4 x 0.8 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** Say What You See · **2** Light The Line
2. **3** What The Garden Wants · **4** A Square Peg · **5** Channel Twenty-one
3. **6** Blind Alley
4. **7** Five Loose Leads
5. **8** Bring Her In
6. **9** Hold On

### 1. Say What You See

*Communication, at hatch panel: four symbol buttons behind a hood (L1). Open from the start.*

- **They see:** Four odd symbols on buttons deep in a hood on the left wall, where only one head fits. The handbook that says which order to press them is printed on the far side of the room.
- **They work out:** One describes the symbols, the other finds the column that holds all four and reads the order back.
- **Solution:** The column that has all four reads: ring with a tail, broken ladder, two moons, open hand.
- **What happens (3 s):** The hood lifts, a bin tips out of the wall with three adapters in foam, and one wall panel of light comes up white.
- **Unlocks:** three pipe adapters.
- **Hints:** 1. "One of you can see it. One of you can look it up. Neither can do both." 2. "Only one column in the handbook has all four symbols." 3. "Ring with a tail, ladder, two moons, hand."
- **A game team:** about 8 minutes (give or take 3), 3 people: one with head in the hood shouting, one at the far wall shouting back.

### 2. Light The Line

*Mechanism, at power board: sixteen turning tiles (R1). Open from the start.*

- **They see:** Sixteen square tiles with pieces of glowing pipe on them. Each turns a quarter at a time. IN at the lower left, OUT at the upper right.
- **They work out:** Turn tiles until one unbroken line runs from IN to OUT.
- **Solution:** Along the bottom row to the third tile, up two, right one, up one: the seven line tiles lit end to end.
- **What happens (6 s):** Light pours along the line tile by tile, relays thud behind the wall and the consoles and the bench wake up.
- **Unlocks:** puzzle 3 (What The Garden Wants) and puzzle 5 (Channel Twenty-one).
- **Hints:** 1. "The pipe is all there. It is only turned the wrong way." 2. "Work back from OUT as well as forward from IN." 3. "Bottom row to the third tile, up two, across one, up one."
- **A game team:** about 7 minutes (give or take 2.5), 2 people: hands crossing over each other turning tiles.

### 3. What The Garden Wants

*Logic, at station garden: four trays under four lamps (B2). Needs: puzzle 2 (Light The Line).*

- **They see:** Four trays (beans, cress, lettuce, tomatoes) and four lamp strengths, one to four. Notes on the glass: "Tomatoes want one step more than beans." "Cress wants less than lettuce." "Lettuce hates the strongest lamp."
- **They work out:** Work out the one arrangement that fits all three notes.
- **Solution:** Cress 1, lettuce 2, beans 3, tomatoes 4.
- **What happens (4 s):** The leaves lift towards the light, a mist puffs over them, and a drawer under the trays glides out with a magnet wand.
- **Unlocks:** a magnet wand.
- **Hints:** 1. "The notes on the glass are instructions from the gardener." 2. "Beans and tomatoes are neighbours in strength. Lettuce cannot be four." 3. "Cress one, lettuce two, beans three, tomatoes four."
- **A game team:** about 6 minutes (give or take 2.5), 2 people: pointing at trays, trying it out loud.

### 4. A Square Peg

*Mechanism, at air scrubber rack (L3). Needs: three pipe adapters and a round filter cartridge.*

- **They see:** The spare filter is round; the scrubber's socket is square. Three adapters have different shapes at each end.
- **They work out:** Find the order in which the three adapters join round to square.
- **Solution:** Round to six-sided, six-sided to triangle, triangle to square.
- **What happens (5 s):** The rack swallows the cartridge, a fan spins up behind the grille, streamers lift and the station voice says "Air is good. Well done."
- **Unlocks:** puzzle 8 (Bring Her In).
- **Hints:** 1. "That filter fits nothing here. Not yet." 2. "Start from the round end and build." 3. "Round to six sides, to triangle, to square."
- **A game team:** about 5 minutes (give or take 2), 2 people: clicking pieces together, turning them round, clicking again.

### 5. Channel Twenty-one

*Cipher, at science bench with five toggle switches (T). Needs: puzzle 2 (Light The Line).*

- **They see:** Five toggles marked 16, 8, 4, 2, 1 and the shuttle's radio label: CALL ON 21. Two worked examples are printed beside them: 5 is 4 + 1, 12 is 8 + 4.
- **They work out:** Choose switches that add to twenty-one.
- **Solution:** 16 + 4 + 1: up, down, up, down, up.
- **What happens (3 s):** The radio clears its throat: "Nine, this is the shuttle, we see you", and a shallow drawer opens with the harness card in it.
- **Unlocks:** the harness card.
- **Hints:** 1. "The shuttle is on a channel. The switches are numbers." 2. "Each worked example adds switches together." 3. "Sixteen, four and one."
- **A game team:** about 4 minutes (give or take 2), 2 people: flicking switches, checking the examples.

### 6. Blind Alley

*Teamwork, at clear-lidded floor duct (P). Needs: a magnet wand.*

- **They see:** Under the floor a clear duct twists out of sight. A steel cup holds a chip and follows a magnet through the lid, but the far half can be seen only on the monitor by the mast.
- **They work out:** One moves the wand; one watches the monitor and gives directions.
- **Solution:** Out, left at the first gap, right at the second, then straight to the cup.
- **What happens (4 s):** The cup rides up a ramp and the lid's end hatch flips open under it.
- **Unlocks:** a guidance chip.
- **Hints:** 1. "A magnet, and something steel under the floor." 2. "The person with the magnet cannot see the end. Someone else can." 3. "Left at the first gap, right at the second."
- **A game team:** about 6 minutes (give or take 2.5), 3 people: one on hands and knees, one at the screen: left, left, no, my left.

### 7. Five Loose Leads

*Observation, at overhead harness with five loose leads (C2). Needs: the harness card and a guidance chip.*

- **They see:** Five leads hang from the ceiling, each with a tag of notches from one to five, over five sockets lettered A to E. The card says: A TWO, B FIVE, C ONE, D FOUR, E THREE. The chip has its own slot in the middle.
- **They work out:** Fit the chip and plug each lead by its notches.
- **Solution:** A = 2, B = 5, C = 1, D = 4, E = 3, chip in the centre slot.
- **What happens (5 s):** The harness draws itself up and lights along its length, and a cross-hair snaps on in the docking window with the shuttle small and far beyond it.
- **Unlocks:** puzzle 8 (Bring Her In).
- **Hints:** 1. "The card and the ceiling belong together." 2. "Count the notches on each tag." 3. "A two, B five, C one, D four, E three."
- **A game team:** about 5 minutes (give or take 2), 3 people: arms up, one reading the card, one holding the bundle.

### 8. Bring Her In

*Teamwork, at docking window with a cross-hair (L2). Needs: puzzle 7 (Five Loose Leads) and puzzle 4 (A Square Peg).*

- **They see:** Two consoles: one only moves the shuttle up and down, the other only left and right. Both must look at the same window, where she drifts slowly.
- **They work out:** Fly together and keep her in the cross-hair until she touches.
- **Solution:** Keep the shuttle inside the ring for twenty seconds as it grows.
- **What happens (10 s):** The shuttle fills the window, latches reach out and close one, two, three, four, and the whole room gives one soft bump.
- **Unlocks:** puzzle 9 (Hold On).
- **Hints:** 1. "Two sticks, one shuttle." 2. "Small moves, and say what you are doing." 3. "Keep her inside the ring for twenty seconds."
- **A game team:** about 6 minutes (give or take 2.5), 4 people: two at the sticks, two at the window calling up, down, hold.

### 9. Hold On

*Teamwork, at airlock controller and four grab-bars (F). Needs: puzzle 8 (Bring Her In).*

- **They see:** The controller lists three steps with lamps: SEAL, MATCH, OPEN. Four grab-bars round it say ALL HANDS. Two gauges show our pressure and theirs.
- **They work out:** Set MATCH until the gauges agree, then every hand on a bar while the lock cycles.
- **Solution:** SEAL, then MATCH to 70 on both gauges, then all four bars held for ten seconds, then OPEN.
- **What happens (10 s):** Air roars and dies away to nothing, the last amber strip turns white and the two needles stand side by side.
- **Unlocks:** the exit door.
- **Hints:** 1. "Three steps, and the last one needs everybody." 2. "Both needles must point at the same number." 3. "Seal, match to seventy, hold all four bars for ten, open."
- **A game team:** about 4 minutes (give or take 1.5), 5 people: shoulder to shoulder, hands on bars, counting down.

## The finale (22 seconds)

The count goes ten to nothing in the station's calm voice, light sweeps the room from the back wall to the front, the Earth rolls into full view, a radio cheer breaks out, and the exit door, dressed as the round lock, turns its ring and swings away into warm light.

## The reset (5 min 45 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 30 s | Lock panel to SEAL, gauges apart, strips to amber | ☐ |
| 0:30 | 20 s | Docking window back to the far view | ☐ |
| 0:50 | 45 s | Five leads out and hung up, chip out of the centre slot | ☐ |
| 1:35 | 35 s | Chip into the steel cup and run the cup back to the start with the long wand; close the end hatch | ☐ |
| 2:10 | 20 s | Card into the bench drawer, close it, all toggles down | ☐ |
| 2:30 | 40 s | Filter and three adapters out and apart; filter back on its clip | ☐ |
| 3:10 | 25 s | Adapters into the bin, close the bin, lower the hood | ☐ |
| 3:35 | 25 s | Wand into the garden drawer, lamps all to zero | ☐ |
| 4:00 | 60 s | Turn the sixteen tiles to the positions on the reset card | ☐ |
| 5:00 | 45 s | Check the monitor, the streamers and the strips; walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 51 minutes, in in 65 minutes** on the average route; at 30 times speed, 1 min 43 s and 2 min 10 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Console wagon.** Two data leads each, labelled. | Console A: up and down and Console B: left and right | 2.2 x 1.4 x 1.2 | A | 5:00 | 10:30 | 1 |
| 2 | **Bench wagon.** The duct's frame rides under the bench. | Science bench with five toggle switches, Clear-lidded floor duct and Cargo nets and stowage bags | 2.2 x 2.2 x 1.2 | B | 5:00 | 11:10 | 2 |
| 3 | **Windows wagon.** Harness lowered to waist height first; screens face to face in foam. | Window on the Earth, Docking window with a cross-hair and Overhead harness with five loose leads | 2.2 x 1.5 x 1.2 | A | 13:30 | 19:00 | 3 |
| 4 | **Suit wagon.** Suits stay on their hangers. | Suit locker with two orange suits, Camera mast and duct monitor, Airlock controller and four grab-bars and Repair handbook, printed on the wall | 2.2 x 2.3 x 1.2 | B | 14:10 | 19:40 | 4 |
| 5 | **Power and hatch wagon.** Tiles locked by one bar. | Power board: sixteen turning tiles and Hatch panel: four symbol buttons behind a hood | 2.2 x 1.9 x 1.2 | A | 21:59 | 27:29 | 5 |
| 6 | **Air and garden wagon.** Plants are silk; the mist tank is drained. | Air scrubber rack and Station garden: four trays under four lamps | 2.2 x 2.2 x 1.2 | B | 22:39 | 28:09 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of white composite wall panel, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 30:29 | 35:59 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 31:09 | 36:39 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the grid-look floor roll, the ceiling light panels, the round-lock door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 38:59 | 44:59 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Air and garden wagon | B | 14:40 | 17:29 | 24:39 |
| 5 | Power and hatch wagon | A | 24:29 | 26:49 | 34:29 |
| 6 | Suit wagon | B | 24:39 | 27:29 | 34:39 |
| 7 | Windows wagon | A | 34:29 | 36:49 | 44:29 |
| 8 | Bench wagon | B | 34:39 | 37:29 | 44:39 |
| 9 | Console wagon | A | 44:29 | 46:48 | 54:58 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| A round filter cartridge | in the scrubber rack | there from the start |
| Three pipe adapters | in the hatch panel's bin | puzzle 1 |
| A magnet wand | in the garden drawer | puzzle 3 |
| A guidance chip | in the duct's end cup | puzzle 6 |
| The harness card | in the bench drawer | puzzle 5 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `hatchBin` | Hatch panel: four symbol buttons behind a hood | shut | open | 3 | puzzle 1 |
| `busOn` | Power board: sixteen turning tiles | dark | flowing | 6 | puzzle 2 |
| `gardenDrawer` | Station garden: four trays under four lamps | shut | open | 4 | puzzle 3 |
| `airGreen` | Air scrubber rack | stale | clean | 5 | puzzle 4 |
| `benchDrawer` | Science bench with five toggle switches | shut | open | 3 | puzzle 5 |
| `ductCup` | Clear-lidded floor duct | inside | delivered | 4 | puzzle 6 |
| `guidance` | Overhead harness with five loose leads | loose | glowing | 5 | puzzle 7 |
| `docked` | Docking window with a cross-hair | far off | docked | 10 | puzzle 8 |
| `lockLamps` | Airlock controller and four grab-bars | amber | all white | 10 | puzzle 9 |

## Sound

- Fans and pumps
- Station voice, eleven lines
- Shuttle radio, six lines
- Magnet cup in the duct
- Docking latches
- Airlock roar and hush

## Budget

About 110 thousand triangles and 68 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
