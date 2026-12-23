# Room 06: After Closing

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> It is a quarter past midnight in 1986, and you fell asleep behind the prize counter of the Starlane Arcade.
> The shutters are down, the machines are awake, and they will only let you out if you win.

- **Difficulty:** 2 of 5. **Team:** 2 to 6 people, best with 4. **Puzzles:** 10, mostly play, logic and pattern.
- **How game teams do:** about 82 % get out. A quick team takes 34 minutes, a usual one 45, a slow one 56, with 2.1 hints on average.
- **How it ends:** All four machines play their winning tune together, the shutters roll up, and the high-score board has the team's name at the top.

## The look

**1986, a small-town video arcade after midnight.** Speckled carpet with comets on it that glows a little under black light, scuffed laminate cabinets with worn edges, chrome coin doors, smoked perspex, real bent-tube neon with visible electrodes and wiring.

- **Light:** Starts on emergency green and one buzzing tube; each solve brings up more neon until the whole room is lit and moving.
- **Sound:** A drinks fridge hum, attract-mode bleeps from other rooms of the machine, original eight-bit tunes written for the game.
- **Small things that make it real:** Chewing gum under ledges, a mop bucket, a lost mitten, tickets on the floor, hand-written OUT OF ORDER signs. All games, names and tunes are invented.
- **Walls, floor and ceiling:** sixteen wall skins of violet panel with neon tube in its own frames; the comet carpet roll, black ceiling panels with the ticket box, the shutter-door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Deep violet | `#2b1748` | walls and ceiling |
| Hot pink | `#ff4fa0` | neon tube, cabinet stripes |
| Cyan | `#37d6e6` | neon tube, screen glow |
| Sunset orange | `#ff8a3c` | cabinet art |
| Black | `#0c0a12` | carpet ground, cabinet sides |

## Where everything stands

![Plan of the room](06-after-closing.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Token machine with five letter buttons | 0.8 x 1.9 x 0.45 |
| **R2** right wall, middle: the window | Shop window with shutters and the street outside | 1.2 x 1.7 x 0.35, its foot 0.3 up |
| **R3** right wall, far end | Prize counter wall with pegs and price tags | 1.2 x 2.1 x 0.45 |
| **L1** left wall, near the hallway | Skirting box: four sockets and a cable tray | 1.2 x 1.4 x 0.3 |
| **L2** left wall, middle: the window | Big lit back-glass with eight lamps | 1.2 x 1.7 x 0.3, its foot 0.3 up |
| **L3** left wall, far end | Wall jukebox with six pads | 1 x 1.8 x 0.45 |
| **B1** service wall, right of the hatch | Drinks fridge | 0.8 x 2 x 0.45 |
| **B2** service wall, left of the hatch | Staff lockers | 1 x 2 x 0.4 |
| **H** the face of the hatch: light dressing only | Posters for games that never were | 2 x 1.5 x 0.04, its foot 0.6 up |
| **F** hallway wall, between the doors | High-score board | 1.4 x 1 x 0.12, its foot 1 up |
| **U1** floor unit, near right | Cabinet: MOLE PATROL | 0.8 x 1.9 x 0.8 |
| **U2** floor unit, near left | Cabinet: STAR DITCH | 0.8 x 1.9 x 0.8 |
| **U3** floor unit, far right | Cabinet: LIGHTS! | 0.8 x 1.9 x 0.8 |
| **U4** floor unit, far left | Claw machine | 0.9 x 2 x 0.8 |
| **T** table, the middle of the room | Two-player tilt table | 1.6 x 0.9 x 0.9 |
| **C2** ceiling drop, over the far end | Mirror ball and black light | 0.6 x 0.8 x 0.6 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** Who Pulled The Plug? · **2** Top Five
2. **3** Mole Patrol · **4** Star Ditch
3. **5** The Odd One
4. **6** Lights!
5. **7** Two To Tilt
6. **8** Exactly A Hundred
7. **9** Lost Property
8. **10** Four Players

### 1. Who Pulled The Plug?

*Observation, at skirting box: four sockets and a cable tray (L1). Needs: four fat plugs with shaped tags.*

- **They see:** Four plugs and four sockets. Each plug's cable vanishes into a tray and comes out at a machine; each socket has a machine's picture.
- **They work out:** Follow each cable from machine to plug and match the pictures.
- **Solution:** Mole Patrol is the round tag, Star Ditch the star, Lights! the square, the claw the triangle: each into its own picture.
- **What happens (6 s):** The machines wake one after another with a rising chord, screens blooming from a dot, and half the neon stutters on.
- **Unlocks:** puzzle 3 (Mole Patrol) and puzzle 4 (Star Ditch).
- **Hints:** 1. "Everything is asleep. Why?" 2. "Follow a cable with your hand, from a machine to the wall." 3. "Round is Mole Patrol, star is Star Ditch, square is Lights!, triangle is the claw."
- **A game team:** about 4 minutes (give or take 1.5), 3 people: one crawling along the cables, others calling which machine shook.

### 2. Top Five

*Logic, at high-score board (F). Open from the start.*

- **They see:** The high-score board has lost its order: NED 7,200; TIM 9,950; KIT 8,400; OLA 9,100; EVE 7,900. The token machine wants five letters.
- **They work out:** Sort the scores from the top and take each first letter.
- **Solution:** TIM, OLA, KIT, EVE, NED: TOKEN.
- **What happens (3 s):** Drums whirr, a bell rings and four brass tokens clatter down one at a time into the cup.
- **Unlocks:** four brass tokens with shaped holes.
- **Hints:** 1. "The best player should be at the top." 2. "Highest first. Then look at the first letters." 3. "T, O, K, E, N."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one reads scores, one points in order.

### 3. Mole Patrol

*Play, at cabinet: mole patrol (U1). Needs: puzzle 1 (Who Pulled The Plug?).*

- **They see:** A simple digging game: guide the mole to the moon without crossing your own tunnel. The finished tunnel stays on screen.
- **They work out:** Win it, then look at the shape you have dug.
- **Solution:** There is only one way through, and the tunnel draws a 6.
- **What happens (3 s):** The tunnel fills with light, the mole takes a bow, and lamp 6 comes on in the big back-glass.
- **Unlocks:** puzzle 5 (The Odd One).
- **Hints:** 1. "Somebody should play that one properly." 2. "When you win, step back from the screen." 3. "The tunnel is a number six."
- **A game team:** about 5 minutes (give or take 2), 2 people: one on the stick, one leaning in giving bad advice.

### 4. Star Ditch

*Play, at cabinet: star ditch (U2). Needs: puzzle 1 (Who Pulled The Plug?).*

- **They see:** Fly down a ditch and pass through the gates. Each gate shows a number of bars; the last screen asks HOW MANY GATES HAD TWO?
- **They work out:** Fly it and count the two-bar gates.
- **Solution:** Three of the gates have two bars. Enter 3.
- **What happens (3 s):** The ship loops, the cabinet's side art lights up, and lamp 3 comes on in the back-glass.
- **Unlocks:** puzzle 5 (The Odd One).
- **Hints:** 1. "Two people make this one easy." 2. "One flies, one counts gates with two bars." 3. "The answer is three."
- **A game team:** about 5 minutes (give or take 2), 2 people: one leaning into every turn, one counting aloud.

### 5. The Odd One

*Observation, at claw machine (U4). Needs: puzzle 3 (Mole Patrol) and puzzle 4 (Star Ditch).*

- **They see:** The back-glass now shows 6 and 3, and the claw's keypad wants a two-figure start code, bigger number first. Inside are a dozen plush comets. A poster says THE LUCKY ONE HAS ODD EYES.
- **They work out:** Start it with 63, then find the comet whose eyes do not match and grab it.
- **Solution:** Code 63; the comet at the back left has one round eye and one star eye.
- **What happens (8 s):** The claw sways out, drops, closes softly and carries the comet all the way to the chute without a wobble; the hatch flaps up.
- **Unlocks:** a plush comet with odd eyes and a game cartridge marked lights!.
- **Hints:** 1. "The big sign has two numbers on it now." 2. "Sixty-three starts the claw. Look at their eyes." 3. "Back left: one round eye, one star."
- **A game team:** about 5 minutes (give or take 2), 3 people: faces pressed to the glass, one on the stick, a cheer.

### 6. Lights!

*Logic, at cabinet: lights! (U3). Needs: a game cartridge marked lights!.*

- **They see:** Push the cartridge in. Nine big buttons in a square, all lit. Pressing one flips it and its neighbours up, down, left and right.
- **They work out:** Put all nine out.
- **Solution:** All nine start lit. Press the four corners and the centre, in any order.
- **What happens (4 s):** The nine buttons flash in a spiral, the tilt table's fans start and its puck lifts off the surface with a sigh.
- **Unlocks:** puzzle 7 (Two To Tilt).
- **Hints:** 1. "That cartridge has the machine's name on it." 2. "Each press flips a cross shape." 3. "Press the four corners and then the middle."
- **A game team:** about 6 minutes (give or take 2.5), 2 people: one pressing, one saying no, not that one.

### 7. Two To Tilt

*Teamwork, at two-player tilt table (T). Needs: puzzle 6 (Lights!).*

- **They see:** The puck floats on air over a maze of low rails. One lever tips the table north and south, the other east and west, at opposite ends.
- **They work out:** Work together and roll the puck to the star.
- **Solution:** Right, up, right, down, right into the star.
- **What happens (4 s):** The puck drops into the star with a clunk, lamps race round the rim and a hundred tickets spool out in one long tongue.
- **Unlocks:** a strip of one hundred prize tickets.
- **Hints:** 1. "There is a lever at each end." 2. "One of you is left and right, the other up and down." 3. "Right, up, right, down, right."
- **A game team:** about 5 minutes (give or take 2), 2 people: two leaning opposite ways, laughing.

### 8. Exactly A Hundred

*Logic, at prize counter wall with pegs and price tags (R3). Needs: a strip of one hundred prize tickets.*

- **They see:** Prizes hang on six pegs with prices: 15, 25, 35, 40, 55, 70. A sign says SPEND THEM ALL. THREE PRIZES. NO CHANGE GIVEN.
- **They work out:** Pick three that cost exactly one hundred.
- **Solution:** 25 + 35 + 40 = 100.
- **What happens (3 s):** The three pegs swing down, a whistle toots, and a key on a rubber moon slides down to the counter.
- **Unlocks:** a locker key on a rubber moon.
- **Hints:** 1. "You are rich. Spend it all." 2. "Three prizes, exactly one hundred." 3. "Twenty-five, thirty-five and forty."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: arguing about which prize they actually want.

### 9. Lost Property

*Search, at staff lockers (B2). Needs: a locker key on a rubber moon.*

- **They see:** Six staff lockers; the moon key has a moon and the number is worn off. One locker door has a tiny moon sticker inside its vent.
- **They work out:** Find the moon and open that locker.
- **Solution:** Bottom row, middle.
- **What happens (2 s):** The tinny door bangs open, a torch rolls out and the shutter remote swings on its hook. Every screen changes to INSERT TOKEN.
- **Unlocks:** the shutter remote and puzzle 10 (Four Players).
- **Hints:** 1. "The key has a picture instead of a number." 2. "Look through the vents." 3. "Bottom row, middle locker."
- **A game team:** about 3 minutes (give or take 1), 2 people: one looking through the vents with a hand shading their eyes.

### 10. Four Players

*Teamwork, at cabinet: mole patrol (U1). Needs: four brass tokens with shaped holes, the shutter remote and puzzle 9 (Lost Property).*

- **They see:** The remote says READY PLAYERS FIRST. All four machines want a token each, and each token's hole matches one machine's slot. Then every START button must go down within three seconds.
- **They work out:** Match tokens to slots by the shape of the hole, then start all four together.
- **Solution:** Round to Mole Patrol, star to Star Ditch, square to Lights!, triangle to the claw; four STARTs within three seconds (a start stays live that long, so two people can do it).
- **What happens (6 s):** All four screens count down in step and burst into the same winning tune.
- **Unlocks:** the exit door.
- **Hints:** 1. "Four machines, four tokens, one moment." 2. "The hole in each token fits one machine." 3. "Tokens in, then count to three and press every START."
- **A game team:** about 4 minutes (give or take 1.5), 4 people: one at each machine, counting down together.

## The finale (18 seconds)

Every neon tube comes on, the mirror ball drops half a metre and spins, tickets fall from the ceiling box, the high-score board deals itself again with the team's name on top, the shutters rattle up on a dawn street, and the exit door, dressed as the shutter's side door, buzzes and swings out.

## The reset (5 min 20 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 35 s | Tokens out of the four coin boxes and into the changer's hopper; all screens to attract mode | ☐ |
| 0:35 | 25 s | Remote on its hook in the lower middle locker; lock it | ☐ |
| 1:00 | 25 s | Moon key on peg three; push the three pegs up | ☐ |
| 1:25 | 45 s | Wind a fresh strip of a hundred tickets into the tilt table, puck to the start, fans off | ☐ |
| 2:10 | 30 s | Cartridge out of the cabinet and into the comet, zip it up | ☐ |
| 2:40 | 40 s | Comet back in the claw machine, back left, face half hidden; claw home | ☐ |
| 3:20 | 25 s | Both game cabinets to start; back-glass lamps off | ☐ |
| 3:45 | 45 s | Pull the four plugs, mix them, lay the cables back in the tray | ☐ |
| 4:30 | 50 s | Sweep up the fallen tickets, refill the ceiling box, wind the mirror ball up, walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 49 minutes, in in 61 minutes** on the average route; at 30 times speed, 1 min 38 s and 2 min 1 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Cabinets wagon one.** On their own castors: tip, strap, roll. | Cabinet: MOLE PATROL and Cabinet: STAR DITCH | 2.2 x 2.1 x 1.2 | A | 5:00 | 9:30 | 1 |
| 2 | **Cabinets wagon two.** Claw pinned; toys stay inside. | Cabinet: LIGHTS! and Claw machine | 2.2 x 2.2 x 1.2 | B | 5:00 | 10:10 | 2 |
| 3 | **Tilt table wagon.** Ball boxed first, under the table. | Two-player tilt table, Mirror ball and black light and Shop window with shutters and the street outside | 2.2 x 1.9 x 1.2 | A | 12:30 | 17:30 | 3 |
| 4 | **Prize counter wagon.** Prizes are wired on. | Prize counter wall with pegs and price tags and Token machine with five letter buttons | 2.2 x 2.3 x 1.2 | B | 13:10 | 18:10 | 4 |
| 5 | **Jukebox and lockers wagon.** Doors taped. | Wall jukebox with six pads, Staff lockers and Drinks fridge | 2.2 x 2.2 x 1.2 | A | 20:29 | 24:59 | 5 |
| 6 | **Back-glass wagon.** Glass faces inward. | Big lit back-glass with eight lamps, Skirting box: four sockets and a cable tray, High-score board and Posters for games that never were | 2.2 x 1.9 x 1.2 | B | 21:09 | 25:39 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of violet panel with neon tube in its own frames, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 27:59 | 33:29 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 28:39 | 34:09 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the comet carpet roll, black ceiling panels with the ticket box, the shutter-door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 36:29 | 42:29 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Back-glass wagon | B | 14:40 | 17:29 | 24:09 |
| 5 | Jukebox and lockers wagon | B | 24:09 | 26:29 | 32:39 |
| 6 | Prize counter wagon | A | 24:29 | 27:09 | 33:19 |
| 7 | Tilt table wagon | B | 32:39 | 34:59 | 42:09 |
| 8 | Cabinets wagon two | A | 33:19 | 35:39 | 42:19 |
| 9 | Cabinets wagon one | B | 42:09 | 44:28 | 50:38 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| Four fat plugs with shaped tags | in the cable tray | there from the start |
| Four brass tokens with shaped holes | in the token machine's cup | puzzle 2 |
| A plush comet with odd eyes | in the claw machine | puzzle 5 |
| A game cartridge marked LIGHTS! | zipped in the plush comet | puzzle 5 |
| A strip of one hundred prize tickets | in the tilt table's cup | puzzle 7 |
| A locker key on a rubber moon | on prize peg three | puzzle 8 |
| The shutter remote | in the staff locker | puzzle 9 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `cabsOn` | Skirting box: four sockets and a cable tray | dead | live | 6 | puzzle 1 |
| `tokenCup` | Token machine with five letter buttons | locked | paid out | 3 | puzzle 2 |
| `moleSign` | Cabinet: MOLE PATROL | playing | showing 6 | 3 | puzzle 3 |
| `ditchSign` | Cabinet: STAR DITCH | playing | showing 3 | 3 | puzzle 4 |
| `clawDrop` | Claw machine | idle | prize dropped | 8 | puzzle 5 |
| `tiltPower` | Two-player tilt table | locked | floating | 4 | puzzle 6 |
| `ticketCup` | Two-player tilt table | shut | open | 4 | puzzle 7 |
| `prizePegs` | Prize counter wall with pegs and price tags | held | released | 3 | puzzle 8 |
| `lockerDoor` | Staff lockers | shut | open | 2 | puzzle 9 |
| `allStart` | Cabinet: MOLE PATROL | waiting | all winning | 6 | puzzle 10 |

## Sound

- Fridge hum
- Six invented eight-bit loops
- Coin drop
- Claw motor
- Ticket spool
- The winning tune in four parts

## Budget

About 96 thousand triangles and 66 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
