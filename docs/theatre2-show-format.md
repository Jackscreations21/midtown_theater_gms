# Theatre 2's show file (`assets/pembertons-show.json`)

The whole evening of a production in Theatre 2 as data: its running order (spoken scenes and songs, one recording each)
and a cue list that drives its SET. The first one is *The Heist at Pemberton's* (one act, no interval). `midtown.html`
plays it in THEATRE 2'S EVENING; the production names the file as `show` in `THEATRE2_PRODUCTIONS` (THE THEATRE 2 SWITCH).
`assets/pembertons-show.json` is written by hand from the script (the Claude Doc), with the song lengths measured off the
recordings.

## Shape

```jsonc
{
  "version": 1,
  "title": "The Heist at Pemberton's",
  "house": "theatre2",
  "note": "…",
  "audioReady": true,           // the recordings are committed (only read on *.github.io: see "Recordings")
  "items": [ { "id", "kind", "title", "file", "clip", "tail", "seconds", "order", "guide"?, "overlays"?, "sfx"? } … ],
  "cues":  [ { "item", "at", "call", "args"?, "rate"?, "fade"?, "note"? } … ],
  "seconds": 2643.879           // the items' seconds added up
}
```

### An item

| Field | Meaning |
|---|---|
| `id` | Unique. `hp-01` … `hp-11` for the songs (the seventh is the bows; 8–11 the longer evening's), `hp-s1a` … `hp-s7` for the spoken scenes (a letter per part of a scene). |
| `kind` | `"song"` or `"scene"` (spoken, or stage business with no words). |
| `title` | What the panel shows. |
| `file` | Its recording, from the repository root, under `assets/audio/pembertons/` (`.mp3`). A song's file is its sung take under the plain slug (`hp-01-the-plan.mp3`), as The Understudy's. |
| `clip` | The recording's own length (s, measured with `ffprobe`). `MIDTOWN.theatre2.show.audioCheck()` decodes every file and fails one more than 0.05 s off. |
| `tail` | Silent seconds after the recording for stage business it does not hold (a scene change): `seconds` = `clip` + `tail`. An item with `file: null` (the empty store) is all tail. |
| `seconds` | Its length. The items play end to end in array order, no gaps: item *n* starts where *n − 1* ends. |
| `order` | Its running-order number (10, 20, …). |
| `guide` | A song's take without words (`…-guide.mp3`), kept beside it; never played. |
| `overlays` | In-song spoken lines: `[{ file, at, clip, gap: [from, to], duck?, note }]` (`duck`: dB the song is lowered under the line, eased over 0.35 s, so the line sits 6 dB over the music under it — measured with `show.levels()`) — a second recording played on top of the song from `at` s into it, in its own audio element under the same gate, clock and seek rules. `gap` is the stop or vamp the score leaves for it (read off the song's score, `hp-0N-….json`: form, bars, tempo); the check fails an overlay outside its gap or outside the song. |
| `sfx` | Sound effects in the gaps the recordings leave for them: `[{ at, sfx, secs, n?, far?, note }]`, `sfx` one of `clunk` (the time lock; `far` 0 near … 2 far away), `clock` (`n` strokes), `door`, `keys`, `sneeze`, `creak`, `click` (the torch), `chuff` (the toy train), `truck` (Captain Cone's tune: six notes and an answer, made for this show), `ding` (the elevator), and since the longer evening `steps` (Walter on the floor below, through the boards), `blocks` (a tower of wooden blocks coming down), `boing` (the jack-in-the-box), `snore` (Dez asleep in the bear). Made in the page with WebAudio (no files), started when the show's second crosses `at` while playing in step (a seek into the middle of one stays silent), at the Show panel's volume × Theatre 2's level (through its sound of the place when that runs, below), each trimmed (`T2_SFX_TRIM`) to sit with the spoken scenes. `MIDTOWN.theatre2.show.sfx(name)` plays one. |

The file is written by `tools/pembertons-show.py` (run from the repository root) from the recordings' index
(`assets/audio/pembertons/spoken-index.json`, a copy of the recordings folder's `INDEX.json`: every line's time in its clip)
and `ffprobe`: edit the script, not the JSON.

### A cue

| Field | Meaning |
|---|---|
| `item` | The item it belongs to. |
| `at` | Seconds from the item's start. **Negative counts back from the item's end** (`-3` is three seconds before it ends), so a cue that belongs to an ending stays on it when the recording's length changes. Clamped to the item. |
| `call` | One of the set's calls (below). |
| `args` | The call's arguments. |
| `rate` | `train` only: loops of the track per second (0 stops it). |
| `fade` | Seconds the change takes. Numbers fade (a door opening, a dawn's `k`); a state, a bulb, a toy's light or the beam change at once. |
| `xfade` | `state` only (2026-12-21): seconds to cross-fade from the look it finds to its own (the set's `lookBlend`, the people's light lerped the same way); without it a new look comes in at once. |
| `note` | What it is, in the script's words. Not read by the game. |

### The calls (the set module's api: `assets/pembertons/scenery.js`, `docs/pembertons-scenery.md`)

The names are the module's own, as built on branch `heist` on 2026-12-21. Without the module the game drives a stand-in
with the same calls (it records them and shows nothing).

| Call | Args | The channel it sets |
|---|---|---|
| `state` | `name`, `k` | the look: `open`, `closing` (k 0…1: the banks going out front to back), `night`, `lamp`, `caught`, `alive`, `dawn` (k 0…1: blue → rose → gold), `bows` (k 0 the curtain call … 1 down to one lamp), `blackout`; and the longer evening's `owed` (k: Marge's window amber → gold), `mouse` (cold steel-white, the tiptoe number), `wrap` (k: the counter's working lamp at five in the morning). A `fade` on the same look runs its `k`; a new look starts its `k` from 0 |
| `train` | (`rate`) | the train: its place round the loop is the rate integrated over time (`train(t)` gets the place 0…1, `trainOn` whether it moves) |
| `bearHead`, `officeDoor`, `safeDoor`, `throne`, `rug`, `floorSafe`, `elevator`, `toyChest`, `toysAll`, `toysBow`, `parcels`, `gladysRibbon` | `k` 0…1 | that piece |
| `floorDial` | `n` (4 = the fourth floor, 0 = L) | the elevator's floor dial |
| `elevatorBulb` | `'off'`, `'red'`, `'green'` | the bulb over the elevator |
| `clock` | hours (21.0 = 9 pm, 26.0 = 2 am) | the time clock by the elevator (fades: its hands run) |
| `toy` | `name`, `on` | a toy lamp: `dollshouse`, `train` (its headlamp), `star`, `robots`, `carousel`, `tree`, `shelves`, `chasers` |
| `toyMotion` | `name`, `k` | `soldiers` (−1…1, heads turning), `jack` (0…1), `horse` (−1…1, the rock), `carousel` (turns); `dance` with a `rate` (cycles a second): `k` is the amplitude, the phase runs with the show's second |
| `snow` | `on` | the snow past the windows |
| `flashlight` | `from`, `to`, `on` | Walter's beam: two of the set's places (`api.places`: `stairwell-door`, `bear-front`, `safe-kneel`, …), `name@dy` lifting one dy m off its floor (default: 1.35 m for the hand, 1.0 m for the target), or world `[x, y, z]`. While Walter holds the torch the beam leaves its lens instead of `from` (The people) |

**The top sets every channel.** The first item's cues at `at: 0` give every channel the list uses a value, so the stage at
any second is defined (the check fails a channel without one).

## How the game plays it (`midtown.html`, THEATRE 2'S EVENING)

- **The stage at a second is a function of the second** (`t2StateAt`): each channel is its last cue's value, part way through
  that cue's fade. Only what changed since the last frame is sent to the set. A seek, arriving late and playing up to the
  same second give the same stage: `MIDTOWN.theatre2.show.check()` compares the stage seeked to 20 random seconds with the
  stage played there frame by frame. Before the show (the house open) the stage is the top's, the train running; after it,
  the end's.
- **The clock.** Theatre 2's time of day is the computer's own plus its offset (THE REAL CLOCK's skips are followed). Curtain
  19:00 every day and 13:00 on Saturdays and Sundays; the house opens 30 minutes before, the house lights stay up 15 minutes
  after, then it is dark (the ghost light). Present in Theatre 2 when a curtain comes: the show holds at the top until Play.
  Arriving late: it is where it would be.
- **Lazy.** Until the camera first enters Theatre 2 (or the header's button, or `MIDTOWN.theatre2.show.load()`), only this
  file is fetched: no set module, no models, no textures, no recordings. Only its clock runs.
- **The sound of the place** (2026-12-21). Once THE SOUND OF THE PLACE's context runs, Theatre 2's two elements and its effects
  go through a second copy of that graph (`sopBuild(ctx, null, T2_RT)`, the same code and context), sized for a small house: a
  0.9 s room, wetter toward the back of the stalls, drier on its stage; under the stage the deck's low end; in the lobby the show
  through Theatre 2's house doors and backstage through its stage door, muffled (380 / 300 Hz shut, opening up with the door) and
  fading with the distance; elsewhere silent. Without it (`?sound=plain`, no context yet, a refused routing) the plain path as
  before. `show.sound` says where it is; `show.levels()` (a Promise) measures the recordings, the overlays over their songs, the
  room at seven places and every effect. Measured: stalls row M +0.6 dB re the plain path, RT 0.86 s; on stage 0 dB, drier;
  the lobby by the doors −30 dB shut / about −9 dB open; backstage by the stage door −36 dB.
- **Recordings.** Fetched whole into memory when wanted (the item playing and the next). Which exist is read off the folder
  listing of the local server (so a missing one is never requested, never a 404 in the console; looked for again every
  minute while in Theatre 2, so a song copied in is picked up); on GitHub Pages, which has no listing, `audioReady: true`
  says they are all there. A missing one: its item runs its `seconds` in silence. Heard only in Theatre 2 (THE BUILDING).
- **Console:** `MIDTOWN.theatre2.show` — `state`, `play()`, `pause()`, `stop()` (to the top, held), `seek(t)` (seconds of the
  show), `item(i | id)`, `load()`, `back()` (Theatre 2's clock back to real time), `stateAt(t)`, `check()`, `api` (the set or
  its stand-in), `audio`. `MIDTOWN.theatre2.day` — `state`, `times`, `at(date)`, `set('HH:MM')`, `people` (empty: the crews,
  cast and audience are a later job). `MIDTOWN.theatre2.people` — the five (below).

## The people (`assets/pembertons-blocking.json`, `assets/pembertons-costumes.json`; THEATRE 2'S COMPANY in `midtown.html`)

The five of the Heist — Marge, Dez, Opal, Fitch, Walter — on the Understudy's own systems: the jointed body, the recorded
movement (`assets/understudy/anim/`: the planted walk, idles, sitting, kneeling, crouching, dancing), faces, fingers and the
costume engine. Built when Theatre 2 loads (nothing before); hidden with the set.

**The costumes** are in the costume format (`docs/archive/hamilton/hamilton-costumes-format.md`): `costumes` (each look's
fields), `plot` (`{ from: item id, at?, costume }` per person), `bodies` (`build: [width, height]`). Fields added for this show
(the engine's defaults unchanged): `skirtHem` (a skirt to the knee: m over the floor), `garters` (sleeve garters' colour),
`apron`, `hatband`; extras `buttons`, `apron`, `eyechain`, `peaked` (a guard's cap), `felthat`, `drivercap`.

**The blocking** is written by `tools/pembertons-blocking.py` (the scenes in `tools/pembertons-blocking-scenes.py`: edit those,
then run it from the repository root). It is this game's own cue style, not the Hamilton/Understudy waypoint format: THE
AUTOMATIC ACTORS run on the Van Wezel's show clock and its set frame, and a list of beats keyed to this show's items reads
more like the script.

```jsonc
{ "format": "pembertons-blocking 1",
  "tempo": { "hp-01": 152, … },                       // each song's beats a minute (the mouths, the snaps, the dances)
  "lines": { "hp-s1a": [[29.6, 5.35, "marge"], …] },  // who speaks: [at, seconds, who] — from the recordings' index (in-song
                                                      // lines at their overlay's time in the song)
  "sing":  { "hp-01": [[12.6, 31.6, "marge"], [31.6, 50.5, "marge,dez,opal,fitch"], [110.5, 135.8, "~dez,marge,opal"], …] },
                                                      // who sings each stretch of each song ('~a,b': they trade every 2 bars)
  "actors": { "marge": { "name", "color", "beats": [ BEAT, … ] }, … },
  "props":  { "flashlight": { "kind": "flashlight", "beats": [ PROPBEAT, … ] }, … },
  "gladys": [ { "item", "at", "with": "marge" } | { "item", "at", "place" } | { "item", "at", "home": true } ] }
```

A **beat** `{ item, at, to?, speed?, direct?, face?, faceNow?, pose?, arms?, rate?, now?, hide?, hideNow?, style? }`:

| Field | Meaning |
|---|---|
| `item`, `at` | When: an item of the show file and seconds into it (negative: back from its end). |
| `to` | Where to walk: one of the set's places (`api.places`; `'name+dx,dz'` offsets it, world metres), or world `[x, z]` (`[x, y, z]` with a height). The walk is found round the set's collision boxes (A* on a 10 cm grid, a body's radius 0.2 m off every box; one grid per state of the movers — the throne, the office door, the elevator's doors, the floor safe — at the moment the walk starts), its corners rounded, eased in and out. It starts at `at`, or when the walk before it ends if that is later (the compile notes it). A place inside a piece (the bear, the chest, the office, the elevator car) is walked to from the nearest free floor and then straight in. |
| `speed` | m/s (1.1 by default; 3.2 is a run, the check's limit). |
| `direct` | Straight there, through whatever is in the way (climbing into the bear, out of the chest). |
| `face` | Where to face on arrival (or at `at` with `faceNow`): the set's degrees (0 the house, +90 stage left, ±180 upstage), a place's name (toward it), `[x, z]`, or `'@who'` (toward that person, wherever they are). Turned to over 0.6 s. Without one, a place's own facing. |
| `pose` | The body's clip on arrival (or at `at` with `now`): `idle`, `talk`, `still`, `freeze` (a held frame), `mannequin`, `sit` and `sitread` (in, then seated; seated talk while speaking), `kneel`, `crouch`, `dance` and `swing` (the dance loop at `rate`), `press` and `reach` (a reach looped), `pickup`, `chest`, `yes`, `no`, `folded`, `frantic`. Cross-faded over 0.45 s. Standing in `idle`, a person speaking or singing takes the recorded talking idle. |
| `arms` | The business over the clip (hands placed by the arms' IK in the body's frame, eased in over 0.45 s): `wrap`, `tear`, `count`, `write`, `read`, `readR`, `page` (reading, a page turned every 4.5 s), `unroll`, `lean`, `plan`, `point`, `pointup`, `count5`, `glass`, `pat`, `wrist`, `carry`, `snap`, `tiptoe`, `sway`, `measure`, `rattle`, `dial`, `handle`, `push`, `lift`, `key`, `conduct`, `finish`, `bow`, `wave`, `cap`, `eat`, `pass`; `null` for none. `rate` speeds a business or a dance. |
| `hide` | `true` (gone: off stage, inside the present), `false`, or a set channel — `'bearHead'`, `'toyChest'` — seen only while that piece is open more than a quarter. At `at`, or on arrival with `hideNow: false`. |
| `style` | `'tiptoe'` on a walk: up on the toes, leaning in. |
| `move` | A move of the dance library (`DANCE` in `midtown.html`: `step-touch`, `sway`, `bounce`, `clap`, `kick`, `two-step`, `march`, `reach-up`, `arm-sweep`, `bow`, `spin-half`, …), counted on the song's beat from the beat's time (`moveAt: 'arrive'`: from the walk's arrival); `null` ends it. Blended over the clip in 0.3 s; while walking only the upper body (the legs take the move's as she slows). `mirror` swaps left and right, `mspeed` scales the counts (0.5: half time), `bpm` overrides the song's tempo. |

A **prop beat** `{ item, at, hold: 'who:R' | 'who:L' | 'who:belt' }` (in that hand, or hung at the right hip),
`{ item, at, place, y?, yaw?, grow?, shrink? }` (set down: a place or `[x, y, z]`; `grow`/`shrink` seconds scale it up from
the floor or down — Fitch's present), or `{ item, at, off: true }`. Props are built in code: `flashlight` (its beam leaves
the lens while the `flashlight` channel is on and Walter holds it, and his arm points it at the cue's target), `keys`,
`lunchpail`, `sandwich`, `book`, `stethoscope`, `planroll`, `plansheet`, `ribbon`, `paper`, `present`, `fruitcake`,
`cakewrapped`, `card`, `tag`, `envelopes`, `money`, `ledger`, `parcel`, `cap`, `drum`, `notebook`, and since the longer evening `thermos` (Walter's, 1951) and `diary` (Mr. Pemberton's desk diary).

**At a second, a function of the second.** Place, facing, the walk's phase (the distance walked), the clip and its time, the
business, the props, Gladys, the mouths (the lines, the singers on each song's beat), the head turned to whoever speaks —
all computed from the show's second; two people passing nearer than 0.56 m, one or both walking, are eased apart round each
other (pure as well). **Light** (2026-12-21: "the audience must always see faces and bodies"): the set's own light field on their material, faces
and fingers (`api.patchMaterial`), plus light of their own by the set's look (`T2P_LIGHT`: [key, fill, rim, key colour, fill
colour]) — a KEY from high stage left on the windows' side (moonlight at night, turning rose and gold with the dawn), a soft
FILL from the house, a RIM — the fill coloured by the song (`T2P_SPECIAL`: amber for Walter's waltz, the lamp's warmth at the
safe, Inside Job's pink, the dawn's gold); and FOLLOW SPOTS: one of the set's five (`api.follow`) on each person while she
speaks or sings (the lines and the songs' singers, eased up 0.4 s before and down 0.8 s after), at the look's level
(`T2P_FOLLOW`). **Speaking:** a speaker with free hands gestures on her phrases (an open hand, both hands, a hand to the chest, a
point: hashed per phrase, every ~1.7 s); a listener nods a little into someone else's line.

**The check** (`MIDTOWN.theatre2.show.check()`, once Theatre 2 has loaded): the blocking's format, items, places, poses;
nobody walking faster than a run; at 200 seconds through the show nobody inside a piece of the set (as the movers stand
then; seated, hidden, climbing in or out, and the office and the car through their doorways excepted) or within 0.42 m of
another (in the elevator car they crowd in); the people seek-equivalent at 20 random seconds (posed straight there, against
played up to it). `MIDTOWN.theatre2.people.check(3000)` samples more finely; `.map(t)` draws the free floor and who is where
as text; `.path(a, b, t)` finds a walk; `.pose(id, t)`; `.recompile()` after editing the JSON in the console.

**Two of the set's collision boxes are its pieces' outer bounds, not their feet**: the sitting bear's 2.2 m box and the
tree's 1.24 m box together shut the elevator off from the rest of the floor. The five walk the bear at 0.52 of its box and the
tree at 0.4 (and the horse's rockers at 0.85): `T2P_SHRINK` (0.62 for the bear already closes the way to the elevator). Swept
(2026-12-21, 4000 samples against the bear's visible feet at 0.62, the tree's boughs at 0.55, the horse at 0.9): five brief brushes
on the way to and from the elevator, nobody standing in a piece. (The three set places that stood inside the shelves were moved
out on 2026-12-21.) Since the longer evening (2026-12-21) the bear sits on the apron's down-right corner beyond the train's trestle (scaled 0.78)
and the tree is smaller and further stage left, so neither boxes the elevator in any more; the shrinks are kept (harmless). Dez
climbs over the trestle to the bear (`direct`).

## The Heist's running order (2026-12-21, the longer evening)

| # | Item | Kind | Recording | Tail | Seconds | Overlays, effects |
|---|---|---|---|---|---|---|
| 1 | Scene 1: Closing time | scene | hp-s1a-closing-time.mp3 | 0.0 | 63.223 |  |
| 2 | The Plan | song | hp-01-the-plan.mp3 | 0.0 | 176.92 | line at 50.65 |
| 3 | Scene 1: the clunks | scene | hp-s1b-after-the-plan.mp3 | 6.0 | 14.619 | clunk 0.0, clunk 1.2, clunk 2.5 |
| 4 | Scene 2: Locked in | scene | hp-s2a-locked-in.mp3 | 0.0 | 39.601 |  |
| 5 | Locked In | song | hp-02-locked-in.mp3 | 0.0 | 160.68 | line at 54.6, line at 127.0 |
| 6 | Scene 2: Eleven o'clock | scene | hp-s2c-eleven-oclock.mp3 | 0.0 | 70.068 |  |
| 7 | What We're Owed | song | hp-08-what-were-owed.mp3 | 0.0 | 205.12 |  |
| 8 | Scene 2: Places | scene | hp-s2b-places.mp3 | 0.0 | 9.781 | door 0.0, keys 1.0 |
| 9 | Scene 3: The night guard | scene | hp-s3a-the-night-guard.mp3 | 0.0 | 56.487 | sneeze 50.1 |
| 10 | Forty Years of Nights | song | hp-03-forty-years-of-nights.mp3 | 0.0 | 212.44 | line at 165.8 |
| 11 | Scene 3: He knows | scene | hp-s3b-he-knows.mp3 | 1.0 | 22.319 |  |
| 12 | Scene 3: Quarter past twelve | scene | hp-s3c-quarter-past-twelve.mp3 | 0.0 | 53.31 | steps 33.63 |
| 13 | Quiet as a Mouse | song | hp-09-quiet-as-a-mouse.mp3 | 0.0 | 178.32 | line at 45.3, line at 99.9, blocks 43.75, boing 98.3, chuff 102.6 |
| 14 | Scene 3: Mr. Pemberton's office | scene | hp-s3d-the-office.mp3 | 6.0 | 58.381 | steps 0.0, creak 13.27 |
| 15 | Scene 4: The safe | scene | hp-s4a-the-safe.mp3 | 0.0 | 29.359 | clock 20.89 |
| 16 | Left Thirty-One | song | hp-04-left-thirty-one.mp3 | 0.0 | 178.8 | line at 144.1 |
| 17 | Scene 4: The fruitcake | scene | hp-s4b-the-fruitcake.mp3 | 0.0 | 27.881 | creak 1.0, click 18.77 |
| 18 | Scene 5: Caught | scene | hp-s5a-caught.mp3 | 0.0 | 97.461 |  |
| 19 | Inside Job | song | hp-05-inside-job.mp3 | 0.0 | 211.36 | line at 134.6 |
| 20 | Scene 5: The timer | scene | hp-s5b-the-timer.mp3 | 8.0 | 15.916 | truck 0.0 |
| 21 | Scene 5: Five o'clock | scene | hp-s5c-five-oclock.mp3 | 0.0 | 70.439 | clock 3.0, snore 39.64 |
| 22 | Paper and String | song | hp-10-paper-and-string.mp3 | 0.0 | 202.12 |  |
| 23 | Scene 5: Before seven | scene | hp-s5d-before-seven.mp3 | 8.0 | 45.265 | sneeze 33.93 |
| 24 | Scene 6: Christmas morning | scene | hp-s6a-christmas-morning.mp3 | 0.0 | 32.832 |  |
| 25 | What We're Owed (reprise) | song | hp-11-whats-owed-reprise.mp3 | 0.0 | 70.6 |  |
| 26 | Scene 6: Bell, Elevators | scene | hp-s6b-bell-elevators.mp3 | 0.0 | 28.417 | clunk 14.89, clunk 22.09, clunk 23.29, clunk 24.59 |
| 27 | Christmas Morning at Pemberton's | song | hp-06-christmas-morning.mp3 | 0.0 | 193.68 | line at 83.3, line at 143.35 |
| 28 | The empty store | scene | — | 50.0 | 50.0 | chuff 16.0, truck 36.0 |
| 29 | Bows: The Plan (reprise) | song | hp-07-bows-reprise.mp3 | 0.0 | 68.48 | ding 8.0, ding 15.0, ding 22.0, ding 29.0, ding 36.0, ding 42.8 |

**44 min 3.9 s** (29 items, 11 songs; it ran 28 min 15.2 s, 19 items, until the longer evening of 2026-12-21: Jack, "lengthen it.
whatever you think is best"). Added: Scene 2 at eleven o'clock and *What We're Owed* (Marge's "why", each of the four a verse);
Quarter past twelve, *Quiet as a Mouse* (the office door on tiptoe with Walter on the floor below: two written stops for the blocks
and the jack-in-the-box, the train in the break) and Mr. Pemberton's office (the desk diary: "Collect from S. first"); five o'clock,
*Paper and String* (Fitch's song at the counter; Walter joins) and Before seven; Christmas morning split at "step four" for
*What We're Owed (reprise)* (Dez, then Marge). The script doc holds the new scenes and lyrics. Silent tails: after the clunks
(6 s), after He knows (1 s), after the office (6 s: to two in the morning, the lamp), after the timer (8 s: to five o'clock, the
throne back), after Before seven (8 s: to nearly seven, the parcels piled, the windows before dawn). The empty store has no
recording. Cues are keyed to the lines' times in the index where the script ties business to a line, and to the songs' sections.
