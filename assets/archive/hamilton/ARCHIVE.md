# The Hamilton production, archived (2026-12-19)

Jack: *"can you get rid of all the hamilton stuff and decorations. dont delete them fully save them somewhere. dont build
anything yet i just want you to start by getting rid of the hamilton stuff."* Asked how far: **"Everywhere in the game"**.

Nothing was deleted. The production's data files are in this folder, its documents are in `docs/archive/hamilton/`, and all of
its code is still in `midtown.html`, behind one switch that is off.

## Bring it back

1. In `midtown.html`, near the top of the module script (the banner `THE PRODUCTION SWITCH`), change

   ```js
   const PRODUCTION_KEY = null;
   ```

   (since 2026-12-21 it reads `'sides'`, and Hamilton already plays in house 1 on the Midtown side: see "Live again" below)

   to

   ```js
   const PRODUCTION_KEY = 'hamilton';
   ```

2. That is all. No file has to move back: the production's table (`PRODUCTIONS.hamilton`, just above the switch) reads every
   file from `assets/archive/hamilton/`.

To look at it without editing anything, open `midtown.html?production=hamilton`. With the key set, `?production=none` shows
the bare page.

Checked on 2026-12-19 in headless Chrome, the page with the switch on beside `main` (b724148): every check gave the same
result (show seek-equivalent, lx 301/313, actors, follow, costumes, pit 11/11, `vanWezel.hamilton` 13/13, and the houses'
own), and five views (VW Hamilton, Van Wezel, VW Stage, Broadway, Pit) were the same picture to the pixel.

Jack's own soundtrack is not in git and was not moved: the show file still looks for it at
`assets/audio/hamilton-soundtrack.mp3` (git-ignored there), then falls back to the YouTube uploads, as before.

## Hamilton in house 1, as it was made (`?production=hamilton-h1`, 2026-12-21)

The plan "Hamilton alongside" (Hamilton in house 1, The Understudy at the Van Wezel, The Heist in Theatre 2) adds a second key
and leaves `hamilton` exactly as it was:

| Key | What plays where |
|---|---|
| `?production=hamilton` | The archive's arrangement, unchanged: the production runs in house 1's frame, house 1 is emptied (HOUSE 1 EMPTY) and it is seen as the mirror on the Van Wezel's stage, the Van Wezel dressed for it, its opening fitted, its lift down as the pit, the band walking into that pit, the prompt desk and the grandMA3's screens there. Checked after this change: every check's result, the 62 files it asks for, and two views (VW Hamilton, house 1's back of house) the same as `main`. |
| `?production=hamilton-h1` | Hamilton native in house 1: the set, the rig (313 units) and the lighting engine on house 1's stage, the company with its blocking, costumes and dance, the followspots from house 1's booth, the band in house 1's own pit, the booth's operators and the stage manager's desk in house 1, Jack's three pieces on the set. Nothing of it in the Van Wezel (no mirror, no dressing, no fitted opening, no pit, no "VW Hamilton" view; the Van Wezel's crew, audience and applause do not answer it). The Understudy is not loaded at all (no request under `assets/understudy/` or `assets/audio/understudy/`). The marquees: MIDTOWN · HAMILTON, the Van Wezel · THE UNDERSTUDY, Theatre 2 · its own. In the code: `PRODUCTIONS['hamilton-h1']` (house: 'house1') and `H1_NATIVE`. |

It plays from the Show panel as Hamilton always did. It has no day or real-clock evening yet (later jobs of the plan); the
houses' timetable (`MIDTOWN.houses`, THE HOUSES' TIMETABLE) already says where its evening would be at any time, from
`hamilton-timing.json` in this folder (46 tracks, their lengths and starts, the announcement and the exit music's lengths;
made by `tools/houses-timing.py` from `hamilton-show.json` — run it again if the show file changes; `--check` says whether
it is up to date).

**The music rules are unchanged on both keys:** Jack's own one-file album at `assets/audio/hamilton-soundtrack.mp3` if it is on
the machine (git-ignored by `assets/audio/*`; **never commit it**), else the file he picked in the browser (its handle kept in
the browser's storage), else the official YouTube uploads. A copy of the site without his file logs one 404 for it and YouTube
plays (headless Chrome: YouTube error 150, "This video is unavailable" — a silent clock).

## Live again on the Midtown side: the plain page (2026-12-21, J6 "the sides")

`PRODUCTION_KEY` is now **`'sides'`** (banner THE SIDES in `midtown.html`): one big production per side of the street.
**The plain URL — the live Pages site too — always opens at Midtown (house 1's back of house) with `hamilton-h1`**: Hamilton
plays in house 1 from these files, The Heist in Theatre 2, and The Understudy is only a clock (nothing under
`assets/understudy/` or `assets/audio/understudy/` is fetched, except the recorded movement clips Theatre 2's own company
fetches when Theatre 2 is first entered). Walking across Broadway or the hallway into the Van Wezel, or pressing a view marked ↗
(Van Wezel, VW Stage, VW Booth …), reloads the page into The Understudy behind a "Walking over to the Van Wezel…" card; on
that side nothing in this folder is fetched (nor the soundtrack). `MIDTOWN.portal` is the portal (`check()`, `go(side, view)`).

- The keys of the table above are unchanged, and are now the fixed pages for testing: `?production=hamilton` (the archived,
  mirrored arrangement, exactly as it was), `?production=hamilton-h1`, `?production=understudy`, `?production=none`. An
  explicit key turns the portal off.
- **The music rules are as above.** A visitor to the public site without Jack's album gets the YouTube fallback (one 404 for
  `assets/audio/hamilton-soundtrack.mp3` in the console; headless Chrome's YouTube refuses the embed: a silent clock). **Never
  commit the album** (`assets/audio/*` is git-ignored).
- To make every load the archive's arrangement again (no sides): `PRODUCTION_KEY = 'hamilton'`; `null` is the bare page.

## What the switch turns off

With `PRODUCTION_KEY = null` none of these is fetched, built, shown, played or named:

| What | Where it is in `midtown.html` |
|---|---|
| The set on house 1's stage and its mirror on the Van Wezel's | the loader; `THE THIRD HOUSE: HAMILTON ON ITS STAGE` |
| The lighting rig (313 units, booms, trusses, grid, towers) | `THE RIG`, `RIGGING: …` |
| The cue list, the show clock's tracks, the music (his file, YouTube), the King George announcement, the exit music | `THE SHOW` region (`SHW_URLS`, `showLoad`) |
| The company: blocking, props, dance, costumes | `AUTOMATIC ACTORS: …` (`ACT_URL`, `COS_URL`, `BEAT`) |
| The follow-spot plot | `THE FOLLOWSPOTS` (`FOL_URL`) |
| The rumble on the album's bass hits | `RUMBLE` |
| The pit band (house 1's, and its walk into the Van Wezel's pit) | `pitTick`, `vwHamBand` |
| The booth's operators and the cue lamps in house 1 | `THE STAGE MANAGER: THE BOOTH'S OPERATORS` (`opsBuild`) |
| The company's dressing rooms | `CO_HOMES` |
| The Van Wezel dressed as a Hamilton house (brick, timber, rope, lanterns, flags; the lilac oval hidden) and its "VW dress" button | `THE THIRD HOUSE: THE HAMILTON HOUSE` (`VW_HAM_DRESS`) |
| The Van Wezel's proscenium closed to the set's opening, the lift down as a pit with its wall up at load, the "VW Hamilton" view | `vwHamFrame`, `VWHAM.pit`, `vwHamUI` |
| Jack's three built pieces that stood on the set (box 4, box 22, copy 24 of bake 3) | `vwHamOnSet`, `vwHamHouse1` (hidden, still in `BAKED`) |
| HAMILTON on the Midtown marquee, the page title, the header line, the set's credit, "HAMILTON · SONGS" on the desk screens, the show report's title | `ST_OURS`, the `if (PRODUCTION)` block under the switch, `deskScreenDraw`, `smReportText` |

What stays with no production: every house and its works, the show clock and Show panel, the lighting engine, the actors'
engine and Blocking panel, the stage manager's desks and calls, the Van Wezel's crew and audience. They are idle and say
"No production loaded".

## What was moved, and from where

All with `git mv`, so `git log --follow` reaches their history.

| Now | Was |
|---|---|
| `assets/archive/hamilton/hamilton-set.glb` | `assets/hamilton-set.glb` |
| `assets/archive/hamilton/hamilton-rig.json` | `assets/hamilton-rig.json` |
| `assets/archive/hamilton/hamilton-eos.json` | `assets/hamilton-eos.json` |
| `assets/archive/hamilton/hamilton-show.json` | `assets/hamilton-show.json` |
| `assets/archive/hamilton/hamilton-blocking.json` | `assets/hamilton-blocking.json` |
| `assets/archive/hamilton/hamilton-costumes.json` | `assets/hamilton-costumes.json` |
| `assets/archive/hamilton/hamilton-follow.json` | `assets/hamilton-follow.json` |
| `assets/archive/hamilton/hamilton-beats.json` | `assets/hamilton-beats.json` |
| `assets/archive/hamilton/hamilton-rumble.json` | `assets/hamilton-rumble.json` |
| `assets/archive/hamilton/hamilton-pools.json` | `assets/hamilton-pools.json` |
| `assets/archive/hamilton/hamilton-soundtrack-env.u8` | `assets/hamilton-soundtrack-env.u8` |
| `assets/archive/hamilton/audio/king-george-announcement.mp3` | `assets/audio/king-george-announcement.mp3` |
| `assets/archive/hamilton/audio/exit-music.mp3` | `assets/audio/exit-music.mp3` |
| `docs/archive/hamilton/HAMILTON-RIG.md` | `docs/HAMILTON-RIG.md` |
| `docs/archive/hamilton/HAMILTON-LIGHTING-STYLE.md` | `docs/HAMILTON-LIGHTING-STYLE.md` |
| `docs/archive/hamilton/hamilton-cues-format.md` | `docs/hamilton-cues-format.md` |
| `docs/archive/hamilton/hamilton-blocking-format.md` | `docs/hamilton-blocking-format.md` |
| `docs/archive/hamilton/hamilton-blocking-cue-notes.md` | `docs/hamilton-blocking-cue-notes.md` |
| `docs/archive/hamilton/hamilton-costumes-format.md` | `docs/hamilton-costumes-format.md` |
| `docs/archive/hamilton/hamilton-dance-moves.md` | `docs/hamilton-dance-moves.md` |
| `docs/archive/hamilton/hamilton-equipment-list.txt` | `docs/hamilton-equipment-list.txt` |
| `docs/archive/hamilton/hamilton-game-dependency-survey.md` | `docs/hamilton-game-dependency-survey.md` |
| `docs/archive/hamilton/hamilton-spot-audit.md` | `docs/hamilton-spot-audit.md` |

One file changed as it moved: `hamilton-show.json` names the announcement, the exit music and the loudness envelope by URL,
and those three URLs now point into this folder.

The four documents with "format" in their names are still the specifications of the engines' file formats (the cue list, the
blocking, the costumes) and the rig document is the rig file's. A new production's files follow them.

## What was not moved, and why

- **The code.** It is all in `midtown.html` behind the switch.
- **`blocking.html`**, the blocking editor. It is the archived production's editor and nothing in the game links to it. It
  stays at the repository's root (its paths are relative) and reads the files here.
- **The generators in `tools/`** (`hamilton-rig.py`, `hamilton-cues.py`, `tools/blocking/`, `blocking-merge.py`,
  `blocking-pools.py`, `spot-audit.py`, `pool-dump*`, `beats.html`, `rumble.html`, `hamilton-cast.json`, `hamilton-floor.json`,
  `hamilton-moves.json`). They are untouched and still name the old `assets/hamilton-*` paths in their text. To run one
  again, point its paths at this folder first.
- **Jack's soundtrack** (`assets/audio/hamilton-soundtrack.mp3`): local only, never in git, left where it is.
- **`assets/fixtures/`** (the lighting units' models), **`assets/mannequin-woman*.glb`** (the actors' body) and
  **`assets/props/`**: the engines' own, for any production.
- **`assets/build-textures/`** is new and is a copy, not a move: the four maps (brick, plank, post, rail) that Build mode's
  `set:` looks took from the set's model. Jack's own pieces in house 1 (his proscenium's posts and header, the apron's
  front) wear two of them, so the bare page fetches them from there.

## Licence

As before (`assets/README.md`): the set, the rig file, the Eos export and the show file derive from ETC's *Hamilton
Programming Project*, released for **non-commercial use only**.
