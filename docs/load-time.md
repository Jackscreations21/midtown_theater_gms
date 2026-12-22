# Load time and lag spikes (2026-12-22, branch `faster-load`)

Jack: "it takes forever to load", then "its also lagging really bad somtimes". Measured with `tools/load-time.py` (one load a
run) and `tools/lag-hunt.py` (minutes of frames a run), both on headless Chrome with the laptop's RTX 5060 (ANGLE / D3D11), a
fresh profile each run, the page served by a local server that answers like GitHub Pages (gzip for text and `.glb`, ETag,
`max-age=600`) or by the Pages site itself.

**Read every time here with this in mind:** the laptop was shared with eight other helpers' Chromes and builds the whole time
(CPU at ~75 %, 59 Chrome processes when checked; it ran out of memory twice during this work). The same page loaded twice in a row
differed by up to 50 %. Bytes and the costs found inside one load are solid; a single wall-clock time is not.

## How the time is counted

| mark | meaning |
|---|---|
| paint | navigation to the first contentful paint (the loading card's words) |
| ready | the houses built (`bootStart`): the engines running, the card still up saying what is left |
| shown | the card gone: the first walkable frame |
| settled | the last request ended or the last long task (> 50 ms) ended, whichever is later (8 s with neither after) |

"Cold" is a fresh profile (an empty cache, **not** a disabled one: a disabled cache counts the page's own prefetches twice); the
Van Wezel side cold is the plain page, then `MIDTOWN.portal.go('vw')` with the cache emptied first; "cross" is the same with the
cache kept (what Jack does). "Warm" is a second load in the same profile within ten minutes (nothing asked of the network).
"50 Mbit" is CDP throttling: 50 down, 10 up, 20 ms.

## What GitHub Pages serves

- Everything compressible gzipped, **the GLBs too** (`midtown-auditorium.glb` 13.6 MB → 9.4 MB on the wire); JPEG / PNG / MP3 as
  they are.
- `Cache-Control: max-age=600` and a weak ETag `W/"<deploy time>-<size>"` on every file. Within ten minutes of a visit nothing is
  asked for. After that, everything is revalidated, and **after any merge every file has a new ETag and is downloaded again in
  full** (24 MB for Midtown, 51 MB for the Van Wezel side before this branch). With merges many times a day, almost every visit
  Jack makes is a cold one. Only a service worker (or a host with real cache headers) could change that; not done here.
- The page asked the Pages domain's root for `/favicon.ico` every visit (a 404 outside the repository): now a `data:` icon.

## The numbers

Midtown is the plain URL (house 1's back of house). "before" is `origin/main` at the time (after #128–#130, served as
`midtown-base.html` from the same folder), "after" this branch, one run each, interleaved.

| case | before: paint / ready / shown / settled (s) | after: paint / ready / shown / settled (s) | MB on the wire before → after |
|---|---|---|---|
| Midtown, local, cold | 2.3 / 9.9 / 17.6 / 18.2 | 0.6 / 9.4 / 14.4 / 18.1 | 24.1 → 24.1 |
| Midtown, local, warm | 0.1 / 7.3 / 10.7 / 14.0 | 0.1 / 7.9 / 15.0 / 16.0 | 0 → 0 |
| Midtown, local, 50 Mbit, cold | 0.5 / 11.7 / 15.0 / 18.0 | 1.2 / 13.8 / 21.0 / 21.0 | 24.1 → 24.1 |
| Van Wezel side, local, cold (cache emptied) | 0.2 / 4.3 / 14.0 / 14.0 | 0.3 / 6.5 / 19.6 / 19.6 | **51.2 → 37.1** |
| The crossing (cache kept): go() → card gone | 25.4 | 24.3 | **32.0 → 17.9** |
| Midtown, Pages, cold | 0.9 / 8.4 / 12.2 / 15.4 | (not deployed) | 24.9 |
| Midtown, Pages, warm | 0.1 / 6.9 / 11.8 / 15.5 | | 0.8 |
| Midtown, Pages, 50 Mbit, cold | 0.7 / 12.7 / 17.0 / 20.2 | | 24.9 |
| Van Wezel side, Pages, cold | 0.6 / 13.2 / 25.4 / 25.4 | | 57.3 (cache disabled: counts prefetches twice) |
| The crossing, Pages | 18.1 | | 32.0 |

A later cold load of the Pages site took 105 s: one request (`hamilton-set.glb`, 3.6 MB) took 88 s on the wire. Pages can
stall like that; the page waits for every file before it lets you in.

**What the table says:** the wall clock moved by less than the machine's own noise, either way. What did change for certain:
the Van Wezel side's first visit is 14 MB lighter and its crossing 14 MB lighter (on a 25–50 Mbit line, 2–5 s), and the
stalls named below are gone from the profiles. On this laptop the load is CPU- and GPU-bound, not network-bound: the Midtown
page is ~10 s of main-thread work and ~3–7 s of shader linking whatever the line.

### Every request (Midtown, cold)

145–148 requests, 24 MB on the wire, 59 MB decoded. The big ones: `midtown-auditorium.glb` 9.4 MB (13.6), `carol-morsani-hall.glb`
4.4 (12.1), `archive/hamilton/hamilton-set.glb` 3.6 (7.1), `van-wezel-hall.glb` 2.0 (7.4), `midtown.html` 1.5 (4.4), Hamilton's
show / blocking / costumes / Eos JSON 0.9 (6.6), the fixtures 1.5, three.js 0.2. All of them are asked for in the first 1.3 s
(the head's preloads, bootPrefetch); locally they are all in by ~2 s, on Pages by 6–11 s. The Van Wezel side adds The
Understudy: 187–223 pre-sized maps (`textures-s`, 7–13 MB), 67 kit models (2.7 MB), and until this branch the kits' 18
original maps (`assets/understudy/textures/`, 23.5 MB, asked for at ~15 s, waited for behind the card). The full lists are in
`.claude/loadtime/runs.jsonl` of the worktree (one JSON line a run, `reqs`).

### Where the main thread went (the five biggest costs)

From the CPU profiles of a cold Midtown and a cold Van Wezel load (`--prof`):

1. **Building the houses in one task: 3.3–6 s** (`(async)` at the start-up: `vwCutBox` 0.6–1 s, the booths' and stairs' measuring
   rays `cast`/`floorAt` 0.5 s, `buildCollider` 0.3 s each time, `buildVanWezel` 1.1–1.4 s, `buildCarolMorsani` 0.8–1.3 s,
   `gradeSetBrick` 0.6 s). Already cut twice before (TRAPS: the load pass, the second load pass); what is left is real work done
   once. Splitting it over frames would not shorten it.
2. **Shaders: 3–7 s of linking behind the card** (cold shader cache; ~3 s warm) and 0.5–2.1 s compiled on the main thread for
   the first picture (`bootStill` drew before compiling: now `compileAsync` first).
3. **Texture uploads: 1.5–2.8 s** (`texSubImage2D`): the scan's six 4096 px maps and The Understudy's maps.
4. **Read-backs waiting for the GPU: 2.4 s** (`getImageData` on GPU canvases: a grey wear map, the fur, the procedural bumps):
   now CPU canvases. The fur itself still draws for ~1 s (81,000 strokes).
5. **The collision grid rebuilt for each arrival: 1.5–1.8 s in total** on the Van Wezel side (`buildCollider`, 6–8 times).

## What changed

- **The kits' maps pre-sized** (`tools/presize-textures.py`, section `kit`; `utexMap`): at most 1024 px (the 1k maps keep their
  size, the four 2k maps are halved), JPEG q95 4:4:4: 23.5 → 8.7 MB, and prefetched with the set's. The kits are hand props
  and small pieces at 1.5–6 repeats a metre.
- **Read-back canvases on the CPU** (`willReadFrequently`): the fur's height, the scenery's grey wear map and procedural bumps. (The Van
  Wezel ceiling's 16 px colour sample is left on the GPU canvas: a CPU canvas averages a map's pixels a little differently, and
  that sample sets the ceiling's colour.)
- **The first picture compiled off the thread** (`bootStill`: `compileAsync`, then draw).
- **No /favicon.ico 404** (a `data:` icon).
- **Lag:** the warm-up's program keys kept per material; the warm-up handing its stand-ins over a few at a time once the page is
  up (`PERF_WARM.slice`, 6 ms a frame); front of house warmed hidden with the worklights' patch before it is shown.

## Not changed, and what it would take

- **The scan's 4096 px maps.** Halved to 2048 they were 4 MB lighter on the wire and a quarter of the upload, but visibly softer on
  the near seats from the stage with the house light up (`load-scan-compare-closeup.png`): not the same look, so kept.
  **KTX2 / Basis** would keep 4096 sharp, upload ~5× faster and use ~¼ of the GPU memory: needs `toktx` (KTX-Software 4.3,
  github.com/KhronosGroup/KTX-Software releases, Windows installer ~12 MB) or `gltf-transform` (npm `@gltf-transform/cli`, ~40 MB
  with its dependencies, `npx`), and three's `KTX2Loader` + its Basis transcoder from the same jsDelivr version (~0.5 MB fetched
  at run time).
- **Geometry compression** (meshopt): the three halls are 33 MB decoded, 16 MB on the wire; meshopt would make them ~6–8 MB with
  faster parsing: `gltfpack` (npm `gltfpack`, ~2 MB) or `gltf-transform`, and three's `MeshoptDecoder` from jsDelivr. Every
  measured cut and ray in the build reads these meshes, so it needs the checks run against the packed models.
- **A service worker** caching the big, rarely-changing files by content (the halls, the Hamilton set) so a merge does not
  make every visit cold. No download; a design decision (it can serve stale files if done wrong).
- **The fur** could be two files instead of 1 s of drawing.

## Lag spikes

`tools/lag-hunt.py`: a fresh load per scenario, then every frame over 33 ms logged with what was in it (GL work, files that
arrived, console lines, the CPU profile's functions, new programs). A slow frame whose profile samples cover under 40 % of it is
"starved": the page was not running (the machine was busy elsewhere). `hitch` = over 33 ms and over 3× the median of the 61
frames around it.

| scenario (window) | before: median / p95 ms, frames > 33 / > 100, worst | after: median / p95, > 33 / > 100, worst |
|---|---|---|
| Broadway, 7:40 pm, audience queueing (180 s → 90 s) | 18.9 / 34.5, 497 / 71, 630 ms | 19.6 / 24.4, 40 / 3, 216 ms |
| Walk: Broadway → lobby → house 1 at 1.4 m/s (120 s) | 12.2 / 27.3, 204 / 41, 838 ms | 7.2 / 18.0, 46 / 7, 626 ms |
| House 1: doors to curtain and the first number (300 s → 180 s) | 21.7 / 44.7, 922 / 174, 4,180 ms | 12.9 / 16.7, 24 / 0, 54 ms |
| Theatre 2: arriving, the audience in, the curtain (300 s → 180 s) | 19.0 / 25.3, 327 / 88, 3,686 ms | 12.1 / 18.5, 58 / 15, 1,620 ms |
| The crossing to the Van Wezel, the frames after (60 s) | — | 7.6 / 9.9, 5 / 0, 44 ms |

(The Van Wezel, Carol Morsani and booth runs were stopped when the laptop ran short of memory and were not repeated.)

**Causes, ranked** (every slow frame, all scenarios):

| cause | before: frames / ms | after: frames / ms |
|---|---|---|
| drawing (render passes waiting in GL calls) | 1,356 / 149,404 | 141 / 7,715 |
| starved (the page not running: the machine busy) | 468 / 31,643 | 1 / 35 |
| a shader linked in the frame | 8 / 9,164 | 19 / 6,200 |
| garbage collection | 28 / 3,304 | 0 |
| the warm-up's scan | 15 / 3,088 | 2 / 120 |
| people built in a frame (`smoothBody`) | 1 / 1,691 | 0 |
| the audience's grid (`mdaGridStep>rayDown`) | 6 / 565 | 7 / 598 |

**What the numbers suggest.** The "before" runs were taken while the other helpers were busiest; nearly all their long frames
are the render passes sitting in GL calls or the page not running at all, with the median 19–22 ms. The "after" runs, the same
page plus small fixes, had the median 7–13 ms and almost none of those. A page bug does not come and go with the machine's
load; contention does. **Most of the "lagging really bad" seen while the helpers worked was very likely the helpers** (eight
Chromes drawing at up to 165 frames a second on the same GPU). What is the page's own, and stays:

- **Theatre 2 on arrival**: was one 3.7 s frame (building its set and 124 programs' sources at once); now the worst is 0.54 s
  (the set's own build), the programs spread over frames.
- **Front of house on Broadway** (new in #129): a 3.4 s frame the first time (its programs re-linked after the worklights'
  patch); now warmed hidden before it is shown (worst 0.22 s).
- **Still there:** a program linked in the frame at Theatre 2's curtain ("theatre 2: the five", 1.6 s + 0.9 s: the company's
  body material in a variant the warm-up did not make), and two on the walk ("Color_008" in the lobby, "Color_000" in house 1:
  ~0.5–0.6 s each; materials that appear the frame they are drawn). The audience's way-finding grid (0.1–0.3 s frames as an
  audience is built). Left for whoever owns those parts.

## Pictures

`.claude/progress-shots/today/` of the main checkout: `load-before-*.png` / `load-after-*.png` (the first view, house 1, Theatre 2,
the lobby; the Van Wezel side's arrival, its hall, Carol Morsani's seats), side by side in `load-compare-mt.png` and
`load-compare-vw.png`; the 2048 px scan test in `load-scan-compare-closeup.png`. The pairs match but for two: the first view's
worklight pattern on the ceiling (it moves with time), and the Van Wezel hall's upper ceiling band, bright before and dark
after. The one change that touched that ceiling (its colour sample read from a CPU canvas) was taken back out on suspicion; the
hall was NOT photographed again after that, so whether the band was that or the house lights' state is not established.
