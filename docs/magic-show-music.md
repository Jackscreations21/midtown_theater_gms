# The magic show's music

Original music for the magic show (2026-12-31): *"it was never just silent in the show there was always some kind of mysterious music playing"*.
Ten loops, five endings, three stings and seven pieces cut to a fixed map, in `assets/audio/magic-show/`; which plays where, and every tempo and time, is in `underscore.json` there. It gives nothing away: files are named by mood.

## Two kinds

- **Talk beds** (about -20 LUFS, a dip left in the middle for a voice, no tune): `hush` slow and dark, `sly` light and ticking, `stroll` a dry slow swing, `glass` sparse and uneasy (five beats to the bar), `glow` warm, for the bows and the way out.
- **Performance pieces** (about -17 LUFS, a tune, builds, a break), for a number done to music: `swagger` cards, `trance` mind, `brink` danger, `soar` the grand one, `rush` the four fast introductions.

| Loop | Seconds | bpm | Bars | Key |
|---|---|---|---|---|
| `hush` | 106.667 | 72 | 32 | D minor |
| `sly` | 92.308 | 104 | 40 | D minor |
| `stroll` | 83.478 | 92 | 32 | D minor |
| `glass` | 80.000 | 60 | 16 of 5 | D minor, wandering |
| `glow` | 91.429 | 84 | 32 | D major |
| `swagger` | 102.857 | 112 | 48 | D minor |
| `trance` | 96.000 | 100 | 40 | D minor |
| `brink` | 106.667 | 126 | 56 | D minor |
| `soar` | 109.091 | 88 | 40 | D major |
| `rush` | 103.784 | 148 | 64 | D, F, A flat, B minor, and D again |

They are one family, so they cross into each other: all begin and end on D, and one figure of four notes (D A B flat E, a note for each magician) is in every one or in its button; in `soar` its third note is raised, and in `glow` it is raised and comes to rest.

## Setting a number to a piece

- A piece is built in **phrases of eight bars**. Every phrase begins with a hit, and the last two beats before it are left open for it. Times: `about.loops[id].hits`; the larger ones `bigHits`; what each phrase is, `phrases`.
- The top of the loop is the biggest hit, so going round is itself a hit.
- **To end**: on any phrase line stop the loop and play its button (`<id>-button.mp3`) at that moment. All five buttons are on D. In `rush` use the top of the loop (103.784): elsewhere the piece is in another key.
- `rush` is four turns of sixteen bars (25.946 s each), one for each introduction, each a minor third higher than the last.
- **The stings** (`sting-reveal`, `sting-blackout`, `sting-flick`) can go over any of it, best over the beds on D.

## Cut to a map: `cues`

Played once, from the first second of their number, never looped. The first two are at 120 bpm, a bar of 2.0 s.

- **`rush-intro`** (150 s, for `fa-01b`): the material of `rush`, a section for each of the four, each a minor third higher, and home to D for the largest. Hits at 12, 16, 28, 36, 42, 46, 52, 62, 63, 64, 65, 67, 67.5, 68, 68.5, 72, 100 and 122 s; the biggest 52, 72 and 100, and 100 is the biggest of all.
  It is held and quiet from 114 for the line at 118, hits at 122, and is a quiet bed under the welcome from 124 until a small button at 146.
  From 102 to 112 the low and the middle are thinned out and the tune goes up, to leave room for a loud sound on the stage.
- **`link`** (90 s, for `fa-splice`): gentle, D major. A soft hit every 16 s; also marked at 20, 44, 52 and 60; the last chord is at 84.

| Piece | Seconds | bpm | Hits (the biggest in bold) | Button | What it is |
|---|---|---|---|---|---|
| `iron` | 150 | 96 | 20, 40, 60, 80, 100, **120** | 140 | machinery, heavier and heavier. At 100 everything stops: silence to 101.25, then it goes on |
| `mirror` | 170 | 72, in three | 20, 60, 80, 100, 120, **140** | 160 | glassy, slow, uneasy |
| `brass` | 130 | 120 | 16, 48, 56, 64, 72, **96**, 112 | 124 | bright and cheeky |
| `court` | 130 | 132, swung | 14.55, 43.64, 58.18, 72.73, **101.82** | 116.36 | a dance; a short tag after the button, silent from about 124 |
| `sky` | 140 | 108 | 17.78, 53.33, 88.89, **106.67** | 124.44 | wide and rising; straight after 106.67 almost nothing but air |

The times are those of the show's table. If a time moves there, the piece has to be cut again (`cues.py`, `cues2.py`).

## The join

A loop runs from 0 to `seconds` exactly. The file carries a tenth of a second more (the top again), so that the coder is not at its end there: loop on `seconds`, never on the length of the file.
There is no fade in it: each instrument's tail was folded back onto the start, and the reverb and every filter and level stage are circular, so the end runs into the start as any two neighbouring samples do.

## How it was made

Written as note lists in Python and rendered with the GeneralUser GS SoundFont (credit and licence: `assets/README.md`); sub pulses, booms, ticks and risers are computed. The scripts and the uncompressed files are the owner's, outside the repository, in `Music/Claude Songs/magic-underscore` (`engine.py`, `beds.py`, `pieces.py`, `cues.py`, `cues2.py`, `deliver.py`, `deliver_cues.py`, `deliver_five.py`).
It was balanced and checked by measurement (loudness, peaks, spectrum, the join of each decoded file). **Nobody had listened to it when this was written.**
