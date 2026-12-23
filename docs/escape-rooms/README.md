# The escape rooms: what is in this folder

The design of the ten escape rooms beside the Midtown on Broadway, and how they are built. **Since 2026-12-23 they are the 2nd floor of THE TRAPDOOR** (`docs/trapdoor/README.md`): the ground floor's street doors, party room, staff room and truck door are gone from `complex.json`, and lifts and stairs stand in their place; their own lobby is the escape rooms' reception. **They stand in the game** (banner THE TRAPDOOR in `midtown.html`, `MIDTOWN.escape`, `?escape=0` turns them off); the code
is `assets/escape-rooms/`, a room's module is described in [`room-module.md`](room-module.md), and `escape-room.html?room=N` and `escape-complex.html` show a room or the building by itself.

**Read first:** [`plan.md`](plan.md). Its first half is plain English; the technical half is for whoever builds it. It ends with the questions
for Jack, each with a recommended answer.

| File | What it is |
|---|---|
| [`plan.md`](plan.md) | The building, the shared room, how a day runs, how he plays and runs it himself, how to build it, the open questions |
| [`plan.svg`](plan.svg) | The ground floor, to scale: lobby, long hallway, ten rooms, camera room, store, the way a set is rolled out |
| [`room-shell.svg`](room-shell.svg) | The one room every set is made for: doors, hatch, stations, cameras |
| `rooms/01` to `rooms/10` (`.md` and `.svg`) | The ten rooms: look, plan, every puzzle with its solution and hints, finale, reset, take-out and put-in. **They give every answer away** |
| `assets/escape-rooms/rooms.json` | The ten rooms and the shell as data the game can run. The room pages are written from this |
| `assets/escape-rooms/complex.json` | The building as data: rooms, doors, furniture, cameras, monitors, store bays, the day's timetable |
| `assets/escape-rooms/schedule.json` | The timetable, read by the game and by the booking page |
| `tools/escape-rooms-check.mjs` | Checks both files, and with `--docs` rewrites the room pages and the drawings |

The ten rooms:

1. **The Leading Lady** (1924 dressing room, difficulty 2) · 2. **Forty Fathoms** (research submarine, 4) · 3. **The Last Tick** (clockmaker, 3)
· 4. **The Weighing Room** (ancient antechamber, 3) · 5. **Storm Light** (lighthouse, 3) · 6. **After Closing** (1986 arcade, 2) · 7. **The Time
Lock** (bank vault, 4) · 8. **Airlock Nine** (space station, 5) · 9. **The Half** (working prompt side of a theatre, 3) · 10. **The Vanishing Act**
(magician's store room, 4)

**To change a room:** edit `rooms.json`, run `node tools/escape-rooms-check.mjs`, and when it passes run it again with `--docs`. The checker
works the arithmetic, ciphers and logic puzzles out again from their clues, so a changed clue that breaks its answer is caught. It plays 3,000
made-up teams through each room, so a changed time shows up as a new share of teams getting out (put the new figures in `expected`).
