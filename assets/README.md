# assets/

Delivered set models go here: `bj-<set>.glb` (and `bj-dress-<dressing>.glb`), modelled to `docs/MODELING.md`.
A missing file is a NORMAL state — the game falls back silently and the built stand-in keeps playing.
Each delivered model lands via its own PR: scaled, placed, walkables wired, budgets verified, suites green.

## Three productions at once (2026-12-22): what plays, and whose it is

Since 2026-12-22 the plain page is THE SIDES (`midtown.html`): Hamilton in house 1 and The Heist at Pemberton's in Theatre 2 on
the Midtown side, The Understudy on the Van Wezel side. The licences in one place:

- **Hamilton** plays from `archive/hamilton/` (its section below and `archive/hamilton/ARCHIVE.md`). Its set and lighting rig
  remain **ETC's, from the Hamilton Programming Project: non-commercial** (Rod Lemmond's model of David Korins' design); the
  fixtures' models in `fixtures/` as their own entries say. Its music is never in the repository: the owner's own copy of the
  cast album (`audio/hamilton-soundtrack.mp3`) is **local only**, git-ignored, never committed; the public site falls back to
  the official YouTube uploads, played by YouTube's own player.
- **The Heist at Pemberton's** (Theatre 2): its 33 recordings (`audio/pembertons/*.mp3`: songs and spoken clips) are **the
  owner's own**, made for this project, and committed as The Understudy's are; its set (`pembertons/scenery.js`) is the project's
  own code; its textures are **CC0** (Poly Haven), each listed in **`pembertons/CREDITS.md`**.
- **The Understudy** (the Van Wezel): its section and its recordings' section below.
- **Shared by every production's people** (they live under `understudy/` but are not that production's): the smooth body
  (`understudy/body/smooth-body.json`, made in code by `tools/smooth-body.py`: the project's own) and the recorded movement clips
  (`understudy/anim/`, Quaternius' Universal Animation Library, **CC0**; its licence file is beside them).
- **Local only, the owner's own copies, never committed** (git-ignored; `git ls-files` before every commit): the Hamilton
  soundtrack above, and the two closing recordings The Understudy plays at the end (`audio/local/und-closing-1-sarajevo.mp3`,
  `und-closing-2-wizards.mp3`; another band's commercial recordings). The page finds them by the folder's listing, so a copy
  without them asks for nothing and logs no 404; on GitHub Pages it asks for nothing at all.

## The street's fill (2026-12-21, branch `street-fill`)

`street/fill-atlas.jpg` — the materials of the infill between the Van Wezel and Carol Morsani Hall and of the pavements'
furniture (THE STREET'S FILL in `midtown.html`), built by `tools/street-fill-atlas.py`: **CC0** brick, sandstone and plaster
from Poly Haven and four maps already in `understudy/textures/`, plus drawn ones (the project's own). Every source, author
and licence is in **`street/CREDITS.md`**. The lettering on it is drawn by the page: text only, no logo or artwork of any
real production.

## Beetlejuice in Carol Morsani Hall (prepared 2026-12-21; wired into the page 2026-12-22: THE FOURTH HOUSE: BEETLEJUICE)

Nothing new was downloaded for the wiring: the hall's fixtures, the deck, the blinders and the costume pieces (stripes, veil, tiara,
hats, wild hair) are built in code.

Carried over from the Palace's Beetlejuice (gms-theater); `docs/beetlejuice-production.md` is the manual, `beetlejuice/CREDITS.md`
the credits.

- `beetlejuice/models/*.glb` (7 files, 30.3 MB) — **Jack's own set models**, made by him with the Meshy AI tool for the Palace
  (gms-theater `docs/superpowers/specs/2026-08-12-his-sets-into-the-house-design.md`: "his seven .glb files … out of Meshy";
  `tools/models.js` there names each Meshy export), shrunk here by `tools/beetlejuice-optimise.py`. The Palace's docs record no
  licence for the Meshy output: **unknown** beyond "Jack's". The sign is modelled on the real production's sign by his own ruling
  there (RULING AV, "make the sets look as close to the real stuff as you can get it").
- `beetlejuice/scenery.js`, `beetlejuice/palace-looks.json` (the Palace's own light plot as data), `beetlejuice/floors.json`,
  `beetlejuice-show.json`, `-lighting.json`, `-blocking.json`, `-costumes.json`, `-company.json` — the project's own (written by
  `tools/beetlejuice-*.py`). The people are made here: roles only, no performer's name.
- `beetlejuice-env.u8` — a coarse loudness envelope of the recording (derived data, no audio).
- `audio/beetlejuice/act1.m4a`, `act2.m4a`, `preshow.mp3` (181.6 MB) — **a commercial recording of the show, committed by
  RULING GW** (Jack, 2026-12-21: "just do it how the old game did it for the sound", following gms-theater's RULING BI; it covers
  this recording only — Hamilton's soundtrack and the Understudy's closing songs stay local only). Jack's copies, the Palace's
  files unchanged. The git-ignored `audio/local/bj-*` copies are read second.

## Archived: the Hamilton production (2026-12-19)

Jack: "can you get rid of all the hamilton stuff and decorations. dont delete them fully save them somewhere"; "Everywhere in
the game". Every `hamilton-*` file described below, the King George announcement and the exit music are now in
**`assets/archive/hamilton/`** (the two recordings in its `audio/`), moved with `git mv`; `midtown.html` ships with no
production and fetches none of them. `assets/archive/hamilton/ARCHIVE.md` lists every file, where it was, and the one-line
switch that brings the production back. The entries below are kept as they were written: read `assets/hamilton-…` as
`assets/archive/hamilton/hamilton-…`.

`build-textures/` (`brick.png`, `plank.png`, `post.png`, `rail.png`) — the four maps of Build mode's `set:` looks, copied out
of the archived `hamilton-set.glb` (this project's own generated brick and wood, `tools/blender/hamilton_set.py`; not ETC's
geometry). Fetched only when no production is loaded: Jack's own pieces in house 1 wear `set: post` and `set: rail`. `brick@grade-0.5-1.12.png` is
`brick.png` graded ahead exactly as the page grades it (`gradeBrickMap`), written by `python tools/presize-textures.py`.

## The Understudy (2026-12-19 on: the shipped production)

- `understudy-*.json` — Jack's own musical as data (running order, set, lighting, blocking, choreography, crew and cast,
  costumes, house dressing). The project's own work; no lyric is in any file (`docs/superpowers/specs/2026-12-19-the-understudy-design.md`).
- `understudy/scenery.js` — the set and the house dressing, built in code (the project's own). Its textures and models are
  third-party, all **CC0 1.0** (Poly Haven and ambientCG): two models (`metal_office_desk`, `plastic_monobloc_chair_01`, both
  Poly Haven) and 14 texture sets (`acg_Bricks088`, `acg_Metal009`, `acg_Rubber004`, `acg_SheetMetal001`, `acg_Snow014`,
  `black_painted_planks`, `dirty_carpet`, `hessian_230`, `metal_plate`, `painted_metal_shutter`, `plywood`, `rubber_tiles`,
  `velour_velvet`, `wood_floor_worn`). Every one, with its source and author, is in **`understudy/CREDITS.md`** (and
  `understudy/models/manifest.json`); CREDITS also keeps the rows of the models and the seven texture sets evaluated and then
  removed, which are not in the repository.
- `audio/understudy/*.mp3` (41 files) — the production's recordings; see "The Understudy's recordings" below.

## The Understudy's recordings (`audio/understudy/`, 41 files)

**Made for this project by the owner (Jackscreations21) with Claude**, and COMMITTED (`.gitignore` excepts this folder; his
Hamilton soundtrack still never is). What they are:

- `und-01` … `und-19` (19 files) — the musical numbers;
- `und-spoken-act1-scene1…9`, `und-spoken-act2-scene1…6` (15 files) — the spoken scenes between them;
- `und-pre-01` … `und-pre-07` (7 files) — the house music before the show and in the interval.

How they were made:

- **Instrumental parts** were rendered from MIDI with the **GeneralUser GS** SoundFont by S. Christian Collins (the copy used carries v2.0.3, licence v2.0)
  (http://www.schristiancollins.com). Its licence (v2.0) allows use "without restriction for your own music creation,
  private or commercial", and says the samples it contains allow full use in music production, recordings sold for profit
  included. The author also notes he cannot be fully certain where every sample came from (see the licence's own text,
  shipped beside the SoundFont). The SoundFont itself is not in this repository; only the rendered audio is.
- **Sung vocals** were generated with **ACE-Step 1.5**.
- **Spoken scenes** were voiced with **Kokoro TTS**.
- **Not confirmed here:** the licence terms of ACE-Step 1.5 and of Kokoro (its model and voices) for generated output were
  not checked when this section was written (2026-12-20) — read each project's own licence before anything here is sold or
  distributed beyond this repository.

What is in them:

- Every number is an **original composition** for *The Understudy*, or a **public-domain tune** in a new arrangement: the
  house music is carols and classics (Carol of the Bells, God Rest Ye Merry Gentlemen, Pachelbel's Canon in D, Ode to Joy,
  Für Elise, O Come O Come Emmanuel, What Child Is This), and `und-11` is built on Beethoven's Fifth.
- **No Trans-Siberian Orchestra recordings or arrangements are included.** The script cues two real recordings after the
  show ("Christmas Eve/Sarajevo 12/24" before the bows, "Wizards in Winter" after them); they are another band's commercial
  recordings and are deliberately NOT in the repository and NOT distributed with the game. The owner plays his own copies:
  LOCAL ONLY, in the git-ignored `audio/local/` (`und-closing-1-sarajevo.mp3`, `und-closing-2-wizards.mp3`, on his machine
  and never committed), or two files he picks in the Show panel ("Choose my two closing songs…"), read from his disk and
  remembered in his browser, never uploaded. Without them the game plays nothing there, as before (THE CLOSING SONGS in
  `midtown.html`; `docs/understudy-show-format.md`, `closing.note`).
- No lyric text is in any data file (the spec, `docs/superpowers/specs/2026-12-19-the-understudy-design.md`).

## The magic show's music (`audio/magic-show/`, 25 files)

**Made for this project with Claude**, and committed (`.gitignore` names each file). Every one is an **original composition**: no
existing tune, score or recording is used, quoted or arranged. No voices, no words. How they were made and how to use them:
`docs/magic-show-music.md`; the list, tempos and hit times: `audio/magic-show/underscore.json`.

- **The instruments** were rendered from note lists with the **GeneralUser GS** SoundFont by S. Christian Collins (licence v2.0)
  (http://www.schristiancollins.com), on the same terms and with the same caveat as The Understudy's instrumental parts above. The
  SoundFont itself is not in this repository; only the rendered audio is.
- The sub pulses, booms, ticks and risers are computed in code.

## Third-party models

`midtown-auditorium.glb` — NOT yet wired into the game. Built from `source/midtown/scene.gltf` by
`tools/blender/midtown_theatre.py` (screen removed, brown proscenium recoloured to the walls' grey,
speakers decimated). Credit, required by its licence:

> This work is based on "Midtown Atlanta Auditorium - Photogrammetry (HD)"
> (https://sketchfab.com/3d-models/midtown-atlanta-auditorium-photogrammetry-hd-b5736d651f6347d8a1e146b1ce0ca1eb)
> by Cody Setchfield (https://sketchfab.com/SMOUSE) licensed under CC-BY-4.0
> (http://creativecommons.org/licenses/by/4.0/)

`hamilton-set.glb` — WIRED IN (RULING FE, 2026-10-11): `p5i` fetches it when HAMILTON loads and
it replaces the hand-built stand-in. Built by `tools/blender/hamilton_set.py` from the set model
inside ETC's *Hamilton Programming Project* (the `Hamilton Full Set` COLLADA inside the show
file's `working.a3d`): Rod Lemmond's model of David Korins' scenic design, with the theatre's own
proscenium, borders and floor stripped out, five generated materials, 68k triangles. ETC releases
the project for **non-commercial use only** (see its Project Guide) — keep that in mind if this
repository ever goes public. The source file is not committed; the script names where it lives.

`hamilton-rig.json` — NOT yet wired into the game. Generated by `tools/hamilton-rig.py` from the
patch of the same ETC *Hamilton Programming Project* (`Scene/Patch.json` and `Scene/Fixture.json`
inside the show file's `working.a3d`): every lighting unit ETC patched, with its place and aim in
the frame of `hamilton-set.glb`, plus six placed by hand. Derived from the same pack, so the same
**non-commercial** licence applies. The pack is not committed; `docs/HAMILTON-RIG.md` says how to
regenerate the file.

`hamilton-eos.json` — NOT yet wired into the game. Generated by `tools/hamilton-cues.py` from the Eos
Nomad CSV export of the same ETC *Hamilton Programming Project* show file: its patch, groups, presets,
palettes, effects and the real cue list (shape: `docs/hamilton-cues-format.md` section 1). Derived from
the same pack, so the same **non-commercial** licence applies. The CSV is not committed; the script
names where it lives.

`hamilton-show.json` — the whole of *Hamilton* as a timed cue sequence for `midtown.html`'s show player:
the cast album's 46 tracks, and 910 cues each placed at (track, seconds into it) — the 124 real cues of
`hamilton-eos.json` by number, and 786 marked `"real": false` that are a RECONSTRUCTION in Binkley's own
groups, presets and palettes (shape: `docs/hamilton-cues-format.md` section 2). Built by eight agents
against time-synced lyric data that is NOT in the repo; the file holds no lyrics. Built on the same
pack's data, so the same **non-commercial** licence applies. The album audio is never committed: the
player plays the owner's own files from his machine.

`mannequin-woman.glb` — WIRED IN to `midtown.html` (RULING FF, 2026-10-12): the body every automatic actor
wears. Made by `tools/mannequin-glb.py` from `standing-woman.stl`, a file **Jack supplied** (binary STL, 158,010
triangles, from his Downloads; not committed): 1.65 m, metres, Y up, feet at y 0, facing +Z, quadric-clustered
to 18,096 triangles, one material. **Its licence and origin are unknown** (the STL's header says only "MW 1.0
1219062 US") — find out before this repository goes public or anything here is sold.

`mannequin-woman-rig.glb` — WIRED IN to `midtown.html` (RULING FS, 2026-10-13): the same body cut at her joints into
fifteen rigid parts, a node per part with its origin at its joint (pelvis → spine → head, thigh → shin → foot, upper arm →
forearm → hand; `_L` is her left, +x), each with a liner under its cut rims and a joint ball. Made by
`tools/mannequin-rig.py` from `mannequin-woman.glb` (no STL needed; deterministic): 23,156 triangles, 451,116 bytes. The
same unknown licence as the body it is cut from.

`hamilton-blocking.json` — the automatic actors' paths and the props for `midtown.html` and `blocking.html`
(RULINGS FF–FR; shape: `docs/hamilton-blocking-format.md`). Positions are in the frame of `hamilton-set.glb`, times on
the show player's clock (album track, seconds into it). GENERATED by `tools/blocking/` and `tools/blocking-merge.py`
(FO). Ours, no third-party content.

`props/picnic-table.glb`, `props/street-lamp.glb` — prop models (RULING FU): an A-frame picnic table with attached
benches in a dark red-brown stain (1.8 × 0.75 × 1.56 m, 240 triangles) and an iron street lamp with a glowing lantern
(0.56 × 3.17 × 0.44 m, 300 triangles). BUILT, not downloaded: `python -I tools/props-models.py` writes both
(standard library only, deterministic). Ours, no third-party content. Named by a prop's `model` in
`hamilton-blocking.json`; the page scales each to the prop's size.

`hamilton-pools.json` — the person lights (specials, and units at zoom ≤ 18.5°) lit in every cue and where they land,
for `blocking.html` (RULING FP). Slimmed by `tools/blocking-pools.py` from a per-cue dump of `midtown.html` (session
scratch); a snapshot of the cue data it was dumped from. Derived from our own engine and the ETC rig data.

`van-wezel-hall.glb` — WIRED IN to `midtown.html` (THE THIRD HOUSE: VAN WEZEL HALL, 2026-10-24). **Van Wezel Hall model:
made for this project** (by another Claude session, for Jack; its 49 images are procedural noise textures). The committed
file is the shrunk copy, made by `tools/van-wezel-optimise.py` from Jack's `van-wezel-hall_1.glb` (11.7 MB, 964 meshes,
318 materials, in feet): metres, turned to the page's convention (upstage +z), the site round it dropped (grounds, bay,
parking, road, palms), merged to 57 meshes by region and look, welded — 109,782 triangles, 45 images, 7.4 MB. Re-run the
script on a new source to redo it.

`carol-morsani-hall.glb` — WIRED IN to `midtown.html` (THE FOURTH HOUSE: CAROL MORSANI HALL, 2026-10-26). **Carol Morsani Hall
model (the Straz Center, Tampa): made for this project** (by another Claude session, for Jack; its images are its own
textures). The committed file is the shrunk copy, made by `tools/carol-morsani-optimise.py` from Jack's
`carol-morsani-hall.glb` (27.2 MB, 2,561 meshes, 43 materials, metres): turned to the page's convention (upstage +z), the
site, the skyline picture and the marked-out booth dropped, the light baked into byte vertex colours, merged to 22 meshes by
region and look, the seats' 3,203 box triples kept as collision with a seat table in the scene's extras — 303,790
triangles, 15 images, 12.1 MB. Re-run the script on a new source to redo it.

`carol-morsani/backstage.js` — Carol Morsani Hall's back of house (THE FOURTH HOUSE: BACKSTAGE, 2026-12-22), written for this
project; all its geometry is made in code. It downloads nothing new: its image textures are the CC0 library already in
`understudy/textures-s/` (Poly Haven and ambientCG, listed in `understudy/CREDITS.md`: black painted planks, plywood, velour
velvet, dirty carpet, worn wood floor, painted metal shutter, hessian, lacquered cherry; ambientCG SheetMetal001,
Metal009, Fabric079, Leather027, Bricks088, PaintedWood006B, Rubber004); its block, concrete, vinyl tile, velour, signs,
posters (made-up shows, no real brand) and boards are drawn on canvases. `docs/carol-morsani-backstage.md` is its manual.
