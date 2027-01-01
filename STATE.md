# STATE — 2027-01-01 (OPEN ITEMS ONLY — `midtown_theater_gms`; PRs #1 to #267 merged, main `ce2ca95`; the newest block is first, and what a block says of the one below it is newer)

**Do not trust this file for what is next without fetching first.** `git fetch`, compare `origin/main`, then read
this. **This file holds only what is open.** Everything finished is in HANDOFF.md (the "DONE" blocks, newest first)
and everything wanted-but-not-built is in FUTURE.md. Do not append finished rounds here; write them to HANDOFF.md.

## 2027-01-01: NOW YOU SEE ME LIVE at the Van Wezel, and what else is open tonight

- **The show is in and whole.** The magic show (production key `fifth-ace`, API `MIDTOWN.fifthAce`, folder `assets/magic-show/`), the visiting show the top bar's button puts on: twenty items with the bows, Act One
  27 minutes, a 15-minute interval, Act Two about 29. Four magicians, every number a big illusion. The manual is `docs/magic-show-production.md`; the set, the company and the music have their own (`docs/magic-show-*.md`).
  It must stay a surprise to Jack: nothing he reads says how anything is done. That is only in those files, below their BUILDERS ONLY lines.
- **Checked on main as it stands** (`ce2ca95`, both sides): only the standing rows fail, `vanWezel.day` on the Van Wezel side, `show` and `lx` (301 / 313) on the Midtown side. The show's own check passes all 16 rows.
- **Open, the show:**
  - **Nobody has watched it move or heard it**, from beginning to end or in part. It was judged from stills and measurements.
  - **His files on the live site** (`docs/show-files.md`): one press on a card. Tried only with a made-up folder; Chrome's real folder window and its question want his click.
  - **Cass's British voice** is Chrome's online one, and the lines of the show go to it to be spoken, unless Windows' own British voice is installed. Computer voices are for now, at his word.
  - **Between the numbers** somebody is on before the last has gone; the longest time with nobody there is about 8 s, after number 7, which is not to be changed. The dark before the bows is 3 s.
  - **Load-in and load-out**: the first version is in (the Van Wezel's Set row: Load out, Load in, which asks which show; `docs/magic-show-loadout.md`). 4 hours 51 minutes at real speed, about 10 minutes at the slider's 30. Not yet: the house's decorations, the card tables and the seats over the pit done by the crew; the trusses' lengths carried one by one; the big carts' last metres in a packed store.
  - **Walking backstage**: both wings are open again, but the last bay stage right is still blocked for whoever walks there.
  - **One long frame**, about 0.17 s, turned up once and is not explained.
  - **The set is close to its limit**: 129,590 of 130,000 triangles at its fullest, in the introductions. Anything added there has to replace something.
  - The company's ways through the basement and between the rows brush walls, door posts and chairs (`MIDTOWN.fifthAce.ways()` lists them).
- **`vanWezel.day`** fails as it did before this show: some of the day's walks at the Van Wezel touch walls and furniture. Nobody is on it.
- **The Understudy's last day is Sunday 10 January 2027** (`CLOSINGS`, beside `OPENINGS`). Its set stays on the stage after that until Jack presses load out.
- **The money**: none of the three new shows (The Worst-Kept Secret, Double, Double, the magic show) has been charged for, and none is on the timetable. Jack has not decided.
- **Off the menu, files kept**: Double, Double is on hold, its cast unfinished; The Worst-Kept Secret is off with it. `?production=double-double` and `?production=worst-kept-secret` still open them (`VIS_KEYS`).

## 2026-12-31: Double, Double, the Van Wezel's fourth show (on hold, off the menu): open items

- **It is in, without people**: the sets (#232, `docs/double-double-scenery.md`) and the engine, its two screens and its light (`docs/double-double-production.md`, the manual). Sung through; his script
  (`docs/shows/double-double-script.md`) and recordings are never committed. The button in the top bar puts it on; the arrow beside it lists all the visiting shows.
- **The timing is the scoring helpers' final one.** If it moves again: `python tools/double-double-show.py`, nothing else. Sung mixes go into `assets/audio/local/double-double/sung/` (the manual says how they are named).
- **Open**: the company and its blocking. The proscenium and the house are dressed (`assets/double-double/house-dressing.js`). Judged from stills and measurements only: nobody has watched or heard it. Not in the money, not on the timetable: Jack decides.
- **His loop** (`its-a-seal-long-loop.mp3`, local only) plays before both spy shows and in their intervals, and goes over into the login on the bar.

## 2026-12-30: The Worst-Kept Secret, the Van Wezel's third show: open items

- **It is in**: sets (#215, #216), company (#217) and this wiring. The button *Put on The Worst-Kept Secret* in the top bar puts it on at once;
  `docs/worst-kept-secret-production.md` is the manual. His script (`docs/shows/worst-kept-secret-script.md`) and his recordings are never committed.
- **The second round** (#218 to #223 and the house hook): the opening and title card, the show's screen as its curtain (every change, the interval, the end), the gauze, the
  proscenium and house dressed, YouTube house music. Seen by its makers only as stills; the timings want his eye and ear.
- **The night of 12-30 to 12-31** (#224 to #230): the full-show pass (five batches and the coats) and the company's life off the stage (#228). The dances that shook are mended
  (the blocking tool read a line's sort number as the playback speed; a `dances` check row guards it). All of it was judged from stills and measurements: nobody has watched or heard it.
- **Open**: no voices for the talk (new spoken lines, times and spoken previews exist outside the repository, in his Music folder's `talk\`; the show file takes one `"voice"` line per scene;
  the mouths still follow the old talk times; do not re-run `tools/worst-kept-secret-show.py` on the new script, it would move every song); about 20 seconds of black after the finale;
  crew still walking off up to 3 seconds into some scenes; Len's 14 minutes in the wing; props vanish in a hand off stage; no bicycles in song 1; Colin's knitted hat under his cap.
  His friend has new whole-act Synthesizer V files (song 4 has a new chorus and tune): when new recordings come back, the game's song 4 and talk change with them.
  **The pass through the whole show** is `docs/worst-kept-secret-pass.md`: what is fixed, what is open, and the list of what only Jack's eyes and ears can judge.
- **Not in the money** and not on the timetable; the main session decides with Jack.
- After any change to the scenery's moves: the crew's plan again (`tools/worst-kept-secret-crew.js`), and the company's (`node tools/worst-kept-secret-choreo.mjs`).

## 2026-12-25 afternoon: read this first (PRs #204 to #210 merged since the block below, main `8a9bf7a`)

- **Merged today:** the office floor, eight online businesses and the Online tab (#205); the photo-wall check on a first morning
  (#206); `sponsorOf` guarded, which stopped a black frozen picture when The Trapdoor's lobby drew while the money loaded (#207,
  TRAPS.md); the summer holidays at The Trapdoor (#208: 29 June to 5 September weekdays 10:00 am to 9:00 pm, Fridays to
  11:00 pm, day camps, `summer` in `assets/trapdoor/hours.json`); the hour-dependent checks (#209: `props` at 7:35 pm, `houses`
  in clock-change week, "Hide menu" over "Back to real time"; `vwAudAt` not reproduced, guarded); the buyable hours planner
  (#210: $200,000 in the Buy tab, `assets/trapdoor/extras/planner.js`, `assets/money/planner.js`, a "Trapdoor hours" tab, check
  `tools/trapdoor/planner-check.mjs`; once owned it opens weekday daytimes because that makes more).
- **Opening day was checked live:** every Trapdoor floor seen open and staffed at real time on 2026-12-25; checkAll on both sides at
  seven moments with only the standing failures.
- **Jack, 2026-12-25:** every open question stays as things are now: The Trapdoor's Christmas Day hours as set, go-karts shut on
  ordinary summer weekdays, Monday 5 July 2027 an ordinary summer day, visitors' clothes and trees unchanged by season, the street
  fronts' names, Hamilton and Beetlejuice playing on New Year's Eve.
- **Also merged 2026-12-25 afternoon (main `29c1da6`):** #212, the Carol Morsani audience's ways no longer drop through cracks in
  the scanned floor (218 points out of `assets/carol-morsani-audience.json`; TRAPS.md); #213, a matinee every day of a holiday
  week in every open house (Jack: "durning holidays everyday has a matine"; `matinee()` in `assets/trapdoor/hours.js`, from
  `holidayWeeks` and `matinees.from` in `hours.json`; from 2026-12-25; not the summer; an opening day stays evening only). The
  books assume a weekday holiday matinee sells like a Saturday's. The schedule site follows (test555 main `55d7dc8`); The
  Understudy's `schedule.json` there lists dates only to 31 January 2027, so later holiday weeks need adding when it is extended.
  He bought the hours planner (receipt MT-SD6F-CE7D-CBND). No helper is at work.
- **Not done:** nobody has watched or heard any of it; the main session's own checkAll on the Van Wezel side was last run on
  2026-12-24 morning.

## 2026-12-25: read this first (PRs #180 to #203 merged since the block below, main `eebfcab`)

- **Open now:** The Trapdoor opened Friday 2026-12-25 (`"opens"` in `assets/trapdoor/venue.json`). `OPENINGS`: The Understudy
  2026-12-21, Hamilton and Beetlejuice 2026-12-25, The Heist 2027-01-01 (Jack, 2026-12-24 evening). Only The Understudy is dark on
  New Year's Eve. Not yet answered by him: whether The Trapdoor should open at noon on Christmas Day (it opens at 8:00 am).
- **Everything in the 2026-12-24 block's "still building" and "queued" lists is merged** (HANDOFF's DONE block of 2026-12-25): the
  tower above The Trapdoor with its side stair and lifts, the hotel floors, memberships, photo sales and lockers, early company
  bookings, the five venues he can buy (comedy club, music club, cinema, ice rink, theatre school: `assets/venues/`), the street
  festival, tours' second sets and trucks and the filming nights (`assets/shows/road/`), licensing and filmed shows, the theatres'
  bars and stands in the page, one staff team on weekday evenings.
- **Helpers at work when this was written:** the opening day checked live on main; then "during summer the trapdoor gets a lot
  of kids" (summer weekday hours, camp groups, families); then two hour-dependent check faults (`props` fails 6/7 at about
  7:35 pm on a show night on the Midtown side; `Cannot read properties of undefined (reading 'n')` in `vwAudAt`, seen once after
  a clock skip to about 7:20 pm on a festival day); an office fit-out for a floor he owns (or a leased suite) with cheap online
  businesses run from it and an Online tab (`assets/trapdoor/tower/office/`, `assets/money/online/`, branch `tower-office`); the
  schedule site following the new dates.
- **The street freeze (#198):** the shared people (`assets/city/people.js`) now prepare bodies, clips, hair and clothes in slices
  and the page leaves new things out of the picture until their shaders are ready (TRAPS.md has the entry). Longest frame on the
  test walks 0.2 to 0.6 s where it was 1.4 to 5.1 s. Not measured on his own browser or on integrated graphics. Still slow: the
  first use of each shader (0.15 to 0.5 s), the first Walk's collision grid (up to 0.4 s), small stops around The Trapdoor's hall,
  Theatre 2's first visit, the towers on a view switch.
- **How a new venue goes in (learned 2026-12-24):** the module merges first as new files under `assets/venues/<name>/` with a
  `wanted.md`; then ONE small wiring PR adds its lines to `midtown.html` and the money files together; it asks the books once a
  second whose it is (`owner`) and waits for the loading screen (`wait: () => BOOT.on`). One wiring PR at a time.
- **Waiting on Jack:** the real theatre and show names on the street fronts (see below); the towers over the three theatres; a
  site card "Around Broadway" for venues he owns; traffic and passers-by on Broadway (held since 2026-12-22: the street has
  none); Unity and the rest of the held list below.
- **Offered, not built:** the rink's and the school's closest-detail people back (safe since #198); selling a floor back.
- **The schedule site** is live at `2035e9f` and is being moved to the new opening dates.

## 2026-12-24: read this first (PRs #94 to #178 merged, main `150ab0c`; this block is newer than everything below it)

The sections below were written on 2026-12-22 at `61af811` and were NOT rewritten for the 85 PRs since. HANDOFF.md's newest
DONE block (2026-12-24) lists what those PRs did. What is OPEN now:

- **Helpers still building (their PRs come to main one at a time):** The Trapdoor's own tower above its 5th floor, the owner
  states in `assets/trapdoor/venue.json` and the side stair-and-lift core, with the eight lines from
  `assets/foh/sales/wanted.md` that make the theatres' bars and merchandise stands appear (their money is ALREADY in the
  books through `assets/money/venue.js`), two lines from `assets/money/wanted.md`, Fridays closing at 11:00 pm, and the early
  team for a company booking (`day.early`); a comedy club and a live music club (`assets/venues/clubs/`); a cinema
  (`assets/venues/cinema/`); licensing and filmed shows in the money files.
- **Queued, not started (Jack's ticks of 2026-12-24; each built ready and sold from the Money panel's Buy tab, never given):**
  an ice rink, a theatre school, a street festival, the hotel floor's design, the truck load-out for tours, photo sales and
  lockers, memberships. Held by him: the rooftop bar. Cancelled by him: billboards.
- **Waiting on Jack:** The Trapdoor's opening date (`"opens": null` in venue.json: the whole complex is shut and costs about
  $4,000 a day); whether the towers over the three theatres stay (`THEATRES_ON` in `assets/street/towers/plan.js`,
  `?theatretowers=0`); one team instead of two half shifts on weekday evenings (`oneShift` 4 to 5 in
  `assets/trapdoor/staff/roster.json`, about $3,900 a week); whether the street fronts' REAL theatre and show names (Shubert,
  Minskoff, Stephen Sondheim, Lena Horne, Harry Potter and the Cursed Child, SIX, & Juliet; near line 42659 of midtown.html)
  are replaced by invented ones; whether premium seats sell too well.
- **Openings now:** The Understudy 2026-12-21, Hamilton 2027-01-01, Beetlejuice 2027-01-02 (Jack, 2026-12-24), The Heist
  2027-01-17. The Understudy is dark on New Year's Eve (`DARK_DATES`). Carol Morsani sells against its 2,551 reachable seats.
- **Jack's standing rules made in these days:** new shows and expansions are paid with game money; from 2026-12-24 new
  buyable things go in the Buy tab at a list price and are not his until he buys them; he owns The Trapdoor's building (b1,
  f1 to f5, the kart yard): no rent, owner's costs; the floors above the 5th and six Broadway buildings can be bought by the
  floor, a bought floor is empty and can be let or built on; a show at home can tour only with a second set he pays for, and
  Hamilton and Beetlejuice tour at blockbuster figures; cars are traffic only, never drivable (the go-karts are separate); 12-hour
  clock times; no real brands; at most four helpers at once on his laptop, with a ten-minute pause each hour.
- **Checks:** `MIDTOWN.checkAll()` standing failures are still `show` and `lx` (301 / 313) on the Midtown side and
  `vanWezel.day` on the Van Wezel side. On the Van Wezel side it now holds the day still at a quiet hour while its rows run
  (#176; TRAPS.md). `flys` fails when run after a full `checkAll` in the same page. `carolMorsani.audience`'s floor probe now
  looks 12 cm to each side before calling a crack a hole (#173). Node checks: `tools/money-check.mjs`,
  `tools/trapdoor/schedule-check.mjs`, `tools/trapdoor/extras-check.mjs`, `tools/escape-rooms-check.mjs`,
  `tools/wrong-way-choreo-check.mjs`, and each module's `tests/` (`assets/trapdoor/{axe,climb,vr,staff,karts}/tests/`,
  `assets/street/towers/tests/`, `assets/foh/sales/tests/`).
- **Known faults, open:** nobody has watched or heard anything built since #59 (stills, sampling and checks only); the Wrong
  Way loft still appears over the stage once (too big for any door) and wagons pop at the store lane's ends; a few staff
  sidesteps are quick enough to look like a dart; the arcade's far version is 292 triangles under its cap; VR's own view uses
  about 50 MB on the card while he plays (the contract says 32); the escape rooms have no recorded voices; the climbing hall's
  staff corner is bare; the Van Wezel's and Maestro's Cafe's older drinks boards show prices the books do not charge; rush
  buyers are counted but not seated; purchases, loans, tours and bookings live in one browser's localStorage.
- **Held since 2026-12-22 until Jack says:** Unity ("wait for unity"), the city beyond Broadway (sections s12 to s16, city
  assembly, interiors round 2, airport wiring, street life), the people upgrade (PR #127, open), the auditorium chairs
  (PR #132, open), compression, backstage Part B.
- **The schedule site** (`Jackscreations21/test555`, live main `0c5ae10`): two places (theatres, The Trapdoor), booking that
  shares localStorage with the game, refreshed with `node data/refresh.js <game checkout>`; its `other-shows.json` must agree
  with `OPENINGS` (its `test/shows.test.js` fails if not).

## Where things stand

- **The picture (HANDOFF's DONE blocks of 2026-12-22 cover #60–#78 and #79–#93).** The plain URL is THE SIDES: it opens at
  Midtown, house 1's back of house — Hamilton in house 1 (`hamilton-h1`), The Heist at Pemberton's in Theatre 2. Walking east, or
  a ↗ view, reloads into the other side behind a "Walking over…" card: The Understudy at the Van Wezel and Beetlejuice at Carol
  Morsani Hall (its back of house built only on that side). One real clock (`?clock=` injects one), shown 12-hour. `?sides=0` is
  the old fixed Understudy page; `?production=` the fixed test pages.
- **Openings** (`OPENINGS`, banner THE OPENING NIGHTS): The Understudy Mon 21 Dec 2026 (19:30), Hamilton Fri 1 Jan 2027 (20:00),
  The Heist Sun 17 Jan 2027 (19:00), Beetlejuice `null` (Jack: "dotn start shows for it yet"; 7:30 pm and 2:00 pm weekends when it
  opens). Before its date a house is dark (the ghost light, nobody of its day, no audience); "Preview a show night" in Skip to
  opens it for the tab's session; `?openings=0` turns the dates off. Every house's doors open at the half (`DOORS_OPEN = 30`); the
  Midtown houses' early audience queues on Broadway.
- **By hand:** a show — manual Play in its Show panel runs it even on a dark day (Beetlejuice from the "Beetlejuice" button's
  panel; the "CM Seats" view). An audience — the header's **Audience** (THE AUDIENCE ON DEMAND) for the theatre the camera is in:
  0 to its sellable seats (house 1 325, Theatre 2 330, Carol Morsani 2,551, the Van Wezel 1,600), come in / seat them now / go
  home; the timetable buttons that were in the header are under it. The Understudy's load-out — the Van Wezel's Set row: Load out,
  Load in, Pause, Cancel and the speed slider (1× to 200×, default 30×); about 2h15–2h25 out, 2h28 in at real speed; a struck
  stage is a dark house with the house cyc at mid stage (`docs/van-wezel-repertory.md`).
- **Rulings at GW (GX next).** GW (Jack, 2026-12-21): Beetlejuice's recording is committed (`assets/audio/beetlejuice/`); it covers
  that recording only — Hamilton's soundtrack and the Understudy's closing songs stay local only.
- **Checks:** `MIDTOWN.checkAll()` once per page load on each side (the rows are listed in CLAUDE.md). A second `checkAll` in the
  same page fails `house1` (Midtown) and has failed `show` (the Van Wezel): cause not found.
- **Nobody has heard or watched any of it.** Every round since #59 was judged from stills, sampling and checks: no audio by ear
  (the four shows' music and speech — Beetlejuice against its staging, the Heist's four new songs — THE APPLAUSE, ROUND 2 and the
  foyer's footsteps, the sound of the place, house 1's soundtrack, YouTube), no motion in real time (the lag fixes of #86 on his
  own machine, the queues, the night reset, the load-out, the audiences).
- **Open, measured:**
  - THE START-UP after the second load pass (#79; `perf-load.py`, idle, interleaved with main): the plain page's loader gone at
    14.7 / 15.4 s (main then 18.1 / 19.6). The crossing to the Van Wezel was a median 14.7 s (12–21 s), back 8.5 s, before #79,
    against the 10–15 s Jack accepted: not re-measured since. Beyond it is B2 (no reload; FUTURE.md).
  - `vanWezel.day.check()` FAILS on the Van Wezel side: The Understudy's day people walk through 15–44 short runs (the count
    depends on the moment: it tests the whole day's walks against the set as it stands now). Where: the stage manager's way to the
    production office (a basement counter) and from the stage-door sign-in desk, the stage-left wing's spread past the masking
    legs, a pass behind the prompt desk through a static piece, a parked wagon, a basement pillar, the stage-right backstage steel.
  - `theatre2.audience.check()` failed for Saturday 26 December's performances (three moments of two walkers within 0.2 m in the
    exit crush, 2 allowed); Theatre 2 is now dark until 17 January and the ten dates added in #91 pass; people still do not avoid
    each other.
  - Hamilton's two standing results: `show.check()` pass false — 16 cue channels with no unit in the archived rig (105, 289,
    299, 640, 641, 764–766, 803–806, 3803–3806: a data fact of the archive); `lx.check()` 301 / 313 — three boom units' lenses
    under the trimmed stage floor (234, 239, 240) and nine deck / on-set Colorblaze strips landing on the piece they sit on.
  - A landing mid-Act-Two of The Understudy can still stall 0.4–0.6 s (three programs for the pools' linear-target pass, not
    traced); the 2-04 / 2-13 / 2-15 transition stalls were gone in the runs, on a shared machine — run it again alone.
  - A skip offset drifts back a little if checks run mid-show (the show is the clock while it plays; the checks pause it).
  - Frame cost (headless, this machine, #92): Broadway 6.0 ms / 1,032 draws; the Van Wezel from the stalls 7.4 ms / 670; the
    store 9.1 ms / 1,167; a load-out at 30× 11.1 ms (p90 20.6) / 1,480. A full Carol Morsani house ~2–3 ms over the Van Wezel's.
- **Open, his to see — by house:**
  - **Beetlejuice (Carol Morsani):** the whole evening by eye and ear (song bounds are a reading of the recording); the
    Netherworld 1.6 m deep (not 4.34: the fly space) and the act-two exterior 5.4 m upstage; the parked attic seen past the portal
    from the front-right rows; the stage-left wing has two waiting places (the prompt desk and the pass door), the rest of a crowd
    waits out of sight; the legs show the wing while a wagon passes; walking behind the cutaway house is seen; the hills vanish in
    their wing during the first change; off stage the company just vanishes (their day is a later job); the house dimming is
    Beetlejuice's own.
  - **Carol Morsani's audience and back of house:** nobody has watched the audience move; not used: the house-left side spiral
    stair and the middle stair's last turn to the gallery; re-run `tools/carol-morsani-audience.py <port>` whenever the hall's
    model, cuts or doors change. The back of house: the rooms plain; no pit; the galleries by ladder only; the roll-up doors do
    not move; the stage's light baked; the electrics' units clear the houses' roofline by 0.09 m; nobody walks it but the check
    and Beetlejuice's company.
  - **The audience on demand:** a full Carol Morsani house takes about 10 min to walk in (two outer doorways per orchestra seat,
    a doorway each 0.4 s), the Van Wezel's about 18 min; an on-demand audience does not follow a show through (no interval).
  - **The Understudy (the Van Wezel):** the night reset runs under the going-home wash, not the work light (it starts before the
    board closes the show); the load-out and the cyc judged in stills; the cyc is baked colour (the stage's lights do not change
    it); repertory — nothing schedules which production plays which night and bay 2 has no second production
    (`docs/van-wezel-repertory.md`).
  - **The Heist (Theatre 2):** the four new songs by ear (one voice per song, so Opal's and Fitch's verses in Marge's song are in
    Marge's voice), the bear's new place, the new staging; the desk crew has no deck hand.
  - **The street:** the fill's look, its names (Stage Door Diner, The Green Room, Interval Café, The Prompt Book, Hotel Marquee),
    the mural; the Van Wezel's foyer glass east of its doors is now behind the shops. At the half nobody is seen opening the doors
    or taking tickets, and the people in line only sway and look round (the instanced crowd has no clips).
- **Open, his to decide:** the programme page for the schedule site is built on branch `programme` in
  `C:\Users\jackf\Documents\test555` and NOT pushed (needs his yes); no real performances on the schedule (his instruction);
  twenty new feature ideas in his to-do queue artifact to tick; the Unity rebuild (`C:\Users\jackf\Documents\midtown-theater-unity`)
  paused at his word.
- **Open, known faults:** the tango's feet slide; faces are simple; Hamilton's turntable does not
  turn; the box office is unstaffed; house 1's sound has no muffled leak through its doors (not through the place graph); the
  wardrobe at Midtown is too full for its crew (they wait in the crossover by its door).
- **Not tried:** YouTube actually playing (headless refuses the embed; unreachable, the page was checked to stay quiet);
  Firefox and Safari; schedule mode with the sides; a really hidden tab (the clocks run on drawn frames); GitHub Pages itself.
- **Carried from before #60, not re-verified this round:** the Van Wezel booth in Act Two at 84–85 % of the stalls' rate; the
  wall cull only in the booth; materials made after load can still compile in a frame; the schedule editor's save to GitHub
  untested; the Skip to "House lights on" lands ~20 s before they come up; an intermittent "Couldn't load texture
  CashRegister_01"; `ghost.check()` fails headless.

## Open, in the order it will bite

0000. **Left from the 2026-12-20 helpers:** ACE-Step's and Kokoro's licence terms for generated output are not confirmed
   (`assets/README.md` says so); test555's `app.js` / `SCHEMA.md` validation edits were not committed there (not re-checked).

000. **His first real QLC+ run (PR #10 MERGED 2026-10-16, `main` `8aded0b`; it also landed #9; post-merge done — `jt-models`,
   `t2-artnet`, `record-8` deleted both sides, the worktree removed):** run `python tools/artnet-relay.py`, in QLC+
   tick Art-Net output on 127.0.0.1 for universes 1 and 2, open localhost:8080/midtown.html, press "T2 rig" — the panel
   should read "Desk: QLC+ live". Unverified with real QLC+ (not installed here). If it reads "relay up, no Art-Net",
   QLC+ holds port 6454: bind the relay to the NIC address. His models: 45 fitted (10 local-only, CGTrader); left: a real
   press model, crates/tea chests, the signs, candelabra/candlesticks/tankards/lumber (not downloaded). HANDOFF's block.
00. **His eye on Johnny Tremain (PR #8, merged)** — the "Johnny Tremain" button (Next/Prev or PageDown/PageUp,
   Auto), "Lifts", "Understage", "T2 rig"; Pages serves it. **His models are FITTED** (item 000; the sources stay in `Downloads\jt-models\`, refit
   any piece with `tools/jt-fit/`); still to get: Brass Candleholders (Poly Haven API, he has not said yes), Old
   lumber stack (Fab), Pewter Tankard (RenderHub). Colonial House is EDITORIAL-only (ask the author before a show).
   21 CGTrader `.tmp` copies sit in his Downloads — delete only on his word. Decisions it raises: the loft and wharf
   turned up/downstage at the sides; a second border (the 8 m masts show their lowest 3 m at out-trim; the 3rd/4th
   electrics could come down to ~8.5); the masking legs and the SL wing lost to the understage stair; backstage-stored
   pieces hidden, wagons jump bay↔lift out of sight (not driven round the loop); Dove's hatch (13.3) could use the trap
   room; the booth window faces the back shaft; E works through the booth wall; the lift tops' seams; the basement on a
   camera layer (−43 draw calls at boot); the movers' pan/tilt and gobo slots are placeholders; specials at 0 inside
   their looks need their own cues (6 pour, 20 volley/eyes, 19 Otis, 8 shop-door slices); wing booms not solid to the
   walker (SL boom 1 stands in the worklight walkway); a look costs ~15 ms on Intel UHD (`JTL.N` 32 → 16 saves ~5 ms);
   the furnace glow is drawn twice (the set's flame + the rig's practical). His script stays OUT of the repository.

0a. **His eye on the notes round** (PR #6, merged): watch both acts again with the checklist open — every row he marked has a
   "— Claude (10-16)" reply under his note; he flips the status. Decisions it raises: **2-07's switch** to Hamilton's
   lights is at 77.27 (the first downbeat after Washington's call), alternatives 79.19 / 81.11 / the old 82.1;
   **Eacker's box** (2-16: every unit stops on the SL gallery rail — move his mark, or rule him onto the deck where
   Viper 13 lands); **Binkley's real cues** with a named person in no narrow light (1-01 36, 1-15 459/468, 1-23 638,
   2-05 864.01/882, 2-22 1256/1259) — add a pin on the person, or leave his washes; **standing on a piece**: an explicit
   `y` at a prop's top now stands the body on it (Lafayette, 1-18) — the other seven "inside the piece" cases are
   candidates: Seabury's box 1-06 (y 0.5), Yorktown's box 1-20 (0.5), the Room's table 2-05 (0.8), Hamilton's desk 2-14
   (0.8), the burn bench 2-15 (0.5), Philip's table 2-17/2-18 (0.8), the duel box 2-22 (0.5); 1-11's ball couples are
   re-paired by nearest place; 1-20's rally arc was kept where it was so the drill and battle after it stand.
0. **His eye on the worklights** (PR #5, 2026-10-15): the `Worklight` header buttons, or walk to the grey switch box
   on either stage's stage-left wall just upstage of the proscenium and press E. Decisions it raises: both OFF on load
   (or Theatre 2 on by default?); the lamp high on the stage-left fly wall, mostly out of sight from the stalls and the
   walk (a stand on Theatre 2's deck, or a pipe once the rig has a gap, are the alternatives); the look (warm 0xffe4bc,
   gain 8, lift 0.08 — brighter? cooler? it rides the House light slider now); +18 draw calls at Back of house (the
   fixture could merge to ~5 meshes a stage); the Lights panel's old "Work light" slider (the engine's LOOK, which the
   show fades) now sits beside the new "Worklight" fixtures — rename one? And the walker's 0.25 m body passes through the switch box (its centre stands
   0.25 m off the wall; unseen in first person) — move the box 0.3 m up the wall, or leave it.
1. **His eye on the backstage** (`Backstage` button; walk from either wing upstage past the set into the corridor;
   E on the doors). Decisions it raises: the house-1-facing faces of the block are black (seen from the fly gallery
   over the roof); EXIT signs over all three ways onto the stages; Theatre 2's closed doors are visible from its
   stalls upstage centre; only 2 real lights (3 cost 2–6 ms); the make-up counters have closed fronts (an open one
   does not stop the walker — TRAPS); the jog's return wall stands at x 10.40 (box 21's end), not the spec's 10.20 —
   trim the slab to 10.2 or change `stageZ.jog`; `stageDoors.h2.head` was read as a height over the floor (the doors
   are 4.2 m tall — a real stage door is 2.4–3 m; his call); the brick cut starts at z 8.85 (8.80 would hole the deck).
   **Pages is LIVE** (public repository, `main`, root, 2026-10-15): the page is the URL above. `gms-theater`'s landed
   branches are deleted both sides; its Midtown files are gone (PR #236).
2. **Jack's eye on Theatre 2, its booth and desk, the doors and the long lobby** (PR #235). Decisions it raises, none
   made: Theatre 2's own show, or stays empty (its desk screens are dark until there is one); the doors' swing is
   RULED (GG: into the house); a closed curtain stopping the walker is RULED (GH: it does, like a closed door); whether
   E should also work in orbit mode (walking only now); the curtain's colour (0x7a1020, glow 0.3); whether E should
   refuse to open a pair onto a walker standing in a leaf's path (the leaf passes through them now; they walk out); the
   curtains' 48 track rings are always drawn (~3.8k triangles, frustum culling off on the instanced mesh); the 0.68 m
   void between the two
   houses' outer walls (sealed by the lobby's wall, invisible from inside); the signs ("STALLS" over house 1's doors,
   "THEATRE 2" over the new pair, "PROJECTION" on both projection rooms); Build mode's "add piece" / delete box still
   land on house 1 only (`houseScene()` — one line to include Theatre 2); house 1's desk measure costs ~1.3 s of the
   load and the faster copy Theatre 2 uses would save ~0.9 s but moves its geometry by ~1e-8 m (TRAPS); Theatre 2's
   followspot props stay full size when house 1's set is "fitted" (house 1's spots shrink with the set).
3a. **His act-1 dancing notes (from PR #234)** were applied in the notes round (PR #6, 10-16), and the film round
   (#17) went over every song again; what is open about the blocking is #17's questions at the top of this file.
3. **His re-check through the cue checklist.** The brief is the artifact https://claude.ai/artifact/FpiGBBW8LicWbaRb1nTUjg
   ("Hamilton Cue Checklist": collection `songs`, doc id = track id, fields `status` / `notes` / `updatedAt`). **Read
   it with `ArtifactData` `list` (or `query` on `status != good`) at the start of every cue round.** Nine songs carry
   notes answered once and not yet re-checked — act 1: My Shot, Farmer Refuted, Ten Duel Commandments, Guns and Ships,
   Non-Stop; act 2: Cabinet Battle #1, Cabinet Battle #2, Washington on Your Side, Who Lives. The method for a note is
   in HANDOFF.md's NEXT SESSION block for #233 (on `cue-blackouts`): render the suspect seconds, edit with a
   state-folding script, `show.check()`.
4. **The rig placements the cue photos exposed** — Jack's to rule on; the options are in FUTURE.md ("Rig placements the
   cue photos expose"): the three 10th-Electric VL3500s burning the upper brick, the back-wall foots under the gallery,
   the Deck strips pointing at the deck edge; and the six REAL cues that still throw into Midtown's house at the
   Rodgers' aims (194, 200, 300.3, 1044, 1110, 1238.01) — a focus clamp in the player, or leave them.
5. **Still not drawn / not run in the show:** Binkley's `edge` and `frost`; the 238 effect entries; the turntable
   moves (in no file); 16 channels with no rig unit; the Cabinet Battle sides still unsourced beyond his word.
6. **The player's body.** Jack, on the walk (2026-10-11), paused on his "wait a second": *"the person is too tall,
   and also give them a body."* Eye is 1.6 m (Palace 1.68; Roblox ~1.4); a visible body, maybe third person. Not
   started; start fresh off the branch tip.
7. **The Hamilton game spec is not written** (FUTURE.md PART 2 "THE HAMILTON GAME"): `midtown.html` is a preview
   page, not the second build target. Rulings letter from FF.

## Facts you need to work on the Midtown page (not history)

- **Johnny Tremain (Theatre 2).** Three sections before BUILD MODE, in order: `THEATRE 2: THE UNDERGROUND AND THE LIFTS`
  (`MIDTOWN.under`: `.lifts.front/.back` `{platform, footprint, top 0.80, bottom −4.40, state, go(to) → Promise}`, `.bays`,
  `.check()`), `… — THE SET` (`MIDTOWN.jt`: `scene(n, seg)`, `next/prev`, `check()`, `materials`; data `assets/johnny-
  tremain/set.json`, checker `tools/jt-set-check.py`), `… — THE LIGHTS` (`MIDTOWN.jtLights`: `look(n, seg)` seg 1-based,
  `check()`; data `rig.json` from `tools/jt-rig.py`; QLC+ from `tools/jt-qlc.py` — regenerate the .qxw after any rig
  change). The contract between them is `docs/johnny-tremain/CONTRACT.md`. Keep-outs: the SL wing stair hole (world x
  10.6–13.75, z 4.0–8.6) and the worklight walkway (stage x −9.4…−4.3, z 0.65…1.45). The collider regex ends
  `…|understage|jt set)$/`.

- **Theatre 2's works and the doors (PR #235, 2026-10-15).** `buildSpotBooth(root, {dx, mesh, props})` and
  `buildDeskPosition(root, {dx, scan, live})` build both houses' booths and desks; Theatre 2's cuts are `HOUSE2_CUTS`
  (`only: 'house2'`, applied by `reapplyAll` with the rest — a cut applied anywhere else vanishes on the first bake or
  undo); `MIDTOWN.house2Works` = { booth, desk, spots, cuts, cut() }. Both houses' groups share the names `followspot
  booth` / `lighting desk` (`userData.house` tells them apart) — never look a booth up by name. The doors: `DOORS`,
  `buildDoors`, `doorsTick(dt)` in the frame loop (doors and curtains both), `doorsHit` inside `builtHit` (ray-tested
  directly, NOT in the walk's grid); E while walking → `doorsUse()` (edge-triggered in the keydown listener), the target
  from `doorAim` (within `DOORS.reach` 2 m and `DOORS.aim` 50° of the look, same floor), the hint from `doorAimTick`;
  the curtains: `CURTAINS`, `buildCurtains` (measured off each passage's house end in `buildLobby`, `meas.curtains`),
  `curtainMat` / `curtainPleats` (a stripe map shades the pleats — a real vertical fold reads flat under the hemisphere).
  `MIDTOWN.doors.state()` prints every pair's and curtain's state, the walker's distance and what E would reach;
  `MIDTOWN.doors.toggle(name, open?)` drives one from the console. **The Browser pane runs the page at
  ~1.5 fps when the Claude window is not in front** (dt capped at 0.1 s, so game time crawls 6×): a 0.7 s door takes
  ~5 s of wall time there; measure with `requestAnimationFrame` before trusting any timing in the pane.
- **Two houses now (PR #235).** House 1 is `houseRoot` (`MIDTOWN.house`), the cut one with the set, rig, booth, desk
  and bakes; everything that treats scan meshes by the `Object_` name or traverses `houseRoot` (booth, lobby measure,
  `cutBeams`, `wallSplit`/`wallCheck`, `applyCut`, the rigging, the lighting check) is house 1's and must stay so.
  Theatre 2 is `house2Root` (`MIDTOWN.house2`), meshes named `h2: <name>`, its own geometry (a clone of the loaded GLB
  taken before anything touches house 1 — two clones of one GLB share buffers otherwise, TRAPS). Its materials are in
  `houseMats`, so the House light slider and the show's house fades dim both. The lobby is one room behind both
  (`LOBBY`, `buildLobby(house1, house2)`, four `doors` each with `house` and `side`).
- **Local serving:** `.claude/launch.json` (gitignored) entry `midtown`, Python `http.server` on 8080 over the repo
  root; `preview_start` it. **It dies when the Browser pane is closed** — restart before navigating. Pointer lock
  fails inside the pane; a normal Chrome window at the same URL is the better window for him. His Chrome must be
  on the RTX 5060 (set to High performance in Windows), unverified.
- **His soundtrack is local only** (`assets/audio/hamilton-soundtrack.mp3`, never committed; the one-file album). **On
  Pages the Show panel's "Use your soundtrack file…" picks the same file off his disk and remembers it** (a File System
  Access handle in IndexedDB; `MIDTOWN.show.useLocalFile(file)` / `pickLocalFile()` from the console) — no YouTube, no
  ads; the fallback to YouTube remains for a visitor with no file. The
  seek table and the loudness envelope (#233) are specific to HIS copy — a different file needs `mp3toc.py` (the
  table) and a new envelope (20 ms RMS, `255·(log10(rms)+4)/4`). Python's `http.server` has no Range requests, so the
  file loads into a Blob. **Pages falls back to the official YouTube uploads**, which seek exactly.
- **Checks after any cue edit:** `MIDTOWN.show.check()` (seek = play-through, references resolve, timeline
  monotonic); `MIDTOWN.lx.check()` 301/313 **with the show STOPPED**; console clean. Render what you changed and
  look at it (`MIDTOWN.frame()` draws one frame synchronously for a hidden pane; TRAPS "From the cue-review round").
- **Preshow and the interval:** opening the Show panel puts the show at its top paused, preset up, house up; at the
  end of 1-23 it holds (blackout, preset, house up) until Play. Works on all three clocks.
- **Bakes:** he exports `Downloads\midtown-build*.json`; append `pieces` to `BAKED` and `cuts` to `BAKED_CUTS`
  (replace only if he pressed "Edit the baked pieces" first); suffix names "(bake N)"; **tell him Clear all** after.
  **Check every baked piece's extent against Theatre 2** (x 10.2…30.0): box 21 reached into it once.
- **No test suite covers `midtown.html`**: the checks are the page's own (`MIDTOWN.show.check()`, `lx.check()`,
  `actors.check()`, `walls.check()`, `doors.state()`), the console, and renders. Node is not installed on this machine.
- **`gh` is not installed**, so the app cannot bind a PR to a session; PRs open through the API (CLAUDE.md) and
  Jack merges them on GitHub (or says the word and the lead merges through the API).
- **Never commit:** his photographs, his soundtrack, the Broadway plot PDFs, lyrics. ETC's set and rig are
  non-commercial (`assets/README.md`).

## Standing facts

Coordinates are the GLB's: Y up, metres, the deck at y 0.80, the proscenium plane at z 2.30, UPSTAGE IS +Z (the
opposite of the Palace's convention; the set model is turned 180°). House 1 at the origin, Theatre 2 at x +20
(`HOUSE2.dx`). three.js 0.160 by importmap from a CDN. ETC's set and rig are non-commercial (`assets/README.md`). The
mannequin is Jack's own scan (RULING FF). Every timestamp in the show file is seconds into the album track.

## Shelved

**Nothing.**
