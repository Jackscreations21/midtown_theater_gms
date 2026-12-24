# Wrong Way on the Van Wezel's stage

The owner's play (script: `docs/shows/wrong-way-script.md`), put on the Van Wezel's stage in place of The Understudy by a button.
Code: `midtown.html`, banner **THE FIFTH SHOW: WRONG WAY**, and `assets/wrong-way/show.js` (the clock, the sound, the cues, the panel).

## Running it

1. Cross to the Van Wezel. **Stage** menu, the Van Wezel's load-out row: **Put Wrong Way on the stage**. The Understudy is struck
   to the stores at the slider's speed (tick **at once** to skip watching it), the house's purple curtain comes in, and Wrong Way
   is built behind it, set for Act One.
2. **Show** menu: the Show button now reads **Show: Wrong Way** and opens its panel: Play, Pause, Stop, Skip the intermission, a
   scrub bar over the whole evening, a button per scene and per item of Act Two (titles only; no lyrics anywhere).
3. **Audience** (Show menu) brings people in if he wants them.
4. **Put The Understudy back** (or **Load in**): Wrong Way goes behind the curtain, The Understudy is loaded in.

It is not on the timetable: nothing starts by itself. While it is on, the house is dark for The Understudy exactly as a struck
stage is (nobody of its day, no audience called, Skip to says "Wrong Way is on the stage"). It is kept for the tab: a reload or a
walk across the street and back finds it on, at the top of the show. Nothing of it is fetched before the button.
`?production=wrong-way` is the Van Wezel's fixed page with it put on at once (for tests).

## The evening

One line of seconds from the curtain, `P` (`compile()` in show.js, from `assets/wrong-way-show.json`):

| part | seconds |
|---|---|
| `open` | 9: the house lights down, the curtain out |
| Act One | nine recordings, each followed by its `change` (53, 73, 58, 73, 63, 53, 63, 63 s: the script's, with 6 s before the scenery moves and 7 s after it for the actors and the crew; `LEAD`, `TAIL` in act1-plan.js), the curtain up throughout |
| `close` | 8: the curtain in |
| `interval` | the show file's 15 minutes, the changeover behind the curtain |
| `open2`, Act Two | 9, then its 17 items back to back |
| `call`, `after` | 40, 20 |

About 1 hour 47 minutes. A scene change belongs to the scene before it: the modules get `setScene(id, t)` with t running on past
the recording's length. The interval is `('intermission', s)`, the call `('curtain-call', s)`.

**The clock** is the playing recording's own while one plays, the frame's dt otherwise (a hidden tab's silent time is made up on
return). It waits while a recording is still on its way.

## The sound

- The seventeen spoken recordings: `assets/audio/wrong-way/` (committed).
- The nine songs are the owner's, local only: `assets/audio/local/wrong-way/` (`docs/shows/wrong-way-songs.md`). They are looked for
  through the folder listing when the show is first played, so a missing one is never asked for; on `*.github.io` nothing is asked.
  Missing: Act Two runs silent on the same clock with the title in the panel, and the panel says so in one line.
- "Wrong Way" starts through a narrow band (the TV's speaker: 520 Hz to 3 kHz) until `startsAsTV.tinnyUntil`, grown to full by `fullBy`.
- "Date Rape" fades out over `cut.fade` at `cut.at` and the next item follows. Set `cut.resumeAt` to jump to a last chorus instead
  (then set the item's `seconds` to what is left to play).
- Heard only in the Van Wezel, through the hall's own sound graph.

### The sound effects (`assets/wrong-way/sfx.js`)

The script's list of effects: 61 sounds made from nothing by `tools/wrong-way-sfx.py` (no recordings, nothing downloaded; 2.4 MB in
`assets/audio/wrong-way/sfx/`), fetched as the clock comes near them. `CUES` says when and how loud: **beds** (loops: the street, the
sea, the jukebox, the crowd) are a pure function of the clock; **once** cues (the bus, a door, the brick) fire as the clock runs over
them, so a seek does not set them off. In a scene a bed stays about 20 dB under the talk, in a change it comes up. They follow the
show's volume slider and the hall's own level. The jukebox tune is four plain chords made up for the show. **None of it has been heard.**

## The light

`LOOKS`, `SRC` and `CUES` in show.js. `lightAt(D, P)` is pure: a seek and playing to a moment give the same light.

- **Sources** (`SRC`): soft lights placed where the light comes from, drawn by The Understudy's air pass. They cast no shadow, so
  each of Act Two's is kept to a box (`in: 'room' | 'box' | 'loft'`): the three areas go dark one at a time without spilling.
- **The rig**: the Van Wezel's own units by channel group (`foh`, `e1` … `e4`).
- **Practicals**: Act One's from each look's `prac` names, matched whole or in part; Act Two's from its module's own `levels(id, t)`
  (the script's beats) times the act's fade (`master`).
- **Cues**: `[seconds into the item, look, fade]`; live terms (the TV, headlights, the bus, police cars) in `finish()`, all eased:
  the show's own check counts flashes and allows no more than three a second (it finds none near that).
- The finished frame goes through THE HEADROOM, so nothing goes flat white.

Act One's cue times come from `assets/wrong-way-spoken-index.json` and the script's timed silences; Act Two's from the script's
beat tables. **None has been checked by ear**, the Date Rape cut included.

## The three pieces

`PRODUCTIONS['wrong-way'].mods`: `act1` (`scenery-act1.js`), `act2` (`scenery-act2.js`, manual `docs/wrong-way-act2-stage.md`),
`company` (`company.js`, manual `docs/wrong-way-company.md`); `null` in any of them gives plain stand-ins from show.js. Each
`build(ctx)` gets `{ THREE, textureLoader, assetBase, stage, quality, renderer, show, D }`; the company also `marks`, `sets` and
`people`. Every frame: `setScene(id, t)` on the act that is on, then on the company.

- **The people** wear the page's own bodies: the jointed body, the costume engine's looks (the show's 44, added while it is on and
  taken out after), faces that speak on the spoken index's times, fingers. All are adult bodies. Dressed before the show is seen.
- **The deck crew** (`crew.js`): up to 17 people in blacks in the eight changes and 18 in the intermission; nobody of them in a scene.
  How they are planned: `docs/wrong-way-company.md`, THE CREW.
- **The hall's own things in the wings** (platform cart, road cases, flat cart, bin, crate) are out of sight while the show is on:
  its wagons are stored where they stand. The pit's front is masked in black.
- **Fly rail and Flys panel**: the act's flown pieces are on their lines (Act One: 4, 6, 7, 8, 10, 12, 15, 17, 20, 21, 22, 48; Act
  Two: the loft curtain and the loft), and can be taken in hand and given back. **Props**: Act One's movable furniture can be picked
  up or pushed; what somebody on stage is holding cannot.
- **What the walk meets of the sets** is a small grid of its own (`walk-grid.js`), built a few milliseconds a frame and only while
  somebody is near the stage. The page's big grid is not touched: building it again at every scene was the 130 to 180 ms frame.

## The frame (`assets/wrong-way/portal.js`)

Act One's sets are the size of rooms in a 17 m opening, so a false proscenium of old painted boards stands in it: two sides that
slide, a header that flies. `FRAMES` in show.js says how far it is closed for each scene; it moves in the changes, and opens right out
at the start of the intermission. It stands between the proscenium wall and the house curtain (z 0.47 to 0.60) and has a light of its own
that falls on nothing else. The show is watched from a nearer seat than The Understudy (`v-wrongway`).

## The intermission

Everything of the change is a real move, worked by the crew behind the curtain. Seconds of the intermission:

| when | what |
|---|---|
| 1 to 8 | the upstage black flies out and the scene dock's roller door in the back wall goes up |
| 9 to about 190 | **Act One's out**: the pier first; then what hangs where the band loft will come (lines 4, 6, 7, 8, 10, 12, 15, 17) is flown in and let go; those, and the wagons that stand in Act Two's way, go across the stage, through the dock door and along the store's lane, 24 of the crew at them. The other 23 pieces are in nobody's way and stay in the wings all through Act Two |
| 84 to 110 | the house's lines 3, 5, 9, 11, 13, 14, 16 and 19, and the lamps on 5 and 16, fly to their high trims (`WW_OUT`, `wwHouseLines`) |
| about 190 to 210 | the ground cloth is rolled up |
| about 210 to 430 | **Act Two's in** by the same door: 47 pieces, each to where its own changeover begins |
| `shift` later | the changeover as it always was (`changeover` in scenery-act2.js): the wall, the loft in on its four lines, the rooms, the box |

`assets/wrong-way-dock.json` holds every piece's way and the `shift`; `tools/wrong-way/dock-plan.mjs` works it out: which pieces go, one way each round what stands
there at the time, and when each can start with nothing in its path and hands free for it. The house's lines are back by 416 + `shift`, but
for 3 and 5, which stay 5.8 m up through Act Two because the loft's curtain flies out between them.

- **One thing still cannot be brought in**: the loft, 16 m wide and 7 m tall, comes through no door. It and its curtain are hung over the stage from the
  first moment after 112 s in which nobody on the stage is looking up at where they hang (`WW.rigUp`); if somebody looks there all the time, from
  when it starts down.
- Its downstage lines hang at z 2.415, between lines 6 and 7 (at 2.3 they ran through line 6's batten), its upstage lines at z 4.23: under line 18 they ran through the depth of the shell ceiling flown out on line 19.
- The store's lane is narrower than the biggest wagons, and The Understudy's own set is stored beside it: somebody standing **in the store** sees
  wagons brush it, and come and go at the lane's two ends (13 m either side of the door). From the stage neither can be seen.

## Money (a note for later: the ledger does not know this show)

`assets/money/` counts The Understudy on the Van Wezel's dates whether Wrong Way is on or not. When it is taught Wrong Way, these are the
figures I would start from, made the same way as the Van Wezel's in `rates.json` (`houses.vw`), a show:

| | The Understudy now | Wrong Way |
|---|---|---|
| Actors and stage managers | $11,400 (26 people) | $7,000 (13 and 3 stage managers) |
| Musicians | $5,000 (14) | $1,100 (3) |
| Stage crew, wardrobe and wigs | $13,600 (34) | $14,500 (24 on the deck in the intermission; flys, light, sound, dressers) |
| Ushers, box office and door staff | $6,700 | $6,700 |
| Advertising | $10,000 | $7,000 |
| Hire of lights and sound, repairs, laundry | $7,500 | $9,000 (the concert rig) |
| Management, insurance and accounts | $5,500 | $5,000 |
| **a show costs** | **$59,700** | **$50,300** |
| Tickets, four bands | $95 / 68 / 48 / 30 | $85 / 62 / 44 / 28 (a play with songs, a harder evening): about $86,000 at nine seats in ten |
| Taken off the tickets | 6 % director and designers, 3 % card fees | the same, and 6 % for the songs' publisher: outside the game nobody may play another band's songs in a theatre without that |

So about **$23,000 left over a full show**. It earns only on a night it is really played: it has no opening date and is not on the timetable, so either give it
dates (it then takes The Understudy's night, never both), or count a show when Play runs past the end of Act One. A day it only
stands on the stage costs the building's keep and earns nothing. Putting it on is not a purchase: it was built before the money.

## Checks

While it is on, `checkAll()` has five rows of its own that must pass: `wrongWay.sets` (both acts' own checks, the house's lines over the loft
all the way in, the portal), `.company`, `.crew` (hands on everything that moves, and staying with it), `.sound`, `.show`. Only `lx`,
`vanWezel.scenery`, `vanWezel.day` and the Van Wezel's lines of `houses` say "Wrong Way is on the stage": they are The Understudy's set, day
and timetable, which are struck. The hall's other rows run without Wrong Way's wagons in the way.

`MIDTOWN.wrongWay.check()` (a `checkAll()` row on the Van Wezel side): the running order, the cues, the recordings' lengths, then
Wrong Way on and back at once, with every Understudy piece compared before and after. `check({ full: true })` adds twelve
pictures measured for white, frame times from the stalls, and the store's and load-out's checks after the round trip.
`MIDTOWN.wrongWay`: `state`, `on(atOnce)`, `off(atOnce)`, `play()`, `pause()`, `stop()`, `seek(P)`, `item(id, t)`, `skipInterval()`.
