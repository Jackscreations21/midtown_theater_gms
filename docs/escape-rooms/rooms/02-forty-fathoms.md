# Room 02: Forty Fathoms

*Written from `assets/escape-rooms/rooms.json` by `node tools/escape-rooms-check.mjs --docs`: change the data, not this page.*

**Read out at the briefing:**

> The research submarine Halcyon is sitting on the sea bed at two hundred and forty feet with a dead board and stale air.
> There is one hour of air left. Bring her systems back and take her up.

- **Difficulty:** 4 of 5. **Team:** 3 to 6 people, best with 5. **Puzzles:** 9, mostly mechanism, teamwork and logic.
- **How game teams do:** about 55 % get out. A quick team takes 39 minutes, a usual one 51, a slow one 58, with 1.9 hints on average.
- **How it ends:** The Halcyon breaks the surface into morning light, and the hatch wheel spins open.

## The look

**1962, the control room of a small research submarine.** Welded plate with visible beads and rivets, lagged pipes in painted canvas, ribbed rubber deck, enamel tags, perspex over charts, condensation on cold pipes.

- **Light:** Starts almost dark on two battle lanterns; then red working light; then full white when the power is right. Water-light ripples through the porthole.
- **Sound:** Hull creaks, a slow drip, a labouring fan, the ping of the sonar once it is up.
- **Small things that make it real:** Mugs on hooks, a crossword half finished, oilskins, a brass clock, tide tables, a worn step at the ladder.
- **Walls, floor and ceiling:** sixteen wall skins of riveted plate with pipe lagging; the rubber deck, ceiling cable trays, the hatch-wheel door dressing and two crates of props.

| Colour | Hex | Where |
|---|---|---|
| Sea grey-green | `#7f9384` | painted steel, chipped at every edge down to red lead |
| Signal red | `#a8322a` | handwheels, emergency levers |
| Brass | `#b5903f` | gauges, valve tags, the periscope's eyepiece |
| Instrument cream | `#ece4c6` | dials and labels |
| Deep blue | `#0e2a3a` | the water outside, the night lighting |

## Where everything stands

![Plan of the room](02-forty-fathoms.svg)

| Station | What | Wide x high x deep (m) |
|---|---|---|
| **R1** right wall, near the hallway | Valve manifold: six red handwheels and their pipes | 1.2 x 2 x 0.45 |
| **R2** right wall, middle: the window | Porthole on the sea bed | 1 x 1.2 x 0.35, its foot 0.8 up |
| **R3** right wall, far end | Gauge board with the pressure regulator | 1.2 x 1.9 x 0.35 |
| **L1** left wall, near the hallway | Breaker board with six big switches | 1.2 x 1.8 x 0.3 |
| **L2** left wall, middle: the window | Sonar set with a round green screen | 1 x 1.7 x 0.45 |
| **L3** left wall, far end | Air bank: four bottles and a transfer line | 1.2 x 1.9 x 0.45 |
| **B1** service wall, right of the hatch | Escape locker with a four-letter lock | 1 x 2 x 0.45 |
| **B2** service wall, left of the hatch | Chart cabinet and signal books | 1.1 x 1.9 x 0.4 |
| **H** the face of the hatch: light dressing only | Pipework over the bulkhead | 2.2 x 2.2 x 0.15 |
| **F** hallway wall, between the doors | Blow panel: four levers and the depth gauge | 1.6 x 1.8 x 0.3, its foot 0.2 up |
| **U1** floor unit, near right | Helmsman's seat and wheel | 1 x 1.4 x 0.8 |
| **U2** floor unit, near left | Planesman's seat and wheel | 1 x 1.4 x 0.8 |
| **T** table, the middle of the room | Chart table with a brass plotting arm | 1.6 x 1.05 x 0.9 |
| **C2** ceiling drop, over the far end | Periscope in its well | 0.6 x 1.6 x 0.6 |
| **P** floor hatch, between the near units | Bilge hatch with a hand pump | 0.8 x 0.4 x 0.8 |

## The puzzle chain

Puzzles on one line can be worked at the same time.

1. **1** Ninety Amps
2. **2** Three Leaks · **3** The One That Answers
3. **4** Plotting Arm
4. **5** Enough To Lift Her
5. **6** Two Hands On Her
6. **7** Flags On The Breakwater
7. **8** Pump And Hold
8. **9** Take Her Up

### 1. Ninety Amps

*Logic, at breaker board with six big switches (L1). Needs: do not close tag on the heaters switch.*

- **They see:** Six switches with their loads on enamel tags: LIGHTS 15, SONAR 25, PUMPS 40, GALLEY 30, RADIO 10, HEATERS 45 (tagged DO NOT CLOSE: burnt out). A plate says BATTERY GIVES 90 AMPS. NO MORE, NO LESS.
- **They work out:** Find the switches that add to exactly ninety without the heaters.
- **Solution:** LIGHTS 15 + SONAR 25 + PUMPS 40 + RADIO 10 = 90. Close those four.
- **What happens (6 s):** Each breaker thumps home, needles climb across the gauge board one after another, the red light warms up and the fan picks up speed.
- **Unlocks:** puzzle 2 (Three Leaks) and puzzle 3 (The One That Answers).
- **Hints:** 1. "The battery plate is fussy about its number." 2. "The heaters are tagged out, so ignore them." 3. "Leave the galley off: lights, sonar, pumps and radio make ninety."
- **A game team:** about 6 minutes (give or take 2), 2 people: one calls numbers, one throws switches; the board trips with a bang when the sum is wrong.

### 2. Three Leaks

*Mechanism, at valve manifold: six red handwheels and their pipes (R1). Needs: puzzle 1 (Ninety Amps).*

- **They see:** Three jets of mist hiss from joints high on the bulkhead, each at a pipe with a different shape of tag: round, square, triangle. The pipes weave across the wall to six handwheels.
- **They work out:** Follow each leaking pipe by eye and hand to its wheel; shut those and leave the rest open.
- **Solution:** Round leads to wheel 2, square to wheel 5, triangle to wheel 6. Shut 2, 5 and 6; leave 1, 3 and 4 open.
- **What happens (5 s):** The jets cough and die one by one, the drip slows, and the gauge marked HULL falls out of its red band.
- **Unlocks:** puzzle 5 (Enough To Lift Her).
- **Hints:** 1. "You can hear and see where it is leaking. Where does that pipe go?" 2. "Put a hand on the pipe and walk it back to the wheels." 3. "Shut wheels 2, 5 and 6 only."
- **A game team:** about 7 minutes (give or take 2.5), 3 people: one points at a joint, one traces the pipe overhead, one turns wheels.

### 3. The One That Answers

*Sound, at sonar set with a round green screen (L2). Needs: puzzle 1 (Ninety Amps).*

- **They see:** The sonar sweep shows three contacts, each with a bearing beside it: 048, 135 and 290. Each answers the ping with its own number of echoes and blinks as it does. A plate says RESCUE BUOY ANSWERS THREE TIMES.
- **They work out:** Watch and listen until you know which contact answers three times.
- **Solution:** The contact at 135 answers three times. Turn the bearing ring to 135 and press MARK.
- **What happens (3 s):** A bright line burns across the screen to the contact and the bearing drops into brass number wheels over the chart table: 135.
- **Unlocks:** puzzle 4 (Plotting Arm).
- **Hints:** 1. "One of the three is the rescue buoy." 2. "Count the echoes of each contact." 3. "It is the one at bearing 135."
- **A game team:** about 5 minutes (give or take 2), 2 people: ears to the set, one hand up for quiet, counting blinks.

### 4. Plotting Arm

*Alignment, at chart table with a brass plotting arm (T). Needs: puzzle 3 (The One That Answers).*

- **They see:** A chart under perspex with our position marked by a brass pivot. An arm turns on it, engraved in miles. A note: BUOY LIES FOUR MILES OFF.
- **They work out:** Swing the arm to the bearing, read the depth printed under the four-mile mark.
- **Solution:** At 135 degrees and four miles the chart says 240 FT, the depth we must rise through. Press the arm down there.
- **What happens (2.5 s):** The spot under the arm lights from below, the figure 240 glows through the chart, and the regulator's locking pin drops out with a clink.
- **Unlocks:** puzzle 5 (Enough To Lift Her).
- **Hints:** 1. "You have a direction. The table wants a direction and a distance." 2. "Set the arm on 135 and look at the four-mile mark." 3. "The figure under it is 240 feet. Press the arm down."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: both lean over the chart, one swings the arm.

### 5. Enough To Lift Her

*Mechanism, at gauge board with the pressure regulator (R3). Needs: puzzle 4 (Plotting Arm) and puzzle 2 (Three Leaks).*

- **They see:** A big regulator wheel and a plate: DEPTH IN FEET / PRESSURE TO BLOW. 80/40, 160/80, 240/120, 320/160.
- **They work out:** Look the depth up on the plate and wind the regulator to it.
- **Solution:** 240 feet needs 120. Wind the needle to 120 and hold it there three seconds.
- **What happens (4 s):** The needle quivers and settles, a relief valve sighs, and two lamps come on over the helm seats: STEER.
- **Unlocks:** puzzle 6 (Two Hands On Her).
- **Hints:** 1. "How deep are we? The chart knows." 2. "The plate turns depth into pressure." 3. "Wind it to 120 and hold still."
- **A game team:** about 3 minutes (give or take 1), 2 people: one winds the wheel slowly, one calls the needle.

### 6. Two Hands On Her

*Teamwork, at helmsman's seat and wheel (U1). Needs: puzzle 5 (Enough To Lift Her).*

- **They see:** Two seats with two wheels: HEADING at one, PLANES at the other. The dials over each seat face the other seat, so neither can read his own.
- **They work out:** Each reads the other's dial aloud: heading 135, planes RISE 10. Hold both together for ten seconds.
- **Solution:** Heading 135 and planes at rise 10, both held for ten seconds.
- **What happens (6 s):** The deck tilts by sound and light, water rushes past the porthole, and the periscope climbs out of its well with a hydraulic hiss and unfolds its handles.
- **Unlocks:** puzzle 7 (Flags On The Breakwater).
- **Hints:** 1. "There are two seats for a reason." 2. "You can see your friend's dial and your friend can see yours. Talk." 3. "One steers 135, the other holds rise 10, together for ten seconds."
- **A game team:** about 5 minutes (give or take 2), 3 people: two in the seats shouting numbers at each other, one counting.

### 7. Flags On The Breakwater

*Cipher, at periscope in its well (C2). Needs: puzzle 6 (Two Hands On Her) and signal-flag book.*

- **They see:** Through the periscope: a breakwater with four signal flags. The book in the chart cabinet shows every flag by its pattern (cross, checks, stripes, border).
- **They work out:** Match each flag by its pattern to its letter.
- **Solution:** Diagonal cross = V, two halves = E, small checks = N, three stripes = T: VENT. Set VENT on the escape locker.
- **What happens (4 s):** The locker's dogs swing back all together, the door drops a hand's width and opens, and a battle lantern inside comes on.
- **Unlocks:** pump handle and surfacing card, salt-stained.
- **Hints:** 1. "Take turns at the periscope. What is flying?" 2. "The signal book tells flags apart by pattern, not colour." 3. "Diagonal cross V, two halves E, small checks N, three stripes T."
- **A game team:** about 7 minutes (give or take 2.5), 3 people: one at the eyepiece describing, one turning pages, one writing.

### 8. Pump And Hold

*Teamwork, at bilge hatch with a hand pump (P). Needs: pump handle.*

- **They see:** Under the deck hatch: a hand pump with no handle, a sight glass full of dark water and, across the room on the air bank, a spring-loaded wheel marked HOLD OPEN WHILE PUMPING.
- **They work out:** Fit the handle. One pumps while another holds the wheel open.
- **Solution:** About twenty strokes with the wheel held, until the sight glass drops below the brass line. Let go and it creeps back.
- **What happens (8 s):** The water falls in the glass with a long gurgle, a float drops and lifts a wire basket out of the bilge with the fuse in it.
- **Unlocks:** blow-panel fuse, glass, as long as a finger and puzzle 9 (Take Her Up).
- **Hints:** 1. "A pump with no handle, and you have just found a handle." 2. "It only drains while the wheel on the air bank is held." 3. "One holds the wheel, one pumps until the water is under the line."
- **A game team:** about 4 minutes (give or take 1.5), 2 people: one kneeling and pumping, one straining at the wheel across the room.

### 9. Take Her Up

*Sequence, at blow panel: four levers and the depth gauge (F). Needs: blow-panel fuse, glass, as long as a finger, surfacing card, salt-stained and puzzle 8 (Pump And Hold).*

- **They see:** Four levers: VENTS, AFT TANK, ALARM, FORWARD TANK, dead until the fuse is in. The stained card says: "Nothing before the alarm. Never blow a tank with the vents open. Bow before stern and you will stand her on her tail."
- **They work out:** Fit the fuse, then work the order out from the three warnings.
- **Solution:** ALARM, then VENTS shut, then AFT, then FORWARD.
- **What happens (5 s):** Each lever drops with a heavy clack and its lamp lights; at the fourth the klaxon sounds.
- **What happens (12 s):** The depth needle swings from 240 to nothing.
- **Unlocks:** the exit door.
- **Hints:** 1. "Nothing works without the little glass fuse." 2. "The card is three warnings. Which lever do all three put first?" 3. "Alarm, vents, aft, forward."
- **A game team:** about 5 minutes (give or take 2), 4 people: arguing over the card, one hand on each lever.

## The finale (20 seconds)

The klaxon sounds twice, the hull groans, bubbles roar past the porthole, the light through it goes from black to green to gold as the depth needle falls to zero, she rocks as she breaks surface, gulls cry, and the hatch wheel dressed on the exit door spins by itself and the door swings out.

## The reset (5 min 50 s, one member of staff)

The staff member comes in with the reset card, works down this list and ticks each line; that is also exactly what is seen on the cameras.

| From | For | What they do | Done |
|---|---|---|---|
| 0:00 | 40 s | Lift the four blow levers, take out the fuse, wind the depth gauge back to 240 | ☐ |
| 0:40 | 50 s | Fuse in the wire basket, lower it, refill the bilge glass from the tank tap, unship the pump handle, close the hatch | ☐ |
| 1:30 | 30 s | Pump handle and card into the escape locker, dog it shut, scramble the letters | ☐ |
| 2:00 | 25 s | Fold the periscope handles and send it down on the desk's button, hand on the rail | ☐ |
| 2:25 | 25 s | Regulator wound back to nothing, locking pin in | ☐ |
| 2:50 | 25 s | Plotting arm swung to north; sonar ring to 000; bearing wheels cleared | ☐ |
| 3:15 | 60 s | Open handwheels 2, 5 and 6 fully, check 1, 3 and 4 are open, check all three mist jets hiss | ☐ |
| 4:15 | 35 s | All six breakers open; hang the DO NOT CLOSE tag on the heaters | ☐ |
| 4:50 | 20 s | Signal book back in the cabinet, third shelf | ☐ |
| 5:10 | 40 s | Lanterns on, fog fluid level read, one walk round against the card | ☐ |

## Taking it out and putting it in

Nine rolling pieces, four crew in two pairs (A and B). Real speed: **out in 52 minutes, in in 64 minutes** on the average route; at 30 times speed, 1 min 44 s and 2 min 7 s.

**Out.** First 5 minutes, all four: isolate the power, count the props into their two crates against the list, lift the dressing off the hatch and open it. Then, in this order (minutes from the start):

| Out | Piece | Carries | Size (m) | Pair | Starts | Through the hatch | Store cell |
|---|---|---|---|---|---|---|---|
| 1 | **Helm wagon.** Seats pin to the same two floor sockets. | Helmsman's seat and wheel and Planesman's seat and wheel | 2.2 x 1.6 x 1.2 | A | 5:00 | 9:30 | 1 |
| 2 | **Chart wagon.** Close and strap the cabinet; the bilge tray is drained first and rides under the table. | Chart table with a brass plotting arm, Chart cabinet and signal books and Bilge hatch with a hand pump | 2.2 x 2.1 x 1.2 | B | 5:00 | 10:10 | 2 |
| 3 | **Periscope wagon.** Scope is lowered on its own winch before the ceiling point is slackened. | Periscope in its well, Porthole on the sea bed, Blow panel: four levers and the depth gauge and Pipework over the bulkhead | 2.2 x 2.4 x 1.2 | A | 12:30 | 19:30 | 3 |
| 4 | **Manifold wagon.** Fog lines have quick couplings, capped at once. | Valve manifold: six red handwheels and their pipes and Gauge board with the pressure regulator | 2.2 x 2.2 x 1.2 | B | 13:10 | 20:10 | 4 |
| 5 | **Electrical wagon.** Low voltage only; one data lead each. | Breaker board with six big switches and Sonar set with a round green screen | 2.2 x 2 x 1.2 | A | 22:29 | 27:59 | 5 |
| 6 | **Air and locker wagon.** Bottles are resin on a steel frame. | Air bank: four bottles and a transfer line and Escape locker with a four-letter lock | 2.2 x 2.2 x 1.2 | B | 23:09 | 28:39 | 6 |
| 7 | **Wall skins, right and service walls.** Eight skins of riveted plate with pipe lagging, 1.2 m wide, lifted off the rails top hook first. | see left | 2.2 x 2.35 x 0.8 | A | 30:59 | 36:29 | 7 |
| 8 | **Wall skins, left and hallway walls.** Eight more, with the two half-width pieces beside the doors. | see left | 2.2 x 2.35 x 0.8 | B | 31:39 | 37:09 | 8 |
| 9 | **Soft goods and prop crates.** Last out and first in: the rubber deck, ceiling cable trays, the hatch-wheel door dressing and two crates of props. | see left | 2.2 x 1.7 x 1.2 | A | 39:29 | 45:29 | 9 |

Last 4 minutes: sweep, cap the floor sockets, close the hatch, lamp over the door to FREE.

**In.** 4 minutes to sweep, uncap the sockets and lay the marks; then the same pieces the other way round, each rolled to its marks, pinned to the sockets or hooked on the rails and plugged in:

| In | Piece | Pair | Starts | Through the hatch | Fixed by |
|---|---|---|---|---|---|
| 1 | Soft goods and prop crates | A | 4:00 | 6:20 | 14:30 |
| 2 | Wall skins, left and hallway walls | B | 4:00 | 7:00 | 14:40 |
| 3 | Wall skins, right and service walls | A | 14:30 | 16:49 | 24:29 |
| 4 | Air and locker wagon | B | 14:40 | 17:29 | 25:09 |
| 5 | Electrical wagon | A | 24:29 | 26:49 | 34:59 |
| 6 | Manifold wagon | B | 25:09 | 27:29 | 36:09 |
| 7 | Periscope wagon | A | 34:59 | 37:19 | 46:59 |
| 8 | Chart wagon | B | 36:09 | 38:29 | 45:09 |
| 9 | Helm wagon | B | 45:09 | 47:28 | 53:38 |

Last 10 minutes: plug up, run every mechanism from the desk, props out of the crates by the reset card, lamp over the door to FREE.

## Props

| Prop | Starts | Comes from |
|---|---|---|
| DO NOT CLOSE tag on the heaters switch | on the breaker board | there from the start |
| Signal-flag book | in the chart cabinet | there from the start |
| Pump handle | in the escape locker | puzzle 7 |
| Blow-panel fuse, glass, as long as a finger | in the bilge | puzzle 8 |
| Surfacing card, salt-stained | in the escape locker | puzzle 7 |

## Moving mechanisms

| Mechanism | On | From | To | Seconds | Moved by |
|---|---|---|---|---|---|
| `boardPower` | Breaker board with six big switches | dead | live | 6 | puzzle 1 |
| `jets` | Pipework over the bulkhead | hissing | stopped | 5 | puzzle 2 |
| `bearing` | Sonar set with a round green screen | blank | 135 marked | 3 | puzzle 3 |
| `chartLamp` | Chart table with a brass plotting arm | dark | depth lit | 2.5 | puzzle 4 |
| `regLock` | Gauge board with the pressure regulator | locked | set at 120 | 4 | puzzle 5 |
| `scope` | Periscope in its well | down | raised to the eye | 6 | puzzle 6 |
| `locker` | Escape locker with a four-letter lock | shut | open | 4 | puzzle 7 |
| `bilgeWater` | Bilge hatch with a hand pump | full | drained | 8 | puzzle 8 |
| `levers` | Blow panel: four levers and the depth gauge | up, unfused | down, live | 5 | puzzle 9 |
| `depth` | Blow panel: four levers and the depth gauge | 240 ft | 0 ft | 12 | puzzle 9 |

## Sound

- Hull creak bed
- Drip
- Fan, three speeds
- Three mist jets
- Sonar ping and echoes
- Klaxon
- Surfacing roar, gulls

## Budget

About 104 thousand triangles and 64 draw calls for the whole set, moving parts included; two 1024-pixel texture atlases; no more than two real lights, the rest baked or glowing.
