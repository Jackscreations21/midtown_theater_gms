# Room 05: Storm Light

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> The keeper rowed out to help a fishing boat and has not come back, and the great lamp has gone dark in the worst storm of the winter.
> A ship is coming in on the tide. You have one hour to get the light turning.

- **Difficulty:** 3 of 5. **Team:** 2 to 5 people, best with 4. **Puzzles:** 9, mostly light, mechanism and measuring.
- **How game teams do:** about 75 % get out. A quick team takes 34 minutes, a usual one 46, a slow one 56, with 1.9 hints on average.
- **How it ends:** The ship finds the channel, blows her horn, and the keeper is aboard. The storm blows out into a clear dawn.

## The look

**1910, a watch room high in a lighthouse.** Lime-washed stone with damp blooms, green-painted cast iron with bolt heads, slate floor, brass instruments, tarred rope, wool blankets, prisms with bright green edges.

- **Light:** Lightning at odd intervals through two windows, a stove's glow, one lantern; when the lamp is lit, its beam sweeps the whole room every ten seconds.
- **Sound:** Wind, rain in gusts, sea on rocks, a shutter knocking, the stove, thunder a beat after the lightning.
- **Small things that make it real:** A kettle, a half-knitted sock, a shelf of tide books, a barometer with a brass owl, salt on the panes.
- **Walls, floor and ceiling:** sixteen wall skins of lime-washed stone with green ironwork; the slate floor roll, the iron-ring ceiling, the iron-door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Storm grey | `#5d6a72` | the sea, slate, wet stone |
| White-wash | `#e6e4da` | the curved walls |
| Keeper's green | `#2e5a4a` | ironwork and doors |
| Lamp gold | `#f4c463` | the beam |
| Oilskin yellow | `#d6a62c` | coats on the hook |

## Where everything stands

![Plan of the room](05-storm-light.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Weather instruments: barometer, wind dial, thermometer | 1.2 x 1.5 x 0.2, its foot 0.5 up |
| **R2** right wall, middle: the window | Storm window to the open sea | 1.2 x 1.4 x 0.35, its foot 0.7 up |
| **R3** right wall, far end | Oil bench: two glass cylinders and a tap | 1.2 x 1.9 x 0.45 |
| **L1** left wall, near the hallway | Keeper's shelf: light list, signal card, log | 1.2 x 2 x 0.35 |
| **L2** left wall, middle: the window | Window to the channel and the ship | 1.2 x 1.4 x 0.35, its foot 0.7 up |
| **L3** left wall, far end | Iron stove and drying rack | 1.1 x 1.9 x 0.45 |
| **B1** service wall, right of the hatch | Clockwork winch with a falling weight | 1 x 2 x 0.45 |
| **B2** service wall, left of the hatch | Shutter gear with three cams | 1 x 1.8 x 0.4 |
| **H** the face of the hatch: light dressing only | Coils, knotted line and life-ring | 2 x 1.8 x 0.12, its foot 0.3 up |
| **F** hallway wall, between the doors | Storm-signal hoist and key safe | 1.4 x 1.9 x 0.3 |
| **U1** floor unit, near right | Keeper's bunk end and sea-chest | 1.2 x 0.9 x 0.8 |
| **U4** floor unit, far left | The great lens on its turntable | 0.8 x 2.1 x 0.8 |
| **T** table, the middle of the room | Chart table with peg holes along the channel | 1.7 x 1 x 0.9 |
| **C1** ceiling drop, over the table | Hanging lantern | 0.4 x 0.8 x 0.4 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** A Key You Can Feel · **2** Make The Signal · **3** Four Pints Exactly
2. **4** Rebuild The Lens · **5** Wind And Hold
3. **6** Our Own Flash
4. **7** She Is Talking To Us
5. **8** Four Fathoms
6. **9** Hold The Beam On Her

### 1. A Key You Can Feel

*Search, at storm-signal hoist and key safe (F). Needs: a line with knots in it.*

- **They see:** The log's last page: "I keep the safe's number where I can find it in the dark." On the rope wall one line has knots in bunches with gaps between.
- **They work out:** Run the line through your fingers and count each bunch.
- **Solution:** Bunches of 3, 1, 2 and 4: safe 3124.
- **What happens (3 s):** The dial spins itself back to zero, the heavy little door swings out, and four prisms wrapped in flannel catch the lightning.
- **Unlocks:** four curved prisms.
- **Hints:** 1. "What can you read with no light at all?" 2. "One of the lines has knots that are not for climbing." 3. "Three, one, two, four."
- **A game team:** about 5 minutes (give or take 2), 2 people: one with eyes shut, running the line through their hands.

### 2. Make The Signal

*Logic, at weather instruments: barometer, wind dial, thermometer (R1). Needs: a canvas storm cone.*

- **They see:** Barometer, wind dial and a printed card by the hoist: FALLING GLASS AND WIND FROM SOUTH: CONE POINT DOWN. FALLING GLASS AND WIND FROM NORTH: CONE POINT UP. RISING GLASS: NO CONE.
- **They work out:** Read the instruments, pick the rule and hoist the cone the right way.
- **Solution:** The glass is falling and the wind dial says south-west to south: cone point down.
- **What happens (5 s):** The cone runs up its halyard, a bell rings twice, and the stove's warming drawer slides open with the winch handle in it.
- **Unlocks:** the winch handle.
- **Hints:** 1. "A lighthouse warns ships even with the lamp out." 2. "Which way is the glass going, and where is the wind?" 3. "Falling glass, wind from the south: point down."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one tapping the barometer, one at the card.

### 3. Four Pints Exactly

*Measuring, at oil bench: two glass cylinders and a tap (R3). Needs: a can with a four-pint mark.*

- **They see:** Two glass cylinders, one holding five pints and one three, a tap to fill, a lever to empty, and a lever to let one run into the other. The lamp wants exactly four pints: a float in the lamp font will take no more and no less.
- **They work out:** Fill the five, pour into the three, empty the three, pour the two left into it, fill the five again, top up the three: four stay behind.
- **Solution:** Six moves: fill 5, 5 to 3, empty 3, 5 to 3, fill 5, 5 to 3. Four pints are left in the five.
- **What happens (6 s):** A valve opens by itself, gold oil runs down a glass pipe along the wall to the lens stand, and the pilot flame jumps up blue.
- **Unlocks:** puzzle 6 (Our Own Flash).
- **Hints:** 1. "You have a five and a three, and you want a four." 2. "What is left in the five after you fill the three from it?" 3. "Get two pints into the three, fill the five, then top up the three."
- **A game team:** about 7 minutes (give or take 2.5), 2 people: levers, groans, starting again; one keeps count on fingers.

### 4. Rebuild The Lens

*Mechanism, at the great lens on its turntable (U4). Needs: four curved prisms.*

- **They see:** The great lens has four empty frames. Each prism has a curved edge with a different run of steps.
- **They work out:** Match each prism's steps to its frame.
- **Solution:** Two steps top left, three top right, four bottom left, five bottom right.
- **What happens (4 s):** As the last prism seats, the pilot flame doubles, trebles and fills the lens from edge to edge with gold.
- **Unlocks:** puzzle 6 (Our Own Flash).
- **Hints:** 1. "The big lens has gaps the shape of what you found." 2. "Count the steps along each edge." 3. "Two, three; four, five: left to right, top to bottom."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one holding a prism up to each gap, one steadying.

### 5. Wind And Hold

*Teamwork, at clockwork winch with a falling weight (B1). Needs: the winch handle.*

- **They see:** A weight on a chain turns the lens as it falls. The winch slips back unless someone holds the pawl lever at the shutter gear, two paces away.
- **They work out:** One winds, one holds the pawl; let go only when the weight is at the top.
- **Solution:** Fifteen turns with the pawl held.
- **What happens (8 s):** The weight climbs past its marks behind the glass, the governor starts to spin and the lens's turntable gives one long creak.
- **Unlocks:** puzzle 6 (Our Own Flash).
- **Hints:** 1. "Something has to turn that lens, and it runs like a clock." 2. "It slips unless the pawl is held." 3. "One on the handle, one on the pawl lever: fifteen turns."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one cranking hard, one leaning on the lever and counting.

### 6. Our Own Flash

*Light, at shutter gear with three cams (B2). Needs: puzzle 4 (Rebuild The Lens), puzzle 3 (Four Pints Exactly) and puzzle 5 (Wind And Hold).*

- **They see:** Every light has its own pattern. The light list on the shelf gives ours: TWO FLASHES, DARK, ONE FLASH, DARK. Three cams on the shutter gear each have a choice of shapes: one notch, two notches, or plain.
- **They work out:** Set the three cams to make the pattern: two, one, and a plain for the long dark.
- **Solution:** First cam two notches, second cam one notch, third plain.
- **What happens (9 s):** The shutters clack, the lens begins to turn and the beam goes round the walls: flash-flash, dark, flash, dark.
- **What happens (3 s):** Out in the channel a small light begins to blink back.
- **Unlocks:** puzzle 7 (She Is Talking To Us).
- **Hints:** 1. "Sailors know each light by its rhythm." 2. "Find our name in the light list." 3. "Two notches, one notch, plain."
- **A game team:** about 5 minutes (give or take 2), 3 people: one reads the list, one sets cams, all duck as the beam comes past.

### 7. She Is Talking To Us

*Cipher, at window to the channel and the ship (L2). Needs: puzzle 6 (Our Own Flash).*

- **They see:** The ship's lamp blinks long and short, again and again. A card of the signal letters hangs by the shelf.
- **They work out:** Write down the longs and shorts and look up the letters.
- **Solution:** .-.. . .- -.. is LEAD (lead us in). Set LEAD on the chart drawer.
- **What happens (3 s):** The lamp over the chart brightens and the long drawer rolls out with eight flagged pegs.
- **Unlocks:** eight red-flagged pegs.
- **Hints:** 1. "It is not just twinkling. It repeats." 2. "Longs and shorts: the card has every letter." 3. "L, E, A, D."
- **A game team:** about 7 minutes (give or take 2.5), 3 people: one calling long and short, one writing, one with the card.

### 8. Four Fathoms

*Logic, at chart table with peg holes along the channel (T). Needs: eight red-flagged pegs.*

- **They see:** The chart shows a grid of soundings from the sea to the harbour. The ship's letter pinned to it says she needs more than four fathoms and cannot turn back.
- **They work out:** Peg a way from sea to harbour, square by square, where every sounding is more than four.
- **Solution:** B1, B2, C2, D2, D3, D4, C4, C5: soundings 9, 7, 6, 8, 5, 6, 7, 9.
- **What happens (4 s):** Each peg lights in turn until a golden line runs in from the sea, and the lens's turntable brake lets go.
- **Unlocks:** puzzle 9 (Hold The Beam On Her).
- **Hints:** 1. "She wants leading in. Which way is deep enough?" 2. "Every square must be more than four." 3. "In at B1, up to B2, across to D2, up to D4, left to C4 and home."
- **A game team:** about 5 minutes (give or take 2), 3 people: pegs in and out, a finger tracing the way.

### 9. Hold The Beam On Her

*Alignment, at the great lens on its turntable (U4). Needs: puzzle 8 (Four Fathoms).*

- **They see:** The lens can now be steered by its brass rim. Through the channel window the ship is drifting off the line.
- **They work out:** Turn the lens by hand and keep the beam on her bow as she moves.
- **Solution:** Follow her for fifteen seconds, left to right, a hand's width at a time.
- **What happens (8 s):** The ship's bow comes round into the beam, her deck lamps come on, and she slides by close enough to see faces waving.
- **Unlocks:** the exit door.
- **Hints:** 1. "She can only steer by your light." 2. "Put the beam on her and keep it there." 3. "Turn the rim slowly to the right as she moves."
- **A game team:** about 3 minutes (give or take 1), 3 people: one walking the lens round, the rest at the window waving.

## The finale (20 seconds)

Three long blasts on the ship's horn, a hand-bell answering from the pier, the rain thins and stops, both windows go from black to pearl to pink, the kettle on the stove starts to sing, and the exit door's big iron latch lifts and the door swings out into morning.

## The reset (5 min 10 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 30 s | Lens brake on, steer it back to its mark; both windows return to storm on the desk's reset | ☐ |
| 0:30 | 25 s | Eight pegs out, count them into the chart drawer, close it, scramble LEAD | ☐ |
| 0:55 | 35 s | Lamp off, cams all to plain, shutters open | ☐ |
| 1:30 | 45 s | Let the weight down under the pawl, unship the handle and put it in the warming drawer | ☐ |
| 2:15 | 50 s | Four prisms out, wipe with the cloth, wrap in flannel, into the safe | ☐ |
| 3:05 | 35 s | Drain the font to the tank, both cylinders empty, can under the bench | ☐ |
| 3:40 | 30 s | Lower the cone, lay it on the hoist shelf; close the warming drawer | ☐ |
| 4:10 | 20 s | Shut the safe, spin it off 3124; hang the knotted line third from the left | ☐ |
| 4:30 | 40 s | Stove glow, kettle steam and lightning checked; walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 53 minutes, in in 64 minutes** on the average route; at 30 times speed, 1 min 46 s and 2 min 9 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Lens wagon.** Lens cage screwed shut over the glass; slowest piece in the building. | The great lens on its turntable and Keeper's bunk end and sea-chest | 2.2 x 2.3 x 1.2 | A | 5:00 | 12:00 | 1 |
| 2 | **Chart wagon.** Pegs counted into their tin first. | Chart table with peg holes along the channel and Coils, knotted line and life-ring | 2.2 x 2 x 1.2 | B | 5:00 | 12:40 | 2 |
| 3 | **Winch and cams wagon.** Weight chained at the bottom before it moves. | Clockwork winch with a falling weight, Shutter gear with three cams and Hanging lantern | 2.2 x 2.2 x 1.2 | A | 15:00 | 20:30 | 3 |
| 4 | **Oil bench wagon.** Lines drained; coloured water, not oil. | Oil bench: two glass cylinders and a tap and Iron stove and drying rack | 2.2 x 2.1 x 1.2 | B | 15:40 | 21:10 | 4 |
| 5 | **Sea windows wagon.** Two light-boxes back to back. | Storm window to the open sea and Window to the channel and the ship | 2.2 x 1.6 x 1.2 | A | 23:29 | 28:59 | 5 |
| 6 | **Keeper's wagon.** Barometer in its own foam. | Keeper's shelf: light list, signal card, log, Storm-signal hoist and key safe and Weather instruments: barometer, wind dial, thermometer | 2.2 x 2.2 x 1.2 | B | 24:09 | 29:39 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of lime-washed stone with green ironwork, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 31:59 | 37:29 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 32:39 | 38:09 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the slate floor roll, the iron-ring ceiling, the iron-door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 40:29 | 46:29 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Keeper's wagon | B | 14:40 | 17:29 | 23:39 |
| 5 | Sea windows wagon | B | 23:39 | 25:59 | 33:39 |
| 6 | Oil bench wagon | A | 24:29 | 26:49 | 33:59 |
| 7 | Winch and cams wagon | B | 33:39 | 35:59 | 44:09 |
| 8 | Chart wagon | A | 33:59 | 36:39 | 42:19 |
| 9 | Lens wagon | A | 42:19 | 44:38 | 54:18 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| A line with knots in it | on the rope wall | there from the start |
| A canvas storm cone | on the hoist | there from the start |
| A can with a four-pint mark | under the oil bench | there from the start |
| Four curved prisms | in the key safe | puzzle 1 |
| The winch handle | in the stove's warming drawer | puzzle 2 |
| Eight red-flagged pegs | in the chart drawer | puzzle 7 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `safe` | Storm-signal hoist and key safe | shut | open | 3 | puzzle 1 |
| `hoist` | Storm-signal hoist and key safe | lowered | hoisted | 5 | puzzle 2 |
| `font` | Oil bench: two glass cylinders and a tap | empty | four pints | 6 | puzzle 3 |
| `lensWhole` | The great lens on its turntable | gaps | whole | 4 | puzzle 4 |
| `weight` | Clockwork winch with a falling weight | bottom | top | 8 | puzzle 5 |
| `beamOn` | The great lens on its turntable | dark | turning and flashing | 9 | puzzle 6 |
| `shipSeen` | Window to the channel and the ship | black sea | a ship's lamp | 3 | puzzle 6 |
| `chartDrawer` | Chart table with peg holes along the channel | shut | open | 3 | puzzle 7 |
| `pegLights` | Chart table with peg holes along the channel | unlit | a line of lights | 4 | puzzle 8 |
| `shipSafe` | Window to the channel and the ship | drifting | in the channel | 8 | puzzle 9 |

## Sound

- Storm bed in three strengths
- Thunder, matched to the lightning
- Stove and kettle
- Winch pawl
- Shutter clack
- Ship's horn and pier bell

## Budget

About 106 thousand triangles and 60 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
