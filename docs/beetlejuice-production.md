# Beetlejuice for Carol Morsani Hall — the production, prepared and wired

Jack (2026-12-21): *"this should have beetlejuice's full show in it. https://github.com/Jackscreations21/gms-theater-game . add it
to the carol morsani hall when its ready ... the only thing it shouldn't have is the people which you will have to make yourself."*

This is everything that could be made ready **without touching `midtown.html`**: the Palace's Beetlejuice (gms-theater, "THE
HOUSE") carried over as data and assets, the people made new, all proven in **`beetlejuice-preview.html`** (the whole evening on
a scrubber, on a plain stage of Carol Morsani's measured size). A later job wires it into the hall (the step list at the end).
Nobody has heard it against the music: I cannot hear audio or watch motion in real time; every timing below says how it was got.

## WIRED (2026-12-22): it plays in Carol Morsani Hall

`midtown.html`, banner **THE FOURTH HOUSE: BEETLEJUICE** (`MIDTOWN.carolMorsani.show`). On the Van Wezel side of THE SIDES (and
the fixed `?production=understudy` page); `?bj=0` off. **How to watch:** cross to the Van Wezel, press **Beetlejuice** in the header
(it takes you to **CM Seats**, the centre stalls) or walk into the hall: the set loads (~3–5 s), the company a few seconds later;
the Show panel: ▶ Play / Pause / ■ Stop, a scrubber over the whole performance (the house open, Act One, the interval, Act Two), a
button per scene, the running order (46 items, a click jumps). The house is **DARK** (`OPENINGS.cm = null`, THE OPENING NIGHTS:
"Opening to be announced" / "Preview a show night" in the Skip to box); Play plays a performance on demand. Times 7:30 pm daily,
2:00 pm Saturday and Sunday (`HOUSES.cm`), the house open `DOORS_OPEN` before, a 15-minute interval. To open it: put its date on
OPENINGS' `cm` line.

What changed from this preparation to fit the hall as built (`docs/carol-morsani-backstage.md`), at full scale, nothing shrunk:
- **The sign on line 1** (z 2.75, hung 5.1 m under the pipe: the house curtain's line goes no lower than 13.02), **the show curtain
  on line 2** (3.0) — z 1.6 and 2.0 were inside the 1.0 m proscenium wall. The hall's house curtain, grand border, legs, borders and
  upstage black are **struck** for the show (their goods hidden, their lines out); two show legs stage right on lines 4 and 24.
- **Every set plays further upstage:** face 3.6 (the attic 3.25, so its 10 m depth stays inside the stage-left bay's opening).
- **The fly space:** the roof, the exterior and the Netherworld could not all be stored flown out over the same strip of stage (they
  would stand in each other), so each flies in a band of its own — the roof 3.6 … 6.65 (lines 6 + 14), the **Netherworld 6.7 … 8.3,
  now 1.6 m deep** (lines 17 + 23; DD's 4.34 does not fit), the **exterior 8.4 … 10.86** (lines 25 + 33; the act-two porch scene
  plays 5.4 m further upstage with it). The cloths on lines 45 and 47 fly to the pipes' top (bottoms 14.35), the rear stage's black
  is 13.2 m on line 52. The house's 2nd and 3rd electrics fly out (flown sets pass their lines); the show's own 2nd electric is
  line 35 (11.25), the electrics at pipe 13.85 (their units clear the houses' roofline by 0.34 m), the cyc pipe line 41.
- **THE STRIKE:** the wings cannot hold the graveyard's hills and the attic, closet and bedroom at once; the three wait in the scene
  dock at the top and the hills and the grave are struck to it at T 700 (the house on, the wings unseen); the hills part to ±7.6.
- **The rig** (tools/beetlejuice-cues.py): FOH bridge in the ceiling slot (y 21, 12.5 m out), tormentor booms just upstage of the
  iron, the follow spots in the hall's spot booth; played not by the page's lighting engine (the Van Wezel's here) but by a light
  field of 26 lamps in the set's and the people's shaders, beams for the movers and spots, blinders, the house dimmed.
- **The people:** the actors' waypoint engine (compiled on this show's T), smooth bodies, the costume engine with the new fields
  (`pattern` stripes, veil, tiara, tophat, brimhat, wild and long hair, skirtFull, a sash on a bodice), the dance library. The
  blocking is written in a design frame and moved upstage by each scene's shift as stored (tools/beetlejuice-people.py `DELTA`);
  entrances from the wing proper; a mark reached walking upstage with no facing is played out to the house. **Restaged:** Creepy Old
  Guy (an aisle of couples, Beetlejuice leading Lydia down it, a ring dance, the company out front, a tableau — `wedding()`); richer
  moves in nine numbers; the chorus cheats to centre; partners face each other on alternate phrases only.
- **The sound:** `assets/audio/local/bj-*` found by the folder's listing, heard only in the hall (THE BUILDING's level `cm`); the
  playing act is the clock. Absent: a silent clock and one line in the panel.

## THE WINGS AND THE SOUND (2026-12-21, branch `beetlejuice-wings`)

Jack, after watching it: "the music doesn't play for beetlejuice. add wings to the stage."

**The sound — RULING GW** (Jack, 2026-12-21: "just do it how the old game did it for the sound"; it follows gms-theater's RULING BI
and covers THIS recording only). The recording was local only, so on the public site the evening ran on a silent clock. It is now
committed: `assets/audio/beetlejuice/act1.m4a` (69.4 MB), `act2.m4a` (70.1 MB), `preshow.mp3` (42.1 MB), the Palace's files, not
re-encoded. `bjProbe` (once the hall's show loads; the Midtown side never asks — `portal.check()` forbids the folder there) sends one
HEAD each: a server that answers byte ranges (GitHub Pages) is streamed from the plain URL by the media element; one that does not
(python's `http.server`) is read into a Blob only when the show needs that file, so seeking works. Second source: the git-ignored
`assets/audio/local/bj-*`; last: the Show panel's **Choose my Beetlejuice recording (3 files)** (shown only when neither is found:
`bj-*` or the Palace's names, matched by name or length, each length checked against the show file, kept in this browser's
IndexedDB). The panel says in plain words what is loaded and from where.

**The wings** (`assets/beetlejuice/scenery.js` STAGE.masking, the page's THE WINGS' MASKING, `tools/beetlejuice-people.py` THE WAYS OFF):
- nine pairs of black legs (x 6.9 … 10.9) at z 3.75 … 13.5, each side on spot lines of its own, flown out only while a piece's
  meshes would meet it (worked out from the set plot every second, `bjMaskCompile`, eased 5.5 s either side);
- traveller borders on lines 12 (5.5) and 19 (7.25), 12.8 m up to the stored set over each, tracked open while a flown set flies;
  fixed borders on lines 34 and 42 (12.8 … 25) and a flat one on spot lines in the 13 cm between the stored roof and Netherworld;
- a black return each side from the show portal back to the proscenium wall, and a hard tormentor (x 6.85 … 9.6, z 2.25 … 2.7);
- the flown sets stored as high as their lines go (roof 16.8, Netherworld and exterior 16.55); the closet and the bedroom park 2 m
  further into the side stage; the graveyard narrowed into the 13.6 m picture; the hills struck as soon as they are parked;
- the company: an exit by the wings walks through the legs to a waiting place in the wing (stage right the strip behind the
  tormentor, 16 places; stage left two, by the prompt desk and the pass door), seen there 12 s after and 30 s before (from
  backstage, never from a seat), the rest of a long wait in the dressing rooms; the doors of the cutaway house, the attic, closet,
  bedroom, roof and Netherworld go through the door and along behind the set to the wings; the graveyard's gate and the exterior's
  front door to places behind the set no seat sees. Blue running lights clipped to the legs; the prompt desk, the prop tables and
  the wall running lights were already in the back of house.
- checks (`carolMorsani.show.check()`): **the sight lines** — 64 seats (each level's ends, middle and front row, the boxes, the top
  and 14 more; the hall's seat table, a seated eye) × 20 times, rays through the proscenium, the stage's front edge, the back and side
  walls' openings, the masking where the clock has it and the set's own meshes, to every parked piece, the wings' fixtures and walls,
  the electrics and the company waiting: none seen; **nobody taken off or put on the stage in view of a seat** (314 times).
- weak: a crowd stage left waits out of sight; the legs leave the wing open while a wagon passes; walking behind the cutaway house
  is seen; the sight check is boxes for the masking and exact for the set, from 64 seats, not all 2,700.

## What the Palace's Beetlejuice was, and what came over

The Palace (gms-theater `src/p5h.txt`, `p5i.txt`, `p5j.txt`; specs `2026-08-10-beetlejuice-*`, `2026-08-11-beetlejuice-sound-and-house`,
`2026-08-12-his-sets-into-the-house` and the later rulings to DI) had **no people**. It had:

| The Palace had | Here |
|---|---|
| **Jack's scene plot** (his own timestamps off his recording, rulings AP–AV): the sign in at the pre-show and out at 1:16; the graveyard; 9:45 the hills part; 10:38 backdrop out, the house slides on; attic 32:50, closet 42:34, attic 48:49, bedroom 52:00, roof 55:55, Deetz house 1:02:51, act break 1:11:02; act two the exterior 1:12:16, the house 1:14:30, attic 1:25:00, house 1:30:55, netherworld 1:39:19, house 1:53:24, curtain call 2:13:05, confetti 2:14:52, end 2:15:00 (RULING AR) | `beetlejuice-show.json` `setCues`: every change at his second, as moves of pieces (197 cues) |
| **One house, three dressings** on a wagon (AQ), Jack's three whole houses (BP), fitted to fill the picture (CB), pushed upstage (CD) | the `house` wagon with `dress` maitland / deetz / bj, swapped only while parked (AY) |
| **The traffic plan** (CO–CS, DI): the house the only set stored behind the backdrop; the attic from one side, the bedroom and closet from the other; the roof, netherworld and exterior flown, thinned (CT) | kept, re-measured for Morsani (below) |
| **Every change watchable travel** (AY), the wagon after the backdrop is out (CI) | the `after: 'clear'` gate on every incoming piece |
| **97 light looks** (Jack's four text files, rulings BA–DA): levels and colours on 39 channels, the audience rig (blinders, house movers) and its patterns, the neon portal's colour per cue (CH), the sign's lamps (CF, CU), house at 15 at the pre-show / interval / end (CG), haze (BM), the lobby (BH) | `beetlejuice-lighting.json`: all 97, channel for channel through `palaceMap` onto a generic rig; the extra fields kept |
| **Sound**: the pre-show music, act one from 0:35 on GO, stopped at 1:11:09, act two from 1:11:32 on the second GO, faded at 2:15:00; the recording as the clock (BB) | `beetlejuice-show.json` `sound`, `recording` (local only) |
| The **pieces it built in code**: the show curtain (purple-blue, black scrollwork), the moon cloth, the sky, the black portal and its neon tube frame (AX, DG), the graveyard stand-in, closet and bedroom stand-ins (Jack: "just use what you are currently using"), the netherworld frames (BV, DD), confetti | rebuilt in `beetlejuice/scenery.js` to the same descriptions (with bevels, folds, painted textures) |
| **Jack's seven models** (Meshy, 16–32 MB each) | `beetlejuice/models/`, shrunk |

**Not carried over** (and why):
- The Palace's **interval hold for a console GO** (AU): the Morsani evening counts a 15-minute interval instead, as the Understudy does (`intermission.minutes`); the hold cues keep `hold: true` for a wiring job that wants it.
- The **follow chain** (`follow`, a `setTimeout` in the Palace) — never: here everything is a pure function of T.
- The Palace's **headset/VR, Build-mode, fly-rail desk and walkable roof** machinery (BY was deferred there too).
- The Palace's **lobby/marquee** dressing (its own house's), and the **netherworld photograph** Jack supplied (never committed there either): the netherworld is the built frames.
- **aimFrontAt** focus changes are carried as `focus` on the FOH LED units; an engine without pan/tilt on washes will ignore them.
- **The roof's figure**: Jack's roof file has a person fused into its surface by the chimney; it could not be cut out cleanly (one connected surface) and stays. The exterior's girl was a separate part and is removed (8,325 triangles).
- **Lyrics**: none anywhere (titles only).

## The set (`tools/beetlejuice-optimise.py`, `assets/beetlejuice/models/`)

Each piece: the Palace's fit baked in (its importer's numbers), metres, turned 180° (Midtown's upstage is +z), its anchor on the
origin — the middle of its footprint across, its lowest point on y 0, its **downstage face on z 0** (the sign: its centre). Base
colour 2048 JPEG q84, normal map 4096 → 1024 JPEG q90, metallic-roughness map dropped (metallic 0, roughness 0.85),
KHR_mesh_quantization (int8 normals, uint16 uv), welded. Original vs optimised from the same camera: mean pixel difference
0.5–1.6 / 255 (the contact sheet, `.claude/progress-shots/today/bj-sheet.jpg` in the main checkout).

| piece | source MB | out MB | w × h × d (m) | triangles | anchor |
|---|---|---|---|---|---|
| attic | 27.1 | 4.2 | 13.06 × 6.30 × 10.00 | 99,446 | downstage face |
| roof (thinned 0.28) | 27.5 | 4.3 | 13.40 × 8.66 × 3.05 | 99,568 | downstage face |
| house-maitland | 28.9 | 4.4 | 13.60 × 12.76 × 12.98 | 93,510 | downstage face |
| house-deetz | 28.5 | 4.4 | 13.60 × 12.76 × 12.98 | 93,528 | downstage face |
| house-beetlejuice | 29.3 | 4.4 | 13.60 × 12.76 × 12.98 | 93,502 | downstage face |
| house-exterior (thinned 0.28) | 32.3 | 4.8 | 8.63 × 8.90 × 2.46 | 89,595 | downstage face |
| sign | 16.5 | 3.7 | 8.50 × 4.03 × 0.11 | 98,984 | centre |
| **total** | **190.2** | **30.3** | | | |

The three houses share nothing byte-identical (three Meshy runs: different vertices, uv and paint). Traded: the normal map's
fine detail (1024 instead of the Palace's 2048-at-load), the metallic-roughness variation, JPEG artefacts in the paint
(invisible at the sheet's size). Triangles are not reduced (one draw call each; ~100k).

`assets/beetlejuice/floors.json` (`tools/beetlejuice-floors.py`): where a person can stand on each model (0.2 m grid: a floor under
0.9 m, nothing from 0.15 to 1.95 m above it). The attic and the roof leave little floor: their scenes play in front of them.

### Carol Morsani's stage (measured off `assets/carol-morsani-hall.glb`, the file frame midtown.html loads)

Opening x ±9.15 (18.3 m) × 12.2 m, its plane z 1.2; the house curtain z 2.16–2.74; deck x ±17.0, z −2.2 (apron edge) … 16.2
(back wall); the stage house's walls x ±17.25, its roof 30.25 m (the grid is not modelled: **27 m assumed**). I could not see
the other helper's `docs/carol-morsani-backstage.md`; these are my own measurements.

**The scenery frame** (`scenery.js`, the show file): metres, x stage RIGHT +, y up, z UPSTAGE +, origin the middle of Morsani's
proscenium on the deck = the GLB's own origin, so `api.group` goes where `CMH.root` is, with its rotation. **The stage frame**
(blocking, lighting): x stage LEFT +, z toward the HOUSE + (x and z negated).

| line / piece (scenery z) | what |
|---|---|
| 0.5–1.1 | **the show portal**: black false proscenium closing 18.3 × 12.2 to the Palace's picture, **13.6 × 9.2**, every set was fitted to; the neon tube frame on its face (z 0.5) |
| 1.6 | the sign (flies 9 m) |
| 2.0 | the show curtain (flies 12.6 m) |
| 3.0 | every set's downstage face |
| 7.85 SR | one black masking leg (x 6.85–9.8), between the closet's and the bedroom's lanes |
| 13.0 / 13.6 | the sky / the moon backdrop (fly 12.6 m) |
| 16.1 | a black drape across the rear stage's opening, in whenever the wagon is parked |

| piece | how | travel | speed | stored |
|---|---|---|---|---|
| house (3 dressings) | wagon, z | 14.0 m | 1.2 m/s | **rear stage**, z 17.0 … 29.98 |
| attic | track, x | 17.53 m to SL | 2.0 | **SL bay**, x −11.0 … −24.06 |
| closet | track, x | 13.81 m to SR | 2.0 | SR, x 9.3 … 18.32, z 3.0–7.6 |
| bedroom | track x then z | 13.61 + 5.1 m | 2.0 | SR, x 9.3 … 17.92, z 8.1–12.7 (behind the leg) |
| roof, netherworld, exterior | fly | bottom to 13.2 m | 1.8 | the fly tower (tops 19.9–22.4 m) |
| hills L/R, graves | track, x | 9.5 m | 2.0 | the wings |
| backdrop, sky | fly | 12.6 m | 1.8 | |

**What Morsani does not have and the show needs** (the house is 13 m deep in a 15 m stage, and no masking leg can stand in the
attic's 10 m lane): a **rear stage** 14.4 × 13.4 × 13.6 m behind a 13.9 × 13.1 m opening in the back wall; a **stage-left bay**
7.0 m deep (x −17.25 … −24.25) along z 2.8–13.3, 6.6 m tall; a **stage-right bay** 1.4 m deep along z 2.8–13.0. The preview
outlines them in orange and cuts the walls. If the backstage build cannot give them, the alternative is to scale the whole
show down (every set at ~0.62 fits Morsani's own stage with the Palace's storage plan), which undoes Jack's rulings on size —
his call.

## The evening (`tools/beetlejuice-show.py` → `assets/beetlejuice-show.json`)

The clock is **T, seconds into Jack's whole recording (2:23:46.8)** — what every Palace timestamp is. Act one plays T 35 → 4269
(**70:34**), the interval 15:00, act two T 4292 → 8100 (**63:28**): **2:29:02** from the first GO. Items tile both acts exactly.
Boundaries are Jack's where a set change makes one (high); song boundaries are read off the recording (sustained, bass-heavy,
few-pause stretches = music: `tools/beetlejuice-audio.py`) and matched by me to the published song list's order (medium/low).
Tempos (`bpm`) are estimated off the loudness envelope and are weak (`bpmStrength` mostly < 0.2).

| id | T | s | kind | title | scene | confidence |
|---|---|---|---|---|---|---|
| bj-101 | 0:00:35 | 53 | music | Top of the show: the sign, the red frame, the blinders | curtain | high |
| bj-102 | 0:01:28 | 234 | song | Prologue: Invisible | graveyard | medium |
| bj-103 | 0:05:22 | 263 | song | The Whole "Being Dead" Thing | graveyard | medium |
| bj-104 | 0:09:45 | 140 | change | The graveyard empties; the Maitlands' house slides on | graveyard | high |
| bj-105 | 0:12:05 | 226 | song | Ready, Set, Not Yet | house-maitland | medium |
| bj-106 | 0:15:51 | 178 | scene | The accident, and after | house-maitland | medium |
| bj-107 | 0:18:49 | 112 | song | The Whole "Being Dead" Thing, Pt. 2 | house-maitland | medium |
| bj-108 | 0:20:41 | 136 | scene | The Deetzes move in | house-maitland | medium |
| bj-109 | 0:22:57 | 84 | music | Moving in (underscore) | house-maitland | low |
| bj-110 | 0:24:21 | 306 | scene | Lydia and the house | house-maitland | low |
| bj-111 | 0:29:27 | 200 | song | Dead Mom | house-maitland | medium |
| bj-112 | 0:32:47 | 95 | change | The house slides off; the attic | attic | high |
| bj-113 | 0:34:22 | 296 | song | Fright of Their Lives | attic | medium |
| bj-114 | 0:39:18 | 196 | scene | In the attic | attic | low |
| bj-115 | 0:42:34 | 148 | scene | The closet | closet | medium |
| bj-116 | 0:45:02 | 183 | song | No Reason | closet | low |
| bj-117 | 0:48:05 | 44 | scene | After No Reason | closet | low |
| bj-118 | 0:48:49 | 191 | scene | Lydia finds the Maitlands | attic | medium |
| bj-119 | 0:52:00 | 213 | scene | Lydia's bedroom | bedroom | medium |
| bj-120 | 0:55:33 | 101 | song | Invisible (Reprise) | roof | medium |
| bj-121 | 0:57:14 | 89 | scene | On the roof | roof | low |
| bj-122 | 0:58:43 | 176 | song | The Whole "Being Dead" Thing, Pt. 3 | roof | medium |
| bj-123 | 1:01:39 | 81 | song | Say My Name | roof | low |
| bj-124 | 1:03:00 | 253 | scene | The dinner party | house-deetz | medium |
| bj-125 | 1:07:13 | 229 | song | Day-O (The Banana Boat Song) | house-deetz | high |
| bj-126 | 1:11:02 | 7 | change | Blackout: the end of Act One | house-deetz | high |
| bj-201 | 1:11:32 | 44 | music | Top of Act Two: the cloth | exterior | high |
| bj-202 | 1:12:16 | 134 | song | Girl Scout | exterior | medium |
| bj-203 | 1:14:30 | 152 | scene | Beetlejuice's house | house-beetlejuice | medium |
| bj-204 | 1:17:02 | 221 | song | That Beautiful Sound | house-beetlejuice | medium |
| bj-205 | 1:20:43 | 257 | scene | In Beetlejuice's house | house-beetlejuice | low |
| bj-206 | 1:25:00 | 181 | scene | The attic again | attic | medium |
| bj-207 | 1:28:01 | 174 | song | Barbara 2.0 | attic | low |
| bj-208 | 1:30:55 | 328 | scene | Otho's plan | house-beetlejuice | medium |
| bj-209 | 1:36:23 | 176 | music | The exorcism (underscore) | house-beetlejuice | low |
| bj-210 | 1:39:19 | 267 | scene | The Netherworld | netherworld | medium |
| bj-211 | 1:43:46 | 187 | song | What I Know Now | netherworld | medium |
| bj-212 | 1:46:53 | 76 | scene | Lydia in the Netherworld | netherworld | low |
| bj-213 | 1:48:09 | 211 | song | Home | netherworld | low |
| bj-214 | 1:51:40 | 102 | scene | The way back | netherworld | low |
| bj-215 | 1:53:22 | 219 | scene | The wedding is on | house-beetlejuice | medium |
| bj-216 | 1:57:01 | 292 | song | Creepy Old Guy | house-beetlejuice | medium |
| bj-217 | 2:01:53 | 246 | scene | The sandworm | house-beetlejuice | low |
| bj-218 | 2:05:59 | 323 | scene | Endings | house-beetlejuice | low |
| bj-219 | 2:11:22 | 103 | song | Jump in the Line | house-beetlejuice | medium |
| bj-220 | 2:13:05 | 115 | bows | Curtain call (Jump in the Line) | bare | high |

Fields: items `{id, kind, title, from, to, seconds, track, order, scene, energy, confidence, what, loudness, bpm?}`; `setCues`
`{T, item, at, call, args, secs, note, after?}` with calls `preset`, `piece {piece, k}` (0 playing, 1 parked; `secs` the travel,
eased), `dress {name}`, `portal {col, lvl}`, `signLamps {col|null}`, `neon {lvl}`, `confetti`; the stage at any T is the last
value of each channel part way through its travel (the preview's `setStateAt`, a pure function). `sound`: play/stop/fade of
`act1`, `act2`, `preshow`, each with its file `offset` (act two's file begins at T 4292): **file time = T − offset**.

**The recording**: `assets/audio/local/bj-act1.m4a` (4292.023 s), `bj-act2.m4a` (4334.794 s), `bj-preshow.mp3` (2624.877 s) —
Jack's copies (the Palace's `assets/audio/act1.m4a` etc.), **never committed** (the folder is ignored; the Palace's three
`.gitignore` exceptions were removed on this branch for that reason). Absent: a silent clock, every cue on time.
`assets/beetlejuice-env.u8`: one byte per 20 ms of T 0 … 8626.78, `255·(log10(rms)+4)/4`.

## The light plot (`tools/beetlejuice-cues.py` → `assets/beetlejuice-lighting.json`)

The shape of `understudy-lighting.json`: `rig.units` (hamilton-rig records: pos, quat, beam, focus, type, position), `eos`
(channels, 13 groups), `show` (tracks = the items, 97 cues: `{q (the Palace's cue number), track, at, T, time.up, ch, house,
haze, fx?, portal?, signCol?, neon?, lobby?, hold?, audio?, confetti?}`; every cue a full look). The rig (stage frame):
FOH bridge (8 LED fronts ch 1–8, 6 movers 11–16), booms SR 21–24 / SL 25–28, 1st electric wash 31–38, 2nd electric spots 41–46,
3rd electric wash 51–58, 4th electric back 61–66 — **all four electrics at 13.6 m**, above the houses' 12.76 m roofline — cyc
ground row 71–78, follow spots 81–83 (booth), portal blinders 91–98, house movers 101–106, overhead movers 111–118 (the
"beam fan"). Practicals 201 neon portal, 202 sign lamps, 203 netherworld neon.

## The people (`tools/beetlejuice-people.py`)

**Cast** (roles, no names): Beetlejuice, Lydia Deetz, Adam and Barbara Maitland, Charles Deetz, Delia, Otho, Juno, Miss
Argentina, Maxie and Maxine Dean, the Girl Scout; **ensemble 12** (6 women, 6 men: mourners → the dead → removal men (4) →
dinner guests → the dead in the Netherworld → dead wedding guests); 2 swings off stage.

**Costumes** (`beetlejuice-costumes.json`, the costume format plus the Understudy's/Heist's fields): 79 looks. Beetlejuice's
black-and-white **vertical stripes** (`pattern`, a NEW field) with green wild hair, then a red bow tie and top hat for the
wedding; Lydia's funeral black with the wide-brimmed hat, then black over red-and-black striped tights, then the **blood-red
wedding dress and veil**; the Maitlands plain (sage cardigan, blue floral dress; Barbara's scarlet jacket for Barbara 2.0);
Delia emerald and gold, violet for the dinner, coral in act two; Charles navy suit; Otho plum velvet; Juno dove-grey tweed and
grey skin; Miss Argentina sea-green gown, sash, tiara; the Deans slate and hot pink; the Girl Scout green; the dead grey-tinged
with one strong colour each. **New fields the wiring job must teach the engine**: `pattern` (stripes), `skirtFull`, hairdo
`wild`/`long`, extras `brimhat`, `veil`, `tiara`, `tophat`, `glasses`, `chain`.

**Blocking** (`beetlejuice-blocking.json`, the waypoint format: `{track: item id, at, x, z, y?, dwell?, facing?, off?, door?,
do?, move?, mirror?}`, stage frame): 24 people, 7,432 waypoints. Entrances and exits through each picture's openings (the
house's front door, kitchen door and stair; the attic's trapdoor; the closet's spiral door; the bedroom's two doors; the
netherworld's frames; the graveyard's gate and hill gaps; the wings in front of the sets). Walks are routed on a 0.2 m grid of
each scene's free floor (A* round furniture and walls, measured off Jack's models); a repair pass moves any spot two people
would share. **The 20 numbers** (`numbers`): leads downstage, the chorus through formations (line, two lines, wedge, arc,
diagonal, clusters, circle) changed every 16 counts with 4 counts of travel, moves from the page's dance library (`DANCE`:
step-touch, grapevine, kick, jump, spin-half, arm-sweep, sway, clap…), partners facing each other (Adam & Barbara, the Deans,
Charles & Delia, Beetlejuice & Lydia, six ensemble couples at the wedding). **Lifts are not done** (the engine has none).
The bows: ensemble in two groups, then featured, then the principals, Beetlejuice last; the company bow; back behind the
curtain line under the confetti as the curtain comes in.

**Company** (`beetlejuice-company.json`): crew 35 (stage management 3, deck 8 incl. automation, flys 3, electrics 6, sound 2,
wardrobe and hair 9, props and effects 4) with where they work; a 12-piece band for the pit; front of house 26 (house manager,
box office 3, ticket takers 4, ushers 12, bar 4, merchandise 2); the calls (as the Understudy's).

## The checks

`python tools/beetlejuice-check.py` (all pass): the show file tiles both acts and sits inside the recordings; the envelope is
the recording's length; every set cue's item + at equals its T; at the middle of every item its scene's pieces are in and no
other set is; `scenery.js` agrees on every piece's axis and travel; all 97 light cues resolve and agree; every waypoint inside
its item, time increasing, nobody faster than 3.2 m/s; sampled every 2 s through the show: **nobody standing in a wall, a sofa
or the coffin, nobody within 0.42 m of anyone standing, nobody outside the centre seats' view**; walks crossing a blocked cell
2.6 % of samples (corners the grid rounds; reported); every costume reference resolves; nobody in a number without a move.

## Files

`tools/beetlejuice-optimise.py`, `-audio.py`, `-palace-looks.js`, `-show.py`, `-cues.py`, `-floors.py`, `-people.py`, `-check.py`;
`assets/beetlejuice/models/*.glb`, `scenery.js`, `palace-looks.json`, `floors.json`, `CREDITS.md`;
`assets/beetlejuice-show.json`, `-lighting.json`, `-blocking.json`, `-costumes.json`, `-company.json`, `-env.u8`;
`beetlejuice-preview.html`. Regenerate in this order: optimise → audio (needs the local recording) → show → cues → floors →
people → check.

## The wiring job — step by step

1. **Show times: OPEN for Jack.** Not decided here (the Understudy and Hamilton have theirs). The evening is 2:29:02 from the
   first GO; the house opens 30 minutes before (the Palace's pre-show picture: house at 15, the sign lit in its own colours, the frame
   blue, the pre-show music).
2. **Space** (with the backstage helper's work): the rear stage, the SL bay and the SR bay above — or Jack's ruling on scaling.
3. **Register the production** on Carol Morsani (a `PRODUCTIONS`-style entry, lazy like Theatre 2's: nothing fetched until the
   camera nears the hall): `show: 'assets/beetlejuice-show.json'`, `lighting`, `blocking`, `costumes`, `company`.
4. **The set**: load `assets/beetlejuice/scenery.js`, `build(THREE, {gltfLoader})`, add `api.group` under `CMH.root` (same frame:
   no offset); every frame `api.apply(stateAt(T))` (the preview's `setStateAt` is the reference). Fly Morsani's house curtain
   out as now (`CMH.curtainFly`). The models are MeshStandard and want the rig's light; the set's own painted pieces too.
5. **Flying**: Morsani's linesets are not in the model. Needs, downstage → upstage (scenery z): sign 1.6 (an 8.5 × 4.0 m lit panel:
   ~400 kg, my estimate), show curtain 2.0 (≈420 kg, the Palace's `wt`), roof ~3.0–6.1 (a flown set: two
   linesets or a hoist pair, 1–2 t), netherworld 3.0–7.4 (frames, light), exterior 3.0–5.5 (two linesets), backdrop 13.6
   (240 kg), sky 13.0, the rear-stage black 16.1; four electrics at 2.6, 5.8, 9.0, 12.2 trimmed 13.6. Out trims: cloths'
   bottom 12.6, flown sets' bottom 13.2, the curtain 12.6, the sign +9.0. Weights are my estimates except the Palace's two.
6. **Tracks**: the house wagon on z (14 m, rear stage ↔ face 3.0), the attic on x to SL, closet on x to SR, the bedroom x then z,
   the hills and the grave on x. Speeds in `pieces`.
7. **The rig**: map `rig.units` positions onto Morsani's real ones (FOH bridge, the four electrics, booms, the booth's three
   spots — midtown.html builds that booth), then play `show.cues` with the Understudy's lighting engine (full looks, no
   tracking needed). Add the cue fields the engine lacks: `portal`, `signCol`, `neon`, `fx` (the audience-rig patterns,
   frame-dt only), `confetti`, `house`, `lobby`.
8. **Sound**: look for `assets/audio/local/bj-*` by the folder listing as the Understudy's closing songs are found (no 404s, nothing
   on Pages); the playing file is the clock (`T = offset + currentTime`); absent, a silent clock. **Never commit them.**
9. **The people**: the automatic actors' engine with `beetlejuice-blocking.json` (convert `track` item ids to engine track ids as
   `understudy` does with `trackIds`), `move` through `DANCE`, costumes with the new fields above.
10. **Crew, band, front of house**: `beetlejuice-company.json` for the day-of-the-show job.
11. Run `tools/beetlejuice-check.py`, then look from the centre seats at every scene, as the preview does.

## What is weak or unverified

- **Song boundaries and titles are my reading**, not heard; tempos are weak estimates. A listen with the preview's `?audio=1`
  (Jack's files in `assets/audio/local/`) is the fix.
- The bodies in the preview are a sketch (capsules, a lathe skirt, procedural moves); the page's own jointed bodies will look
  different. Moves are named for the page's library and only approximated in the preview.
- The preview's light is one real light per group; beams only for movers. It shows the looks' colours and levels, not the
  rig's focus.
- The roof's fused figure stays; the sign copies the real production's (Jack's RULING AV).
- The rear stage and bays are requirements, not checked against the backstage helper's work (not visible to me).
