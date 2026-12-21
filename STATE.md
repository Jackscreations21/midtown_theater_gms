# STATE — 2026-12-20 (OPEN ITEMS ONLY — `midtown_theater_gms`; PRs #1–#59 merged: The Understudy is the shipped production on `main`, Hamilton archived; next is THREE SHOWS AT ONCE, HANDOFF's NEXT SESSION block)

**Do not trust this file for what is next without fetching first.** `git fetch`, compare `origin/main`, then read
this. **This file holds only what is open.** Everything finished is in HANDOFF.md (the "DONE" blocks, newest first)
and everything wanted-but-not-built is in FUTURE.md. Do not append finished rounds here; write them to HANDOFF.md.

## Where things stand

- **NEWEST: 2026-12-21, branch `und-today` (PR open, not merged): the real clock, the top of the show, the encore.** The day's
  clock is real local time plus a skip offset that clears at real midnight (THE REAL CLOCK; `?clock=HH:MM`). The curtain rises
  from 26.7 s over 16 s; seven pieces are loaded in by the deck crew through the Overture (`api.setLoadIn`). With the owner's two
  local-only recordings: bows, then the company's encore to "Wizards in Winter" (THE ENCORE), off as the house lights come up,
  "Christmas Eve/Sarajevo 12/24" as the audience leaves. **Open:** `vanWezel.check()` fails while the stage is as the bows left
  it (now midnight to the reset); `lx.check()` 65/73 at 19:00 game time; the house is empty when the page opens at 19:20;
  Glenda's silhouette at ~21 s is behind the curtain now; audio and real-time motion unjudged.
- **Also 2026-12-21: "The Heist at Pemberton's" is the new show for Theatre 2** (Tech Week dropped as too like The Understudy).
  Script: a Claude Doc (id 14f4fd03-5d62-4381-b81a-f7b8ef48635c). Songs in `Music\Claude Songs\pembertons\` (outside the
  repository). Set being built on branch `heist` (`assets/pembertons/scenery.js`, `pembertons-preview.html`); not wired into
  `midtown.html` yet: a second production playing in Theatre 2 (its own clock, sound and cast) is not built.
- **NEWEST: the owner's notes (2026-12-20; branch `owner-notes`, with the early-booth fix merged in; TRAPS' newest rounds;
  pictures `.claude/progress-shots/owner-notes/`).** Name tags and answer bubbles off by default (`midtown-tags2`; the Tags
  button still turns them on). After the house closes (12 min after the bows) only the work light and house lights are on
  (`undNightShut`); the ghost light comes on when the last person has gone, and the hall goes dark round it. The curtain stays
  up after the show, through the night and the day's work, and comes in 32 min before curtain, just before the house opens
  (`undCurtainDay`). The day's new order: techs arrive, the head electrician walks up and brings the house lights up
  (`UND_LIGHTS`, full, not the old 0.42), the techs reset the stage (17 min, the changeover in reverse, no cast:
  `undShowHome` sends a stopped show's clock home), then the checks. **Open:** judged from stills and sampling, not real-time
  motion; schedule mode's new-day path untested; `?production=hamilton` not re-run for the day changes; the Skip to "House
  lights on" lands about 20 s before they come up (he is still walking); an intermittent "Couldn't load texture
  CashRegister_01" at load, seen twice, unexplained.
- **NEWEST: the early booth (2026-12-20; branch `booth-early-click`; TRAPS "From the early booth").** Jack, on the live page:
  the booth still crashed. Pressing VW Booth in the first minute compiled ~150 programs in a frame; the button now waits for
  the warm-up (`GO_HEAVY`, `perfWarmReady`). **Open:** not confirmed as what Jack saw (his browser was not observed); the
  first ~20 s after load freeze by themselves; walking in early is not held.
- **NEWEST: PR #59 merged (2026-12-20; HANDOFF's DONE block "the looks, the lag pass and the owner's controls").** In at the
  end: the Skip to box, audience or practice, no automatic start (holds at places when Jack is in the page), and the booth lag
  fix (TRAPS "From the booth pass"). **Open from that round:** the booth in Act Two is 84–85% of the stalls' rate (the monitors'
  depth pass, the booth's wide view); the wall cull runs only in the booth; materials made after load can still compile in a
  frame (only faces, hands, the day's people and costumes are pre-patched); a really hidden tab untested (simulated);
  `walls.check()` after a practice run not read; the front-of-house manager in a practice unverified; the schedule editor's
  save to GitHub untested; `?production=hamilton` not re-run since 9970cd4; audio and real-time motion unjudged. The bullets
  below marked "uncommitted" or "NOT pushed" are all in #59 now. **Not started, by Jack's word:** the three shows at once
  (HANDOFF's NEXT SESSION); Unity paused.
- **NEWEST: Johnny Tremain archived; Theatre 2's stage bare (2026-12-20; branch `archive-johnny-tremain`, off e61f781, not
  pushed; to be rebased onto main after #59).** Jack: "get rid of all the johnny tremain stuff from the stage" — for a show of
  his own. THE THEATRE 2 SWITCH (`THEATRE2_KEY`, `?theatre2=`), default `null`: no set, rig, buttons, panels or fetches; the
  marquee reads THEATRE 2; `MIDTOWN.theatre2.check()` PASS "no production in Theatre 2". Files in
  `assets/archive/johnny-tremain/` and `docs/archive/johnny-tremain/` (`ARCHIVE.md`: the steps back, a new show's seam).
  `?theatre2=johnny-tremain` checks and pictures the same as before (5 views, pixel-identical bar 17 px). **Open:** Jack's ten
  local CGTrader GLBs must be moved by hand from `assets/johnny-tremain/models/` to the archive's `models/` in his folder;
  the `tools/jt-*` generators still name the old paths; Theatre 2's next show is Jack's to name.
- **NEWEST: The Understudy, polish round 2 (2026-12-20; same branch, uncommitted; TRAPS "polish round 2"; pictures
  `.claude/progress-shots/polish2/`; `.claude/handoffs/looks-people.md`).** Hair and loose clothes swing (THE SWING: four sway
  bones in each dressed body's skeleton, a damped spring on her pure travel — no new draws, seek-safe, `MIDTOWN.actors.swing`);
  Dot's Act Two coat is fur and ankle-length (THE FUR, in the costumes' own shader; `fur` / `hemAt` in the costume file); the
  tango's promenade pivot at 32.0–32.9 s steps round (foot blips 15 m/s → 1.4); a body's shadow laid on the deck from her key
  (special or FOH) in the out pass; `lx.check()` 34 / 73 FOUND and fixed (the stage's set was missing from the collision grid when
  the page loaded outside the hall; the show curtain kept out of the grid). Checks: show, lx 73/73 (also after scenery.check and
  after the camera in the stalls), actors (seek-eq), walls, evenCheck, vanWezel, production, day, scenery, audience 14/14,
  costumes — all PASS, console clean. Act Two ~53 fps at the lag pass's view (swing + fur cost ~3 fps). **Open:** the coat tails
  read as a pale flat panel side-on; the fur barely reads from the stalls; other tango blips at link starts (30.1–30.4, 42.3,
  82.4, 98.3 s: up to 30 m/s, there before this round); load time (item 6) not started; `?production=hamilton` not re-run;
  motion judged from strips only.
- **The Understudy, the clean-up round and the lag pass (2026-12-20; same branch, uncommitted; TRAPS "the lag pass";
  pictures `.claude/progress-shots/polish/`).** Measured on the RTX 5060 (headless D3D11, 1920 × 1080, vsync off): the show was
  CPU-bound on draw calls (3,500 a frame). Now ~2,100: the day's people one skinned mesh each (were 16–19 draws), the stage door's
  boxes merged, no second matrix walk, a cast budget for the rock layer's heads, no program churn from shared/two-sided materials,
  shaders warmed in the background (the first Play froze ~5 s, now ~0.9 s). Act Two ~38 → ~52 fps, Act One ~49 → ~58, preshow
  53 → 69. An automatic step-down under 40 fps (`MIDTOWN.perf`, the readout bottom right). Polish: the lobby bar (bottles, mirror,
  pendant pools, glass that reads), faces (features only over the head: no patches; pale skin's eyes), the encore's last hit
  coloured (sat 0.25 → 0.44), the merch slatwall and coat rails moved (audience 14 / 14). **Open:** ~~`lx.check()` reads 34 / 73
  depending on the camera's zone~~ (fixed in polish round 2); the idle clip under the choreography still off (0.67 rad);
  the interval ~49 fps (the set frame's 326 draws and the rig's 216 are next); the first Play still ~0.9 s (the bloom/gloss passes
  and some albedo variants); load time unchanged (~8.5 s to the show loaded); nothing here was seen by Jack yet.
- **NEWEST: The Understudy, the full code review (2026-12-20; same branch, two commits, NOT pushed; HANDOFF's DONE block "the full
  code review"; the table `.claude/code-review.md`; pictures `.claude/progress-shots/review/`).** 19 bugs fixed (the night after a
  restart, the house black after the show, the wrong crew in the changeover, the Blocking editor's Download breaking the file, the
  truss's 4 m jump, the scenery check that always passed, 44 MB of Blobs per reload, …); Act Two re-trimmed with the haze on; the
  kick line waist-high in two rows; the coat; rope / strap / broom modelled. **Open:** the evening stalls in a hidden tab (frames
  drive the interval: a ruling for Jack); who made the recordings (assets/README.md); CLAUDE.md out of date (text proposed in the
  review's report); the tango follow's feet still skate; per-frame allocations; scenery `check()` mid-interval side effects.
- **NEWEST: The Understudy, the movement programmer's pass (2026-12-20; same branch; HANDOFF's DONE block "the movement
  programmer's pass"; pictures `.claude/progress-shots/choreo/`).** The choreographer's second pass plays (look, blends, gaits,
  the tango's links, props in hand, breath); a 30 Hz sweep of every number found and fixed pops, head snaps, arm snaps at
  pick-ups, upstage-facing stands; the haze shader compiles now (half trims); Lars's coat furred, props textured; one draw a
  dressed body (encore ~47 → ~51 fps headless). **Open:** judged from strips and the sweep, not real-time play; the tango
  follow's legs; snapped stops from runs; cases pop in and out with their moves; rope / strap / broom not drawn; costume coats
  not furry; the hottest Act Two followspots still burn bodies white (lighting trims).
- **NEWEST: The Understudy, the lighting designer's pass (2026-12-20; same branch; HANDOFF's DONE block "the lighting designer's
  pass"; pictures `.claude/progress-shots/lighting/`, 00 before, 04–08 after).** THE UNDERSTUDY'S AIR (midtown.html; `atmos` in
  `assets/understudy-lighting.json`): deferred practical / designed / special sources, lit haze, key and rim on bodies, soft
  drifting beams, bloom, mirror-ball dots, strobes / blinders / pyro / confetti, the house dressing and festoons never dark in a
  show, LED towers on the beat; 49 looks keyed per item. The blocking's 24 props modelled (`undPropModel`: they were the "blank
  boxes"). Checks all PASS (vanWezel too). Frame rate: Act One 69 → 62, Act Two 64 → 58, the interval 107 → 57 headless;
  `show.light.quality(0)` turns it off. **Open:** judged from stills only (no song watched in motion: beat pulses, strobes,
  pyro, confetti unseen moving); the specials' cast per look is read off cue names; the hottest Act Two looks can read milky at
  the top of frame; the props are modelled, not textured.
- **NEWEST: The Understudy, the stage manager's watch-through (2026-12-20; same branch; HANDOFF's DONE block "the watch-through";
  the log `.claude/watch-log.md`, pictures `.claude/progress-shots/watch/`).** Jack: watch the whole day from the crew coming in to
  the ghost light and fix what is wrong. Built: the yard and street at the stage door, the ghost light struck and set, the rig's
  channel / focus / dimmer checks, the line check and the band's sound check, street clothes and changes in the rooms, everyone
  signing in, a spot each at a shared place, the backstage doors opening for them, the house opening on the day clock (line up,
  doors, preshow look and music, the curtain by itself once the house is in), the company waiting in the wings at their actors'
  marks, and THE NIGHT after the bows (the house home, the company out of costume and home a few at a time, the board closing the
  show, the reset as the changeover backwards, the strike, the ghost light, the stage door shut behind the last;
  `MIDTOWN.vanWezel.day.night(am, rate)`, the Day panel's "After the show" and "Lights out"). Fixed: Act One near black (the work
  light out and an empty dimming list), costumed bodies unfilled, the preshow house dark, the interval crew's jumps, routes
  through the wagons, the bars and the back wall, schedule mode to the letter of test555's SCHEMA.md (tested on the live file:
  3 example performances, ignored), the choreography file's retimeExit / pairs / overrides / posture. **Open:** routes are still
  straight lines between nodes (the SR crossing passes the closed dock door; bars reached through their counters); no interval
  crowd; props in hands and walk gaits not used; 76 of the choreographer's 527 overrides more than 0.6 m off (listed by
  `actors.und.overrides()`); scenery requests sent to the lead (the SR wing's stored risers over the dock-door mark). Nobody has
  heard any of it; judged mostly from stills, a few motion strips.
  **`vanWezel.check()` FAILS since the scenery's `3ec4712`:** road-case-5 (x 69.25–70.15, z 0.56–1.16) on the walk's route at the
  house-left stage stair's top (asked of the scenery's owner).
- **NEWEST: The Understudy, phase 2 (2026-12-19; same branch; HANDOFF's DONE blocks "phase 2 part …").** Part A: its 73-unit rig
  and 187 cues light the Van Wezel's stage natively (house level, haze, effects, Act Two's beat-driven rock layer). Open: Act
  One is near black until the scenery's practicals are wired; nobody has heard or watched it in real time.
  Part D (first pass): the blocking's 25 bodies play with instrument playing, sits, bows, the freeze and Act Two's rock moves on
  the beat (`undBusiness`); the choreographer's file is wired but not landed. Part C: a stage door with an areaway and a staff
  gate; 71 crew, front of house and cast walk in from outside on a day clock (the header's Day button) to their tasks.
  Part D second pass: the choreographer's file plays (97 moves, 1,825 entries, its beat grid); front light on faces, a fill.
  Part E: spline-smoothed moves, longer cross-fades, no choreography dropped; 36 costume looks with modern pieces, builds.
  Part B: the scenery wired to the clock (truss fall, interval changeover with crew, practicals, collision, dimming). OPEN: it
  halves the frame rate (2,256 meshes) — asked of its builder; load ~22 s.
- **NEWEST: The Understudy, phase 1 (2026-12-19; branch `understudy-van-wezel`, NOT merged, no PR: the lead opens one for the
  whole effort; HANDOFF's NEXT SESSION and DONE blocks; no ruling, GW next).** `PRODUCTION_KEY = 'understudy'`: Jack's own
  musical is the shipped production, on the Van Wezel's stage only (`house: 'vanWezel'`; house 1 as with no production).
  - **Built:** its evening as SOUND on the show clock: house music (7 pieces, looped, gain 0.35) → Act One's 18 items back to
    back → a 15 minute intermission with the house music, then Act Two by itself → Act Two's 16 items → the end (the closing
    recordings are not in the repository: `undClosingCues()` plays nothing). Play / Pause / Stop / Prev / Next / scrub / seek
    by track or item id, the desk screens and the prompt desk are the show engine's own. Heard in the Van Wezel only. THE
    UNDERSTUDY on the Van Wezel's marquee, the page title, the desk screens, a "VW The Understudy" view.
    `docs/understudy-show-format.md` ("How the game plays it").
  - **NOT built yet (the next phases):** no set, no lights (the stage is dark in a show: the house goes out and nothing comes
    up), no cues, no company, no crew or cast walking in, no house dressing. The design files (`assets/understudy-set.json`,
    `-lighting.json`, `-blocking.json`, …) are another session's and are not wired in.
  - **Checks (headless Chrome, default page):** show PASS (34 tracks, 0 cues), lx PASS (no rig), actors PASS, walls PASS,
    vanWezel PASS, `vanWezel.production` PASS, `show.evenCheck()` 11/11, follow / costumes / booth pass, street PASS, doors
    86/86, pit 9/9, console clean, nothing fetched from the archive. `?production=none`: as the archive round's bare page.
    `?production=hamilton`: show seek-equivalent, lx 301/313, actors, follow, costumes pass, pit 11/11, `vanWezel.hamilton`
    13/13, its soundtrack plays. `ghost.check()` fails as on main (not touched).
  - **Not verified:** nobody has HEARD any of it (playback was proven by the elements' clocks and files); GitHub Pages; the
    prompt desk calling this show; a full real-time run of an act or of the 15 minutes (ends and the countdown were reached by
    seeking and by `show.intermission(2)`).
  - **His eye and ear on it, then his to decide:**
    - the camera goes to the Van Wezel's stalls when the Show panel opens (the show is silent from house 1);
    - the levels: house music 0.35, the foyer 0.3, under the stage 0.45, silence 20 m outside;
    - 10 s of silence before each act and after Act One (the engine's lead-ins);
    - after the last item the clock runs on (the audience's applause and leaving hang on it) until Stop;
    - the intermission's countdown stops while the tab is hidden (it runs on drawn frames; the music plays on);
    - house 1's desk screens also read THE UNDERSTUDY (they are the same canvases as the Van Wezel's grandMA3);
    - the stage manager's preshow words still say "welcome to the Midtown".
- **Before it, the same branch (the block below): Hamilton archived.** What it says of "no production" is now
  `?production=none`; the shipped page is The Understudy.
- **NEWEST: branch `understudy-van-wezel` (2026-12-19; NOT merged, no PR yet: the lead opens one PR for the whole Understudy
  effort; HANDOFF's DONE block; no ruling, GW next): Hamilton archived, every stage bare.** Jack: *"can you get rid of all the
  hamilton stuff and decorations. dont delete them fully save them somewhere. dont build anything yet i just want you to start
  by getting rid of the hamilton stuff."* Asked how far: **"Everywhere in the game"**. He is replacing it with his own musical,
  "The Understudy", on the Van Wezel's stage; other sessions build that.
  - **The switch:** `PRODUCTION_KEY` in `midtown.html` (banner THE PRODUCTION SWITCH, top of the module). `null` as shipped:
    no production. `'hamilton'` (or `midtown.html?production=hamilton`) brings the whole production back as it was. A new
    production is a new entry in `PRODUCTIONS` beside it.
  - **The files:** `assets/hamilton-*`, the King George announcement and the exit music → `assets/archive/hamilton/`; the
    Hamilton docs → `docs/archive/hamilton/` (the cue, blocking and costume FORMAT docs are there too, and still the engines'
    specs). `assets/archive/hamilton/ARCHIVE.md` lists every file and the steps back.
  - **The page with no production:** both stages bare; the Van Wezel's opening, lift and auditorium the hall's own (no fitted
    frame, no pit at load, no brick and timber); MIDTOWN HOUSE on house 1's marquee; the Show, Lights, Blocking and Prompt desk
    panels and every production check say "No production loaded" and pass; nothing of the production is fetched.
  - **Checks (headless Chrome, the bare page):** show, lx, actors, follow, costumes, booth: "no production loaded", pass; walls
    PASS (no set); vanWezel PASS; `vanWezel.production` (the old `.hamilton`) PASS; street PASS; pit 9/9; doors 86/86; worklight,
    carolMorsani 34, under 16/16, jt, jtLights, backstage fittings pass; the Van Wezel's own (lift 26/26, stage house 8/8, booths
    16/16, crew 6/6, crew way 3/3, audience 14/14, entrances 21/21, house 5/5, backstage 5/5, booth lights 4/4, side doors,
    foyer, patches) pass; console clean. **With the switch on:** every one the same as main beside it (show seek-equivalent,
    lx 301/313, pit 11/11, `vanWezel.hamilton` 13/13) and five views the same to the pixel.
  - **`ghost.check()` FAILS in headless Chrome on main as well** ("Theatre 2 on changed Stage 1's view"), switch on or off.
    Not touched here. It passed in the hidden Browser pane, where no frame is drawn: look at it before trusting either.
  - **His eye on it, then his to decide:**
    - house 1's marquee reads MIDTOWN HOUSE (the house's own name, as the Van Wezel's does);
    - the Van Wezel's lift is at the seating level at load and its pit wall is down (it was Hamilton's pit, wall up);
    - the Van Wezel's borders and electrics still hang at the trims raised for the Hamilton set (12.25 and up);
    - house 1's walls stay cut for a set at 1:1 and its proscenium frame stays where the set put it;
    - Jack's three built pieces that stood on the set (box 4, box 22, copy 24) are hidden with it, in every house;
    - house 1's desk and booth have nobody at them and no followspots (they were the rig's); the cue lamps are gone with them;
    - `blocking.html` (the Hamilton blocking editor) is still at the root, reading the archive; nothing links to it;
    - the generators in `tools/` still name the old `assets/hamilton-*` paths.
  - **Owed by whoever may:** `CLAUDE.md` still names the old paths (its read-order item 6, the soundtrack line, the opening
    paragraph). This session was not allowed to edit it.
  - **Not this session's:** `assets/understudy-show.json` and `docs/understudy-show-format.md` appeared untracked in the
    checkout while it worked (another helper's); left alone, not committed.
- **NEWEST: PR #57 (MERGED `9310e98`) `carol-morsani` (2026-10-26; HANDOFF's DONE block; no ruling, GW next): Carol Morsani Hall, the fourth
  house.** Jack: *"can you put this theater into the game … go to every door way and make sure it goes all the wy trought if
  not fix it. also just look if anything else is wrong. also there is a spot marked out for a spot booth so add that."*
  Asked: east of the Van Wezel on Broadway, street doors only (no hallway). Then *"the cahirs look like blaocks not chiars"*.
  Built: the model (`assets/carol-morsani-hall.glb`, `tools/carol-morsani-optimise.py`) square to the street, three pairs of
  street doors and a marquee, a wedge block each side of it; the six side passages cut back (they crossed the side aisles);
  a stair each side onto the stage (there was no way up); a chair at each of the 3,203 seats (they were boxes, and white); the
  spot booth where marked, a ship's ladder from the gallery landing and a door on E. `MIDTOWN.carolMorsani.check()` PASS 34/34;
  street PASS; vanWezel PASS; lx 301/313, `show.check`, ghost the same as on main (checked side by side). **His eye on it, then
  his to decide:** the side aisles are 0.5–0.75 m wide (the model's; walkable); the seats' reds vary seat to seat (the
  model's); the stage has no wings or backstage (the model has none); the booth's look; the hall's outside is not dimmed at
  night (the Van Wezel's is); +1.5 s on the load.
- **NEXT: his feature picks, where they stopped.** Jack (2026-10-26) had both picks sessions stop once their first feature was
  done; #53 and #55 merged. Still to build, one PR at a time, never stacked:
  - list 2: cleaners → prop tables → half-hour + dressing rooms → box office + lottery → season → day clock;
  - list 3: roof → elevators → lighting designer mode → the stage door's guard → a green room (the last two after the
    half-hour and dressing rooms).
  Before the half-hour and dressing rooms, ask him where the company should be seen: since #52 it is hidden outside the Van
  Wezel, the shared backstage included.
- **NEWEST: PR #55 (MERGED `b2c88e1`) the ghost lights (2026-10-26, branch `claude/picks-ghost-light-8f29dc`; HANDOFF's DONE block; no ruling, GW next).** The
  first of Jack's list-2 picks ("Midtown Feature Picks", `features`). His answers: all three houses; on when the show has stopped
  and nobody is in; the page opens lit as ever, a house goes to its ghost light only after a show. Stage 1 at the show's Stop; the
  Van Wezel at Stop with nobody in, or when the last of its audience has gone home; Theatre 2 at the end of Johnny Tremain's Auto
  (its rig to blackout with it). Play, Line up, a worklight, a house light slider or a JT scene change by hand strikes it. A caged
  bulb on a stand at downstage centre (the Van Wezel's stands in its stage-right wing when struck: the wing's old merged prop is
  this one now). The light is shader terms beside the worklights' (`GH_U`), plus the rig's pools' pass. `MIDTOWN.ghost`: set,
  state, check (PASS). **His eye on it**, and on the darkness (`GHOST.dark` 0.975: the house just reads). Checks: ghost PASS,
  worklight PASS, actors, doors 82/82, street, vanWezel, audience 14/14, entrances 21/21, stage house 8/8, jt, jtLights, under
  16/16, lx 301/313 (as before), pit 8/9 (the band, built on frames: none in a hidden pane). JT's Auto end was not run to its end
  here (no frames in the hidden pane); its hook is read, not run.
  **Jack, 2026-10-26: "forget about the old ones"** — list 1's unbuilt picks (the interval crowd, the stage door, rain, the
  speakers) are DROPPED. List 2's order, agreed: ghost light → cleaners → prop tables → half-hour + dressing rooms → box office
  + lottery → season → day clock, one PR each, never stacked. Ask which house before each when it is not obvious.
- **Before it: PR #53 (MERGED `e77a6d6`) `picks-slow-mo` (2026-10-26; HANDOFF's DONE block; no ruling): slow motion, the first of Jack's list-3 picks.** The Show panel's ¼×
  (and the clock card's "slow motion ¼×"; `MIDTOWN.show.slow()`) runs Hamilton at quarter speed: the silent clock, the music
  (his file or the exit music by `playbackRate`, pitch kept; YouTube by `setPlaybackRate`, read back), the lights' fades, the
  actors and the follow spots, all on one `showDt`. Timed in headless Chrome: clock 0.25 s/s silent, with YouTube and with
  the exit music (lag 0.05 s), back to 1.00 after. Not timed: his own soundtrack MP3 (not in the worktree) — same mechanism.
  Order agreed with Jack for list 3: slow-mo → roof → elevators → ld-mode → door-guard → green-room (the last two after the
  other session's half-hour and dressing rooms merge). **His eye on it.**
- **Before it: PR #52 (MERGED `4ad5ee0`) `house1-empty` (2026-10-26; HANDOFF's DONE block; no ruling, GW next): Hamilton off house 1's stage, kept in the Van Wezel.** Jack: "take
  hamilton off of the small stage. keep it on the van wezel but take it off the other"; asked, he chose house 1 "empty, like
  Theatre 2" and its cut walls left as they are. The production still runs in house 1 (the Van Wezel's is its mirror; the light
  lands on house 1's set), but outside the Van Wezel house 1's set, rig, company, pit band and the light are hidden, and the walk
  passes through the set's ghost (`VWHAM.empty1`, `vwHamHouse1`, `col.ghost`, `colPlayer`). `vanWezel.hamilton` 13 / 13 (a new
  line for it), lx 301 / 313, actors, pit 11 / 11, vanWezel PASS, console clean. **His eye on it:** house 1 from the stalls and
  on stage (empty), "VW Hamilton" (as before). **His to decide:** the Midtown front's marquee still says HAMILTON over house 1's
  doors; house 1's followspots are hidden with the rig (Theatre 2's booth keeps its three as props); the company is hidden
  everywhere outside the Van Wezel, the shared backstage included (the picks sessions' half-hour and dressing rooms meet this).
- **Before it: PR #49 (MERGED `9d54fb4`) `vw-leaving` (2026-10-25; HANDOFF's newest DONE block; no ruling, GW next): the audience goes home.** Jack:
  "make it so if it is playing the exit music or past it and the doors are open people will start to leave". From the exit
  music on (2-23 at 234.2 or later), with a stalls door open, the seated get up in an order of their own and walk out the way
  they came in, reversed, then off along Broadway; with the street doors shut they wait in the foyer. The counter shows
  "Leaving n · Gone home n". **His eye on it.** Still open: the applause loops while the page is hidden.
- **Before it: PR #47 (MERGED `4ee99bd`) `vw-entrances` (2026-10-25; HANDOFF's DONE block; no ruling, GW next): three ways in, security, a lobby
  for everyone.** Jack: "make there be multiple doors they can come into the van wezel. make it so they have to walk throught
  metal detecotrs and have ther tickest scanned. make a button to speed up getting th epeople in. make it so people can start
  filling up in the lobby. make somehting to show how many people out of how many people are seated", then "have agents do it
  and make it so people dont walk in siingle file lines". Built by two Opus agents in parallel on a shared spec
  (`VW_ENTRANCES`), merged and checked by the lead. **His eye on it:** the three doors from Broadway; the ushers, scanners and
  arches; the crowd's loose walking; the foyer full; the speed button (1× / 4× / 10×); the "Seated n / 1,600" counter.
  **Open, his "not now":** the applause keeps looping while the page is hidden (its timer runs only on drawn frames, so a
  switched-away tab during the bows, or its test, loops until he comes back). The fix: silence it when the document is hidden,
  and time the test by the clock.
- **Before it: PR #45 (MERGED `6ec85ac`) `vw-full-house` (2026-10-25; HANDOFF's DONE block; no ruling, GW next): the Van Wezel's audience.**
  From his feature picks (the "Midtown Feature Picks" page: a full house, the interval crowd, the stage door, rain on Broadway,
  sound from the speakers; this is the first) and his ask: "make it so people can line up outside the door and start coming in
  when i open the door … a button to ahev them start lining up", asked where: "Both, one after the other". The header's **Line
  up** (after VW doors): 1,600 people (90 % of the model's 1,778 seats) queue on Broadway at the street doors, wait in the
  foyer once those open, and walk in to their seats when any stalls door opens (`MIDTOWN.vanWezel.audience`, check 10 / 10).
  Then "also add the apluase one ... only add it during bows ... just add the noise": applause (a sound only) through the bows
  at the end of 2-23, as loud as the house is full. The first sound was static (he heard it); it is rebuilt as people clapping.
  **His eye on it, then his to decide:** the bodies are simple blocks (no faces, no hands); nobody steps round anybody; the
  line takes ~10 min to get everyone in; nobody leaves after the show yet; how the applause sounds now. **Next of his picks:** the interval crowd (the same
  people up into the foyer and back at the chimes), then the stage door.
- **Before it: PR #44 (MERGED `df7322c`) `booth-monitor-ghost` (2026-10-25; HANDOFF's DONE block; no ruling, GW next): the Van Wezel booth's
  monitors show one view.** Jack: "the screen in the middl is look slike it is showing two vies at once it should only show vw
  hamilton". The lighting's pools were laid over each monitor's picture from a stretched corner of the screen-sized sum; now in
  the monitor's own size (`vwMonDraw`). **His eye on it:** the middle monitor with the show lit.
- **Before it: PR #43 (MERGED `91f3770`) `places-upstage` (2026-10-25; HANDOFF's DONE block; no ruling, GW next): nobody under the gallery at
  Places.** Jack: "when i call placses hamilton, king george and wahignton go on stage". Their act-1 tops sit in the passage
  under the gallery (z 9.01), in front of the back wall, and the deck line stopped at 9.0; it is at 10.0 now (`CO_PLACES.z`).
  20 / 20 off the deck at Places in act 1 and act 2, both houses. **His eye on it:** call Places and watch the stage stay empty.
- **Before it: PR #40 (MERGED `7e60af6`) `crew-walks` (2026-10-25, night; HANDOFF's NEXT SESSION and DONE blocks; no ruling,
  GW next).** Act Two opens on What'd I Miss again (the show engine, both houses), and in the **Van Wezel** (his word: "i meant all
  this stuff in the van wezel"): the crew way (the stage-right spiral on up to a hallway over the roof and a ladder down to the
  spots), five crew who walk it to the booths at the Five, Places off the deck, the band up the stair and through the pit door,
  booth light switches, seven monitors across the tech booth's window, a power button for its equipment; the header's Tags and
  Rumble. **His eye on it, then his to decide:** the hallway's look from the street; the spot booth's switch darkens its outside
  too; the rumble's 95 hits are found by the computer (too many or too few?); the crew take ~1.5 min to walk up; the monitors'
  angles.
- **PR #38 (MERGED `4db08e4`) `theatre2-sign` (2026-10-25; HANDOFF's DONE block): Theatre 2's street front renamed.** Jack: "change the sign that says theater 2 to
  say midtown theater an make its marquis say johhny tremain". `ST_OURS` row 2's signs read MIDTOWN THEATER; the marquee's title
  was already JOHNNY TREMAIN. Only the street's signs changed; everywhere else still says Theatre 2 (his word: "Leave the rest as
  Theatre 2").

**Main** is **`9310e98`** (#57 Carol Morsani Hall; #56 the record; #55 `b2c88e1`; #53 `e77a6d6`, #52 `4ad5ee0`, #49 `9d54fb4`, #47 `4ee99bd`, #45 `6ec85ac`, #44 `df7322c`, #43 `91f3770` before it). Nothing is local-only. **Post-merge tidy still owed:** only the remote branches (the list under
NEXT below, plus `actor-whiteout`, `crew-walks`, `record-40`, `theatre2-sign`, `places-upstage`, `booth-monitor-ghost`, `vw-full-house`, `record-45`, `vw-entrances`, `vw-entrances-security`, `record-47`, `vw-leaving`, `house1-empty`, `record-52`, `picks-slow-mo`, `claude/picks-ghost-light-8f29dc`, `carol-morsani` and the agents' `worktree-agent-*` branches).

- **Before it: PR #39 (MERGED `75b879b`) `actor-whiteout` (2026-10-25; HANDOFF's DONE block): lit actors no longer turn white.** Jack: "at some parts the lighting or the
  spotlights light up the people too much and they just turn entirely white". The cause: the engine's pools are added onto the
  finished, tone-mapped frame at a gain fitted to the ~10 % deck, and a costume is 10–90 % and already lit by the real lights:
  a followspot put 8–13 × albedo on a body (1-02 Q92 Burr; 1-01 Q59 Hamilton drew a flat white silhouette). Now a body takes
  its pools inside its own shading, before the ACES tone mapping (`LX_BODY`, `lxBodyMat`), and the screen quad passes over it.
  Clipped body pixels 29 % → 0 % (Burr), 43–80 % → 0.3–4 % (Hamilton at the peak); colours and folds kept, both houses (the
  Van Wezel's bodies share the material). Scenery is lit exactly as before. **His eye on it:** the ensemble in dark costumes
  under the peak looks of 1-01 now read darker than before (they were washed pale); `LX_BODY.k` (0.15) is the one knob.
- **Before it: PR #36 (MERGED `cd06c55`) `hamilton-costumes` (2026-10-25, night; HANDOFF's NEXT SESSION and DONE blocks; no ruling, GW next):
  the Hamilton costumes.** 46 looks after Paul Tazewell's design in `assets/hamilton-costumes.json`
  (`docs/hamilton-costumes-format.md`), each body's plot of them by song, worn on the jointed body (vertex-coloured parts, coat
  skirts, gowns, capes, a crown…), changed off stage, a pure function of show time (`MIDTOWN.costumes`, the Blocking panel's
  Costumes box). **His eye on it, then his to decide:** the colours read off the film (most of them), the song boundaries no
  source gives, which ensemble bodies are women, no Redcoat set.
- **Before it: PR #33 `vw-hamilton` (2026-10-25, night; HANDOFF's DONE block; no ruling, GW next): the Van Wezel's
  auditorium dressed for Hamilton** — brick on the side walls' panels, timber posts, headers and trusses, rope swags, coils
  and rigging, lanterns, candle rings, flags, a lintel over the proscenium, and the proscenium wall itself in brick with pilasters, timber bays and fan bunting, the lilac oval
  over it hidden ("VW dress" toggles it; PR #34 merged; the oval PR `vw-oval`). Main merged in. **Open bug from #32:** the fitted proscenium pier stands over the Van
  Wezel's house-right stage stair, so the walk from the stage down it is blocked (`.lift.guards` 8/9).
- **Before it: PR #32 (MERGED `0340da9`) `claude/festive-liskov-2f7ffa` (2026-10-25, late night; HANDOFF's DONE block; no ruling, GW next).** The mouse re-locks after
  refusals (it used to give up for good); the Van Wezel's proscenium closed to house 1's opening round the set; house 1's three
  FOH positions there moved back and up under its ceiling (beams from there, the pools the same); a "Van Wezel house light"
  slider; a "VW doors" button for all 58. **His to decide:** the follow-spot beams pass through the FOH Truss; the trusses'
  three heights; the frame's flat finish.
- **PR #31 (MERGED `ba250fd`) `claude/broadway-street-5514f3` (2026-10-25, night; RULING GV; HANDOFF's DONE block): Broadway outside the three houses.**
  A street on a slant past the Midtown front and the Van Wezel's glass, 42 empty fronts with 19 real Broadway houses and
  their shows, HAMILTON and JOHNNY TREMAIN marquees on the Midtown block's new front over two new pairs of street doors, a
  pair through the Van Wezel's glass under its own marquee. The header's Street buttons are Actual time / Day / Night
  (`MIDTOWN.street`), with chaser bulbs, lit signs and lamps at night, and a "Broadway" view. **His eye on it, then his to
  decide:** the Van Wezel's lower wall stays light at night; the slant and the wedge before Midtown; the approximate
  sunrise and sunset; Circle in the Square has no front; the paved strip east of the Van Wezel is open at its far north
  corner; the houses' insides are still drawn from the street. PR #30 (`vw-hamilton`) merged first; this branch has main merged in. Rulings are at **GV** (GU is `vw-hamilton`'s), so GW is next.
- **NEWEST: PR `vw-hamilton` (2026-10-25, evening; HANDOFF's NEXT SESSION and DONE blocks, RULING GU).** Hamilton on the Van
  Wezel's stage: the set, rig, actors and light mirrored from house 1 (every cue proven the same, 909 × 3 views), the pit down
  with its wall up, the band walking in at the Five, a prompt desk stage right, house 1's desk screens on the grandMA3, the
  Van Wezel's borders and electrics raised clear. His to decide: listed in the NEXT SESSION block. Rulings at GU (GV next).
- **NEXT (before it): his eye on PR #27 (`vw-answers`, MERGED `d98673c`; HANDOFF's NEXT SESSION block and its DONE block, RULING GT).** Every one
  of his Van Wezel answers and five asks is built: the model's colours back (`VW_PHOTO_COLOURS` off), the landings' lip, the
  foyer's mullions out, the follow-spot booth bigger with tall windows and its outside the ceiling's colour, the lift's pedestal
  gone and its top black, manual pit guards ("VW guards"). Then PR `vw-pit-rail` (2026-10-25, later; HANDOFF's DONE
  block): the pit guards a black panelled pit wall like his photo, audience side only; walls where the foyer's glass was; the
  stage-right wing 3 m wider. His to decide (listed in the NEXT SESSION and DONE blocks): the wall down at load; the booth's
  window bays; the fascia band over the foyer's new walls.
  - Tidy: every worktree under `.claude/worktrees/` and every local branch but `main` removed (2026-10-25). STILL OWED (the
    sandbox refuses remote deletes, so Jack or a terminal): `git push origin --delete film-round orchestra-pit
    preshow-announcement record-20 record-25 sm-voices stage-manager van-wezel vw-answers vw-booths vw-round record-27`
    (all merged).
- **PR #24 (MERGED, `vw-round`): Van Wezel's doors, foyer, holes, lift and backstage.** Four Opus builders,
  merged by the lead. Jack: *"the doors in the van wezel should go all the way upo to the top of the seating and add doors to
  all the frames"* (*"i didnt mean taller door i meant more"*), *"redo the lobby for the van wezel to look mor like the one for
  the other theaters"*, *"add a backstage area to the vanwezel with dressign rooms"*, *"there are a coupla holse in the walls"*,
  *"make the stage lift at the front work"*, and *"remove all the clear stuff from the lobby"*. **His to decide:**
  - the dark pilasters 0.45 m inside portals 4, 5 and 13 on each side (you step round them): cut them back?
  - the galleries' look (solid stone, a parapet); the landings at portals 7 and 13 sit 4–5 cm under the aisle;
  - the foyer has no real light (its glow is in its materials); there is a bar each side, but the box office is house right
    only; the bar pendants hang on ~7 m rods (the ceiling is at 10.9);
  - the doors' glass panes are kept (only the foyer's glass walls and its two glass pieces went);
  - the slits between the hall's ceiling panels (the roof shows through): fill them?
  - the stage stair is now a rolling wagon (it rolls under the lip while the lift travels); the lift's edge guard is invisible;
  - the basement's stairs keep the model's labels (house right is "SR" there).
  - Tidy: the four builder branches `worktree-agent-*` and their locked worktrees under `.claude/worktrees/` (never `git add -A`).
- **#23 (MERGED): the Voices button** in the header silences the stage manager's spoken lines (God mic, spots, front of house,
  the company). It is remembered in the browser; `MIDTOWN.sm.mute(on)`.
- **#22 (MERGED; RULINGS GR and GS; its DONE block in HANDOFF):** the King George announcement before
  the show and the exit music after the bows. Jack: *"add this song to play befor hamilton. make it play this then when it
  ends wait 5 seconds while burr walks out then it starts the music"*, *"put the audio on github also"*, and *"make it so
  this starts playing whenever the actors start walking off after bowing at the end and dont make the lighst go out onstage
  after the bow make them stay where they where dutrign bows"*. Both recordings are COMMITTED at his word
  (`assets/audio/king-george-announcement.mp3`, `exit-music.mp3`; the soundtrack stays local). **His to decide:**
  - the house lights go out at the Play, so the announcement plays in the dark: **his answer (2026-10-24): leave it so**;
  - the announcement plays only from a Play before Burr's walk (the top of the show); Prev/Next skip it;
  - after the exit music the stage stays lit with nobody on it until Stop (no end to the show).

- **#20 Van Wezel Hall (RULING-free; HANDOFF's block):** a third house east of Theatre 2 (origin x 77), its own
  glazed foyer and box office, a 15 m hallway from the Midtown lobby's east end beside the bar. `assets/van-wezel-hall.glb`
  was made for Jack by another Claude session; its textures are procedural, so it is committed. It was in feet:
  `tools/van-wezel-optimise.py` scales and merges it. **His to decide:**
  - the orchestra lift lowered to the stalls (the only way onto its stage), or raised as a thrust;
  - its stalls doors swing out;
  - it is unlit, with the light baked into its colours, so it is off the House light slider;
  - only one side door can be reached.
- **#19 the orchestra pit (HANDOFF block):** under house 1's stage. The conductor's opening is 1.10 × 0.45 m, 11 cm behind
  box 21's lip (z −1.38), with the MD's head and shoulders in it. A band of nine plays on the beat. The way down is a stair
  from the crossover, a passage, and a door on E. A "Pit" button. **His to decide:**
  - the opening's size;
  - nudge the King's, Burr's and Hamilton's DSC marks ~0.2 m upstage (a toe over its back edge at moments);
  - the walker can stand on the lid over the MD;
  - head tags show through the pit ceiling.
- **#18 THE STAGE MANAGER (RULINGS GM–GQ; spec `docs/superpowers/specs/2026-10-24-stage-manager-design.md`):** walk to the
  SL prompt corner, E at the desk. Hold at every number or the two acts. The calls: House open, Half, Fifteen, Five,
  Places, Curtain. The company answers from the dressing rooms and walks to places. STANDBY / GO. The booth's operators
  swing the followspots. Front of house; the show report. **His to decide:**
  - every body is OFF at both act tops, so at GO they vanish from the wings (show them waiting?);
  - Burr's act-2 start (world −6.03, −0.49) sits behind a thin panel;
  - the booth is very dark in a show;
  - a snap pick-up jumps the operator with the unit (a dark pre-aim would move `follow.check`);
  - the operators and the walking company are not in the walk's collision grid;
  - the SL cue lamp is upstage of his masking box 4.
  
  Not built (FUTURE): a late actor, an audience filling the seats, a show relay, calling single light cues (ruled out).
- **#17 the film round (RULING GL):** every segment re-blocked against the Disney+ frames (still share 65 % → 41 %,
  `tools/blocking/still.py`). The three followspots follow actors (423 picks, `tools/blocking/follow.py`). Facings
  continuous; an unfinished turn carries into the walk. 19 light fixes. **His eye on it with the music, then the
  agents' questions** (evidence per song in `tools/blocking/research/segN.md` "Film round"):
  - 1-02/1-03: the film fills the street, tavern and death verse with the company and lights three lamps; ours keeps
    REVIEW2's cut-back company and one lamp. 1-05: the sisters' order across the stage (ours Angelica SR, Eliza C, Peggy SL).
  - 1-08: the desk stays on through the duet in the film (Hamilton sits at it at 4:44, after his 4:37 strike); the sisters
    on the side balconies (film) or the upstage gallery (ours).
  - 1-14: Hamilton in a chair, not at Washington's desk (keep the desk?); Angelica beside Eliza from 0:07?
  - 1-19, 1-22, 1-23 contradict his "good" marks (sides swapped to the film's: Burr SR, Hamilton SL in 1-22/1-23; 1-19 round
    1-18's table). Accept? Yorktown's two gowned women on the gallery: Peggy and Angelica (by gown colour only)?
  - 2-01: the film's rolling stair is the fixed SL stair here. 2-03/2-04: the piano pushed off ~178; James sets a chair ~200.
  - 2-07: the armchair's place; 2-08's row flipped to the film (Madison SR, Burr SL); 2-10: the King's stool on at ~1:24?
  - 2-11: Jefferson's 0:19 entrance now from SL; the edge watchers in 2-11/2-12 (need chairs); 2-16: the count's seven by 2:42?
  - 2-18: Eliza and Angelica nearly still (the film); 2-19: 8 voters vs the film's ~12; 2-20: Hamilton up from the desk at 1:55.
  - Moves the library lacks (the agents' wish list): a toast, a seated layer (chair dance, nodding, the King's jamming), `lie`,
    `write`, a whisper, arms folded, a crouched creep, arms-out T, a stagger, a paper held out.
  - Cue keys that no longer sit on people and the audit could not fix: 1-12, 1-16, 1-17 keys; 2-09 Q998–1000 (the SL stair
    special: Washington no longer climbs); 1-05 Q174.5 ch91 (planned, does not land); Eacker's box (2-16, as before).
- **The hallway and the booth doors (2026-10-23, PR #15 MERGED, `main` `8cdec76`):** Jack, *"make a hallway to get backstage from the lobby and make it so i
  can open the door to get into the spot booth."* A 30 m hallway up the outside of house 1's house-right wall (x −11.85…−10.00),
  from an opening beside the box office (under a BACKSTAGE sign) to the crossover's west end. A door on E across it just past
  the lobby. Its floor ramps from the lobby's 0.875 to the backstage's 0.80. Both booths' doors open on E, at the booth floor
  (y 2.10), up a 7-riser stair with a balustrade on each projection room's house-right side; the fake floor-level doors are
  gone. Walked here: lobby → hallway → crossover, and lobby → stair → booth → the spots, in both houses. Doors 18/18, under
  16/16, lx 301/313, console clean, no new shader programs. **His to decide:** whether Theatre 2's end also wants a hallway
  (only house 1's side has one); and the look (backstage-style paint, dark reveals at the openings).
- **The lag (2026-10-16, late; PRs #12 and #13 merged, `main` `b78c183`).** #12 cut the JT rig's cold compile from ~6.5 s
  to ~0.5 s a program (HANDOFF's DONE block). His Chrome is on the **RTX 5060** (verified 2026-10-16: `ANGLE (NVIDIA,
  NVIDIA GeForce RTX 5060 Laptop GPU …)`, pixel ratio 1, canvas 981×639). After #12, his first load still lagged for 1–2
  minutes. His long-frame record showed the page's own code done within 10 s, so the rest was Chrome's GPU process
  compiling the new shaders once. A reload lags only ~5 s. **Open:** the first load after any shader change will lag
  like that again; the textures (196, ~950 MB with mips, 160 uploaded on first sight) could go up behind the loader
  (~0.6 s); Midtown has no room culling (hiding all of house 1 saves only 20–50% of a frame).
- **This repository is the Midtown theatre's own**, split out of `gms-theater` (the Palace game, "THE HOUSE") at
  Jack's word on 2026-10-15: *"can you move everything for the midtown theater to that repository."* Its history is
  `gms-theater`'s history filtered to the Midtown files (279 of them) as of `gms-theater` `main` `14af651` (the merge
  of #235), so `git log` on any Midtown file still shows every round. HANDOFF.md, FUTURE.md and TRAPS.md came across
  whole: their blocks before 2026-10-11 are the Palace's and stay for the record; the Palace itself stays in
  `gms-theater`. **Pages:** on (the repository is public; `main`, root); the page is
  `https://jackscreations21.github.io/midtown_theater_gms/midtown.html` — LIVE since 2026-10-15 (`index.html` redirects there). **The old
  link `…/gms-theater-game/midtown.html` is dead:** gms-theater's PR #236 (merged 2026-10-15) removed the Midtown
  files from that repository; only its record files keep the Midtown blocks, frozen at the split.
- **What `main` holds (2026-10-24):** the house at 1:1 with the Hamilton set and rig, the lighting engine, the whole show
  auto-timed, the automatic actors re-blocked against the film with three followspots that follow them, the stage
  manager (calling, the company backstage, the booth's operators), the orchestra pit under house 1's stage, the video
  capture pipeline, Theatre 2 with Johnny Tremain, its lifts and underground, one lobby behind both with E-key doors,
  the backstage block, the hallways, and Van Wezel Hall east of Theatre 2 with its own foyer.
- **PR #1 (`backstage`) is MERGED** (2026-10-15, `main` `22777e6`): the backstage block — the shell (two Opus agents, cherry-picked
  from `gms-theater` worktrees as patches `66dfbf7` and `b3575a4`): one block x −10…30.2, z 9.1…17.2, floor level
  with the stages; house 1's two slots beside the set and a pair of E-key doors cut through Theatre 2's back brick
  (6 triangles, after splitting its two-triangle fills); a crossover and eight rooms with E-key doors, 26 battens, 24
  blue running lights, 2 real lights, signs, a `Backstage` view; and the fittings — 77 pieces (dressing rooms with
  bulb mirrors, the green room, the stage door, wardrobe, showers/WC, prop tables), 27k triangles, 12 meshes, with
  `MIDTOWN.backstageFittings.check()` proving every piece inside its room and clear of every door. Checked on the
  new repo's checkout: console clean, `walls`/`lx` (301/313)/`actors`/`doors` (13/13) unchanged, the fittings check
  PASS. Walk lobby → house → wing → slot → corridor → Theatre 2's doors → its stage is the agents' evidence (driven
  by hand in the pane); the lead walked none of it live.
- **PR #6 (`his-notes`) MERGED** (2026-10-16, `main` `6d65226`): https://github.com/Jackscreations21/midtown_theater_gms/pull/6 —
  *"work on all the notes i put for the first and second half of hamilton using opus agents … fix the spotlights"*:
  every note in his blocking checklist (act 1 and act 2) applied by three Opus agents, standing on a prop by a fourth,
  his lighting notes, the hand-offs and a show-wide spotlight audit (`tools/spot-audit.py`, 84 re-aims, 17 swaps) by a
  fifth; the replies are in his checklist rows (status left for him to flip). HANDOFF.md's DONE block. Post-merge
  protocol done the same night: `main` fast-forwarded, `his-notes` deleted both sides, every worktree removed. Pages
  serves it.
- **PR #5 (`worklight`) MERGED** (2026-10-15, `badd196`): https://github.com/Jackscreations21/midtown_theater_gms/pull/5 —
  *"make a worklight i can turn on for both stages"*: a caged work flood on each stage's stage-left fly wall with a wall
  switch (E while walking), `Worklight` header buttons and `MIDTOWN.worklight`; no real light, a shader term clipped to
  each stage house; the show takes Stage 1's out at every Play and Stop puts it back. Built by one Opus agent, checked by
  a second, its one bug fixed by the lead (HANDOFF.md's block). Record files in the PR. Post-merge: fast-forward
  `main`, delete `worklight` both sides, remove the worktree `.claude/worktrees/worklight`.
- **Johnny Tremain on Theatre 2 — PR #8 MERGED (2026-10-16, `main` `daa9bcd`), post-merge done (branches deleted both sides, worktrees removed):** his own play, two acts, 26 scenes — the set as
  sized stand-ins with model slots, two stage lifts and an underground under Theatre 2 (RULINGS GI, GJ), a 128-unit rig
  with 48 looks, and the QLC+ workspace `assets/johnny-tremain/qlc/johnny-tremain.qxw`. HANDOFF.md's DONE block.
- **Rulings are at GV (GW next).** GV (2026-10-25, PR #31 `claude/broadway-street-5514f3`): his four answers on Broadway outside the three houses (HANDOFF's DONE block). GU (2026-10-25, PR `vw-hamilton`): with Hamilton on, the Van Wezel's lift down as its pit at load, its wall up. GT (2026-10-25): his twelve Van Wezel answers (HANDOFF's SUPERSEDED block under the newest DONE). GR–GS (2026-10-24, PR `preshow-announcement`): the announcement before 1-01, Burr's walk in its last 5 s; the exit music at the walk-off, the bows' look held. GM–GQ (2026-10-24): the stage manager spec (his answers). GL (2026-10-24, his pick): the three followspots FOLLOW an actor, picked up by a cue, tracked every frame until an OUT. GK (2026-10-16, Jack: *"dont make the railings come up when the lift moves"*): the lift
  rails stay down in the deck, so nothing guards the hole while a lift is away (PR #13, merged). GI (2026-10-16): Theatre 2 only, a front lift brings big sets on, a back lift takes
  them off. GJ (2026-10-16): an underground under Theatre 2 for storage. Earlier: **GH**. The second-house line used FF and FG on 2026-10-15 while the actors line had
  already reached GF, so those two were RENUMBERED on the split: **GG** (2026-10-15) the auditorium doors swing INTO
  the house; **GH** (2026-10-15) a closed curtain stops the walker, like a closed door. FF is the mannequin.
- Local server: any static server over the repository root, e.g. `python -m http.server 8080`, then
  `http://localhost:8080/midtown.html` (Jack's Chrome for pointer lock; the Claude Browser pane for checks only).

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
