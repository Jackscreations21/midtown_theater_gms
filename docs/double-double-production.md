# Double, Double on the Van Wezel's stage

The owner's sung-through spy comedy (2026-12-31), the third visiting show. His script, his recordings and every lyric are **not in the repository** and never go in it.
Code: `midtown.html`, banner **THE SEVENTH SHOW** (it runs on the sixth's machinery, just below it), and `assets/double-double/`. The sets: `docs/double-double-scenery.md`.

## Running it

1. **The button in the top bar.** One press: The Understudy is gone to the stores, this show stands set behind its own screen, its **Show panel** opens. Then the same button is
   *The Understudy back*. **The arrow beside it** opens the list of all three visiting shows: three buttons did not fit the bar. The button is whichever was last picked in the tab, this show to begin with.
2. **The panel**: Play, Pause, Stop, Skip the intermission, a scrub bar, a button per scene and per song (titles only) that plays from there.
3. Not on the timetable, not in the money: the owner decides those. Nothing of it is fetched before the button. `?production=double-double` is the fixed page with it on (for tests).
   `MIDTOWN.doubleDouble`: `state`, `on()`, `off()`, `press()`, `play()`, `pause()`, `stop()`, `seek(P)`, `item(id, t)`, `skipInterval()`, `panel()`, `light(P)`, `check(o)`.

## The evening

Up to a bar's wait and 7 s while the house goes down · the login 49 s and the title card 12.5 · Robin's desk 23 · Act One 38:52 · the screen drops · intermission 15 min · Entr'acte 46 s ·
Act Two 36:50 · the bows 75 s · the last login 40 s. About 1 hour 35 minutes with the intermission.

| ids | |
|---|---|
| scenes | `dd-prologue`, `dd-desk`, `dd-a1-s1` to `s8`, `dd-intermission`, `dd-a2-entracte`, `dd-a2-s1` to `s6`, `dd-bows`, `dd-last` |
| songs, sung links | `dd-01` to `dd-19`; `dd-l1` to `dd-l17` |
| cues in `SCENES[i].cues` | `s01`, `s01end`, `s01:chorus 1` (every section), `l1`, `l1end`; `stamp`, `stamps`, `strike8`, `hook`, `walls`, `wallsOut` |

### The opening (Jack, 2026-12-31)

*"i want it to be like the start of the last one where the desk is behinf the curtain then once its passed the loging and that stufff it lifts to show him then contiunes with the show."*
So nothing stands in front of the screen. The login and the title card play on it; its threads open and it lifts on Robin at the desk (z 1.75), facing the house, with the second screen (z 3.22, line set 10)
behind showing what the computer is doing. On the stamp the band comes in, the second screen flies out on the Bureau, and the desk slides back to be its thirteenth.

## The seconds: `assets/double-double-show.json`

Made by `python tools/double-double-show.py [folder]` from the scoring helpers' folder (outside the repository): the recordings' lengths, each score's sections and tempo map, `acts.json` (what plays when) and
`acts-lines.json` (who sings when; its words are never copied). **Running it again is the only step when the timing changes**; whatever is missing is filled in from the script's estimates and listed in `placeholder`.
The shape is in the tool's own header. The light is written against section names by pattern (`/chorus/`), so new names and lengths move it too.

## The sound

On this computer only: `assets/audio/local/double-double/` (`NN-slug.mp3`, `link-NN.mp3`, `change-NN.mp3`, `cut-15.mp3`) and the login, the same file as last time. They are found through the folder's own listing.
(Since 12-31 one card on the live site asks for the folder for all the shows, and the panel's button uses it too: `docs/show-files.md`. This show is no longer in the top bar's list; `?production=` opens it.) On the live site the panel's *Choose my recordings…* takes the folder once and this browser keeps them; put `00-login.mp3` and the loop in it too. Without them the show runs silent on the same clock.

**The sung mixes, when they come** need no retiming and no change to the code: put them in `assets/audio/local/double-double/sung/`. `act-1.mp3`, `act-2.mp3`: a whole act from the first second of its Scene 1 to the
last of its last song, the changes included; it takes the place of everything in that act. `dd-01.mp3` … `dd-19.mp3`, `dd-l1.mp3` … `dd-l17.mp3`: one item from its own first second; it takes the place of that item's backing.

**Before the show and in the interval** (both this show and The Worst-Kept Secret): a loop of his login recording, `assets/audio/local/its-a-seal-long-loop.mp3` (or `its-a-seal-loop.wav`), quiet. *"when its show time have it go over to
the original audio smoothley then it starts the act"*: Play waits up to a bar (the panel says so), the login's first downbeat falls on a bar line of the loop, and the two cross over in that bar. If the loop would be in another key at
that moment it goes to a plain block first. At the end of the interval it goes over into the Entr'acte's band. `BED` in `assets/visiting-show/player.js`. Without the file: YouTube before the show, silence in the interval.

**After the bows** (and before the show without the loop): `assets/double-double-house.json`, instrumentals from the four agencies' worlds, by YouTube. Most of them refuse to play from `127.0.0.1`: test from `localhost`.

## The screen (`screens.js`)

It is this show's curtain; the hall's own is never used. `screen-kit.js` (letters, colours, the photographs), `screen-opening.js`, `screen-changes.js`, `screen-interval.js`. Every picture is a pure function of its own seconds.

- **Before and after the show**: the staff portal in its queue, and the house from above with the green light looking for somebody.
- **The login** on the recording's own attacks (`BEAT`): two wrong passwords, WHICH EMPLOYER?, nine pictures, locked out.
- **Twelve changes**, one joke each: the dressing-up machine · the contract · the day in steps · the privacy settings · the corrected report · the cow · the receipt · the fire plan · out of the office · one hook · wanted, one spy · starting a business.
  In by 3.4 s, before anything moves at 4; up from 2 s before the end.
- **The interval**: eight cards in turn, four more tries at the login (every three minutes), the countdown, the last two minutes full size.
- **The Entr'acte**: a hotel key card that spins in time; it lands, CLICK, and the screen goes up on the lobby. **The last login** answers SELF.
- **EMPLOYERS**: the counter is at the bottom left. In the script it is only "the bottom corner"; from the stalls the steps to the stage hide the right one.

## The light (`show.js`)

`SRC`, `LOOKS`, `SONGS`, `LINKS`. The Bureau: warm tungsten and specials. The Directorate: chases and the mirror ball. The Network: neon, and shafts through the haze (a gobo). The Outfit: amber, and leaves. A followspot
is on whoever is singing (from the scores' own lines), when there is a company to be found; until then one falls in the middle.
**Song 10**: every cut of the band changes the light to that agency's, lights its window and darkens the other three, all four looks equally bright. **Never more than three times a second**: in rounds four and five the band cuts faster than that,
and the light takes every second or third cut.
Green lights roam the seats before the show, through the login and the interval; they all turn to the screen for the title; the last one finds the exit sign.

## The crew

`assets/double-double-crew.json`: up to 33 people in blacks for the changes and 16 for the intermission, Wrong Way's `crew.js` plays it. They push what is not driven by a winch in the deck (the curved walls, the stair, the towers, the
shelves, the flat and the porch go by themselves; the changes after Act One 3 and Act Two 5 are all winches and flies). All of it is behind the closed screen: only somebody on the stage sees them. The crew push the Bureau's twelve
desks (they only move behind the screen, after Act One 1); nobody ever has a hand on Robin's, which goes by itself with Robin in the chair. **After any change to the sets' moves**, with the show on: `(await import('./tools/double-double-crew.js')).plan(MIDTOWN.doubleDouble)`, and save what it returns.

## The house (`house-dressing.js`)

Jack: decorate the proscenium and the house round it. The four agencies' front doors up the side walls, in the order of the street's windows (house left the Bureau and the Network, house right the Outfit and the Directorate),
then a board of notices on the left and a shelf of mugs on the right; at each side of the arch a slim column with four lines of light, one an agency; over the arch eight lit windows with somebody watching in most
of them, the title in lights on two boards, the coin from the title card turning, the roofs. One of them lowers a newspaper every 23 seconds. While the show plays it all goes down to a glimmer and only the line of
the agency whose scene it is stays lit. Built with the show and gone with it; the hall's own lilac oval (`vw: house_tex_31`) hangs where the title is and is put away meanwhile.
Its light is its own (no lamp of the house's rig is spent): `LEVELS` at the top of the file. Two pictures painted in the page; nothing is fetched. `MIDTOWN.doubleDouble.raw.house.check()` proves it hides none of the picture from the seats.

## The shared parts (`assets/visiting-show/`)

`player.js` the clock, the sound, the panel, his recordings, the loop; `light-kit.js` the rig, the beat, the mixing of looks; `gauze.js` the see-through screen; `house-check.js` the proof from the seats that a dressed house hides nothing. The Worst-Kept Secret uses them too: its light was compared at 16,000 moments
before and after they were taken out of it, and is the same to the last digit. In the page, `PRODUCTIONS[key].visit` says what differs between the shows; everything named `wks…` serves both.

## Checks

`MIDTOWN.doubleDouble.check()` is a row of `checkAll()` on the Van Wezel side: the running order, no silence longer than 4.5 s inside a scene, no black longer than 3, at most three flashes a second, the sets' and the screens' own checks, his
recordings. `{ full: true }` adds 24 pictures measured for white, and every picture of the screen for flashes.

## Not here yet

The company (people, costumes, blocking). Nobody has watched it move or heard it: stills and measurements only.
