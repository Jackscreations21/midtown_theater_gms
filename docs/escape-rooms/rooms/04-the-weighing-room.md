# Room 04: The Weighing Room

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> In 1926 an expedition found one last sealed room, and in it a pair of scales as tall as a man.
> Weigh your heart against a feather before the lamp oil runs out, and the old door will open for you.

- **Difficulty:** 3 of 5. **Team:** 2 to 6 people, best with 4. **Puzzles:** 9, mostly weight, light and search.
- **How game teams do:** about 83 % get out. A quick team takes 32 minutes, a usual one 44, a slow one 55, with 1.9 hints on average.
- **How it ends:** The scales balance, the painted false door turns out to be real, and the desert evening is on the other side.

## The look

**An ancient antechamber with a 1926 dig camp set up in it.** Carved limestone with chisel marks, plaster lost in patches, faded paint in the cuts, sand drifted into the corners, dig-camp canvas, tin lamps, wooden crates with rope handles.

- **Light:** Two hurricane lamps, one hard shaft of sun from a slot in the right-hand wall with dust in it, everything else in deep warm shade.
- **Sound:** Wind across the slot, trickling sand, a faint low hum that rises with each solve.
- **Small things that make it real:** A camp stool, brushes and trowels, a pith helmet, tea in an enamel mug, a tally of days chalked on a crate.
- **Walls, floor and ceiling:** sixteen wall skins of carved sandstone; the sand-look floor roll, the painted sky ceiling, the slab-look door dressings and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Sandstone | `#c9a878` | walls and floor |
| Lapis | `#1f4d8c` | painted ceiling and collars |
| Terracotta | `#b0593a` | jars, figures |
| Malachite | `#3d7a5c` | borders |
| Gold leaf | `#d8b24a` | the scales, the inlaid eye |

## Where everything stands

![Plan of the room](04-the-weighing-room.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Carved panel with nine press-stones | 1.2 x 1.9 x 0.3 |
| **R2** right wall, middle: the window | Sun slot with a lens | 1 x 1.4 x 0.35, its foot 0.7 up |
| **R3** right wall, far end | Four niches for jars, marked with the winds | 1.2 x 1.8 x 0.45 |
| **L1** left wall, near the hallway | Worn relief that looks blank | 1.2 x 1.8 x 0.2 |
| **L2** left wall, middle: the window | Star window: a pierced stone disc | 1.1 x 1.3 x 0.4, its foot 0.6 up |
| **L3** left wall, far end | The crystal eye in its carved face | 1 x 1.9 x 0.35 |
| **B1** service wall, right of the hatch | Seated guardian with a dish | 1 x 2 x 0.45 |
| **B2** service wall, left of the hatch | Seated guardian with a ring to pull | 1 x 2 x 0.45 |
| **H** the face of the hatch: light dressing only | Painted false door | 2.2 x 2.2 x 0.12 |
| **F** hallway wall, between the doors | Expedition board: map, rubbing, letters | 1.5 x 1.3 x 0.1, its foot 0.7 up |
| **U1** floor unit, near right | Bronze mirror on a turning stand | 0.8 x 1.5 x 0.7 |
| **U2** floor unit, near left | Second bronze mirror on a stand | 0.8 x 1.5 x 0.7 |
| **U3** floor unit, far right | Cedar chest and dig crate | 1.2 x 0.8 x 0.7 |
| **U4** floor unit, far left | The great scales | 1.2 x 1.9 x 0.7 |
| **T** table, the middle of the room | Offering table with eight scarabs and a small balance | 1.6 x 1 x 0.9 |
| **P** floor hatch, between the near units | Floor slab with two rope rings over a shallow shaft | 0.8 x 0.4 x 0.8 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** The Rubbing · **5** The Hollow Scarab
2. **2** What The Light Leaves · **8** Lift Together
3. **3** The Four Winds
4. **4** Bend The Sun
5. **6** Pay The Guardian
6. **7** The Hunter In The Window
7. **9** The Heart And The Feather

### 1. The Rubbing

*Cipher, at carved panel with nine press-stones (R1). Open from the start.*

- **They see:** A line of picture-signs runs over the panel: reed, owl, water, mouth. The expedition's rubbing on the board has a key of signs to letters. Below are nine press-stones, each with a letter.
- **They work out:** Read the four signs with the key and press those letters.
- **Solution:** Reed = L, owl = A, water = M, mouth = P: press L, A, M, P.
- **What happens (3 s):** The four stones sink with a grinding sound, sand runs out of the joints, and the bracket lets go of a lamp-hook that swings out over the blank relief.
- **Unlocks:** puzzle 2 (What The Light Leaves).
- **Hints:** 1. "The expedition had already started reading this wall." 2. "Their rubbing has a key: one letter to each sign." 3. "The signs spell LAMP. Press those four stones."
- **A game team:** about 5 minutes (give or take 2), 2 people: one at the board with the key, one touching each sign.

### 2. What The Light Leaves

*Light, at worn relief that looks blank (L1). Needs: puzzle 1 (The Rubbing) and hurricane lamp with a carrying ring.*

- **They see:** A wall panel worn smooth. A lamp-hook has swung out beside it.
- **They work out:** Hang the lamp on the hook so its light skims the stone: shadows show what the eye cannot.
- **Solution:** Lamp on the hook, lens turned flat along the wall. Four figures appear: the falcon on the NORTH wind, the jackal EAST, the baboon SOUTH, the man WEST.
- **What happens (4 s):** Long shadows run out across the stone and four walking figures stand up from it, each with an arrow of wind.
- **Unlocks:** puzzle 3 (The Four Winds).
- **Hints:** 1. "LAMP was a word, but it was also an instruction." 2. "Light from the side shows what light from the front hides." 3. "Hang the lamp on the new hook and look along the wall."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one moves the lamp slowly, the other gasps and points.

### 3. The Four Winds

*Observation, at four niches for jars, marked with the winds (R3). Needs: puzzle 2 (What The Light Leaves) and four jars with carved heads.*

- **They see:** Four jars with heads (falcon, jackal, baboon, man) and four niches marked N, E, S, W.
- **They work out:** Put each head to the wind the relief gives it.
- **Solution:** Falcon north, jackal east, baboon south, man west.
- **What happens (5 s):** Each jar settles with a stone click; at the fourth a shutter rolls aside and the sunbeam stands out hard and white across the room.
- **Unlocks:** puzzle 4 (Bend The Sun).
- **Hints:** 1. "Four heads, four homes." 2. "The relief shows who walks into which wind." 3. "Falcon N, jackal E, baboon S, man W."
- **A game team:** about 4 minutes (give or take 1.5), 3 people: passing jars hand to hand, turning them to face out.

### 4. Bend The Sun

*Alignment, at the crystal eye in its carved face (L3). Needs: puzzle 3 (The Four Winds).*

- **They see:** A sunbeam crosses to nowhere. Two bronze mirrors stand on turning stands and a crystal eye stares out of the far wall.
- **They work out:** Turn the first mirror to throw the beam to the second, and the second to throw it into the eye.
- **Solution:** First mirror to the third notch, second to the fifth: the beam lands in the eye for three seconds.
- **What happens (4 s):** The crystal catches and blazes blue; a line of inlay lights from the eye down to the floor and along to the chest.
- **What happens (4 s):** The cedar chest's lid grinds back on a stone counterweight.
- **Unlocks:** six weight stones with number marks and puzzle 6 (Pay The Guardian).
- **Hints:** 1. "Light travels in straight lines until something bends it." 2. "Do the mirror nearest the sun first." 3. "Third notch, then fifth notch."
- **A game team:** about 6 minutes (give or take 2.5), 3 people: one at each mirror, one by the eye shouting left and right.

### 5. The Hollow Scarab

*Weight, at offering table with eight scarabs and a small balance (T). Needs: eight stone scarabs.*

- **They see:** Eight scarabs that look and feel alike, a small balance and a line on the board: "Seven are stone. One is a lie, and lighter. The guardian wants the lie."
- **They work out:** Use the balance to find the light one: three against three, then one against one.
- **Solution:** The lighter scarab (it wears a different mark each game) goes in the guardian's dish.
- **What happens (4 s):** The dish sinks under the scarab, the guardian's eyes light, and a rope drops from his hand to hang by the floor slab's first ring.
- **Unlocks:** puzzle 8 (Lift Together).
- **Hints:** 1. "Do not trust your hands. Trust the balance." 2. "Weigh three against three. If they match, it is one of the other two." 3. "Three against three, then one against one from the lighter side."
- **A game team:** about 6 minutes (give or take 2), 2 people: two at the balance, arguing about which three.

### 6. Pay The Guardian

*Weight, at star window: a pierced stone disc (L2). Needs: six weight stones with number marks and puzzle 4 (Bend The Sun).*

- **They see:** Six stones marked with strokes (one each) and arches (ten each): 3, 5, 8, 11, 14, 20. Under the star window is a tray and the carved number 30.
- **They work out:** Read the old numbers and put stones worth exactly thirty in the tray. It must be three stones: there are three hollows.
- **Solution:** 5 + 11 + 14 = 30.
- **What happens (4 s):** The tray sinks, stone grinds behind the wall, and the pierced star disc comes loose and rocks.
- **Unlocks:** puzzle 7 (The Hunter In The Window).
- **Hints:** 1. "A stroke is one; an arch is ten." 2. "Three hollows, and they must add to thirty." 3. "Five, eleven and fourteen."
- **A game team:** about 5 minutes (give or take 2), 2 people: one adds aloud, one swaps stones.

### 7. The Hunter In The Window

*Alignment, at star window: a pierced stone disc (L2). Needs: puzzle 6 (Pay The Guardian).*

- **They see:** The star disc throws dots of light on the ceiling, where one group of stars is painted and joined by a line: a hunter with a belt of three.
- **They work out:** Turn the disc until its dots fall on the painted stars.
- **Solution:** The disc's chipped edge at the top: the belt's three dots land on the three painted stars.
- **What happens (4 s):** The dots settle and glow, and the middle of the disc swings in like a little door with a bronze feather behind it.
- **Unlocks:** a bronze feather.
- **Hints:** 1. "Look up." 2. "Three stars in a row, painted and shining." 3. "Turn the disc until its chipped edge is at the top."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: everyone looking up, one turning.

### 8. Lift Together

*Teamwork, at floor slab with two rope rings over a shallow shaft (P). Needs: puzzle 5 (The Hollow Scarab).*

- **They see:** A floor slab with two rope rings; the ropes run up to two wooden handles on opposite sides, one by each guardian. One person can only tilt it.
- **They work out:** Pull both ropes at once and hold.
- **Solution:** Two people pull together for four seconds.
- **What happens (5 s):** The slab rises level out of the floor with sand pouring off its edges; a stone heart lies in a gold hollow under a small light.
- **Unlocks:** a stone heart with a plug in it and the small dark stone from inside the heart.
- **Hints:** 1. "One rope tilts it. There are two ropes." 2. "Pull at the same moment." 3. "One person on each rope, count three, pull and hold."
- **A game team:** about 3 minutes (give or take 1), 3 people: two on the ropes, one kneeling with the lamp.

### 9. The Heart And The Feather

*Weight, at the great scales (U4). Needs: a bronze feather, a stone heart with a plug in it and the small dark stone from inside the heart.*

- **They see:** The great scales: one pan carved with a feather, one with a heart. The heart is far too heavy. There is a small plug in it.
- **They work out:** A light heart passes. Take the dark stone out of the heart, then weigh it.
- **Solution:** Plug out, heart in the left pan, feather in the right: the beam comes level.
- **What happens (7 s):** The beam swings, slower and slower, and comes to rest dead level.
- **What happens (5 s):** Gold light runs round the painted door.
- **Unlocks:** the exit door.
- **Hints:** 1. "Everyone's heart is heavy at first. Why is this one?" 2. "Look for a plug in the back of the heart." 3. "Take the dark stone out and weigh it again."
- **A game team:** about 4 minutes (give or take 1.5), 4 people: all of them round the scales, nobody breathing.

## The finale (20 seconds)

The hum rises to a chord, sand falls in a bright curtain either side of the painted door, the ceiling stars come out one by one, a low stone rumble crosses the room to the front wall, and the exit door, dressed as a stone slab, rolls its bolt and swings to an evening-gold light.

## The reset (6 min, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 35 s | Heart and feather off the scales, dark stone back in the heart, brake the beam tipped | ☐ |
| 0:35 | 30 s | Heart into the shaft, lower the slab by its winch, brush the sand back over | ☐ |
| 1:05 | 30 s | Feather behind the star door, close it, spin the disc off its mark, latch it | ☐ |
| 1:35 | 40 s | Six stones out of the tray and into the chest, count them, let the lid down | ☐ |
| 2:15 | 25 s | Turn both mirrors to notch one; the eye goes dull | ☐ |
| 2:40 | 30 s | Raise the guardian's dish, coil the rope back into his hand | ☐ |
| 3:10 | 45 s | Eight scarabs on the table in two rows; the desk picks a new light one and shows its mark | ☐ |
| 3:55 | 45 s | Jars back on the crate, mixed; the sun shutter rolls shut | ☐ |
| 4:40 | 35 s | Lamp off the hook and on to the crate, swing the hook in, press the four stones out flush | ☐ |
| 5:15 | 45 s | Sweep the sand line, check both hurricane lamps, walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 51 minutes, in in 65 minutes** on the average route; at 30 times speed, 1 min 43 s and 2 min 9 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Mirrors and niches wagon.** Mirrors turned inwards. | Bronze mirror on a turning stand, Second bronze mirror on a stand and Four niches for jars, marked with the winds | 2.2 x 2 x 1.2 | A | 5:00 | 10:00 | 1 |
| 2 | **Altar wagon.** The slab's winch frame lifts out as one tray and rides under the table. | Offering table with eight scarabs and a small balance, Floor slab with two rope rings over a shallow shaft and Expedition board: map, rubbing, letters | 2.2 x 1.5 x 1.2 | B | 5:00 | 10:40 | 2 |
| 3 | **Scales wagon.** Beam unhooked and strapped along the deck; pans in a crate. | The great scales and Star window: a pierced stone disc | 2.2 x 2.1 x 1.2 | A | 13:00 | 19:00 | 3 |
| 4 | **Chest and door wagon.** The false door comes off the hatch in two halves: always first off. | Cedar chest and dig crate and Painted false door | 2.2 x 2.4 x 1.2 | B | 13:40 | 19:40 | 4 |
| 5 | **Guardian wagon.** Carved foam on steel, 45 kg each; two people. | Seated guardian with a dish, Seated guardian with a ring to pull and Sun slot with a lens | 2.2 x 2.2 x 1.2 | A | 21:59 | 27:29 | 5 |
| 6 | **Relief wagon.** Panels ride face to face with a blanket between. | Carved panel with nine press-stones, Worn relief that looks blank and The crystal eye in its carved face | 2.2 x 2.1 x 1.2 | B | 22:39 | 28:09 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of carved sandstone, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 30:29 | 35:59 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 31:09 | 36:39 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the sand-look floor roll, the painted sky ceiling, the slab-look door dressings and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 38:59 | 44:59 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Relief wagon | B | 14:40 | 17:29 | 25:39 |
| 5 | Guardian wagon | A | 24:29 | 26:49 | 34:29 |
| 6 | Chest and door wagon | B | 25:39 | 27:59 | 34:39 |
| 7 | Scales wagon | A | 34:29 | 36:49 | 45:29 |
| 8 | Altar wagon | B | 34:39 | 37:29 | 45:09 |
| 9 | Mirrors and niches wagon | B | 45:09 | 47:28 | 54:38 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| Hurricane lamp with a carrying ring | on the crate | there from the start |
| Four jars with carved heads | on the dig crate | there from the start |
| Eight stone scarabs | on the offering table | there from the start |
| Six weight stones with number marks | in the cedar chest | puzzle 4 |
| A stone heart with a plug in it | in the shaft | puzzle 8 |
| A bronze feather | behind the star window | puzzle 7 |
| The small dark stone from inside the heart | inside the heart | puzzle 8 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `lampBracket` | Carved panel with nine press-stones | locked | free | 3 | puzzle 1 |
| `reliefShadow` | Worn relief that looks blank | blank | figures showing | 4 | puzzle 2 |
| `sunShutter` | Sun slot with a lens | shut | open | 5 | puzzle 3 |
| `eyeLit` | The crystal eye in its carved face | dull | burning blue | 4 | puzzle 4 |
| `chestLid` | Cedar chest and dig crate | shut | open | 4 | puzzle 4 |
| `guardDish` | Seated guardian with a dish | raised | sunk | 4 | puzzle 5 |
| `starDisc` | Star window: a pierced stone disc | stuck | turning | 4 | puzzle 6 |
| `starDoor` | Star window: a pierced stone disc | shut | open | 4 | puzzle 7 |
| `slabUp` | Floor slab with two rope rings over a shallow shaft | down | raised | 5 | puzzle 8 |
| `beamLevel` | The great scales | tipped | level | 7 | puzzle 9 |
| `falseDoorLit` | Painted false door | dark | glowing round its edges | 5 | puzzle 9 |

## Sound

- Wind over the slot
- Running sand
- Stone grind, four lengths
- The hum, five steps
- Final chord and rumble

## Budget

About 108 thousand triangles and 56 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
