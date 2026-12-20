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
| `closing.note` | The two real-recording cues after the show are **not** in this file or this repository (copyrighted recordings). |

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
