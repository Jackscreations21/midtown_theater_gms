# MIDTOWN — agent entry point

The Midtown theatre and its neighbours on Broadway, in ONE HTML file, `midtown.html` (three.js 0.160 as
ES modules through an importmap from the jsDelivr CDN, no framework, no build step): house 1 (a scanned
auditorium, `assets/midtown-auditorium.glb`, CC BY 4.0), Theatre 2 beside it (its stage bare), a lobby
and backstage behind both, **Van Wezel Hall** (`assets/van-wezel-hall.glb`) and **Carol Morsani Hall**
(`assets/carol-morsani-hall.glb`) east along the street, a first-person walk, a Build mode, and a
lighting engine. This repository was split out of `gms-theater` (the Palace / "THE HOUSE" game) on
2026-10-15 with its history; the Palace stays there. GitHub Pages serves this repository's root, so the
page is `/midtown.html`.

**The production.** (INTERIM, 2026-12-21: THE SIDES described below are built but sit behind `?sides=1` until house 1's
evening on the clock and Hamilton's frame cost are in; the plain URL is still `'understudy'`, The Understudy on the Van
Wezel, house 1 empty. `PRODUCTION_KEY`'s line says how to flip it.) One switch picks what plays: `PRODUCTION_KEY` (banner THE PRODUCTION SWITCH, near the
top of the module), overridden by the URL's `?production=`. As shipped it is **`'sides'`** (banner THE
SIDES): one big production is loaded per side of the street. **The Midtown side** (house 1, Theatre 2, the
lobby, backstage) plays **Hamilton in house 1** (`'hamilton-h1'`, from the archive `assets/archive/hamilton/`)
beside The Heist in Theatre 2; **the Van Wezel side** plays **"The Understudy", the owner's own musical**
(`'understudy'`) — its evening as sound (house music, two acts, an interval; `assets/understudy-show.json`),
its lighting and air, its company and choreography, costumes, the day and the night around the show, and its
set and house dressing (`assets/understudy/scenery.js`). The plain URL (and the live Pages site) ALWAYS
opens at Midtown, house 1's back of house, with Hamilton; walking across the street into the other side, or
a header view marked ↗, reloads the page into the other production behind a "Walking over…" card
(`MIDTOWN.portal`); the other side's show is only a clock there (`MIDTOWN.houses`). Without Jack's own
soundtrack (local only) Hamilton falls back to the YouTube uploads. An explicit `?production=` is a fixed
page for testing (the portal off): `understudy` (the Van Wezel's page as it was), `hamilton-h1`, `hamilton`
(Hamilton exactly as it was archived, the mirrored arrangement; `ARCHIVE.md` in the archive lists every
file and the steps back), and `none`, the bare page, every stage empty. `blocking.html` at the root is the
archived Hamilton blocking editor (it reads the archive); the Understudy's blocking is edited in the
page's own Blocking panel.

**Theatre 2.** A second switch, `THEATRE2_KEY` (banner THE THEATRE 2 SWITCH, just under the first),
overridden by `?theatre2=`. As shipped it is `null`: Theatre 2's stage is bare, for a new show of the
owner's own. `?theatre2=johnny-tremain` restores Johnny Tremain (its set and scene shifts, its rig and QLC+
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
6. The Understudy's docs (the shipped production): the spec
   `docs/superpowers/specs/2026-12-19-the-understudy-design.md`, `docs/understudy-show-format.md`
   (`assets/understudy-show.json`, and how the game plays it), `docs/understudy-scenery.md`
   (`assets/understudy/scenery.js`), `docs/understudy-choreo-format.md` (`assets/understudy-choreo.json`),
   and `assets/README.md` (licences — the recordings, the CC0 models and textures in
   `assets/understudy/CREDITS.md`, ETC's set and rig non-commercial).
7. Hamilton's docs are ARCHIVED in `docs/archive/hamilton/` (`HAMILTON-RIG.md`, `hamilton-cues-format.md`,
   `hamilton-blocking-format.md`, `hamilton-costumes-format.md`, `hamilton-dance-moves.md`,
   `HAMILTON-LIGHTING-STYLE.md`, …); its data in `assets/archive/hamilton/`. The cue, blocking and costume
   FORMAT docs there are still the engines' specs.

## The page itself

`midtown.html` is sectioned by banner comments (`HOUSE WORKS: …`, `THE SECOND HOUSE`, `THE DOORS`,
`BACKSTAGE`, `THE AUTOMATIC ACTORS`, `THE PRODUCTION SWITCH`, `THE UNDERSTUDY'S …`, …) and its header comment
is the map. Everything reachable from the console hangs off `window.MIDTOWN` (`show`, `lx`, `actors`,
`doors`, `walk`, `house2Works`, `backstage`, `vanWezel`, `carolMorsani`, `frame()`…). Checks after any
change: `MIDTOWN.show.check()`, `MIDTOWN.lx.check()` (show STOPPED), `MIDTOWN.actors.check()`,
`MIDTOWN.walls.check()`, `MIDTOWN.theatre2.check()`, and for The Understudy `MIDTOWN.show.evenCheck()` (a Promise),
`MIDTOWN.vanWezel.check()`, `MIDTOWN.vanWezel.production.check()`, `MIDTOWN.vanWezel.day.check()`,
`MIDTOWN.vanWezel.scenery.check()` (show STOPPED); console clean. Render what you changed and look at it.

## Serving it

Any static server over the repository root: `python -m http.server 8080` then
`http://localhost:8080/midtown.html`. The GLBs are fetched, so `file://` will not do. The Understudy's
41 recordings (`assets/audio/understudy/`) are the owner's own and ARE committed. Jack's Hamilton
soundtrack (`assets/audio/hamilton-soundtrack.mp3`) is local only and never committed; with
`?production=hamilton`, Pages falls back to the official YouTube uploads. The Claude app's Browser pane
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
