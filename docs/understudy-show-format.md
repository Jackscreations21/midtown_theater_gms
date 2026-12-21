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
    { "act": 1, "seconds": 1526.4, "items": [ { "id", "kind", "title", "file", "seconds", "order" } … ] },
    { "act": 2, "seconds": 1213.4, "items": [ … ] }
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
| `id` | `und-NN` for a song (NN = 01…19), `und-spoken-actA-sceneS` for a spoken scene. Unique. |
| `kind` | `"song"` or `"scene"` (a spoken scene — dialogue, no music). |
| `title` | The song's title, or `Act One, Scene 3` for a scene. |
| `file` | Path from the repository root. |
| `seconds` | Measured duration of the encoded file (`ffprobe`), to 0.1 s. |
| `order` | The production's running-order number. Songs are 10, 20 … 190; scenes sit between them (25, 35, 45, 48, 58, 68, 78, 88, 95 in Act One; 98, 121, 145, 155, 185, 195 in Act Two). Act One is 10–95, Act Two is 98–195. |
| `instrumental` | Present and `true` on the four songs with no sung version (01, 11, 14, 16). Absent otherwise. |

## Notes

- Song files are the **sung** versions where one exists, stored under the plain slug
  (`und-02-load-in.mp3` is the sung take).
- Two scenes are single lines (Act Two scenes 2 and 3, about 1.5 s each) — that is the real length,
  not a broken file.
- Timing in the game comes off the frame `dt` and the audio element's clock; `seconds` is for
  scheduling and progress display, not a substitute for the `ended` event.
- If audio is re-encoded or replaced, re-measure `seconds` and the act / running-time totals.

## How the game plays it (`midtown.html`, THE UNDERSTUDY'S EVENING)

`PRODUCTIONS.understudy` names this file as its `playlist`. At load each item becomes a track of the show clock
(`MIDTOWN.show`): `1-01` … `1-18` for Act One, `2-01` … `2-16` for Act Two (act, then place in the act), its length the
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
  - **Sarajevo is a hold:** 2.5 s after the last item ends (`UCL_AT.hold`: the "One more" look, the company in the scene's
    last picture, before the blackout at +3) the show's clock stops while the song plays; its end lets the clock go on, so the
    blackout, the bows (from +8), their lights, people and applause follow exactly as before. The applause waits for the song.
  - **Wizards rides the clock** from 96 s after the last item ends (`UCL_AT.wiz`, the "Curtain" cue, after the full company's
    bow), so a seek lands in it. The house starts to go home on its first note (the stalls and street doors open), and the
    night after the show starts 2 s after its last note (`UCL_AT.after`) instead of 17 s after the last item.
  - Pause, Stop, a seek, the volume, where the camera stands and slow motion (Wizards only; the hold plays at 1×) are followed
    every frame (`uclSync`); a song that will not load or play is given up after 20 s with one warning, and the evening goes
    on. The Day panel's clock and Skip-to times include the songs' real lengths.
  - Without them, nothing plays and the end is as before (`undClosingCues()` is still called once as the last item ends).
  - Console: `MIDTOWN.show.closing` (state), `.closingAt(sec)` (into the hold at a second of the song), `.pickClosing()`.
- **Checks:** `await MIDTOWN.show.evenCheck()` (items against tracks, sums, every file answers); `MIDTOWN.show.evening` is the
  live state (phase, item, recording time, house music, intermission, place).
- **Lighting cues** are not part of this file. A cue list in THE SHOW's format (`docs/archive/hamilton/hamilton-cues-format.md`)
  can name these track ids.
