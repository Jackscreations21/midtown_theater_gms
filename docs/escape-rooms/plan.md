# The escape rooms: the plan

Jack (2026-12-23): "i want you to build a complex next to the midtown theaters that has a bunch of escape rooms. i want people to be able to
come and do them or i can do them myself … make it so each uses the same room layout and make it so there is an animation for them being solved,
put in, taken out and reset … 1 long hallway with 5 rooms on each side … a lobby and a room with cameras to watch each room."

**Built, and moved.** This is the design as it was approved. Since 2026-12-23 the escape rooms are the 2nd floor of The Trapdoor (`docs/trapdoor/README.md`): where this page speaks of the street front, the lobby's street doors, the truck dock, the party room or opening hours, that page is right.

Status when written: **a design. Nothing is built.** The figures come from the two data files, which `node tools/escape-rooms-check.mjs` checks. Where a figure
is an estimate it says so.

---

# Part one: in plain English

## Where it is

Right beside the Midtown, on its **west** side, sharing the wall next to house 1. Out of the Midtown's doors, turn left along the pavement and it
is the next front. Three empty fronts stand there now: the AMBASSADOR, a plain front, and the GERSHWIN. They are outsides only, with nothing in
them. The escape rooms take all three plots, because ten decent rooms, a hallway and a store do not fit in less on one floor.

- **Size:** 50.6 m along the street side, 24.8 m deep at the west end and 39.6 m deep at the Midtown end (Broadway runs on a slant), about 1,630 square
  metres on the ground.
- **Height:** a tall ground floor (4.8 m) with three floors of let offices over it, 17.1 m to the parapet, so it sits level with its neighbours. The
  upstairs is only windows; you can not go up.
- **Behind it:** the back lane by house 1's stage door carries on west behind the building. That is where the truck dock is.

## The front

A brick-and-iron warehouse front, as if an old scenery works had been done up: tall iron windows, a deep steel canopy, brass door handles shaped like
keys. Over the doors hangs a **giant keyhole** three metres high. At night the light inside it moves, as if somebody were walking about in there. Beside the
doors a row of ten small lamps shows which rooms are in play. The workshop has big shop windows, so people on the pavement can watch the crew painting
and mending sets.

**Three names to choose from:**

1. **THE TRAPDOOR**: recommended. It is a theatre word, it says "a way out", and it looks good on a sign.
2. **TEN DOORS**: plain, and true.
3. **THE LONG HALL**: after the hallway.

## Walking in

![The ground floor](plan.svg)

**The lobby.** Two pairs of street doors. The front desk faces you. Lockers for bags and phones are on the right-hand wall, benches in front of you to the left, a small drinks
counter, and two briefing bays with stepped seats facing a rules screen. On the wall by the hallway hangs the **leaderboard**: ten split-flap panels, one a room,
with the five best times; it clatters when a time changes. By the hallway's mouth is the **photo spot**, a giant keyhole to stand in with a prop board
("WE GOT OUT", "SO CLOSE"). The toilets are doors only. A party room opens off the lobby.

**The long hallway.** 31 metres, five numbered doors on each side: odd numbers on the left as you walk down it, even on the right. Each room has two doors on the hallway, one to
go in and one to come out, so a team bursts out into the hallway where everybody can see. Over each way in is a lamp with a word and a shape as well as a colour:

| Lamp | Shape | Meaning |
|---|---|---|
| FREE | ring | ready, nobody in it |
| SETTING | two bars | a set is going in or coming out |
| BRIEFING | three dots | a team is on its way |
| IN PLAY | full disc | the clock is running |
| SOLVED | star | they got out |
| RESET | turning arrow | staff are putting it back |

**The camera room.** A window from the lobby lets visitors look in. One wall is all monitors: ten, one for each room, laid out as the hallway is, and a large one for
whichever camera you pick. Three game masters sit at a long desk with a small panel for each room.

**Behind the scenes.** A service corridor runs behind each row of rooms, and a link at the far end joins them. Every room has a big hatch on to its corridor. In the back
corner is the **set store**, with floor bays for four whole sets, a truck door to the lane, and a workshop across the building.

## One room, ten sets

All ten rooms are exactly the same empty box: **6 m wide, 7 m deep, 3.2 m to the pipe grid**, with the same doors, sockets, rails and cameras in the same places. A
set is made to the box, not to the room number, so **any of the ten sets can go in any of the ten rooms**. A set always comes apart into **nine rolling pieces**, none bigger than
2.2 × 1.2 × 2.4 m.

| No. | Room | What it is | Difficulty | People | Mostly about | Teams that get out |
|---|---|---|---|---|---|---|
| 1 | [The Leading Lady](rooms/01-the-leading-lady.md) | a 1924 star's dressing room; she has vanished | 2 | 2–6 | looking, searching, a song | 91 % |
| 2 | [Forty Fathoms](rooms/02-forty-fathoms.md) | a research submarine on the sea bed | 4 | 3–6 | valves, wheels, working together | 55 % |
| 3 | [The Last Tick](rooms/03-the-last-tick.md) | a clockmaker's shop where every clock has stopped | 3 | 2–5 | gears, lining things up | 75 % |
| 4 | [The Weighing Room](rooms/04-the-weighing-room.md) | an ancient chamber with a 1926 dig camp in it | 3 | 2–6 | weights and light | 83 % |
| 5 | [Storm Light](rooms/05-storm-light.md) | a lighthouse in a storm with its lamp out | 3 | 2–5 | light, measuring, signals | 75 % |
| 6 | [After Closing](rooms/06-after-closing.md) | a 1986 arcade after midnight | 2 | 2–6 | playing the machines | 82 % |
| 7 | [The Time Lock](rooms/07-the-time-lock.md) | auditors shut in a 1934 bank vault | 4 | 3–6 | codes, listening, bolts | 52 % |
| 8 | [Airlock Nine](rooms/08-airlock-nine.md) | the outer lock of a space station | 5 | 3–6 | talking to each other | 51 % |
| 9 | [The Half](rooms/09-the-half.md) | the prompt side of a theatre, half an hour before curtain | 3 | 2–6 | rigging, patching, calling cues | 81 % |
| 10 | [The Vanishing Act](rooms/10-the-vanishing-act.md) | a stage magician's store room | 4 | 3–6 | illusions | 69 % |

Rooms 1, 9 and 10 belong to the theatre. Room 9 is a stagehand's room: balance the arbor, patch the lanterns, set a lantern's address on its switches, fly the cloth to its trim,
then call the show. The last column is what the made-up teams score in the checker, not a measurement of real people. (The detective's office on the first list of ideas was dropped: it would have
looked too much like the dressing room and the clockmaker's.)

## How one visit goes

| Clock | What happens |
|---|---|
| 0:00 | The team arrives, gives its name at the desk, puts bags and phones in a locker |
| 0:02 | Briefing bay: the rules on the screen, the two-line story read out by a member of staff, which is where they learn that **the green button always opens the door** |
| 0:08 | The walk down the hallway. The lamp says BRIEFING |
| 0:10 | The door shuts, the clock starts at 60:00, the lamp says IN PLAY |
| during | They work the puzzles. When they are stuck, a chime and a hint on the screen, or the game master's voice |
| solved, or 1:10 | The finale plays and the exit door opens; or, at nothing left, the lights come up, a kind voice says "so close", and staff come in and show them the end |
| + 5 min | Out into the hallway, the photo, the leaderboard, the lockers, home |
| + 8 min | A member of staff goes in with the reset card. Each room's reset takes 5 to 6½ minutes; eight are allowed |

The length of a game is a setting (30, 45, 60, 75 or 90 minutes). Each room starts a game every hour and a quarter (an hour to play, a quarter to reset), the rooms staggered by fifteen minutes; the first is at 10:00 am and the last is over by 10:00 pm. The timetable is `assets/escape-rooms/schedule.json`, which his booking page reads too.

## The four animations he asked for

1. **Solved.** Every puzzle ends with something moving: drawers spring, a periscope climbs, a sunbeam turns, forty-eight deposit boxes and one slides out. Each last puzzle sets off
   a finale of 14 to 24 seconds and then the exit door opens. There are 95 separate moves in the ten rooms, each with its length in seconds.
2. **Reset.** One member of staff walks round the room with a card and puts each thing back, in order, ticking it off. It is the same list the data uses, so what is seen is what is reset.
3. **Taken out.** Four crew in two pairs. Power off, props counted into crates, the hatch opened, then nine pieces unpinned and rolled along the service corridor to a bay in the
   store. About 50 minutes at real speed.
4. **Put in.** The same backwards, fixed down, plugged in and tested. About an hour and five minutes at the most.

Taking out and putting in use a **speed slider** like the Van Wezel's load-out: at 30 times speed a take-out is about a minute and three quarters.

## How visitors play

Small teams of two to six book slots through the day. A full day is 90 games. About six slots in ten should be taken on a weekday and nine in ten at the weekend, so 220 to 340 people.

Each team is given a **skill** when it books. A quick team rarely needs help; a slow one runs over its time on a puzzle and gets a hint; some run out of time. The checker plays 3,000 teams
through each room: between half and nine tenths get out, and the hard rooms beat more of them. You see them do it: one reads a card aloud, another stands at the seating plan with a finger on
the seats, somebody has their ear on a safe. Each puzzle in the data says how many people work it and what they are seen doing.

## How he plays it himself

- **Just walk in.** Any room whose lamp says FREE opens on E. Or take a slot at the desk, sit through the briefing and walk down with the others.
- **Alone or with company.** At the door the game asks how many come with him, 0 to 5. Companions carry, hold and look about; they do not solve anything unless he looks at them
  and presses the ask key. **Every puzzle that needs two or three people must be playable alone:** a companion holds the other end, or, if he is on his own, a sprung wedge appears that holds it for him.
- **On screen:** the clock, and the name of the thing he is looking at. No name tags, no puzzle list, no arrows.
- **Hints** come as they do for everyone, on the room's own screen with a chime, and only when he asks (the call button by the exit) unless he picks "hints when I'm slow".
- **Leaving:** the green button, or the exit once it is open. The room keeps its state if he steps out; the desk can hold it or reset it.
- His times go on the leaderboard with everyone else's.

## What he can run from the camera room

Sit at the desk with E. For each room there is a small panel:

| Control | What it does |
|---|---|
| Start / Pause | starts the clock, or stops it and freezes the room |
| Hint 1, 2, 3 | sends that puzzle's next hint, soft to strong; the panel shows which puzzle they are on |
| Microphone | hold to talk: his own words typed on the hint screen, or a set line spoken |
| Solve for them | fires a stuck puzzle's animation |
| Doors | opens entry or exit |
| Lights and sound | the room's working light, its sound level |
| Reset | sends a member of staff in, or, with Quick reset, runs the mechanisms back by themselves |
| Set | take out, put in, or swap for another set, with the speed slider |

The joystick moves the large screen between any camera in the building: two in every room, the hallway from both ends, the lobby, the corridors, the store and the lane.
With nobody at the desk the game masters do it all themselves. When he sits down at one of the three places, the game master there stands up and gives it to him.

---

# Part two: the detail

## The frame and the plot

- **Building frame** (`complex.json`): metres; x east, y up from the ground floor, z away from Broadway toward the back lane; axes parallel to the game's. **World = local + (−62.90, 0.86, −22.30).**
- **Plot** in the game's world: x −62.93 … −12.30, z from Broadway's building line (z −7.72 at the west corner, −22.45 at the Midtown's) back to z 17.18. The Midtown block's skin is at x −12.25. House 1's
  back lane is z 17.20 … 24.0 at y 0.20 and stops at x −12.25 now: it needs carrying west 50 m. City section `s01` (not in the game) has a hotel from z 23: the lane clears it.
- **Floor** y 0.86, level with the pavement; the lane is 0.66 m lower, a low truck dock with steps.
- **Storeys:** ground 4.80, then 3 × 3.70 to 15.9, parapet 17.1.

**Three traps found in the street's code:**

1. `buildStreet` makes the fronts from one stream of random numbers (`R()`). Leaving three fronts out would change every front after them. Keep drawing their numbers and throw the geometry away.
2. `buildStreet`'s last front starts above Jack's own stage slab, which reaches x −19.1 under this plot at y 0.845. The lobby floor clears it by 15 mm. No floor hatch comes near it (the rooms are x −59.7 … −28.9).
3. **House 1's queue** runs 60 m west along this building line before Hamilton, straight across our doors. It needs a gap at each pair of street doors, as is done for the Van Wezel's.

## The rooms of the building

| Space | Size (m) | Ceiling | Notes |
|---|---|---|---|
| Lobby | 16.0 wide, L-shaped, about 330 m² | 4.4 | desk, 60 lockers, 4 benches, 2 briefing bays, leaderboard, photo spot |
| The long hallway | 31.0 × 2.8 | 3.2 | runs parallel to the back lane, opens to the lobby at the east |
| Ten rooms | 6.0 × 7.0 each | 3.2 to the grid, 4.2 to the slab | odd numbers on the lane side, even on the street side |
| Two service corridors (lane side, street side) | 31.0 × 2.4 | 3.2 | |
| West link | 2.6 × 22.4 | 3.2 | joins the corridors, and the hallway's far fire doors |
| Set store | 16.0 × 9.6 | 4.4 | 4 bays of 9 cells, a 2.7 m aisle |
| Camera room | 9.0 × 6.4 | 3.0 | blinds on the lobby window |
| Workshop, plant, staff room, party room, 3 toilets | the front strip and the east side | 2.7–4.4 | |

**Doors and fire exits.** 48 doors. Street doors open outward. The room doors open outward into the hallway and fold back flat; two opposite doors both standing square out still leave 0.8 m. The hallway has a way out at each end: the lobby, and double
doors at the west into the link, which leads both to a door on Broadway and to one on the lane. Five outside doors are fire exits. All maglocks fail unlocked.

**The way a set goes.** Out of the hatch, along the service corridor and into the store's aisle: 13 m from room 1, and 92 m from room 2, which goes west, round the link and back along the lane-side corridor. The average is what the times
in the room pages use. The pieces are on swivel wheels and go sideways, so nothing has to turn until the store, where the aisle (2.70 m) is wider than a piece is corner to corner (2.51 m). The checker rolls the largest piece down all ten routes.

**The store** holds four sets. Ten sets can be up in ten rooms with the store empty, so an eleventh to fourteenth set has a home from the start. To swap two rooms: both sets out to two bays, then each in to the other's room. A bay fills from the back, so
the last piece out is the first back in, the order the crew want anyway.

## The shared room shell

![The room](room-shell.svg)

Room frame: x from the right-hand wall as you walk in, z from the hallway wall, y up. The lane-side rooms stand as they are; the street-side rooms are turned 180°, never mirrored, so one set fits both sides.

- **Entry** 1.0 × 2.1 m at x 0.4–1.4; **exit** 1.0 × 2.1 m at x 4.6–5.6, both on the hallway wall, both on 270 kg maglocks.
- **Hatch** 2.4 × 2.5 m high in the middle of the service wall, two leaves, crew key only. A set may hang light dressing on its face.
- **Mounting grid:** M12 floor sockets every 0.60 m; three wall rails (0.30, 1.20, 2.40 m); a 1 m pipe grid at 3.20 m, 150 kg a point.
- **Always there, always in the same place:** 2 cameras in opposite corners (they see at least 93 % of the open floor of every room), countdown clock over the hatch, hint screen opposite, 2 speakers, intercom and green button by the exit, smoke detector, a 12-way
  dimmer rack in the corridor, a 32 A supply with one isolator.
- **The 19 stations:**

| Station | Kind | Largest | Load |
|---|---|---|---|
| R1 R3 L1 L3 B1 B2 | wall panel | 1.2 × 2.1 × 0.45 | 120 kg |
| R2 L2 | window: a wall panel with a light box and a second screen feed | the same | 120 kg |
| F | wall panel between the doors | 2.0 × 2.1 × 0.35 | 120 kg |
| H | the hatch's face, light dressing only | 2.4 × 2.4 × 0.15 | 30 kg |
| U1–U4 | floor-standing unit | 1.2 × 2.1 × 0.8 | 300 kg |
| T | table | 1.8 × 1.2 × 0.9 | 300 kg |
| C1–C3 | ceiling drop | 1.0 × 1.7 × 1.0 | 150 kg |
| P | floor hatch | 0.8 × 0.8, 0.4 deep | 200 kg |

Every station at its largest clears every other, and there is a clear metre inside each door.

## A day by the clock

| | |
|---|---|
| Open | 10:00 am to 10:00 pm |
| Slots | nine a room, 75 minutes apart; rooms start in pairs (1 and 6, then 2 and 7 …) 15 minutes apart, first game 10:00 am (`schedule.json`) |
| Staff | 1 at the desk, 3 game masters, 2 on resets. The checker runs the whole day: never more than two resets at once, never more than two teams being briefed |
| Set crew | 4, after closing and on Monday mornings |

The team model is in `rooms.json` (`teamModel`): one skill number a team, times per puzzle with a spread, minutes lost finding what to do next, when a hint comes and what it saves. Everything about a team follows from the date, the room and
the slot as a seed, so the same day always plays the same way and **any moment can be worked out without playing up to it**. That is what makes Skip to, the monitors and a reload agree.

## The state of a room

`free → briefing → in play → (solved | time out) → leaving → resetting → free`, and `free → taking out → empty → putting in → free`.

Each puzzle is a small machine: *waiting* (something it needs is missing) → *ready* → *solving* (its moves play) → *done*. `needs`, `solution.input`, `solve.effects`, `unlocks` and the reset step that undoes each move are all in the data. About ten input types cover most of the 91 puzzles (code, letters, switches, dial, sequence,
order, place, align, hold together, path), and a dozen small ones the rest, so most of the work is one engine and not ninety-one scripts. Three puzzles are small games (two arcade screens and the conjuror's cups).

## What is reused

| Need | Already in the game |
|---|---|
| Doors on E, with leaves and collisions | THE DOORS (`hangLeafAt`, `doorsTick`) |
| Picking up, carrying, setting down, the outline and the look line | `PropEngine` (`assets/stagecraft/stagecraft.js`) |
| Hauling a line, trims, balance (room 9) | `FlyEngine`, cut down to one line |
| Take-out and put-in as a pure function of time, with crew, routes and a speed slider | THE LOAD-OUT (`loPlan`) and its panel |
| Monitors | the Van Wezel booth's (`VWM`): one monitor drawn a turn, only when seen, with its fix for the double compile (the XR flag; TRAPS) |
| Teams, staff, crew | the smooth body, the day people's walks and looks |
| Arrivals, clock, openings, Skip to | THE WORLD CLOCK, THE HOUSES' TIMETABLE, `OPENINGS`, the menu bar's rules |
| Street front and its light | THE STREET's materials and night uniforms, `assets/front-of-house/kit.js` |

**New:** the puzzle engine, close-up handling (dials, letter wheels, loose pages), the game-master panels, the ten sets.

## What it would cost (estimates, not measured)

| Part | Triangles | Draw calls |
|---|---|---|
| The building, lobby, hallway, back of house | 90,000 | 60 |
| One room's set, full detail | 92,000–112,000 | 54–68 |
| One room for a monitor (cut-down) | about 15,000 | 8–12 |

- **Frame time:** in a room, about 2–4 ms on Jack's laptop. That is a guess from the measured Van Wezel store (9.1 ms for 1,167 draws, STATE.md). In the hallway less, since the room doors are shut and only the rooms with an open door are drawn.
- **The camera room is the expensive place.** Ten monitors at 320 × 180 and one at 960 × 540, one picture drawn a turn, six turns a second: each small screen refreshes about every two seconds and the large one gets every other turn. Budget 2–3 ms on the frames that draw one.
- **Memory:** two 1024-pixel texture sheets and the geometry, about 20 MB a room. Loading all ten would be 200 MB, so keep **at most three full rooms** and drop the oldest; the monitors use the cut-down rooms (about 25 MB for all ten).
- **Loading:** nothing on the page's own load but the front. The building loads when the camera comes near, a room when its door is about to open. Only on the Midtown side of the street.
- **People:** at most ten teams, about 40 people. Only those in the room, hallway or lobby in view, or on the picture being drawn, are posed.

## Order of work

Each stage is one pull request that leaves the game working and gives him something to look at.

| Stage | What is built | What he sees |
|---|---|---|
| 1 | The front, the lobby, the hallway, ten empty rooms, corridors and store; doors; the lane | He walks the whole building |
| 2 | The puzzle engine and **room 9, The Half**, playable, with its finale and hints | He plays a whole room and says whether it feels right |
| 3 | Reset, take-out and put-in for room 9; the store; the speed slider | He watches a set come out, goes to the store and sees it there |
| 4 | The camera room: monitors, panels, hints, microphone, for the rooms there are | He runs a game from the desk |
| 5 | Visitors: booking, briefing, teams that play, staff who reset, leaderboard, photo | A living place he can watch |
| 6 | Rooms 1 and 10, then 5 and 3, then 4 and 6, then 7, 2 and 8: two or three at a time | New rooms opening one after another |
| 7 | Changeovers scheduled at night, companions for him, sound in full, polish | Finished |

Stage 2 before the visitors on purpose: if a room is not fun to play, it is better to know after one than after ten.

**Realism.** His standing complaint is "blocky and dull". Every room page gives materials, colours with hex values, light, and the small clutter that makes a place look used. Bevelled edges, real curves on anything turned or cast, wear in the textures, baked shadow
under everything that stands on the floor. Stage 2 should be judged by eye from pictures before any other room is modelled.

## Checks

`node tools/escape-rooms-check.mjs` runs about two thousand checks: every puzzle reachable, in order, and needed to get out; no clue unused; the arithmetic, cipher, order and logic answers worked out again from their clues, and that there is only one answer where there should be only one;
every item on a real station and inside the shell, none overlapping; every move and prop undone by exactly one reset step; the nine pieces through the hatch and down the corridor; times that add up; and the building's rooms, doors, exits, routes and timetable. It can not tell whether a puzzle is fun, or whether the look is right.

## Questions for Jack

| | Question | Recommended |
|---|---|---|
| 1 | The name? | **THE TRAPDOOR** |
| 2 | Is it all right to take down three empty fronts (AMBASSADOR, a plain one, GERSHWIN)? | **Yes.** They are only outsides. With two fronts the rooms would be under 5 m wide |
| 3 | Is ten different rooms, one of each, right to start? | **Yes**: all ten up, the store's four bays empty for new sets later |
| 4 | How long is a game? | **60 minutes**, with a setting |
| 5 | Which room is built first? | **Room 9, The Half**: it is his world, and it uses the ropes and props he already has |
| 6 | When he plays, do the visitors carry on? | **Yes.** His room is simply taken; the other nine go on |
| 7 | Should companions solve puzzles for him? | **No**, only help and hold, unless he asks |
| 8 | Hints for him: only when he asks, or by themselves? | **Only when he asks** |
| 9 | Do sets move between rooms by themselves? | **One changeover every Monday morning**, and by hand whenever he likes |
| 10 | Should it have an opening night like the theatres? | **Yes, once two rooms are finished**, dark until then with the lobby open |
| 11 | House 1's queue crosses our doors: leave gaps, or send the queue the other way? | **Leave gaps** |
| 12 | The voices (briefing, "so close", the station, the boy in the tube): recorded by him or made? | **Him, if he likes**: about 40 short lines. Captions until then |
| 13 | Is it all right to download free (CC0) models and textures for the rooms? | **Ask per room**, with a list and sizes, before anything is fetched |
