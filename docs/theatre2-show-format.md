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
| `clip` | The recording's own length (s, measured with `ffprobe`). `MIDTOWN.theatre2.show.audioCheck()` decodes every file and fails one more than 0.05 s off. |
| `tail` | Silent seconds after the recording for stage business it does not hold (a scene change): `seconds` = `clip` + `tail`. An item with `file: null` (the empty store) is all tail. |
| `seconds` | Its length. The items play end to end in array order, no gaps: item *n* starts where *n − 1* ends. |
| `order` | Its running-order number (10, 20, …). |
| `guide` | A song's take without words (`…-guide.mp3`), kept beside it; never played. |
| `overlays` | In-song spoken lines: `[{ file, at, clip, gap: [from, to], note }]` — a second recording played on top of the song from `at` s into it, in its own audio element under the same gate, clock and seek rules. `gap` is the stop or vamp the score leaves for it (read off the song's score, `hp-0N-….json`: form, bars, tempo); the check fails an overlay outside its gap or outside the song. |
| `sfx` | Sound effects in the gaps the recordings leave for them: `[{ at, sfx, secs, n?, far?, note }]`, `sfx` one of `clunk` (the time lock; `far` 0 near … 2 far away), `clock` (`n` strokes), `door`, `keys`, `sneeze`, `creak`, `click` (the torch), `chuff` (the toy train), `truck` (Captain Cone's tune: six notes and an answer, made for this show), `ding` (the elevator). Made in the page with WebAudio (no files), started when the show's second crosses `at` while playing in step (a seek into the middle of one stays silent), at the Show panel's volume × Theatre 2's level. `MIDTOWN.theatre2.show.sfx(name)` plays one. |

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

## The Heist's running order (2026-12-21, the real recordings)

| # | Item | Kind | Recording | Tail | Seconds | Overlays, effects |
|---|---|---|---|---|---|---|
| 1 | Scene 1: Closing time | scene | hp-s1a-closing-time.mp3 | 0.0 | 63.223 |  |
| 2 | The Plan | song | hp-01-the-plan.mp3 | 0.0 | 176.92 | line at 50.65 |
| 3 | Scene 1: the clunks | scene | hp-s1b-after-the-plan.mp3 | 0.0 | 8.619 | clunk 0.0, clunk 1.2, clunk 2.5 |
| 4 | Scene 2: Locked in | scene | hp-s2a-locked-in.mp3 | 0.0 | 39.601 |  |
| 5 | Locked In | song | hp-02-locked-in.mp3 | 0.0 | 160.68 | line at 54.6, line at 127.0 |
| 6 | Scene 2: Places | scene | hp-s2b-places.mp3 | 0.0 | 9.781 | door 0.0, keys 1.0 |
| 7 | Scene 3: The night guard | scene | hp-s3a-the-night-guard.mp3 | 0.0 | 56.487 | sneeze 50.1 |
| 8 | Forty Years of Nights | song | hp-03-forty-years-of-nights.mp3 | 0.0 | 212.44 | line at 165.8 |
| 9 | Scene 3: He knows | scene | hp-s3b-he-knows.mp3 | 6.0 | 27.319 |  |
| 10 | Scene 4: The safe | scene | hp-s4a-the-safe.mp3 | 0.0 | 29.359 | clock 20.89 |
| 11 | Left Thirty-One | song | hp-04-left-thirty-one.mp3 | 0.0 | 178.8 | line at 144.1 |
| 12 | Scene 4: The fruitcake | scene | hp-s4b-the-fruitcake.mp3 | 0.0 | 27.881 | creak 1.0, click 18.77 |
| 13 | Scene 5: Caught | scene | hp-s5a-caught.mp3 | 0.0 | 97.461 |  |
| 14 | Inside Job | song | hp-05-inside-job.mp3 | 0.0 | 211.36 | line at 134.6 |
| 15 | Scene 5: The timer | scene | hp-s5b-the-timer.mp3 | 8.0 | 15.916 | truck 0.0 |
| 16 | Scene 6: Christmas morning | scene | hp-s6a-christmas-morning.mp3 | 0.0 | 61.227 | clunk 47.7, clunk 54.9, clunk 56.1, clunk 57.4 |
| 17 | Christmas Morning at Pemberton's | song | hp-06-christmas-morning.mp3 | 0.0 | 193.68 | line at 83.3, line at 143.35 |
| 18 | The empty store | scene | — | 50.0 | 50.0 | chuff 16.0, truck 36.0 |
| 19 | Bows: The Plan (reprise) | song | hp-07-bows-reprise.mp3 | 0.0 | 68.48 | ding 8.0, ding 15.0, ding 22.0, ding 29.0, ding 36.0, ding 42.8 |

**28 min 9.2 s.** The script says about 45 minutes; the recordings are what they are (the spoken scenes
were voiced at a brisk pace and hold their own pauses for the business the index lists). Two tails make room for the scene
changes the recordings do not hold: after "He knows" (6 s: the time skips to two, the office door opens, the lamp) and after
the timer (8 s: the throne back, the parcels piled, the windows before dawn). The empty store has no recording. Cues are
keyed to the lines' times in the index where the script ties business to a line, and to the songs' sections.
