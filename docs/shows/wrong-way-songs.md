# "Wrong Way" — the nine recordings you supply yourself

Act Two of *Wrong Way* (`docs/shows/wrong-way-script.md`) is played to nine recordings by Sublime. They are
commercial recordings: **they are never committed to this repository, never put on GitHub Pages, and never
downloaded by Claude.** You put your own copies on your own computer, in one folder, under fixed names, and the
show file (`assets/wrong-way-show.json`) points at them there.

## Where they go

```
assets/audio/local/wrong-way/
```

`assets/audio/local/` is in `.gitignore` (line 35, `assets/audio/local/`), so nothing in it can be added to git by
accident: `git check-ignore -v assets/audio/local/wrong-way/wrong-way.mp3` answers with that rule. Never `git add -f`
anything in it.

## The nine files

| # | File name (exactly) | Song | Release it comes from | Length of your copy (measured 2026-12-22) |
|---|---|---|---|---|
| 1 | `wrong-way.mp3` | "Wrong Way" | *Sublime* (1996) | 2:34 (153.9 s) |
| 2 | `what-i-got.mp3` | "What I Got" | *Sublime* (1996) | 2:51 (171.4 s) |
| 3 | `date-rape.mp3` | "Date Rape" | *40oz. to Freedom* (1992) | 3:38 (217.8 s); the show stops it at the cut, about 178 s (below) |
| 4 | `april-29-1992.mp3` | "April 29, 1992 (Miami)" | *Sublime* (1996) | 3:54 (233.7 s) |
| 5 | `santeria.mp3` | "Santeria" | *Sublime* (1996) | 3:04 (183.5 s) |
| 6 | `doin-time.mp3` | "Doin' Time" | *Sublime* (1996) | 4:12 (251.9 s) |
| 7 | `badfish.mp3` | "Badfish" | *40oz. to Freedom* (1992) | 3:05 (185.2 s) |
| 8 | `pool-shark-acoustic.mp3` | "Pool Shark" (acoustic) | the acoustic take: on *Robbin' the Hood* (1994), after the full-band "Pool Shark", and on *Sublime Acoustic: Bradley Nowell & Friends* (1998) | 1:26 (85.8 s) |
| 9 | `what-i-got-reprise.mp3` | "What I Got (Reprise)" | *Sublime* (1996), near the end of the album | file 5:53 (353.2 s), song 3:02 (see below) |

Your copies of all nine are already in place in the main checkout (`C:\Users\jackf\OneDrive\Documents\midtown_theater_gms\assets\audio\local\wrong-way\`).

## Two things about your copies

- **What I Got (Reprise) is 5:53 but the song is about 3:02.** Measured with ffmpeg: sound stops at 181.5 s; the
  last 171.7 s are digital silence (nothing above −72 dBFS). There is no second song or hidden track after the
  gap. The show plays it to 182 s and stops (`endAt` in the show file), so the silence never plays.
- **Date Rape is cut.** The song's last section makes a joke of the man's time in prison. The play does not do that:
  at the cut, "the band cuts to the last chorus"; in the game the recording fades out over 2 s and Act Two goes on.
  The cut is set at **about 178 s** (`cut.at`), found by measuring the file (an energy drop at 178–180 s and a change
  of texture from 186 s), **not by listening: nobody has heard it.** Listen from about 2:50 and move `cut.at` to the
  moment that section starts; if a last chorus comes after it, put its start in `cut.resumeAt` and the game will jump
  there instead of fading.

## Nothing else is needed from you

Every spoken scene of Act One, and Act Two's TV, phone message and Older Annie's lines, are the show's own
recordings, made with the Kokoro voices (the same tool as The Understudy's) and committed in `assets/audio/wrong-way/`.
