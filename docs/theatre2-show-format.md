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
  "audioReady": false,          // true once the recordings are committed (only read on *.github.io: see "Recordings")
  "items": [ { "id", "kind", "title", "file", "seconds", "order", "estimate"? } … ],
  "cues":  [ { "item", "at", "call", "args"?, "rate"?, "fade"?, "note"? } … ],
  "seconds": 1917.4             // the items' seconds added up
}
```

### An item

| Field | Meaning |
|---|---|
| `id` | Unique. `hp-01` … `hp-07` for the songs (the seventh is the bows), `hp-s1` … `hp-s7` for the spoken scenes. |
| `kind` | `"song"` or `"scene"` (spoken, or stage business with no words). |
| `title` | What the panel shows. |
| `file` | Its recording, from the repository root, under `assets/audio/pembertons/` (`.mp3`). A song's file is its sung take under the plain slug (`hp-01-the-plan.mp3`), as The Understudy's. |
| `seconds` | Its length. The items play end to end in array order, no gaps: item *n* starts where *n − 1* ends. When a recording is replaced, re-measure (`ffprobe`) and update `seconds` and the top-level `seconds`; the cues need no change unless the music moved. |
| `order` | Its running-order number (10, 20, …). |
| `estimate` | On a scene whose length is a guess: how it was made (words at ~150 a minute plus the stage business). |

### A cue

| Field | Meaning |
|---|---|
| `item` | The item it belongs to. |
| `at` | Seconds from the item's start. **Negative counts back from the item's end** (`-3` is three seconds before it ends), so a cue that belongs to an ending stays on it when the recording's length changes. Clamped to the item. |
| `call` | One of the set's calls (below). |
| `args` | The call's arguments. |
| `rate` | `train` only: loops of the track per second (0 stops it). |
| `fade` | Seconds the change takes. Numbers fade (a door opening, a dawn's `k`); a state, a bulb, a toy's light or the beam change at once. |
| `note` | What it is, in the script's words. Not read by the game. |

### The calls (the set module's api: `assets/pembertons/scenery.js`, `docs/pembertons-scenery.md`)

The names are the module's own, as built on branch `heist` on 2026-12-21. Without the module the game drives a stand-in
with the same calls (it records them and shows nothing).

| Call | Args | The channel it sets |
|---|---|---|
| `state` | `name`, `k` | the look: `open`, `closing` (k 0…1: the banks going out front to back), `night`, `lamp`, `caught`, `alive`, `dawn` (k 0…1: blue → rose → gold), `bows` (k 0 the curtain call … 1 down to one lamp), `blackout`. A `fade` on the same look runs its `k`; a new look starts its `k` from 0 |
| `train` | (`rate`) | the train: its place round the loop is the rate integrated over time (`train(t)` gets the place 0…1, `trainOn` whether it moves) |
| `bearHead`, `officeDoor`, `safeDoor`, `throne`, `rug`, `floorSafe`, `elevator`, `toyChest`, `toysAll`, `toysBow`, `parcels`, `gladysRibbon` | `k` 0…1 | that piece |
| `floorDial` | `n` (4 = the fourth floor, 0 = L) | the elevator's floor dial |
| `elevatorBulb` | `'off'`, `'red'`, `'green'` | the bulb over the elevator |
| `clock` | hours (21.0 = 9 pm, 26.0 = 2 am) | the time clock by the elevator (fades: its hands run) |
| `toy` | `name`, `on` | a toy lamp: `dollshouse`, `train` (its headlamp), `star`, `robots`, `carousel`, `tree`, `shelves`, `chasers` |
| `toyMotion` | `name`, `k` | `soldiers` (−1…1, heads turning), `jack` (0…1), `horse` (−1…1, the rock), `carousel` (turns); `dance` with a `rate` (cycles a second): `k` is the amplitude, the phase runs with the show's second |
| `snow` | `on` | the snow past the windows |
| `flashlight` | `from`, `to`, `on` | Walter's beam: two of the set's places (`api.places`: `stairwell-door`, `bear-front`, `safe-kneel`, …), `name@dy` lifting one dy m off its floor (default: 1.35 m for the hand, 1.0 m for the target) |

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
- **Recordings.** Fetched whole into memory when wanted (the item playing and the next). Which exist is read off the folder
  listing of the local server (so a missing one is never requested, never a 404 in the console; looked for again every
  minute while in Theatre 2, so a song copied in is picked up); on GitHub Pages, which has no listing, `audioReady: true`
  says they are all there. A missing one: its item runs its `seconds` in silence. Heard only in Theatre 2 (THE BUILDING).
- **Console:** `MIDTOWN.theatre2.show` — `state`, `play()`, `pause()`, `stop()` (to the top, held), `seek(t)` (seconds of the
  show), `item(i | id)`, `load()`, `back()` (Theatre 2's clock back to real time), `stateAt(t)`, `check()`, `api` (the set or
  its stand-in), `audio`. `MIDTOWN.theatre2.day` — `state`, `times`, `at(date)`, `set('HH:MM')`, `people` (empty: the crews,
  cast and audience are a later job).

## The Heist's running order (2026-12-21)

| # | Item | Kind | Seconds | How |
|---|---|---|---|---|
| 1 | Scene 1: Closing time | scene | 120 | estimate |
| 2 | The Plan | song | 176.9 | measured |
| 3 | Scene 2: Locked in | scene | 95 | estimate |
| 4 | Locked In | song | 160.7 | measured |
| 5 | Scene 3: The night guard | scene | 115 | estimate |
| 6 | Forty Years of Nights | song | 212.4 | measured |
| 7 | Scene 4: The safe | scene | 75 | estimate |
| 8 | Left Thirty-One | song | 178.8 | measured |
| 9 | Scene 5: Caught | scene | 150 | estimate |
| 10 | Inside Job | song | 211.4 | measured |
| 11 | Scene 6: Christmas morning | scene | 110 | estimate |
| 12 | Christmas Morning at Pemberton's | song | 193.7 | measured |
| 13 | The empty store | scene | 50 | estimate |
| 14 | Bows: The Plan (reprise) | song | 68.5 | measured |

31 min 57 s. The script says about 45 minutes: the spoken scenes, timed at 150 words a minute with the stage business
added, come to under 12 minutes; real performances (laughs, slower comedy timing) would be longer. The dialogue that follows
a song in the script (its tag) opens the next scene item. The song cues sit on the songs' own sections, read off each
song's score file (`Music\Claude Songs\pembertons\hp-0N-…\hp-0N-….json`: tempo and bars).
