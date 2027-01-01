# Now You See Me Live: the magic show on the Van Wezel's stage

The fourth visiting show (2026-12-31): four magicians, two acts, an interval. *"i want to make a magic show theme"*; *"make it 2 full acts"*; *"lets do computer speach for now befor we finalize it"*.
Its name is in one line of `midtown.html` (`PRODUCTIONS['fifth-ace'].name`); after changing it run `python tools/magic-show-show.py`.
Code: `midtown.html`, banner **THE EIGHTH SHOW** (on the sixth's machinery), and `assets/magic-show/`. How anything in it is done is not in this file, nor in any text the game shows.

## Running it

1. **The button in the top bar** puts it on at once; the arrow beside it lists this show, Wrong Way and *The Understudy back*. On the live site a card asks for his recordings, one press: `docs/show-files.md`. The Show panel has Play, Pause, Stop, Skip the intermission, a scrub bar and a button for every number, by its title.
2. `?production=fifth-ace` is the fixed page with it on (for tests); `&night=7` fixes what the night leaves to chance (otherwise it is another night each time the show is put on).
3. Not on the timetable, not in the money. Nothing of it is fetched before the button.
   `MIDTOWN.fifthAce`: `state`, `on()`, `off()`, `press()`, `play()`, `pause()`, `stop()`, `seek(P)`, `item(id, t)`, `skipInterval()`, `panel()`, `light(P)`, `check(o)`.

## The evening

About 72 minutes: Act One 27, the interval 15, Act Two 29. Ids: `fa-preshow`, `fa-01`, `fa-01b` (the four introductions, two and a half minutes to `rush-intro`), `fa-02`, `fa-02b`, `fa-03`, `fa-03b`, `fa-04`, `fa-04b`, `fa-05`, `fa-splice`, `fa-06`, `fa-intermission`, `fa-07`, `fa-08`, `fa-08b`, `fa-09`, `fa-10`, `fa-10b`, `fa-11`, `fa-12`, `fa-bows`, `fa-after`.

- **Before the show and in the interval**: the long quiet loop of "It's a Seal". Play waits up to a bar, and it goes over into the original on a bar line; Act One's opening is set to that recording.
- **Act Two**: the loop stops on a bar line, five seconds of sparks up both sides of the arch and across it, everything goes out, and one second later "Circus" starts.
- **The end**: after the bows the four come to the front, say good night (in the owner's own words), sparks from the arch, everything out for ten seconds, and then the stage and the house lights come up.
- Everything else: our own music under it (THE MUSIC UNDER THE SHOW, below), and sounds made in the page. When there are recordings for the other numbers they go into `music` and a scene's `clips` in the tool.

## The seconds: `assets/magic-show-show.json`

Made by `tools/magic-show-show.py`: one table of numbers, cues, lines, clips, sounds and screens. **To stretch or move something, change it there and run it**; the light, the screen, the sets and the company follow, because they all read the cues.

## The voices (`speech.js`) and the captions

The browser's own speech: one voice, pitch and rate a person, picked the same way every time. If the computer has English voices of its own only those are used, except for Cass (THE VOICES, below). A line starts when the clock crosses it; a pause, a seek
or a stop cuts it. The words are also on the ribbon over the stage, in pieces, so the show works with no speech at all. To replace a voice with a recording later: give the line a clip and take it out of `D.says`.

## The screen (`screens.js`, `pictures.js`)

Out unless a number uses it, and dark before it moves. Before the show: the emblem, the name, four notices in turn. The numbers' own pictures. The interval: somebody playing patience (no clock, at his word). After: the emblem and good night.
The page can draw the stage a second time for it (THE LIVE CAMERA, `wwLiveDraw`), 1280 × 720, only while it is on the screen. One number shows a film in it, drawn fifteen times a second from this theatre itself (`wwFilmIn`).

## The light (`light.js`)

The rig is the set: every lamp on it belongs to the light plot. `SRC` soft sources for the page's air pass, `LOOKS` with a level, colour and beam for each group of lamps, `CUES` written against each number's own cue names, `applyLamps`
which writes them to the set. His photographs set the look. The hall's own lamps are not used. A look's `out: 0` takes the house all the way down; what the hall paints with its own light goes with it (`wwUnlit`), the step lights to a tenth.
A number whose music was made for it has its beat in `TEMPO`, and the lamps that run and pulse go by it. At most three flashes a second (the check counts them; it is one), and nothing flat white.

## The audience's card (`card.js`)

Before the show *Take a card* stands in the corner of the picture. The player puts a finger on any picture and makes his own moves (click, or the arrow keys); the card only knows what a
legal move is, and never helps. It can be turned over, or put in the pocket. The check plays 28,800 different ways through it.

## The music under the show (`underscore.js`)

*"it was never just silent in the show there was alway some kind of mysterios music playing"*. Our own pieces (`docs/magic-show-music.md`) play under everything that has no recording of its own. They go down under whoever speaks, and out for his
recordings, for his loop before the show and in the intermission, for the start of Act Two up to its recording, and in the last blackout. The Show panel has **Music under the show: on / off** and **How loud** (both remembered).
Which piece a scene has is `SCORE` in `underscore.js`, one line a scene; a scene left out still gets one. A piece is laid so that its biggest hit falls on the scene's biggest applause, where its ending plays. A piece made for one scene (`cues` in
`underscore.json`) plays from that scene's start, and only if the scene is as long as it. The show's own check fails if anything is silent for five seconds in a number (`checkUnderscore`).

## The voices

Cass is British: Windows' own British man if he is installed, else Chrome's *Google UK English Male* (the line goes to Google to be spoken; nothing but the line), else an American man of this computer's. To add Windows' own: Settings, Time and language,
Speech, Add voices, English (United Kingdom).

## The card tables in the foyer

Three ushers fill the six tables before every show and again when one runs low (`foh.js`; in the page THE CARD TABLES IN THE FOYER, `wwFoyer`). They go by the hall's show times; put on at any other hour, they begin ten seconds or so after the show comes on.
The audience takes a card as it goes by and walks round them, nobody waits in front of a table, and the walk does not go through one.

## The work light

**Work light** in the Show panel puts out every light of the show, its beams, sparks, screen, ribbon and the dressed house, and leaves a plain white one on the stage; its clock runs on, and off brings back whatever the show is at. Nobody and nothing
is moved or hidden by it. `MIDTOWN.fifthAce.work(on)`. The set's own half is `sets.setWork`; the people and the hall get the page's work light and three plain sources (`workLook` in `light.js`).

## Before the show

The house sees about four minutes of its business, round and round (`PRE` in `show.js`). Everybody stands where they stood at each join, and the honesty row looks. If Play is pressed while somebody is crossing the stage, it waits until they
are across, at most about a minute, and says so; then the last of it is played out as the house goes down.

## The house while it is on

Room is made in the hall's floor and understage for the set (`visit.cuts`, `visit.clear`) and put back afterwards. The walls and the arch are dressed (`house-dressing.js`, `docs/magic-show-scenery.md`); in a blackout its glimmer goes out too.

The orchestra lift stands at the stalls' level with the hall's own seating wagon on it and the stair to the stage rolled out (`visit.pit`, `wwPit`): four rows more, 85 chairs, 81 of them the audience's. Put back as it was after the show. Four pairs of the hall's legs fly out to their high trims and come back afterwards (`visit.flies`). The street signs name the show.

## The audience and the company's own seats

Fourteen of the company sit in the house, each in a real seat of the hall's (`wwRealSeats`; the rows they speak of are counted as the hall has them), from the doors opening. The seats around them are kept empty of the audience (`wwKeep`, about twenty of 1,600), and sold again after the show.

## Doors

The hall's own doors open for the company as they come to them and shut behind them (`wwDoors`). `await MIDTOWN.fifthAce.ways()` walks every step they take away from the stage against the hall's walls, doors and floors, and lists what is wrong.

## Putting it on

Put on at once, it comes in behind a card ("Putting on Now You See Me Live…"), which carries on from the crossing's own. Its evening is written, its people are made, and every number is drawn once (`wwOnceThrough`, over `visit.full`), so that nothing is made
for the first time while it plays. `MIDTOWN.fifthAce.state.phase` says `on` when the card is gone. **Add every new number's moments to `visit.full`.** The dock's door opens by itself for whatever the plan sends through it (`wwDockSpans`).

## Nothing else is built while it plays

A minute or so after the page comes in the town builds the Trapdoor and its people in the background, a quarter of a second in one frame at worst. While a visiting show plays in front of him that waits (`wwShowing`, `midtownHoldWork`); before the show, in the
intermission and once he leaves the hall it goes on.

## Checks

`MIDTOWN.fifthAce.check()` is a row of `checkAll()` on the Van Wezel side. `{ full: true }` adds 27 pictures measured for white and every picture of the screen. A failed row of the sets or the company is given **by number only**.
**The honesty row**: every person and thing the sets and the company list is followed through the whole evening; it fails if any goes faster than it really could, or is shown, hidden or resized in sight of the seats.

## BUILDERS ONLY

The design is a file outside the repository, and stays there. In this repository, in commits, pull requests, file and picture names: numbers and titles only.
- **S** (third argument of `setScene(id, t, S)`): `cues`, `say` (who speaks now), `night`, `pre`, `closing`, `after`. The night's choices are only ever `S.night` (`night.js`).
- `honest()` on the sets and the company: `[{ id, object, vmax, falls }]`. What failed by name: `MIDTOWN.fifthAce.raw.honest`.
- The lamps the plot drives on the set by name: `SET_LAMPS` in `light.js`. `sets.auto` is false while the page runs them.
- Light is part of how the numbers work. Sources are kept to boxes (`BOX`): do not widen `play`, `lane` or `couch`, and do not add front light to a look that has none, without the design open.
- The company (`docs/magic-show-company.md`) is given `sets`, `show` and `night` as it is built, so the night is settled then. From `fa-12` the light follows `bell2` whenever a line is Augustin's.
- `stub.js` is a stand-in rig and company, for tests with `mods` null.
- A lamp or cloth whose shader moves its own corners is marked `lxShape`: the page's light pass then draws it where it is.
- **The end of fa-01b.** `visit.dock` in `midtown.html` lists when the dock's door, its shutter and the house's own black stand open although nothing passes: from before the doors to 32 s into fa-02. Every light box but the house's stops at z 11.8, just upstage of the full black, except `great`, which only the looks from `appear` on may use.
  `veil` (from 2 s before `roll`) is the fore light and the follow spot only. Upstage is dark again under `frontLast`, until 1 s into fa-02. The sound is made in `sfx.js` (`readyEngine`), worked out once when the sound starts; its entry is at 97 in `tools/magic-show-show.py` and it is out by 112.
- **fa-02b, fa-03b, fa-04b.** `frontDark` is the front of a number with nothing lit upstage of the eye cloth. In fa-04b nothing may be lit but the looks called `mirror…`: their two pools (`glassL`, `glassR`) keep to boxes of their own, and the strip between them is where people wait. Do not widen either, nor give those looks ambient, rim or air.
  In fa-04 every light ends at z 6.5 (boxes `high`, `shut`, `outL`, `outR`, `play4`): it may be as bright as you like in front of that, and nothing may pass it. `apron` is the front of the stage in every change, for whoever comes on next.
  In fa-02b nothing lights the top of the plate from `rise` to `top` (`foot` stops at 5.35 m). `L.dust` and `L.shake` are the blow (`dust.js`). Every sound in the running order has to be in `SOUNDS`: the show's check looks.
- **fa-08b, fa-10b.** From 90.5 in fa-08b nothing upstage of z 5 is lit until `gone`, and the change at 90.5 takes a tenth of a second: do not soften it. `courtShut` in fa-10b is the front of the cards only. The engine there is a bed (`radial` in `sfx.js`), so that it can be joined anywhere; it is cut at the end, not faded.
- **The music:** `over` in `SCORE` is the second a piece's last note has gone, where its file has silence after it. A piece much shorter than its scene plays only if it has one: without it the number gets the next loop instead. The in-page check looks, with the real file.
- **The dock:** the house's own black goes out for whatever passes z 12.3, the door only for what passes z 13.6.
