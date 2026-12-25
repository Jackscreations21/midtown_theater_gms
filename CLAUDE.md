# MIDTOWN — agent entry point

The Midtown theatre and its neighbours on Broadway, in ONE HTML file, `midtown.html` (three.js 0.160 as
ES modules through an importmap from the jsDelivr CDN, no framework, no build step): house 1 (a scanned
auditorium, `assets/midtown-auditorium.glb`, CC BY 4.0), Theatre 2 beside it, a lobby and backstage
behind both, **Van Wezel Hall** (`assets/van-wezel-hall.glb`) and **Carol Morsani Hall**
(`assets/carol-morsani-hall.glb`) east along the street, a first-person walk, a Build mode, a lighting
engine, and four houses with productions on one game clock (below; all four open by 2027-01-01). This repository was split out of `gms-theater` (the Palace / "THE HOUSE" game) on
2026-10-15 with its history; the Palace stays there. GitHub Pages serves this repository's root, so the
page is `/midtown.html`. Carol Morsani Hall's back of house (its stage house fitted with 53 line sets, a rear stage and scene
dock, a stage-left bay, twenty rooms on two floors, a trap room; `assets/carol-morsani/backstage.js`,
`docs/carol-morsani-backstage.md`, check `MIDTOWN.carolMorsani.backstage.check()`) is built only on the Van Wezel side of THE SIDES.
**Beetlejuice** plays on that stage (banner THE FOURTH HOUSE: BEETLEJUICE; `docs/beetlejuice-production.md`; the set, light plot,
company and its recording — committed by RULING GW, the one exception to the rule on his soundtrack, `assets/audio/beetlejuice/` — loaded only when the camera is in the hall), open since Friday 2026-12-25 (`OPENINGS.cm`; the
"Beetlejuice" button's Show panel plays it on demand); its audience and the gallery's tech desk are THE FOURTH HOUSE: THE
AUDIENCE (`assets/carol-morsani-audience.json`, measured by `tools/carol-morsani-audience.py`); checks
`MIDTOWN.carolMorsani.show.check()`, `.audience.check()`.

**The production.** One switch picks what plays: `PRODUCTION_KEY` (banner THE PRODUCTION SWITCH, near the
top of the module), overridden by the URL's `?production=`. As shipped it is **`'sides'`** (banner THE
SIDES): one big production is loaded per side of the street. **The Midtown side** (house 1, Theatre 2, the
lobby, backstage) plays **Hamilton in house 1** (`'hamilton-h1'`, from the archive `assets/archive/hamilton/`)
beside The Heist in Theatre 2; **the Van Wezel side** plays **"The Understudy", the owner's own musical**
(`'understudy'`) — its evening as sound (house music, two acts, an interval; `assets/understudy-show.json`),
its lighting and air, its company and choreography, costumes, the day and the night around the show, and its
set and house dressing (`assets/understudy/scenery.js`). The plain URL (and the live Pages site) ALWAYS
opens at Midtown, house 1's back of house, with Hamilton; walking across the street into the other side, or
a header view marked ↗, reloads the page into the other production behind a "Walking over…" card
(`MIDTOWN.portal`); the other side's show is only a clock there (`MIDTOWN.houses`). Every show runs on the
real clock (`MIDTOWN.clock`: local time plus a skip offset cleared at midnight; `?clock=HH:MM` or
`?clock=2026-12-23T19:40` injects one for tests): Hamilton at 20:00, The Understudy at 19:30, The Heist at
19:00, Beetlejuice at 19:30, and matinees (14:30, 14:00, 13:00, 14:00) at weekends and every day of a holiday week
(`holidayWeeks` in `assets/trapdoor/hours.json`; banner THE HOLIDAY MATINEES); each house's crew, company and
audience on the same clock, clock times shown 12-hour.
Each production has an opening date (`OPENINGS`, banner THE OPENING NIGHTS beside the timetable: The Understudy
2026-12-21, Hamilton and Beetlejuice 2026-12-25, The Heist 2027-01-01): before it the house is dark, with "Preview a
show night" in the Skip to box; `?openings=0` (and every fixed `?production=` page) turns the dates off. Every house's doors
open 30 min before the curtain (`DOORS_OPEN`). The header's **Audience** brings an audience of any size into the theatre the
camera is in (THE AUDIENCE ON DEMAND); the Van Wezel's Set row loads The Understudy out to its scene store and back in, at a
chosen speed (THE LOAD-OUT, `docs/van-wezel-repertory.md`).
Without Jack's own soundtrack (local only) Hamilton falls back to the YouTube uploads. `?sides=0` is the old
fixed Understudy page (kept for a while as a way back). An explicit `?production=` is a fixed page for
testing (the portal off): `understudy` (the Van Wezel's page as it was), `hamilton-h1` (Hamilton in house 1
alone), `hamilton` (Hamilton exactly as it was archived, the mirrored arrangement; `ARCHIVE.md` in the
archive lists every file and the steps back), and `none`, the bare page, every stage empty. `blocking.html` at the root is the
archived Hamilton blocking editor (it reads the archive); the Understudy's blocking is edited in the
page's own Blocking panel.

**Theatre 2.** A second switch, `THEATRE2_KEY` (banner THE THEATRE 2 SWITCH, just under the first),
overridden by `?theatre2=`. As shipped it is `'pembertons'`: **"The Heist at Pemberton's"**, the owner's own
one-act musical, with its own show engine (THEATRE 2'S EVENING, `MIDTOWN.theatre2.show`), set
(`assets/pembertons/scenery.js`), five people and 26 of his recordings, loaded only when the camera first
enters Theatre 2. `?theatre2=none` is the bare stage; `?theatre2=johnny-tremain` restores Johnny Tremain (its set and scene shifts, its rig and QLC+
desk) exactly as it was, from `assets/archive/johnny-tremain/` (`ARCHIVE.md` there: every file, the steps
back, and how a new show goes on that stage); its docs are in `docs/archive/johnny-tremain/`.

## Read order — do this before touching anything

1. **STATE.md** — where things stand right now (open items only; finished work is in HANDOFF.md).
2. **HANDOFF.md** — the durable record: at minimum the newest NEXT SESSION block and the two newest
   "DONE" blocks. Blocks older than 2026-10-11 are the Palace's and stay for the record.
3. **FUTURE.md** — what is wanted and not built, and what is paused mid-build. Write new ideas there.
   It is not binding — a spec in `docs/superpowers/specs/` is, and its RULINGS are Jack's word.
4. **docs/guide/TRAPS.md** — bugs this page has actually had, by round. Read the Midtown rounds
   (2026-10-11 onward) before any change; add to it when you hit a new one.
5. **docs/guide/VISION.md** — the video capture pipeline, when touching `tools/vision/`.
6. The Understudy's docs (the Van Wezel side's production): the spec
   `docs/superpowers/specs/2026-12-19-the-understudy-design.md`, `docs/understudy-show-format.md`
   (`assets/understudy-show.json`, and how the game plays it), `docs/understudy-scenery.md`
   (`assets/understudy/scenery.js`), `docs/understudy-choreo-format.md` (`assets/understudy-choreo.json`),
   and `assets/README.md` (licences — the recordings, the CC0 models and textures in
   `assets/understudy/CREDITS.md`, ETC's set and rig non-commercial). The Heist's: `docs/theatre2-show-format.md`
   (`assets/pembertons-show.json`), `docs/pembertons-scenery.md`, `assets/pembertons/CREDITS.md`. The sound of
   the place: `docs/sound-of-the-place.md`.
7. Hamilton (the Midtown side's production) still lives in the archive folders: its docs in
   `docs/archive/hamilton/` (`HAMILTON-RIG.md`, `hamilton-cues-format.md`, `hamilton-blocking-format.md`,
   `hamilton-costumes-format.md`, `hamilton-dance-moves.md`, `HAMILTON-LIGHTING-STYLE.md`, …), its data in
   `assets/archive/hamilton/` (with `hamilton-timing.json` and `hamilton-crew-cast.json`, its day). The cue,
   blocking and costume FORMAT docs there are still the engines' specs. The plan that brought it back is
   `.claude/handoffs/hamilton-alongside.md` in the main checkout (gitignored).

## The page itself

`midtown.html` is sectioned by banner comments (`HOUSE WORKS: …`, `THE SECOND HOUSE`, `THE DOORS`,
`BACKSTAGE`, `THE AUTOMATIC ACTORS`, `THE PRODUCTION SWITCH`, `THE UNDERSTUDY'S …`, …) and its header comment
is the map. Everything reachable from the console hangs off `window.MIDTOWN` (`show`, `lx`, `actors`,
`doors`, `walk`, `house2Works`, `backstage`, `vanWezel`, `carolMorsani`, `theatre2` (its `show`, `audience`,
`people`), `house1` (Hamilton's evening, its `day`, `audience`, `sound`), `clock`, `houses`, `portal` (=
`sides`), `building`, `sound`, `perf`, `frame()`…). Checks after any change: **`MIDTOWN.checkAll()`** (a Promise:
every check below that applies to the side loaded, one table; the other side's say "not loaded on this side";
`{ all: true }` adds every other `*.check()`), on the plain page AND after a crossing (`MIDTOWN.portal.go('vw')`).
It runs `show`, `lx` (wants the show STOPPED), `actors`, `walls`, `vanWezel`, `theatre2`, `theatre2.show`,
`theatre2.audience`, `building`, `sound`, `houses`, `portal`; on the Van Wezel side `show.evenCheck`,
`vanWezel.production`, `vanWezel.day`, `vanWezel.scenery`; on the Midtown side `house1`, `house1.day`,
`house1.audience`; and `theatre2.crew`, `carolMorsani.audience`, `carolMorsani.backstage`, `street`, `perf`, `clock.check12`,
with on the Van Wezel side `carolMorsani.show`, `show.light.flashCheck`, `vanWezel.doorsAuto`, `vanWezel.store`,
`vanWezel.loadout`. Run it once per page load (a second run in the same page has failed rows). Hamilton's two standing results: `show.check()` pass false (16 cue channels with no unit in
the rig) and `lx.check()` 301 / 313. Test times with `?clock=`; console clean. Render what you changed and look
at it.

## Serving it

Any static server over the repository root: `python -m http.server 8080` then
`http://localhost:8080/midtown.html`. The GLBs are fetched, so `file://` will not do. The Understudy's
41 recordings (`assets/audio/understudy/`) and the Heist's 26 (`assets/audio/pembertons/`) are the owner's
own and ARE committed, and so is Beetlejuice's recording (`assets/audio/beetlejuice/`, RULING GW). Jack's Hamilton soundtrack (`assets/audio/hamilton-soundtrack.mp3`) and his two
closing recordings for The Understudy (`assets/audio/local/`) are local only and never committed (both
gitignored: `git ls-files` before every commit); on Pages Hamilton falls back to the official YouTube uploads
and The Understudy ends with its original bows. The page finds his local files through the folder listing,
so it never asks for a missing one (no 404), and asks for nothing of the sort on `*.github.io`. The Claude app's Browser pane
runs the page at ~1.5 fps when the app window is behind — timings there are 6× slow; count
`requestAnimationFrame` before trusting any (TRAPS).

## Hard rules (Jack's, or learned the hard way)

- **All work via PRs to `main`. Never commit to `main` directly. Never stack PRs.**
- **Commits use the owner's GitHub no-reply address**
  (`314018971+Jackscreations21@users.noreply.github.com`). `gh` is not installed — PRs go through the
  GitHub API with the stored git credential (recipe below). PowerShell 5.1 mangles quoted
  `git commit -m` — write the message to a file and use `-F`.
- **Never `git add -A` while agent worktrees exist under `.claude/`.**
- **Never `setTimeout` for game timing** — time comes off the frame `dt`.
- **Never commit** his photographs, his soundtrack, the Broadway plot PDFs, lyrics.
- Rulings are lettered (the newest is in STATE.md); a ruling is recorded where it was made (HANDOFF.md's
  DONE block, the spec) and never re-opened for realism's sake.

## Opening a PR without `gh`

```sh
token=$(printf "protocol=https\nhost=github.com\n" | git credential fill | sed -n 's/^password=//p')
curl -s -X POST -H "Authorization: token $token" -H "Accept: application/vnd.github+json" \
  --data-binary @pr-body.json https://api.github.com/repos/Jackscreations21/midtown_theater_gms/pulls
```

with `pr-body.json` holding `{"title", "head", "base": "main", "body"}` — write the JSON to a file.

## Update the record

Before ending a session: update **STATE.md** (always) and append the session's "DONE" block to
**HANDOFF.md** (when work merged). A new trap goes into TRAPS.md.
