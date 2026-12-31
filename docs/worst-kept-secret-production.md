# The Worst-Kept Secret on the Van Wezel's stage

The owner's spy comedy (2026-12-30). His script and his recordings are **not in the repository** and never go in it. Code: `midtown.html`,
banner **THE SIXTH SHOW**, and `assets/worst-kept-secret/show.js` (the clock, the sound, the light, the panel). The sets:
`docs/worst-kept-secret-scenery.md`; the company: `docs/worst-kept-secret-company.md`.

## Running it

1. **The button in the top bar** (since Double, Double it is one button for the visiting shows: the arrow beside it picks this one, and it stays picked for the tab): *Put on The Worst-Kept Secret* (*Worst-Kept Secret* under 1500 px). One press: whatever is on the Van Wezel's
   stage is gone to the stores, the show stands set behind its own screen, its **Show panel** opens. Then the same button is *Put The
   Understudy back*. It stops The Understudy if it is playing. From the Midtown side (↗) it walks over first and is on when he gets there.
2. **The panel**: Play, Pause, Stop, Skip the intermission, a scrub bar over the evening, a button per scene and per song (titles only) that plays from there. Show in
   the Show menu opens it again. **Audience** brings people in.
3. One visiting show at a time: Wrong Way's own buttons (Stage menu) still work, and either show takes the other's place.

It is not on the timetable and is not in the money. It is kept for the tab: a reload finds it on, at the top. Nothing of it is fetched before the
button. `?production=worst-kept-secret` is the Van Wezel's fixed page with it on (for tests).

## The seconds: `assets/worst-kept-secret-show.json`

Made by `tools/worst-kept-secret-show.py <script.md> <scores dir> <recordings dir>` (all three outside the repository; `--dirs` prints every stage
direction with its time). It holds names and seconds only: no line of the script, no lyric.

- `songs`: the silence at the head of each show mp3 (`lead`, measured against the band's own recording), sections, `bars` (the bar count as points
  of straight lines, so the bands that drift are followed), `sing` (who, from, to).
- `scenes`: how long, where the song starts, `talk` (who, from, to), `cues`. **The talk is not recorded**: its times are the script's words at an
  easy pace (2.6 words a second and a breath) and a pause for each direction. **The hook for speech**: give a scene
  `"voice": { "file", "at", "seconds" }` and it plays there; then set the scene's `seconds` and `talk` from the recording.

`compile()` writes these into `plan.js`'s SCENES before the sets are built, so the scenery and the show keep one clock.

## The evening

House down 7 s · Prologue 49 · **her computer** 26 · Act One's seven scenes and their changes · the screen in 8 · intermission 15 min · Entr'acte 69 · Act Two's six
scenes · Epilogue 93 · bows 66 · house up. About 1 hour 41 minutes with the intermission.

### THE OPENING (Jack, 2026-12-30)

`assets/worst-kept-secret/opening-screens.js` paints it; its `TITLE` and `DESK` hold every time.

1. **The house open**: green moving heads wander over the seats and the walls (`sweep` in show.js: six heads, places picked by chance, until Mabel's screen goes up), and the
   big screen idles: the Ministry's crest, a radar over a map of the town, status lines. Both run while the show stands at the top.
2. **The login**, as before, on "It's a Seal".
3. **The title card** glitches in on LOCKED OUT at 47.4 s: black bars over the title; the first comes off on the recording's last note (48.8 s), the rest and a TOP SECRET stamp,
   crossed out, and a duck at the keyhole in the silence after it. 6.5 s in all, 4.5 of them in `wks-code`. Meanwhile, in the dark, the desk goes round on a turntable.
4. **Her computer** (`wks-code`, 25.9 s): the title goes up (4.5 to 7.7 s) on Mabel at her desk, facing the house, and behind her what is on her computer. She types KNOWS? NO against
   five people; behind her back each turns to YES. The band's first note is her last flourish (14.6 s); the duck looks into the camera; ACCESS GRANTED, TO EVERYBODY.
   Song 1's recording starts 11.9 s in (its own silence first).
5. On the band's bar 8 that screen goes up on the town: Scene 1's t = 0, verse 1 4.2 s later, so song 1's `at` there is below zero (-13.95). Mabel waves and runs for the
   hedge (offstage.js: nobody is in two places); the desk goes down on the lift without her. `BAND`, `TITLE`, `TITLE_LEN` and `REVEAL_BAR` in the tool set it.

### THE SCREEN IS THE CURTAIN (Jack, 2026-12-30)

"dont make the van wezel curten come donw during just make the shows screen come down". The hall's own curtain stays out all evening (`curtainAt` is 0). The show's screen, hung at the front
(z 0.6), is in from house open to Mabel's computer; for **every change of set**; from the end of Act One to the Entr'acte; and from the end of the bows. The crew work behind it.

- **The changes** (`change-screens.js`, nine bits, one a change): in over 0.5 to 3.5 s, before anything moves at 4 s; starts up 2 s before the change ends, clear 1.2 s into the next scene.
  Counting the hedges · A secret message · Installing Normal · Her file on the Inspector · Tracking one letter · The committee's minutes · A letter that corrects itself · Control, on a very bad
  line · Watching the duck all night.
- **The interval** (`interval-screen.js`): nine cards in turn (locked out, the countdown, agents in the bar, a crest that never hits the corner, do not read this, the town log, the duck live, scone
  levels, a quick question), the login's three tries at 3:30, 7:30 and 11:30, the last 75 seconds a countdown.
- **The end**: down from 61.0 to 64.6 s of the bows. This performance never happened · the credits, redacted but for the duck · please forget everything · logged out · the idle picture again.
- **The gauze**: dark behind it the cloth is a closed picture; as the light comes up behind, its threads open and the town shows through in its own colours. No light of the page's is
  laid on it (`lxSelf`, `lxSkip`): that was what turned the town green.

**The Entr'acte** (`entr()` in show.js). The Circus band from its first note, at about -18 dB, with the house lights up for 8.8 s. They fade for
43.8 s, through verse 1 and the pre-chorus, and the band grows on the same curve: the darker the house, the louder; the screen listens to it. Blackout and full strength are the
first beat of chorus 1 (0:52.7 of the recording). Two bars later (0:56.8) the light comes up on the fete behind the screen; two bars after that (1:01.0) it flies; the chorus
ends at 1:09.3 and gives way to Scene 1.

**The bows** play the last chorus of song 13.

## The sound

His recordings, on this computer only: `assets/audio/local/worst-kept-secret/`: `show/01.mp3` to `13.mp3`, `00-login.mp3`, `04-ive-got-a-clipboard.mp3`.
They are looked for through the folder listing as soon as the show is put on (a missing one is never asked for; nothing is asked on `*.github.io`).
Without them the show runs silent on the same clock and the panel says so.
(Since 12-31 one card on the live site asks for the folder for all the shows, and the panel's button uses it too: `docs/show-files.md`. This show is no longer in the top bar's list; `?production=` opens it.) **On the live site** there is no folder to look in: the panel's *Choose my recordings…* takes the folder `worst-kept-secret` from his computer once, and the browser keeps the files
in its own store there (`KEEP` in show.js, IndexedDB); they play after a reload too. Nothing is uploaded, and nobody else hears them. Heard only in the Van Wezel, through the hall's own sound.
`D.clips` is every recording that sounds: file, where on the evening, which part of it, how loud.

## THE HOUSE MUSIC

**Before the show and in the interval** a loop of his login recording plays instead, if it is on this computer, and goes over into the login on the bar (2026-12-31; `docs/double-double-production.md`, *The sound*).
Without it, before the show (from when it is put on until the house lights go down), and always after the bows (for up to 8 minutes), quiet instrumentals from YouTube, in a small player
in the corner: `assets/worst-kept-secret-house.json`, shuffled; add or take out a line there. `volume` is YouTube's own 0 to 100 (12), `fade` its seconds
in and out. A video that will not play is passed over. The YouTube music is off in the interval, away from the hall, and with *Music off* or the panel's *House music* button.
None of the songs is one the show uses. Nothing is asked of YouTube before the show is on the stage. `MIDTOWN.worstKeptSecret.music`, `.musicNext()`, `.musicOn(false)`.

## The house dressed

`house-dressing.js` (described in `docs/worst-kept-secret-scenery.md`, *The house*): the brick front over the proscenium and the shops down the side walls. Built with the show, up only
while it is on, told each frame whether it is before the show, playing, the interval or after; taken away when the show is struck (`WW.house`).

## The light

`SRC` (soft sources placed where the light would come from), `LOOKS`, `CUES` in show.js; `lightAt(D, P)` is pure. A cue is
`[when, look, fade, beat?]`; `when` is a second, a cue's name, or a place in the song (`'@chorus 1'`, `'@verse 2+4'`, `'$'` its end), so a new recording
moves the cues with it. `beat: B(depth, every, colours)` makes the rig breathe on the band's beats and step through colours, two bars each.
Followspots (`spot`) follow the people themselves (`wksWhere`). The mirror ball in Dot's club is the page's own. The check counts flashes: at most
three a second. The frame goes through THE HEADROOM: nothing goes flat white.

## The orchestra lift

The login's desk stands on it (`indoors.lift`): level with the stage for the Prologue and the Epilogue, out of sight between (`wksLift`).

It comes back empty to the stalls' floor for the rest of the show, and goes down again to fetch the desk in the last minute of Scene 6. If somebody
has sent the lift somewhere himself it is left alone.

## THE CREW

`assets/worst-kept-secret-crew.json`: up to 33 people in blacks (Wrong Way's `crew.js` plays the file) push, carry and turn everything that travels
over the floor in the ten changes and the intermission, and walk on and off for it. The last of them may still be walking off in the first four seconds of
the next scene. **It is worked out from the scenery's own moves**: after any change to them, run it again with the show on:
`(await import('./tools/worst-kept-secret-crew.js')).plan(MIDTOWN.worstKeptSecret)` and save what it returns. `wksCrewCheck` says if it is out of date,
if anybody is on before a change begins, or in front of the screen.

## Nothing of The Understudy in view

The load-out strikes its set to the stores; `wksUnd` also takes out of the picture everything else of it that stands in the house, over the
forestage, on the stage or in the wings (hanging work lamps and their cables, clip lights, the drum kit, truss chains, the page's prop tables). It is done by layers, so nothing of its
own state changes, and undone when it is put back. A row of the check fails if any of it can be seen. Its shop in the foyer is left.

The pass through the whole show, fault by fault: `docs/worst-kept-secret-pass.md`.

## Checks

`MIDTOWN.worstKeptSecret.check()` is a row of `checkAll()` on the Van Wezel side: the running order and the light, on and back at once with every
Understudy piece compared, each module's own check, his recordings. `{ full: true }` adds sixteen pictures measured for white.
`MIDTOWN.worstKeptSecret`: `state`, `on()`, `off()`, `press()`, `play()`, `pause()`, `stop()`, `seek(P)`, `item(id, t)`, `skipInterval()`, `panel()`, `light(P)`.
