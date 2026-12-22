# `assets/understudy-show.json` — the running order of "The Understudy"

The whole evening of the original musical *The Understudy* as data: what plays before the show, the
two acts item by item, the intermission, and what is deliberately left out. The game plays the items
of each act in array order, one after the other. All audio it names is original work and lives in
`assets/audio/understudy/` (MP3, 128 kbps, stereo, 44.1 kHz).

## Shape

```jsonc
{
  "version": 1,
  "title": "The Understudy",
  "preshow":      { "tracks": [ { "file", "seconds" } … ], "loop": true, "gain": 0.35, "seconds": 830.5 },
  "intermission": { "minutes": 15, "tracks": [ …same seven… ], "loop": true, "gain": 0.35 },
  "acts": [
    { "act": 1, "seconds": 1553.0, "items": [ { "id", "kind", "title", "file", "seconds", "order" } … ] },
    { "act": 2, "seconds": 1213.3, "items": [ … ] }
  ],
  "runningTime": { "act1Seconds", "intermissionSeconds", "act2Seconds", "performanceSeconds", "totalSeconds" },
  "closing": { "note": "…" }
}
```

## Fields

| Field | Meaning |
|---|---|
| `version` | Format version. `1`. |
| `preshow.tracks` | The seven house-music pieces (`und-pre-01` … `und-pre-07`), in play order. Each has `file` and `seconds`. |
| `preshow.loop` | `true`: when the last track ends, start again at the first, until the show starts. |
| `preshow.gain` | Playback volume 0–1 for house music (`0.35` — background level). |
| `preshow.seconds` | Length of one pass through the seven tracks. |
| `intermission.minutes` | Length of the interval after Act One (`15`). The same track list plays, looped, at the same gain. |
| `acts[].act` | `1` or `2`. |
| `acts[].seconds` | Sum of that act's item `seconds` (no gaps between items are counted). |
| `acts[].items[]` | The act's items, already sorted by `order`. Play them in array order. |
| `runningTime` | `performanceSeconds` = act 1 + act 2; `totalSeconds` adds the intermission. Preshow is not counted. |
| `closing.note` | The two real-recording cues after the show are **not** in this file or this repository (copyrighted recordings). The game plays the owner's own copies when they are on his computer: see "Closing" below. |

### An item

| Field | Meaning |
|---|---|
| `id` | `und-NN` for a song (NN = 01…19), `und-spoken-actA-sceneS` for a spoken scene, with a letter after it where a number cuts the scene's dialogue in two (below). Unique. |
| `kind` | `"song"` or `"scene"` (a spoken scene — dialogue, no music). |
| `title` | The song's title, or `Act One, Scene 3` for a scene (`Act One, Scene 4 (continued)` for the part after its number). |
| `file` | Path from the repository root. |
| `seconds` | Measured duration of the encoded file (`ffprobe`), to 0.1 s. |
| `order` | The production's running-order number. Songs are 10, 20 … 190; spoken clips sit between them (25, 35, 45, 48, 52, 58, 64, 68, 74, 78, 84, 88, 92, 95 in Act One; 98, 105, 121, 145, 155, 165, 175, 185, 195 in Act Two). Act One is 10–95, Act Two is 98–195. |
| `instrumental` | Present and `true` on the four songs with no sung version (01, 11, 14, 16). Absent otherwise. |

## Notes

- Song files are the **sung** versions where one exists, stored under the plain slug
  (`und-02-load-in.mp3` is the sung take).
- Several clips are a single line (Act Two scenes 1b, 2, 3 and 4b, 1.4–5 s) — that is the real length, not a broken
  file.
- **One clip, one stretch of dialogue (2026-12-21).** A spoken clip holds exactly the lines between two numbers (or
  before the first / after the last of an act), so it plays between the right two items. Where the script's scene has
  dialogue on both sides of a number, the scene has two clips: the one at the old clip's place keeps the old id, the
  other takes a letter — `b` when it comes after the number (`und-spoken-act1-scene4b`, after *The Story So Far*), `a`
  when it comes before (`und-spoken-act2-scene5a`, between *Key Change* and *Under the Lights*). So far: Act One scenes
  4, 5, 6, 7 and 8, Act Two scenes 1 and 4 have a `b`; Act Two scene 5 has an `a`. Dialogue the script places inside a
  number (between its verses) plays just after the number (Act One 8b: inside *Not Me*; Act Two 2: inside *Stage
  Fright*; 4: inside the *Lightning* reprise; 6: inside *One More Encore*). The exception is the auditions inside
  *Somebody Who Knows the Part* (Bev, Glenda, Kyle, Vivienne, Mrs. Lindqvist): the sung recording has no room for them,
  so they end Act One scene 7's clip, just before the number; their staging is still in the number.
- The spoken clips are Kokoro text-to-speech, one fixed voice per character (the owner's folder
  `Downloads\understudy\spoken\`, `voices.txt`; Kyle `am_eric` 1.08 and Mrs. Lindqvist `af_nova` 1.04 since
  2026-12-21). The clips rebuilt on 2026-12-21 have each line's start time in that folder's `INDEX.json`.
- **Everything keyed by an item id and a time** (the blocking's waypoints and items, the choreography's `scenes` and
  `beats`, the lighting's cues, looks and follow spot, the set file's events) names these ids; each of those files'
  `trackIds` maps them to the compiled tracks. When a clip is re-cut, its timed data goes with it (as a fraction of its
  length where it was written that way) and the `trackIds` maps are rebuilt.
- Timing in the game comes off the frame `dt` and the audio element's clock; `seconds` is for
  scheduling and progress display, not a substitute for the `ended` event.
- If audio is re-encoded or replaced, re-measure `seconds` and the act / running-time totals.

## How the game plays it (`midtown.html`, THE UNDERSTUDY'S EVENING)

`PRODUCTIONS.understudy` names this file as its `playlist`. At load each item becomes a track of the show clock
(`MIDTOWN.show`): `1-01` … `1-23` for Act One, `2-01` … `2-19` for Act Two (act, then place in the act), its length the
item's `seconds`. The first item of Act Two carries the engine's act break ("Intermission").

- **Transport:** the Show panel, the desk screens and the prompt desk work as for any production. `MIDTOWN.show.seek('1-06', 30)`
  or by the item's own id, `MIDTOWN.show.seek('und-04', 30)` / `.item('und-04', 30)`. The clock adds a silent 10 s before each
  act and 10 s after Act One (the engine's lead-ins and tail).
- **Recordings:** each item's MP3 is fetched whole into memory the first time it is wanted (the one playing and the next), so a
  seek inside an item works on a server without Range requests. The audio element's time is the clock; its `ended` event
  starts the next item.
- **House music:** `preshow.tracks` loops at `preshow.gain` while the show is on, not playing and at its top (opening the Show
  panel does that); `intermission.tracks` the same through the act break. Play fades it out over 2.5 s.
  `MIDTOWN.show.houseMusic(false)` silences it; `.houseMusicNext()` skips a piece.
- **Intermission:** `intermission.minutes` counts down off the frame clock; at 0 Act Two starts by itself (unless the prompt
  desk is calling the show). Play starts it early; `MIDTOWN.show.intermission(seconds)` sets what is left.
- **Where it is heard:** in the Van Wezel only: full in the auditorium and on stage, 0.45 under the stage, 0.3 in the foyer,
  fading to nothing 20 m outside the building.
- **Closing (THE CLOSING SONGS, `UCL` in `midtown.html`):** the script's two Trans-Siberian Orchestra recordings,
  "Christmas Eve/Sarajevo 12/24" and "Wizards in Winter", are commercial recordings: never committed, never on Pages. They
  play only when the owner's own copies are found, in this order: two files chosen with the Show panel's **"Choose my two
  closing songs…"** (File System Access handles kept in IndexedDB under `understudy-closing-handles`, read from his disk,
  never uploaded; a browser without the picker gets a plain file input for the visit), or the git-ignored folder
  `assets/audio/local/` (`und-closing-1-sarajevo.mp3`, `und-closing-2-wizards.mp3`) on his own server. The folder is looked
  for once at load through `assets/audio/`'s listing (python's http.server), so a missing file is never requested (no 404);
  on `*.github.io` nothing is requested at all. Found files are read whole into Blobs.
  - **The end with them (2026-12-21, the owner: "bows then the cast plays wizards in winter then they go off and christmass
    eve thing plays", "maek house light come on after wizards in winter").** Everything rides the show's own clock, the last
    item's open tail; nothing holds it. In seconds after the last item ends (`uclTail()`):
    - 0 … +101: the last picture, the blackout and the bows exactly as without the songs (their lights, people, applause).
    - +101 (`UCL_AT.wiz`): **the encore.** The company perform "Wizards in Winter" to the recording (3:06): the band at their
      instruments as in One More Encore (Tiny back on the drum riser), Dot front and centre on guitar, the rest where the bows
      left them, a routine per body and section on the recording's beat (148.3 bpm from 1.30 s, measured off the file; the big
      hits at 52.4, 99.95 and 148.9 s; the last chord at 182.45 s), the house seated. Its own light (ice blues and whites,
      sweeping movers, the blinders bumped on the hits, lasers, snow over the house), then a short blackout.
    - Its end (+286.8): the company wave and walk off into the wings in single file; the **house lights come up over 3 s**; the
      house stands and applauds.
    - +289.8 (`UCL_AT.gap` after it): **going home.** "Christmas Eve/Sarajevo 12/24" (3:23) plays, the audience start to leave on
      its first note (the stalls and street doors opened), the empty stage in a soft warm wash with the curtain up.
    - Its end + 2 s (+495.0, `UCL_AT.after`): **the night** (`undNightEnd`). The Day panel, the Skip-to box ("Encore: Wizards in
      Winter", "Going home") and schedule mode count these real lengths.
    - **The night reset (2026-12-22, Jack: "make it so they do reset the stage as soon as all the audience is gone").** As the
      night starts the reset's deck crew walk to their wing spots (the fly crew are at the rail). The moment the last of the
      audience is out of the auditorium (THE AUDIENCE's own state: nobody seated or still inside the back wall on the way out),
      or at 10 minutes into the night if a straggler holds it (`UND_NRESET.cap`), or at once in a practice, the crew put Act
      Two's stage back to Act One's: the interval's changeover run backwards (its working span, 12.5 minutes, the same crew code,
      fly speeds and pit lift — down, re-dressed, up). With the closing songs the house is empty ~2.7 minutes into the night
      (a weekday at 19:30: the reset ~8:49–9:01 pm). Then the crew's strike, sweep, ghost light and home; the cast leave as
      before. The next morning finds the stage set (the crew's walk round the pieces is a check only); a stage left by his
      Play on a dark day is still reset in the morning. After a matinee the reset runs between the shows (~3:12–3:24 pm, the
      evening's doors at 7:00). Skip to "Techs reset the stage" (After the show; Between shows after a matinee) lands at its
      start. `MIDTOWN.vanWezel.day.nightReset` (its start, the house's count, the cap), `.nightCheck()` (played and landed).
    With only Wizards: the same with no going-home music (the night 22 s after the encore). With only Sarajevo: the company
    wave and go off at +101 and it plays at +104.
  - The recordings play at the clock's place, and while one plays the clock is drawn to it (a drift over 1 s re-seats the
    recording instead), so the encore's moves stay on the beat. Pause, Stop, a seek, slow motion, the volume, where the camera
    stands and a hidden tab (walked forward when it comes back) are all followed every frame (`uclSync`). A song that will not
    play stays silent with one warning; the evening keeps its shape.
  - Without them the end is exactly as before (the house going home and the night at +17), and the Show panel and the HUD say
    so with a **"Choose my two closing songs…"** button beside the line; the Show panel also has a one-line hint at its top.
  - Console: `MIDTOWN.show.closing` (state: the songs, the shape, the encore's cues, the element), `.closingAt('wiz' | 'sar', s)`
    (a seek into either), `.pickClosing()`.
- **Checks:** `await MIDTOWN.show.evenCheck()` (items against tracks, sums, every file answers); `MIDTOWN.show.evening` is the
  live state (phase, item, recording time, house music, intermission, place).
- **Lighting cues** are not part of this file. A cue list in THE SHOW's format (`docs/archive/hamilton/hamilton-cues-format.md`)
  can name these track ids.
