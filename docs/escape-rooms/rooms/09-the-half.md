# Room 09: The Half

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> "This is your half-hour call." The crew coach has broken down on the motorway, and you are the only people in the building.
> Rig it, patch it, set it and call it, before the audience comes in.

- **Difficulty:** 3 of 5. **Team:** 2 to 6 people, best with 4. **Puzzles:** 9, mostly mechanism, weight and performance. One of the theatre rooms.
- **How game teams do:** about 81 % get out. A quick team takes 33 minutes, a usual one 46, a slow one 56, with 1.9 hints on average.
- **How it ends:** The team call the cues themselves, the curtain goes up, and the exit is the walk out on to the stage.

## The look

**Now, the working prompt side of an old theatre.** Painted brick with generations of show names scratched in it, black serge with dusty hems, hemp and wire rope, galvanised steel, worn plywood with tape on it, iron weights.

- **Light:** Blue running lights and a single caged worklight; lanterns come on one by one as they are patched; the last cue is full stage light through the masking.
- **Sound:** An empty auditorium: a big soft quiet, a distant door. Then, call by call, an audience arriving.
- **Small things that make it real:** A mug marked DO NOT MOVE, tape on every handle, a first-aid box, a broom with someone's name on it, call sheets, glow tape on the edges.
- **Walls, floor and ceiling:** sixteen wall skins of black masking and painted brick; the black floor cloth, the grid-look ceiling, the pass-door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Stage black | `#141416` | drapes, floor, steelwork |
| Brick red | `#7d4336` | the back wall, painted over many times |
| Hemp | `#b89a68` | ropes |
| Cue blue | `#2f6fd8` | running lights |
| Gaffer white | `#e9e7de` | tape marks, labels, chalk |

## Where everything stands

![Plan of the room](09-the-half.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Locking rail: two hand lines and a cradle | 1.2 x 2.1 x 0.45 |
| **R2** right wall, middle: the window | Patch bay: six leads, eight sockets | 1.2 x 1.8 x 0.4 |
| **R3** right wall, far end | Weight rack with six odd bricks | 1.2 x 1.2 x 0.45 |
| **L1** left wall, near the hallway | Prompt desk with the book | 1.1 x 1.6 x 0.45 |
| **L2** left wall, middle: the window | The gap in the masking: the stage beyond | 1.2 x 2 x 0.4 |
| **L3** left wall, far end | Prop shelves | 1.2 x 2 x 0.4 |
| **B1** service wall, right of the hatch | Quick-change rail and mirror | 1.1 x 2 x 0.4 |
| **B2** service wall, left of the hatch | Edge of a rolled painted cloth on its bar | 1.2 x 2.1 x 0.3 |
| **H** the face of the hatch: light dressing only | Brick wall with old show names | 2.2 x 2.2 x 0.08 |
| **F** hallway wall, between the doors | Cue-light board: four red, four green | 1.4 x 1.5 x 0.2, its foot 0.5 up |
| **U1** floor unit, near right | Wind machine: a slatted drum with a crank | 1.1 x 1.2 x 0.8 |
| **U2** floor unit, near left | Rain box on trunnions | 1.2 x 1.2 x 0.7 |
| **U4** floor unit, far left | Lighting stand with one moving lantern | 0.8 x 2 x 0.8 |
| **T** table, the middle of the room | Props table with taped outlines | 1.8 x 0.9 x 0.9 |
| **C2** ceiling drop, over the far end | Thunder sheet | 0.9 x 1.6 x 0.2 |
| **P** floor hatch, between the near units | Trapdoor with two winch handles | 0.8 x 0.4 x 0.8 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** Everything In Its Place · **4** Balance The Bar
2. **2** Seen From Below
3. **3** Thirty-seven
4. **5** To The Third Tape
5. **6** Make A Storm
6. **7** Pick Up Your Cue · **8** Both Winches
7. **9** Call The Show

### 1. Everything In Its Place

*Search, at props table with taped outlines (T). Needs: six hand props: teapot, telephone, fan, book, lantern, umbrella.*

- **They see:** A long table marked out in white tape: six outlines, each with a scene number, all empty.
- **They work out:** Find the six props about the room and set each on its own outline.
- **Solution:** Teapot, telephone, fan, book, lantern and umbrella on their own shapes. (The umbrella is hanging on the quick-change rail.)
- **What happens (3 s):** A strip of blue light runs round each outline as it is filled; at the sixth the drawer under the table rolls out with the rig plan.
- **Unlocks:** the rig plan, seen from below.
- **Hints:** 1. "A props table tells you what is missing." 2. "Match shapes. One of them hangs up." 3. "The umbrella is on the quick-change rail; the fan is behind the mirror."
- **A game team:** about 6 minutes (give or take 2), 3 people: spreading out to search, calling "got the teapot".

### 2. Seen From Below

*Observation, at patch bay: six leads, eight sockets (R2). Needs: the rig plan, seen from below.*

- **They see:** The plan shows six lanterns and their socket numbers, but it is drawn looking UP. The patch bay's leads are laid out looking DOWN.
- **They work out:** Swap left for right, then plug each lead into its number.
- **Solution:** Left to right on the bay: 6, 2, 5, 1, 8, 3 (the plan reads 3, 8, 1, 5, 2, 6).
- **What happens (6 s):** Each lead lands with a thunk and a lantern over the stage warms from orange to white, until the stage is a row of pools.
- **Unlocks:** puzzle 3 (Thirty-seven).
- **Hints:** 1. "Read the small print on the plan: which way are you looking?" 2. "Left on the plan is right on the bay." 3. "Six, two, five, one, eight, three."
- **A game team:** about 6 minutes (give or take 2.5), 2 people: turning the plan over and over, holding it above their heads.

### 3. Thirty-seven

*Cipher, at lighting stand with one moving lantern (U4). Needs: puzzle 2 (Seen From Below).*

- **They see:** The moving lantern's tail has six tiny switches marked 1, 2, 4, 8, 16, 32 and a label: ADDRESS 37. A card on the stand explains: SWITCH ON THE ONES THAT ADD UP.
- **They work out:** Pick the switches that add to 37.
- **Solution:** 32 + 4 + 1.
- **What happens (6 s):** The lantern wakes, sweeps the room once like someone looking for their glasses, and throws a sharp circle on the brick: TRIM: THIRD TAPE.
- **Unlocks:** puzzle 5 (To The Third Tape).
- **Hints:** 1. "It does not know its own number yet." 2. "Only one set of switches adds to 37." 3. "Thirty-two, four and one."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one on tiptoe at the switches, one adding.

### 4. Balance The Bar

*Weight, at weight rack with six odd bricks (R3). Needs: six iron bricks: 5, 8, 10, 13, 15, 20.*

- **They see:** A tag on the rail: CLOTH 36 KG. TWO LANTERNS 9 KG EACH. CRADLE 18 KG. The cradle has space for three bricks. Six bricks: 5, 8, 10, 13, 15, 20.
- **They work out:** The cradle and its bricks must weigh the same as what hangs on the bar.
- **Solution:** 36 + 9 + 9 = 54; less the cradle, 36 to find in three bricks: 8 + 13 + 15.
- **What happens (4 s):** The cradle settles, the rope stops shivering, and the lock's safety ring drops off the handle.
- **Unlocks:** puzzle 5 (To The Third Tape).
- **Hints:** 1. "What goes up must be matched by what comes down." 2. "Add up the bar. Take away the cradle." 3. "Thirty-six in three bricks: eight, thirteen, fifteen."
- **A game team:** about 6 minutes (give or take 2), 3 people: one doing sums on the wall with chalk, two passing bricks.

### 5. To The Third Tape

*Mechanism, at locking rail: two hand lines and a cradle (R1). Needs: puzzle 4 (Balance The Bar) and puzzle 3 (Thirty-seven).*

- **They see:** The rope lock is free. The hand line has three bands of tape. The lantern has said which one.
- **They work out:** Open the lock, haul until the third tape meets the pointer, and lock off.
- **Solution:** Third tape at the pointer, lock closed.
- **What happens (8 s):** The cloth goes up past the gap in the masking and its painted storm unrolls: four clouds, each with a picture of a machine in it: rain, wind, thunder, wind.
- **Unlocks:** puzzle 6 (Make A Storm).
- **Hints:** 1. "The bar is balanced, so it will fly." 2. "Which tape did the lantern point to?" 3. "Haul to the third tape, then close the lock."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one hauling hand over hand, one watching the pointer and calling "and stop".

### 6. Make A Storm

*Performance, at rain box on trunnions (U2). Needs: puzzle 5 (To The Third Tape).*

- **They see:** A rain box to rock, a wind machine to crank, a thunder sheet to shake. The cloth shows the order.
- **They work out:** Play the storm in the order of the clouds, each for about five seconds.
- **Solution:** Rain, wind, thunder, wind.
- **What happens (8 s):** Their own storm is picked up by the house speakers and grows huge, lightning flickers over the stage, and the rain box's side pocket drops open with five loose pages.
- **Unlocks:** five loose pages of the prompt book and puzzle 8 (Both Winches).
- **Hints:** 1. "Three machines, four clouds." 2. "The painted cloth is a running order." 3. "Rain, wind, thunder, and wind again."
- **A game team:** about 4 minutes (give or take 1.5), 3 people: cranking, rocking and shaking for all they are worth.

### 7. Pick Up Your Cue

*Logic, at prompt desk with the book (L1). Needs: five loose pages of the prompt book.*

- **They see:** Five loose pages with no numbers. Each ends with a catchword, the first word of the page that follows. Page one is headed BEGINNERS.
- **They work out:** Follow the catchwords and put the pages in the book.
- **Solution:** Beginners, then Tabs, then Lights, then Sound, then Fly.
- **What happens (3 s):** The book lies flat under a blue lamp, and the cue-light board across the room blinks all its reds: ready when you are.
- **Unlocks:** puzzle 9 (Call The Show).
- **Hints:** 1. "The last word on each page is there for a reason." 2. "It is the first word of the next page." 3. "Beginners, tabs, lights, sound, fly."
- **A game team:** about 5 minutes (give or take 2), 2 people: pages spread on the floor, matching words.

### 8. Both Winches

*Teamwork, at trapdoor with two winch handles (P). Needs: puzzle 6 (Make A Storm).*

- **They see:** A trapdoor with a winch handle at each side. If one runs ahead of the other it jams and has to be let back.
- **They work out:** Wind together, at the same speed.
- **Solution:** Eight turns each, in step.
- **What happens (7 s):** The trap rises level through a breath of low mist carrying the ghost light's cage and bulb.
- **Unlocks:** the ghost light's bulb and cage.
- **Hints:** 1. "Two handles, one platform." 2. "If it jams, let it down and start together." 3. "Eight turns each, counting aloud."
- **A game team:** about 3 minutes (give or take 1), 3 people: two kneeling and winding in step, one counting.

### 9. Call The Show

*Sequence, at cue-light board: four red, four green (F). Needs: puzzle 7 (Pick Up Your Cue) and the ghost light's bulb and cage.*

- **They see:** Four cue lights: TABS, LIGHTS, SOUND, FLY, each with STAND BY and GO. The ghost light's bulb goes in the empty holder: no show is called without it.
- **They work out:** Fit the bulb. Stand everyone by, then give each GO in the order of the book.
- **Solution:** All four STAND BY, then GO on TABS, LIGHTS, SOUND, FLY.
- **What happens (6 s):** Red, red, red, red. Then green, and green, and green, and green, and each one makes something happen on the stage.
- **Unlocks:** the exit door.
- **Hints:** 1. "A show needs its book and its ghost light." 2. "Everybody stands by before anybody goes." 3. "Stand by all four; then tabs, lights, sound, fly."
- **A game team:** about 4 minutes (give or take 1.5), 4 people: one calls with a hand raised, the others on the buttons.

## The finale (24 seconds)

"Tabs, go": the curtain lifts through the gap in the masking. "Lights, go": the stage floods gold. "Sound, go": an overture begins. "Fly, go": the storm cloth sails out to a painted sunrise. An audience goes quiet, then claps, and the exit door, dressed as the pass door to the stage, opens on its own light.

## The reset (6 min 20 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 25 s | All cue lights off; bulb out of the holder | ☐ |
| 0:25 | 40 s | Bulb and cage on the trap, wind both winches down together until the lid is flush | ☐ |
| 1:05 | 30 s | Five pages out of the book, shuffled, into the rain box's pocket; pocket shut, storm sound off | ☐ |
| 1:35 | 45 s | Fly the cloth in to its first tape and lock the line off; ring back on the handle | ☐ |
| 2:20 | 45 s | Three bricks out of the cradle and back on the rack in order | ☐ |
| 3:05 | 25 s | Six address switches off, lantern to sleep | ☐ |
| 3:30 | 45 s | Six leads out and hung on their hooks | ☐ |
| 4:15 | 25 s | Plan into the drawer, close it | ☐ |
| 4:40 | 60 s | Six props to their six hiding places, from the photograph on the card | ☐ |
| 5:40 | 40 s | Sweep, coil the hand line, walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 50 minutes, in in 63 minutes** on the average route; at 30 times speed, 1 min 41 s and 2 min 7 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Effects wagon.** Thunder sheet slides in flat along the side. | Wind machine: a slatted drum with a crank, Rain box on trunnions and Thunder sheet | 2.2 x 1.8 x 1.2 | A | 5:00 | 10:00 | 1 |
| 2 | **Props wagon.** Shelves strapped, the table squared up against them. | Prop shelves and Props table with taped outlines | 2.2 x 2.2 x 1.2 | B | 5:00 | 10:40 | 2 |
| 3 | **Lantern wagon.** Lamp cold before it is cased. | Lighting stand with one moving lantern, Trapdoor with two winch handles, Quick-change rail and mirror and Brick wall with old show names | 2.2 x 2.4 x 1.2 | A | 13:00 | 18:00 | 3 |
| 4 | **Rail wagon.** Bricks off first and counted; the line comes off its head block. | Locking rail: two hand lines and a cradle and Weight rack with six odd bricks | 2.2 x 2.3 x 1.2 | B | 13:40 | 20:40 | 4 |
| 5 | **Patch and prompt wagon.** One multicore lead, labelled. | Patch bay: six leads, eight sockets, Prompt desk with the book and Cue-light board: four red, four green | 2.2 x 2 x 1.2 | A | 20:59 | 26:29 | 5 |
| 6 | **Stage view wagon.** Cloth rolled in on its bar before the bar is unclipped. | The gap in the masking: the stage beyond and Edge of a rolled painted cloth on its bar | 2.2 x 2.3 x 1.2 | B | 23:39 | 30:09 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of black masking and painted brick, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 29:29 | 34:59 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 33:09 | 38:39 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the black floor cloth, the grid-look ceiling, the pass-door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 37:59 | 43:59 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Stage view wagon | B | 14:40 | 17:29 | 26:39 |
| 5 | Patch and prompt wagon | A | 24:29 | 26:49 | 34:29 |
| 6 | Rail wagon | B | 26:39 | 28:59 | 38:39 |
| 7 | Lantern wagon | A | 34:29 | 36:49 | 43:59 |
| 8 | Props wagon | B | 38:39 | 40:59 | 47:39 |
| 9 | Effects wagon | A | 43:59 | 46:18 | 53:28 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| Six hand props: teapot, telephone, fan, book, lantern, umbrella | about the room | there from the start |
| The rig plan, seen from below | in the props table drawer | puzzle 1 |
| Six iron bricks: 5, 8, 10, 13, 15, 20 | on the weight rack | there from the start |
| Five loose pages of the prompt book | in the rain box's side pocket | puzzle 6 |
| The ghost light's bulb and cage | under the trap | puzzle 8 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `propsDrawer` | Props table with taped outlines | shut | open | 3 | puzzle 1 |
| `lanternsOn` | Patch bay: six leads, eight sockets | dark | six lamps glowing | 6 | puzzle 2 |
| `mover` | Lighting stand with one moving lantern | asleep | lit, pointing | 6 | puzzle 3 |
| `railLock` | Locking rail: two hand lines and a cradle | locked out | in balance | 4 | puzzle 4 |
| `clothOut` | Edge of a rolled painted cloth on its bar | rolled in | flown to trim | 8 | puzzle 5 |
| `stormOn` | Rain box on trunnions | quiet | storm | 8 | puzzle 6 |
| `bookLamp` | Prompt desk with the book | dark | lit | 3 | puzzle 7 |
| `trapUp` | Trapdoor with two winch handles | down | up | 7 | puzzle 8 |
| `cues` | Cue-light board: four red, four green | dark | all green | 6 | puzzle 9 |

## Sound

- Empty house
- Audience arriving, in four steps
- Rain, wind and thunder made live and amplified
- Rope and lock
- Overture
- Applause

## Budget

About 108 thousand triangles and 62 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
