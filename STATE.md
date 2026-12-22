# STATE — 2026-12-22 (OPEN ITEMS ONLY — `midtown_theater_gms`; PRs #1–#77 merged, `ham-j12` its PR: three productions live — Hamilton in house 1, The Heist at Pemberton's in Theatre 2, The Understudy at the Van Wezel — one per side of the street, THE SIDES the plain URL)

**Do not trust this file for what is next without fetching first.** `git fetch`, compare `origin/main`, then read
this. **This file holds only what is open.** Everything finished is in HANDOFF.md (the "DONE" blocks, newest first)
and everything wanted-but-not-built is in FUTURE.md. Do not append finished rounds here; write them to HANDOFF.md.

## Where things stand

- **The plain URL is THE SIDES (2026-12-22, `ham-j12`; HANDOFF's DONE block of 2026-12-22 covers #60–#77 and it).** It opens at
  Midtown, house 1's back of house: Hamilton in house 1 (`hamilton-h1`), The Heist at Pemberton's in Theatre 2; walking to the
  Van Wezel, or a ↗ view, reloads into The Understudy behind a "Walking over…" card, and back. Every show is on one real clock
  (`?clock=` injects one). `?sides=0` is the old fixed Understudy page (a way back, for a while); `?production=` the fixed test
  pages. Checks: `MIDTOWN.checkAll()` on each side. **Rulings at GV (GW next).**
- **The audience button (branch `audience-button`, on `morsani-audience`, not merged).** Jack, 2026-12-24: "a button to have an
  audience come and you can choose how many people" — every theatre. The header's **Audience** opens a panel for the theatre the
  camera is in (a list of this side's others): how many (slider and number, 0 to its sellable seats — house 1 325, Theatre 2 330,
  Carol Morsani 2,551, the Van Wezel 1,600 — ¼, ½, Full; kept per theatre for the session), **Audience: come in**, **Seat them
  now**, **Audience: go home**; below it the timetable buttons that were header buttons (house 1's / Theatre 2's Audience or practice
  and Clear house, Carol Morsani's preview, the Van Wezel's Line up and speed — hidden from the header, their APIs as they were).
  The Midtown houses and Carol Morsani: the house's own planner on an on-demand "performance" (THE AUDIENCE ON DEMAND); a changed
  number lets more in or sends the surplus home; a scheduled performance's window sends them home first, its own audience after. The
  Van Wezel: its simulation with a limit; the Understudy's own line-up takes them over as early arrivals. Requests kept in the
  session. Checks: rows in each audience check (10, half, full).
- **Carol Morsani's audience (branch `morsani-audience`, not merged; banner THE FOURTH HOUSE: THE AUDIENCE).** Beetlejuice's public
  on THE HOUSES' TIMETABLE (house `cm`: 7:30 pm, 2:00 pm Saturday and Sunday, 2:29:02 from `assets/beetlejuice-show.json` via
  `tools/houses-timing.py`'s `CM_TIMING` block). DARK: `OPENINGS.cm = null` (Jack: "dotn start shows for it yet") — nothing loaded or
  run; the header's "Carol Morsani: audience" (= "Preview a show night" for `cm`, or `?cmaud=1`) runs tonight's. Van Wezel side only.
  Seats and ways measured off the hall by `tools/carol-morsani-audience.py <port>` (in-page, the walk's rays) into
  `assets/carol-morsani-audience.json` (2 MB, fetched when first wanted): **2,551 of 3,203 seats sold** (2,563 with a way; 20
  held for the gallery desk). Re-run the tool whenever the hall's model, cuts or doors change.
  `carolMorsani.audience.check()` PASSES over 10 performances (today and 9 dates through 2027, two matinees): worst 0 in a wall, 4
  moments of two people within 0.2 m, 0 left at the house lights out (7 pavement lanes, lines through the gates and street doors both
  ways, interval spots off every way, jambs and newels kept 0.11–0.16 m clear). Not used: the house-left side spiral stair and the
  middle stair's last turn to the gallery.
  **The gallery desk** (Jack: "an actual desk for the tech at the front of the 4th level" — the 4th level is the gallery): centred
  on the front row against the parapet, a lighting console with wings and two monitors, the SM's lectern, cue lights and comms, a
  sound mixer and laptop, littlites, cable drops, three chairs on row 2; 13 seats replaced, 7 held for their view (sight test: 46
  seats behind, 0 blocked). Its crew (lighting, SM, sound) walk in by the gallery doorway 52 min before, sit with small cue reaches,
  leave before the house lights out; nobody in a dark house. Pictures in `.claude/progress-shots/today/cm-gallery-desk-*.png`.
  Only one show readout at a time on the Van Wezel side (Beetlejuice's panel hides The Understudy's).
  House 1's and Theatre 2's audience checks also play 10 more dates (`MDA_DATES`); at 2026-12-24 house 1 failed on main too (the
  interval's standers in others' ways, the two house doors' streams meeting at the street doors): fixed by a spots' guard at the
  interval, the going-home stream slotted again at the street doors, and a narrower wander through the street doors.
  gallery. Frame cost of a full house ~2–3 ms over the Van Wezel's (2,574 bodies posed a frame).
  Joined to Beetlejuice (#87): one `HOUSES.cm` and `cmLine()` (theirs, with a 'bows' part and the items from `CM_EVENING`, the
  generated table), the audience on the show's own clock when its panel drives it, as dim as `bjHouseDim` makes the hall; the "CM
  Seats" view's seats held (6, `CMA_SPEC.hold`).
  Nobody has watched it move. FUTURE: hold seats for a mix position (`CMA_SPEC.hold`) when one is cut into the house.
  pages. Checks: `MIDTOWN.checkAll()` on each side. **Rulings at GW (GX next).**
- **OPENING NIGHTS (branch `openings`, not merged yet).** Jack: The Understudy's first show is Mon 21 Dec 2026 (19:30, tonight: moved from the 22nd at his word), Hamilton's
  Fri 1 Jan 2027 (20:00), then every night on the timer; The Heist does not play yet (`OPENINGS.t2 = null`: put a
  'YYYY-MM-DD' on its line in banner THE OPENING NIGHTS to open it). Before its date a house is dark (no performance, nobody of its
  day, no audience, the ghost light); "Preview a show night" in the Skip to box opens it for the tab's session; manual Play still
  runs the show; `?openings=0` (and every fixed `?production=`) turns the dates off. `houses.check()` has the dates' rows; a dark
  house's evening / day / audience checks say "dark: opens …" and run as a show night.
- **THE DOORS AT THE HALF (branch `openings`, second commit).** Jack: doors open 30 min before the curtain and people line up before
  that. `DOORS_OPEN = 30` beside the timetable drives every house's street and house doors (house 1's and Theatre 2's street doors
  were 42 before). House 1's and Theatre 2's early audience (from an hour before) queue on Broadway in two files along the Midtown
  front (house 1's west, bending along the north row; Theatre 2's east, then down the Van Wezel's west wall), file in from the
  half (one every 1.4 s; ~60 in line at T-35, gone by ~T-28). The Van Wezel already lined up outside from T-45 with its street
  doors at T-30 (unchanged but for the constant). Weak: nobody is seen opening the doors or taking tickets; the people in line
  only sway and look round (the instanced crowd has no clips).
- **Carol Morsani Hall's back of house is built (2026-12-22, branch `morsani-backstage`, not merged):** `docs/carol-morsani-backstage.md`.
  The stage house fitted (53 line sets, fly and loading galleries, grid 27.5, masking, four electrics at 13.6, the house curtain
  on line 1, the iron), a rear stage (20 × 14.3 × 13.95, opening 14.0 × 13.15), a stage-left bay and the side stage for
  Beetlejuice's set, a crossover over and one under the stage, the stage door and twenty rooms, a trap room, a back lane; Carol
  Morsani is now THE SIDES' Van Wezel side (bldWhere 'cm'); built only there. Open: Beetlejuice's sign and show curtain must move
  upstage of the proscenium wall (lines 1–2) and its sets 0.6 m upstage (the doc says how); the electrics' units clear the
  houses' roofline by 0.09 m; no pit; the galleries by ladder only; nobody has walked it but the check.
  Morsani is now THE SIDES' Van Wezel side (bldWhere 'cm'); built only there. Open: no pit; the galleries by ladder only; nobody
  has walked it but the check.
- **Beetlejuice's wings and its sound (2026-12-21, branch `beetlejuice-wings`, not merged).** Jack: "the music doesn't play for
  beetlejuice. add wings to the stage." **RULING GW** (Jack, 2026-12-21, "just do it how the old game did it for the sound", as
  gms-theater's RULING BI): Beetlejuice's recording is COMMITTED, `assets/audio/beetlejuice/act1.m4a`, `act2.m4a`, `preshow.mp3`
  (the Palace's files, 181.6 MB, not re-encoded), streamed by range requests on Pages; it covers this recording only (Hamilton's
  soundtrack and the Understudy's closing songs stay local only). Then `assets/audio/local/bj-*`, then, last, "Choose my Beetlejuice
  recording (3 files)" (kept in the browser). THE WINGS: nine pairs of legs flown apart only while a piece passes, two traveller
  borders, three fixed ones, returns and tormentors; the company waits in the wings (seen from backstage) or goes behind the set;
  `carolMorsani.show.check()` rows 9 (sight lines, 64 seats × 20 times) and 10 (nobody removed in view). Open, his to see: the
  doors of the cutaway house and the attic now lead their people behind the set to the wings (seen walking there); the wing slots
  stage left are two (the prompt desk and the pass door): the rest of a crowd waits out of sight; the legs show the wing while a
  wagon passes; the hills vanish in their wing during the first change (struck as soon as parked).
- **Beetlejuice is on Carol Morsani's stage (2026-12-22, branch `beetlejuice-stage`, not merged):** banner THE FOURTH HOUSE:
  BEETLEJUICE, `docs/beetlejuice-production.md` ("WIRED"). The set on the hall's line sets, the rig as a light field, the 24 of the
  company, Jack's local recording gated to the hall; DARK (`OPENINGS.cm = null`), played on demand from the "Beetlejuice" button's
  Show panel; "CM Seats" view; `MIDTOWN.carolMorsani.show.check()` (a checkAll row). Open, his to see: the whole evening by eye and
  ear (nobody has heard it against the staging; song bounds are a reading of the recording); the Netherworld is 1.6 m deep (not
  DD's 4.34: the fly space) and the act-two exterior plays 5.4 m upstage; the parked attic shows past the portal from the
  front-right rows (no leg can stand in its lane); the electrics are seen from the front rows (no borders: flown sets pass their
  lines); off stage the company just vanishes in the wings (their day is a later job); joining the audience branch (`morsani-
  audience`) — the "CM Seats" eye's seat and the one in front must not be sold; the house dimming is Beetlejuice's own.
- **The watch-through fixes (2026-12-21, branch `und-watch-fixes`, not merged; Jack: lag, lights flashing at random, "people sound
  like snare drums", the doors to close at the start, no military time).** Causes found and fixed: Act Two's first song froze
  0.6–1.2 s on its first evening (a hand prop's program compiled in the frame: THE KIT'S REHEARSAL), the first pyro / lasers / goal
  light likewise, a landing's air (THE AIR'S GATE); the strobe was a 12 Hz square wave sampled per frame (random under lag; now
  2.5 Hz, each flash seen at any frame rate); the governor flipped glow/gloss/shadows off and on (THE STEADY GOVERNOR); the
  applause and the foyer's footsteps were snare-like (THE APPLAUSE, ROUND 2 — measured offline, **not heard**); the Van Wezel's
  stalls doors shut/open by the show's phase (THE DOORS BY THE SHOW); clock times shown 12-hour (THE TWELVE-HOUR CLOCK). New
  checks: `perf.check()`, `show.light.flashCheck()`, `vanWezel.doorsAuto.check()`, `clock.check12()` (all in `checkAll`).
  Still open: a landing mid-Act-Two can still stall 0.4–0.6 s (three programs for the pools' linear-target pass, not yet
  traced); the 2-04 / 2-13 / 2-15 transition stalls are gone in the runs, but the machine was shared — run it again alone.
- **THE NIGHT RESET (2026-12-22, branch `und-night-reset`, not merged; Jack: "make it so they do reset the stage as soon as all
  the audience is gone").** The reset left the morning clock: the crew wait in the wings as the night starts and reset the stage
  the moment the last of the audience is out of the auditorium (a 10-minute cap for a straggler; at once in a practice; nothing
  on a dark night), the crew's night after it, the next morning a check only, a matinee's reset between the shows (done ~3:24
  pm, the evening's doors 7:00). Landing anywhere in the night equals playing (the house's emptying foreseen by its own leaving
  run, seeded at its start). `vanWezel.day.nightCheck()` PASS (12 rows); `day.check()` has the order's rows (it FAILS as before
  on the crossings, none added: 19 = 19 at 7:10 pm, 59 = 59 at 9 pm with the same set). Weak: watched only in stills; the reset
  starts before the board closes the show (am 12), so it runs under the going-home wash, not the work light.
- **THE LOAD-OUT AND THE SCENE STORE (#89 merged; the follow-up on branch `und-loadout-2`, not merged; Jack: "make an animation
  for fully taking everything for the understudy ... then make an animation for loading it all back on. i want to eventually be
  able to run shows there in repertory"; "a slider to decide how fast"; "for now make it so just a cyc gets put up at mid
  stage").** `docs/van-wezel-repertory.md` is the whole of it. The follow-up: the cyc (the house's, lineset 29) hung at mid
  stage as the resting look after a load-out and struck first at a load-in (`LO_REST`, data); the pit door opens for the props
  crew; three gangs on the set, the house struck over a clear stage with the deck crew (its ways clean: 1-2 of 77 worked round,
  was 77), the props crew on the floor; idle crew walk off the stage; nobody stands in another; the annex's bays dressed (bay 3
  the house's stock, bay 2 kept free). Real speed about 2h15-2h25 out (either act), 2h28 in (they vary a few minutes with the
  page's state when planned). `vanWezel.loadout.check()` PASS (28 rows, with the idle and the standing-in-another person-seconds
  and the cyc's three); console clean through a full load-out and load-in at 200x. Frame cost (headless, this machine):
  Broadway 6.0 ms / 1,032 draws; the hall from the stalls 7.4 ms / 670; the store 9.1 ms / 1,167; a load-out running at 30x
  11.1 ms (p90 20.6) / 1,480; the store builds after the loading card (~0.1 s), so the card is not longer. Weak: judged in
  stills; the cyc is baked colour (no light reaches it), so it does not change with the stage's lights.
- **Nobody has heard or watched any of it.** Every round since #59 was judged from stills, sampling and checks: no audio by ear
  (the three shows' music and speech, the sound of the place, the crowds, house 1's soundtrack, YouTube), no motion in real time.
- **Open, measured:**
  - The crossing to the Van Wezel: median 14.7 s by the page's clock (12–21 s; ~17 s on the wall), back 8.5 s — against the
    10–15 s Jack accepted. A loader-shortening job (pre-sized textures) is running on branch `load2`: do not duplicate it.
  - THE START-UP (`tools/perf-load.py`, fresh profile, `?clock=18:30`, three runs each, a machine shared with another helper):
    the plain URL (Midtown) loader gone at 14.1 / 13.6 / 18.3 s, the first minute with no frame over 50 ms (worst 19–22 ms),
    145 requests, 46 MB; The Understudy's page (`?production=understudy`, what a crossing loads) 21.4 / 21.4 / 17.9 s, the first
    minute clean in one run, 7 and 4 frames over 100 ms in the others (worst 377 and 168 ms), 354–364 requests, 141 MB.
  - `vanWezel.day.check()` FAILS on the Van Wezel side: now that it is camera-independent it finds The Understudy's day people
    walking through 15–44 short runs (the count depends on the moment: it tests the whole day's walks against the set as it
    stands now). Where: the stage manager's way to the production office (a basement counter) and from the stage-door sign-in
    desk, the stage-left wing's spread past the masking legs, a pass behind the prompt desk through a static piece, a parked
    wagon, a basement pillar, the stage-right backstage steel. Fixed in J12: the chorus rooms and the dock wing (41 → 15 at 19:10).
  - `theatre2.audience.check()` fails for Saturday 26 December's performances: three moments of two walkers within 0.2 m in the
    exit crush (2 allowed). People do not avoid each other.
  - Hamilton's two standing results: `show.check()` pass false — 16 cue channels with no unit in the archived rig (105, 289,
    299, 640, 641, 764–766, 803–806, 3803–3806: a data fact of the archive); `lx.check()` 301 / 313 — three boom units' lenses
    under the trimmed stage floor (234, 239, 240) and nine deck / on-set Colorblaze strips landing on the piece they sit on.
  - A skip offset drifts back a little if checks run mid-show (the show is the clock while it plays; the checks pause it).
- **The Heist, the longer evening (branch `heist-long`, not merged yet; 2026-12-21, Jack: "lengthen it. whatever you think is best"):**
  44 min 4 s (29 items, 11 songs; was 28 min 15 s). New: Scene 2 at eleven and *What We're Owed*; Quarter past twelve, *Quiet as a
  Mouse*, Mr. Pemberton's office; five o'clock, *Paper and String*, Before seven; *What We're Owed (reprise)* in Christmas morning.
  The bear moved to the apron's down-right corner (scaled 0.78), the wrap counter onto the apron, the tree, horse and easel aside: the
  elevator's doors seen from the centre seats. Three new looks (`owed`, `mouse`, `wrap`), the safe's `lamp` brighter, looks can
  cross-fade (`xfade`), four new effects, two props. His to check: the new songs by ear (no one has listened; one ACE-Step voice per
  song, so Opal's and Fitch's verses in Marge's song are in Marge's voice), the bear's new place, the new staging.
- **THE STREET'S FILL (branch `street-fill`, not merged yet; 2026-12-21, Jack: "make the strip flow better. on the side with all
  the theaters there are just big gaps"; round two the same day):** the theatre side is continuous from the Van Wezel's east doors to
  the wedge block before Carol Morsani (pocket plaza, ticket shop, bookshop, box office forecourt, diner, bar, stage door alley,
  cafe, hotel); the west forecourt has a fountain, lamps and a poster drum; the Van Wezel's plain glass west of its doors a planted
  edge, lit bill vitrines and a name band; Carol Morsani's flank over the wedge a mural; both pavements furnished end to end (25 trees,
  were 9). Kept clear: 6 m either side of every street door, 8 m round the marquees over the pavement, the queues as `mdaQueue` and
  `VWA.queue` stand them, the 3.4 m strip. One mesh + one pools mesh (2 draws, ~52k triangles), `assets/street/fill-atlas.jpg`;
  "Broadway east" view; `MIDTOWN.street.check()` (THE STREET's and the fill's, blank walls included) is a `checkAll` row and passes
  on both sides (the north row's last lot no longer reaches into house 1's back lane). His to judge: the look, the names (Stage Door
  Diner, The Green Room, Interval Café, The Prompt Book, Hotel Marquee), the mural; the Van Wezel's foyer glass east of its doors is
  now behind the shops.
- **Theatre 2's desk crew (branch `heist-long`, its own commit):** the stage manager (lights) and the sound operator in the two
  chairs of Theatre 2's stalls desk (x 19.48 / 20.48, z −8.47), on duty exactly when Theatre 2's audience is (`MDA.houses.t2` avail
  and perfAt), on the house-1 desk operators' code (opsBody / opsDeskPose); a GO reach on each light change, a laptop tap at each
  recording's start. `MIDTOWN.theatre2.crew.check()`. No deck hand yet. Mind the `openings` branch's dark-house rule when merging.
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

0000. **In progress by helpers (2026-12-20; not committed, the lead finalises):** from the code review's open list —
   - CLAUDE.md brought up to date (The Understudy shipped on the Van Wezel, `PRODUCTION_KEY` / `?production=hamilton|none`,
     three.js 0.160 by importmap, the four houses, the Understudy docs in the read order, Hamilton's under
     `docs/archive/hamilton/`, the Understudy checks); its Hard rules, PR recipe and "Update the record" unchanged.
   - `assets/README.md`: who made the 41 recordings and with what (the owner with Claude; GeneralUser GS, ACE-Step 1.5,
     Kokoro TTS; no Trans-Siberian Orchestra recording or arrangement); the CC0 list matched to `understudy/CREDITS.md`.
     **Not confirmed:** ACE-Step's and Kokoro's licence terms for generated output.
   - The schedule's validation: test555's `app.js` / `SCHEMA.md` now refuse a bad `note` / `example` and say so (impossible
     dates were already refused there); the game's `undSchedParse` still takes `2027-02-30` (rolled to 2 March): its patch
     is with the helper who owns `midtown.html`. test555's edits are not committed.
   - `midtown.html` and `assets/understudy/scenery.js`: other helpers' fixes this round (the lead lists them).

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
(`HOUSE2.dx`). three.js r128 from a CDN. ETC's set and rig are non-commercial (`assets/README.md`). The
mannequin is Jack's own scan (RULING FF). Every timestamp in the show file is seconds into the album track.

## Shelved

**Nothing.**
