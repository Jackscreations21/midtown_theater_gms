# Traps — bugs this codebase has actually had

Every one of these cost real time. None are obvious. Check your change
against this list before opening a PR; **add new traps as you hit them.**

## three.js r128

- **Instanced bounding spheres.** r128 sizes an `InstancedMesh` bounding
  sphere from the base geometry — 1,400 seats look like one seat at the
  origin and get culled. Widening the sphere fixes culling **and breaks
  per-instance raycasts** (same sphere per instance). Rule: things you
  must stand on keep an honest local sphere + `frustumCulled = false`;
  decorative batches get the wide sphere + `raycast = ()=>{}`.
- **`visible` is only a drawing flag.** Raycasts sail through and hit
  the geometry anyway. Scenery that is "off" also needs
  `layers.disableAll()`.
- **`camera.position` stops being world** once `VR.rig.add(camera)` —
  use `getWorldPosition` for anything comparing against the camera.
- **Orientation signs** (bitten four separate times): `rotateX(-π/2)`
  maps shape-y to world −z; `rotateY(π/2)` mirrors; a box's long axis is
  local Y. Draw a probe before trusting your mental picture.

## The stage swap

- **DOM cached on a per-stage object.** Each lineset once cached its
  table row in `ls.ui`; rebuilding the table for another stage detached
  the rows and the old stage kept updating a table nobody could see.
  Rebuild-and-requery, never cache DOM across swaps.
- **Timers and holds crossing the swap**: cue-follow timeouts, running
  scripts, held VR ropes, audio loops — all have driven the WRONG
  stage's rig after a walk. Anything live must be parked, cancelled, or
  re-based on `stageSwitch`.
- `vrClearRopes` opens only ROPE holds on purpose — a carried body or
  cart survives the stage walk.

## JavaScript / concatenated-file effects

- **`typeof` does not protect a `const` declared later in the same
  script** — it throws. Function declarations hoist across the WHOLE
  concatenated file, so early code can reach late globals. `VR` is a
  `var` for this reason.
- **Duplicate function names**: two `function damaskTex()` existed once;
  hoisting means the later part's silently wins everywhere. Grep before
  naming.
- **Never hand a shared temp to a function that writes it** (the
  aliasing trap, bitten twice): `snapQuantize`'s first line overwrites
  its argument — passing the shared `_aq2` made every "lie flat" offer
  stand pieces bolt upright. `vrTapeLine` grew its own temps for the
  same reason. If a helper writes to a vector/quat argument, callers
  must not pass a shared scratch object.
- **A flag used for two purposes will eventually mean the wrong one.**
  `userData.moves` meant both "don't freeze" and "crew keep off" — the
  jungle-gym bars were never struck. Split flags.

## VR (p9)

- **vr.js pins some buttons by LITERAL PIXEL** (the fly-page RAISE/LOWER
  rows) — shifting canvas layout silently breaks them. New screens
  should use `vrHit` META so regions are found by meaning, not pixel
  (the goods picker does this; prefer it).
- Held bodies follow the grip KINEMATICALLY — never re-parent to the
  hand. The ONE exception is the paint roller (deliberate; release
  always re-racks it, including from `vrOnEnd` BEFORE the hold drops).
- Grab arbitration is nearest-wins across classes with per-class radii —
  see VR.md. Adding a grab class means extending the cross-checks.
- **A control that exists only in the DOM does not exist in VR.** Every
  Arc door — including the two warehouse rollers that are the ONLY way
  into the Arc shed — opened solely from the `#arcDoorList` panel, so in
  a headset the whole shed (order screen, carpenters screen, both saws,
  paint rack, forklift, cart) was unreachable and nobody noticed for
  four rounds. The Palace was fine only because its shed door carries an
  `[E]` station and the VR trigger runs the same `pickAll` →`describe` →
  `useInfo` chain the crosshair does. **Anything a headset must reach
  needs a physical thing in the room**; a station is the cheapest one,
  and it serves both input paths from a single test.
- **A hold that only writes `position` cannot be turned.** The `asm`
  hold shipped that way while loose wood got the grip-relative carry, so
  every assembly the carpenters ever built — and they build LYING FLAT —
  was stuck face-up on the deck for good. When a carry rule changes,
  walk every `VR.held.kind` that carries a world object, not just the
  one in front of you.

## The crew and the carpenters (p6b/p6c)

- **`crewPutDown` DISPOSES what it holds.** The show crew carry a minted
  dummy, and put-down destroys it. A real body must never ride that
  path — real carry is `h.hands.attach` / `venueRoot().attach`
  (`carpPickUp`/`carpSetDown`), the forklift's shape.
- **A carried body cannot be `'held'`** — `updateBodies` demotes any
  `'held'` body that is not the player's to `'loose'` EVERY frame, and
  the loose settle then drags it floorward while still parented to the
  walking hand. That is what the `'carried'` state is for.
- **The settle cannot see wood under wood.** `groundAt` sees
  architecture only, so a loose piece posed on other wood sinks through
  it between frames — unless its `restH` carries the stack height
  (which is exactly what restH means: where this piece rests).
- **An `'off'` crew hand still counts as free in the assign loop.** A
  new job kind must either wake its workers or watch ghosts eat the
  queue at stale positions.
- **The finish walk must skip figures that sat the run out** — or the
  lead (through a show) and the six hands (through a carpenter call)
  parade invisibly-turned-visible across the stage at every finish.
- **`sawCut` seats the off side 0.01 off the inch grid** — a second cut
  computed off the remainder's low end snaps one inch short unless a
  pencil `tick` carries the exact mark (the tick beats the snap; that
  is its job).
- **The saw bench is cleared the moment the next job is not a cut.**
  `carpCut` decides whether to keep the remainder seated by peeking at
  `CREW.jobs[0]`, and it only knew about another `carpCut` — so the
  re-seat that turns a sheet round to rip it (a `carpFetch` with no body
  of its own) found an empty bench and both skin strips silently went
  missing: 8 pieces instead of 10, with no error anywhere. Any new job
  kind that means to carry on with what is on a bench must be named in
  that peek.
- **A sheet's cut number means different things on different axes.** A
  crosscut's schedule length is the piece's LENGTH; a rip's is its
  WIDTH. Blueprint pieces that come off a rip therefore have to declare
  `w`, and anything checking a piece against its cut has to know which
  axis the entry asked for.
- **Cut schedules that exactly consume a stick are a float knife-edge**:
  a remainder within a millimetre of `SAW_MIN` lets binary float decide
  whether the saw mints an off-cut body or bins it — and the planner's
  cap count and the saw then disagree by one. Leave a fat off-cut or
  honest scrap.

## Per-frame cost in the build system

- **A settled body used to be re-tested every single frame.**
  `updateBodies` cast a recursive raycast (`groundAt`) AND scanned the
  whole body registry (`tableTopAt`) for every LOOSE piece each frame —
  including pieces lying perfectly still. At `BUILD_CAP` that is 150 of
  each per frame to conclude nothing moved: 1.565 ms on a desktop, 11.3%
  of a 72Hz budget, and a headset CPU is several times slower. A piece
  at rest is now re-tested on a rota (`REST_ROTA`), and `grabBody` wakes
  its venue so the rota is only a backstop. **If you add a way for a
  resting piece to lose its support that does not go through a grab, it
  must call `wakeBodies`** — otherwise the piece hangs for up to a rota.
  Measure with `tools/buildload.js`, which times the STEADY state rather
  than the fall; timing pieces while they are still settling measures the
  one case that was never the problem.
- **Per-frame allocation is a lag source, not a tidiness issue.**
  `groundAt` minted two `Vector3`s a call — thousands of throwaway
  objects a second once a build was standing. GC churn shows up as
  intermittent hitching rather than steady slowness, which is exactly
  what "it lags" describes and exactly what a frame-average hides.

## Merged geometry (`mergeParts`, p2)

- **A merged mesh sits at the ORIGIN.** `mergeParts` bakes each part's
  transform into its vertices, so the parts stop existing as objects. Any
  test that located a feature by `child.position` — "the nose is the mesh
  at z < −0.1" — silently finds NOTHING once that cluster merges, and
  reports the feature missing rather than moved. Pin merged features by
  `geometry.boundingBox` instead. Cost half of Task 4 before anyone
  noticed the assertion was wrong rather than the gun.
- **Only merge what never moves, is never grabbed and is never
  recoloured.** Four things in the shed are deliberately unmerged and a
  test guards each: the saw `cutter` (slides, is a grab class), the lift
  `forks` (rides the mast, pallets `attach()` to it), the paint
  `roller.head` (p9 assigns `ro.head.material = woodMat(...)` to show the
  last dip — merging it makes every dip invisible and nothing throws),
  and the cans. Merging any of them fails silently, which is the danger.
- **Parts in one call must all carry the same attributes.** Normals and
  UVs are concatenated per part; a part missing one does not pad the
  buffer, it SHIFTS it, and every subsequent vertex gets a normal
  belonging to its neighbour. Nothing throws; the object just lights
  wrong. `mergeParts` computes missing normals per part now — per part,
  because computing them on the merged result would flatten every
  cylinder's smooth shading.
- **No negative scale.** It reverses triangle winding against the shading
  normals. r128 compensates for mirroring on a live mesh via the matrix
  determinant, but baked vertices carry no determinant, so a mirrored
  part vanishes under the default `FrontSide`.

## Neon, and curves through corners

- **`neonTube` runs a CatmullRom curve THROUGH its points, so it overshoots a
  right angle.** Drawing a rectangle as five corner points gave a frame 14.5 m
  wide from a specified 12.6, dipping 0.53 m through the deck. It is the right
  tool for an organic run of tube and the wrong one for a hard-edged frame —
  those are four merged bars, registered on `SHOW.neon` by hand so the fade,
  the mains hum and the one-in-five flicker still work.
- **A material per neon tube is REQUIRED, not a draw-call mistake.**
  `updateNeon` writes a colour into every registered mesh every frame, so
  sharing one material fades them all together. This is the one place the
  shared-material rule is inverted, and a test asserts the count.

## Measuring a video (`tools/video.js`)

- **Scene detection structurally CANNOT see a fade.** `scdet` (and
  `select='gt(scene,…)'`) score the difference between *adjacent* frames. A
  four-second fade barely changes one frame to the next, so it scores near
  zero — while every camera cut scores huge. Point scene detection at a
  recording and it hands back the EDIT, not the cue list, and the count
  looks plausible enough to believe: 723 hits on a file whose defensible
  cue count was 109. Cues come from `blackdetect` plus brightness slopes
  measured strictly INSIDE cut-free windows, never across a cut.
- **Whole-frame brightness is only a lighting measurement if the camera is
  locked off.** Check that FIRST — compare a frame's normalised layout
  against the frame five seconds later; a fixed camera scores ~0.95, a
  re-framing one scored 0.676. On a moving camera a cut to a close-up
  brightens the frame with no lighting change at all, and frame regions do
  not map to stage areas, so per-area levels are not measurable at any
  threshold. Handheld is worse than edited: a smooth zoom inside one held
  shot moves brightness and no cut detector will flag it.
- **"Measure the right thing" bites in the selection step too.** A first
  pass looking for wide shots scored frames for bright EDGES — reasoning
  that a wide shot fills the frame — and returned nothing but close-ups.
  From a seat a wide shot is the *opposite*: a lit stage inside a DARK
  proscenium surround, so the score is centre/edge ratio. The heuristic was
  backwards, not merely weak, and it looked like it was working.
- **Nothing off a video is ever committed** — no frame, clip or audio.
  `tools/video.js` caches extracted numbers to the OS temp dir. Looking at
  a picture is fine and well-precedented (the locking rail came off a
  photograph); committing it is the line.

## Tests / jsdom

- **A test that proves a function EXISTS is not a test that it is
  RIGHT.** `mergeParts` shipped with four assertions that all passed
  against FIVE deliberately wrong implementations — including one that
  drops a `clone()` and mutates the caller's cached geometry, the
  shared-cache trap this codebase has hit three times. Every input was a
  fresh `BoxGeometry`, so the non-indexed branch was never exercised and
  no geometry was ever reused. **Negative-check against a WRONG
  implementation, not merely an absent one** — "it failed before the
  function existed" only proves the name resolves. Name the wrong
  version you are killing, and check it dies.
- **`canMeshes` holds Groups, not Meshes.** A paint can is a Group: a
  shared `M.steel` body plus a band coloured from the `woodMat` cache. So
  `canMeshes[i].material` is `undefined`, and an assertion about "one
  material per can" has to aim at the BANDS. The tempting fix — merging
  body and band so the can has one material — would make the whole can
  take the paint instead of just its band.
- **`vrBuildBelt()` needs `VR.rig`, which is null outside a session.**
  `VR.rig` is only built by `vrOnStart`, off a WebXR `sessionstart` that
  never fires in a probe or a plain suite, so calling the belt builder
  cold throws `Cannot read properties of null`. Make the rig first (a
  bare named Group added to `scene` — what `vrOnStart` does with it), or
  go the full route `tests/vr.js` takes with its `FakeXR`.
- **jsdom's `MouseEvent` has no `movementX`/`movementY`** — not 0,
  undefined. The game guards to 0, so synthetic hauls do nothing and it
  looks like broken game code. Shim the event (`full14.js` has it).
- **A test PROBE template eats EVERY backslash, not just regex ones.**
  The template literal is processed once when the probe string is built,
  so `/\d/` arrives as `/d/` — and an escaped apostrophe in an error
  message (`'the first one\'s height'`) arrives as an unescaped one and
  the whole probe dies with `missing ) after argument list`, pointing at
  the eval rather than the line. Build regexes from doubled-backslash
  strings, and just reword around apostrophes.
- **And no BACKTICKS anywhere in a probe — including inside comments.**
  The probe is one template literal, so a backtick used to quote a field
  name in a comment closes it early and the suite dies at PARSE time with
  something unrelated (`SyntaxError: Unexpected identifier`). It is the same
  family as the backslash and the apostrophe, and it is easier to hit,
  because quoting an identifier in prose is a natural thing to do.
- **Test through the DOM, not the model** — a detached row still fires
  its handler perfectly well. Go through `document.querySelectorAll`.
- **Measure the right thing.** Past tests passed while wrong: a darkness
  probe swept in chandeliers 30m away through a shut door; a floor probe
  found the fly gallery instead of the stage; "is anything below zero"
  says nothing about whether a set sits on the deck (compare the SAME
  production across stages). And a weak test can be masked by a stronger
  neighbouring clamp — test the barest case (the dressed-pipe/`asmH`
  lesson).
- `tests/build.js` boots a SECOND jsdom world to round-trip the save —
  it needs `url:` on JSDOM; `about:blank` has no localStorage.
- **Indexing a material that is not an array writes a stray property and
  the test reads it straight back.** The saw test set `sheet.mesh.material[2]
  = red` to paint one face, then asserted the cut pieces carried
  `material[2] === red`. Once wood held a single material, `[2] = red`
  just hung a numeric property on the SHARED cache entry — which both cut
  pieces point at — so the assertion passed while testing nothing, and
  quietly polluted that material for the rest of the run. It never went
  red. Read and write wood paint through `woodFaces`/`woodSetFaces`; more
  generally, a test that poke-sets state it later reads back proves only
  that assignment works.
- **The set is FROZEN, so `position.x` on a scene group moves nothing.**
  `lockShowStatic` walks `SHOW.group` and sets `matrixAutoUpdate = false`
  on everything in it — scenery does not move on its own. When the mover
  arrived (RULING AP), writing `sc.group.position.x` therefore updated
  the record while the house stood perfectly still on the stage, and the
  first crossing test read `position.x` straight back and passed. The
  walkable test, which reads a **world matrix**, is what caught it.
  Anything that must actually travel needs `userData.sceneTravels` (the
  freeze skips it) *and* `matrixAutoUpdate = true` set on itself, because
  the freeze can run either side of it. **Assert world matrices, never
  `position`** — same shape as the `material[2]` false green above.
- **`updateMatrixWorld(true)` on a CHILD composes against its parent's
  stale `matrixWorld`.** Call it on the root (`scene`) instead, or a
  child of a group you just moved reports the position it used to have.
  This is what made the walkable test read a movement of exactly 0.00.
- **`SHOW.goods` is the DELETE list, not the hang list.** `showStrike`
  runs `delete GOODS[k]` over every key on it, so registering a STOCK
  good there (`sky`, `cyc`, `house`…) destroys it for every production
  that loads afterwards. Three suites went down with `Cannot read
  properties of undefined (reading 'wt')`. Only goods the show MADE go
  on `SHOW.goods`; stock goods are hung and never registered.
- **A cloth is the last thing upstage, and nothing asserted it.** The
  Beetlejuice backdrop was hung on line 8 (z −6.10) while the interior
  wall stands at −9.20 and the cemetery reaches −16.15 — the thing meant
  to BACK the show was masking it, and every suite was green. Found by a
  throwaway probe printing per-scene bounding boxes against the hung
  linesets. **Order is not enough either:** the first clearance
  assertion checked only which was upstage and happily accepted 7cm
  between a cloth and a roof, against a `drape()` that waves ±0.05.
- **Move a building and its furniture stays behind.** The Palace shed
  shifted 4.5m upstage with the back wall, but `buildCart`, both
  `buildSaw`s, `buildRack` and `buildTrash` carry hardcoded `z` measured
  against the old interior — so the layout drifted to the front wall and
  the trash drum ended up 0.1m THROUGH the brick, standing on the stage.
  Anything positioned inside a movable structure must be expressed
  relative to it.
- **A probe-scope `const` SHADOWS the game function of the same name, for every
  assertion below it, whatever arguments you pass.** `tests/beetlejuice.js`
  declared `const audLive = ()=> GROUPS.house.filter(n=>chan(n)._live).length` —
  "how many lights the audience rig holds" — 165 lines above two assertions that
  call the GAME's `audLive(tr)`, "is this track really playing". The argument is
  simply ignored, so `if(audLive(tr)) throw …` was reading the number of lit
  audience lamps and **passing because the lamps happened to be dark**. Both
  assertions were decoration for a whole round, and the only symptom was a *later*
  test failing with "act one is still playing" against a build where act one was
  provably paused. The probe is one long scope and the game is in the same scope:
  **a helper in a suite must not take a name the game already uses** — grep the
  built file before naming one, the same rule the duplicate-function trap states.
- **A negative check that does not fail means the ASSERTION is weak.**
  Twice in one round the wrong build passed: a shed check that tested
  position accepted a shed trimmed from 13m to 9.4m (it should test
  DEPTH), and the clearance check above. Treat a passing negative check
  as a finding about the test, never as confirmation of the code.

- **`sceneMoveTo` on a scene that never got `sceneTravel` is a silent
  null no-op.** The act-two exterior's "flies out" cue shipped and stayed
  green for two full rounds while the drop never moved — the mover was
  never wired, and the tests read cue *state* instead of watching
  *motion*. A cue that commands movement needs a test that observes
  world-space movement over stepped `dt`. Corollary from the same round:
  a mover parked at OUT proves nothing about the geometry — the hills
  "ran off" while their full-width meshes still crossed the picture;
  assert clearance from world bounding boxes, never from mover offsets.
- **Move-vs-changeover order in `showCueExtras` is load-bearing in BOTH
  directions.** Moves applied after the changeover hide an outgoing
  whole-mover set instantly (it flies out dark); moves applied before are
  clobbered by the incoming branch's snap-to-OUT-then-home (a cue jump
  refills the stage the cue says to empty). The SPLIT RULE comment in
  `p5c` is the canonical writeup: outgoing-scene moves land before,
  everything else after — and each plain ordering fails a different
  behavioural test, which is how it must stay pinned.
- **An async test tail that hangs makes node exit 0 — a vacuous green.**
  When every remaining promise is unresolved, the event loop drains and
  the process exits cleanly without reaching the exit-code logic, and a
  runner that reads exit codes reports a pass for a suite that never
  finished. Any suite that moves its exit into async code needs a
  non-unref'd watchdog timer that fails the run if the tail never
  reports (see the AZ tail in `tests/beetlejuice.js`).

## Cue plots, sound and the pattern engine

- **A cue that omits `backdrop` does not leave the cloth alone — it flies it
  OUT.** `plotBeetlejuice` writes `FLY[13].target` on EVERY cue from the
  `backdrop` field, so a missing field is not "no change", it is a backdrop
  sailing up mid-scene with nothing in the diff to suggest it. Same for `sky`.
  Cue fields split into two kinds and it is worth knowing which you are adding:
  ones read with `=== undefined` (leave alone — `signCol`, `neon`) and ones read
  unconditionally (`backdrop`, `house`, `haze`). `fireCue` assigns
  `HOUSE.house = c.house` flat, so a partial cue record writes `undefined` into
  the masters.
- **`play()` on a media element in jsdom prints "Not implemented:
  HTMLMediaElement.prototype.play" onto the console of every suite that fires a
  cue.** It does not throw, so a try/catch will not silence it. The fix is also
  the better design: a cue records the *intent* (`want`, `seek`) and a per-frame
  pump does the talking once `readyState >= 1`. That makes the no-audio path
  total — with no file, readyState never leaves 0, so nothing is ever asked to
  play — and it gets slow loading right for nothing.
- **An effect engine scoped to one group WILL be pointed at the wrong group.**
  The 9:01 "all lights flash brite to white" was very nearly armed as
  `fx:{on:'all'}` when the engine only drove the audience rig, which would have
  flashed eight blinders and left the stage dark — the right effect on the wrong
  fourteen lamps, and nothing anywhere to say so. Unknown target names now move
  NOTHING and log it, because a typo that moves the wrong lamps is worse than
  one that moves none, and a test pins each target to its own channels.
- **Two clocks must never both drive the cue stack.** When the audio owns the
  transport it fires cues off `currentTime` AND cancels any follow the firing
  armed. Miss the cancel and every cue fires twice — once on timecode and once
  on the stopwatch a few seconds later.
- **Firing a cue by hand does not take the transport with it, and a jump-seek is
  not the same thing as a stop.** RULING BO makes an operator jump seek the music
  to the cue, and the previous round's spec therefore predicted that TOP firing
  cue 0 "composes with BO for free". It does not, and the seek is not what bites:
  the pre-show cue declares `audio:{play:'preshow'}` and **nothing in it stops act
  one** (only the GO cue does, via `stop:'preshow'`). So a hand-fired cue 0 leaves
  a `clock:true` track live, `showAudioTick` keeps the clock, and on the very NEXT
  FRAME it fires the GO cue off a playhead already past 0:35 — up to `AUD_CATCHUP`
  (40) cues at a time. Measured: TOP then GO put the board back at Q1.1 with the
  house at 0 **in two frames**, which is exactly what "when i try to press go to
  go to top os show it starts the show" describes. **Any operator action that
  means "go somewhere the music is not" has to stop the transport first** — and
  before the fire, not after, or it kills the music the cue itself asks for.

## Tests, again — two more ways to pass while wrong

- **Measuring "fast" by how FAR something travelled.** The pattern test compared
  total pan travel between the slow and fast effects, and a slow pattern with a
  wider throw covers more ground than a fast one with a narrow throw — so a
  "random" effect running at the wander frequencies sailed through on amplitude
  alone. Fast means OFTEN: count direction changes, not distance.
- **Grepping `.gitignore` for a pattern proves nothing** — commenting the rule
  out leaves the pattern text sitting in the line, so `indexOf('assets/audio/*')`
  passes against a file that ignores nothing. Ask git: `git check-ignore -q
  <path>` answers the question you actually meant.
- **And the backtick trap bit again, in a COMMENT.** Quoting a field name in
  prose inside a probe closes the template literal and the suite dies at parse
  time pointing somewhere unrelated. It is already listed above; it is listed
  twice now because it is the easiest one in this file to walk into.

## Negative checks — the one that fools you

- **A negative check whose MUTATION does not apply reads exactly like an
  assertion that does not fire.** Both look like `ok` where you expected `ERR`,
  and the wrong conclusion ("my assertion is weak") is the same shape as the
  right one, so you go and strengthen a test that was fine. It happened in the
  BF/BG round: the mutation was `s/const BLIND_RANK = 0.9/…/`, and the two
  constants share one statement — `const BLIND_POWER = 4.6, BLIND_RANK = 0.9;`
  — so sed matched nothing, built an unchanged file, and the suite correctly
  passed. **Prove the mutation landed before you read the result:** `grep` the
  built line back, or have the patch step fail loudly when its pattern misses.
  This is the sibling of "a negative check that does not fail means the
  ASSERTION is weak" above — and the two are told apart only by looking.

- **A negative-check harness that restores `src/` but not the BUILD leaves
  every later run testing the mutant.** The suites run against
  `the-house.html`, so `cp` -ing the backup over `src/p4.txt` at the end of a
  case restores the source and leaves the built file carrying the last
  mutation. The next thing you run is then measuring the wrong program, and it
  does not announce itself: it showed up as `uHaze` frozen at 0.42 for every
  cue while `hazeNow()` correctly returned 0.7, which reads exactly like a real
  bug in the rig and cost a round of instrumenting `updateRig` before anyone
  checked what was in the build. **Rebuild in the restore step, not just in the
  mutate step.**

- **A test that reimplements the thing it is testing agrees with itself
  whatever the code does.** The first RULING BM assertion recomputed the beam
  formula (`0.25 + haze*1.15`) in the test and compared cue records to each
  other. Replacing the whole `uHaze` line in the shader with a constant did not
  move it one bit — the plot still said what it said, and the test was only ever
  reading the plot. Assert on the value the ENGINE produces: fire the cue, run a
  frame, read the uniform off a real beam.

- **A mutation can land in the TEXT and not in the BEHAVIOUR, and that reads
  exactly like a weak assertion too.** The BY/CB round's distortion check
  replaced `root.scale.multiplyScalar(s)` with a version that stretched x by
  `(targetW / size.x) / s` — and for a width-filling set `s` already IS
  `targetW / size.x`, so the factor was 1.0 and the "mutant" was the original
  program. The harness proved the literal was replaced (the fix for the sibling
  trap above) and still told you nothing. **Make the mutation change an
  OBSERVABLE**, and sanity-check that the mutant's own numbers differ from the
  clean build's before believing an `ok`.

- **A bound that nothing in the delivery exercises cannot be negative-checked at
  all.** Deleting the back-wall clamp from `bjFitAndSeat` changed no number
  anywhere, because his deepest set reaches 12.98m against 16.70m of stage. The
  clamp was unobservable, not sound. **A guard whose limit is never approached
  needs a fixture that approaches it** — a deliberately 6m-deep box, which
  measures 42.95m without the clamp and 16.70m with it.

- **`undefined` in a comparison passes the test and says nothing.**
  `box.max.z > -az.BJ_FIT_AIR + 0.01` where the constant does not exist yet is
  `5.45 > NaN`, which is `false` — so an assertion written to catch a set
  hanging five metres over the audience passed against the build that did
  exactly that. Every comparison against a constant fetched out of the build
  needs an explicit `=== undefined` guard first, or the whole test is decoration
  until the feature exists.

- **A mutation that breaks an EARLIER clause never reaches the clause it was
  meant to prove — and the run still prints `ERR` against the case by name, so
  it reads exactly like a check that fired.** A case throws on its first
  failure; everything below that line is untested. PR 7's M4 (the mover block
  read one channel late) was written to prove the *"and the block STOPS"* tail
  and broke the channel-order clause forty lines above it; the tail had never
  run at all. **Read WHICH message came back, not just that one did** — if it
  is not the clause you aimed at, the check has not been done. The fix is a
  mutation built to leave the earlier clauses green: M5 wrote the last mover a
  second time from the channel just *past* the block, which is silent under the
  first frame (that channel is 0, and RULING EX makes 0 silence) and bites only
  under the boundary frame. It named `roof:all`, the last mover, and nothing
  else failed. Sibling of "a mutation can prove the wrong CLAUSE" — that one is
  a guard swallowing the mutation, this one is the case aborting before it
  arrives.

- **A test frame built by arithmetic into a `Uint8Array` wraps silently.** The
  mover channel-order case gives each channel a distinct byte, `20 + i*17`, so
  that two movers which swapped places land on wrong metres. Twelve movers fit;
  a fifteenth would compute 258, and `Uint8Array` stores that as **2**. The case
  would then compare a target against what 258 should have meant while the game
  had been handed a 2, and fail for a reason with nothing to do with the code.
  The set is data-driven — a show can grow a scene — so the case throws if its
  last byte exceeds 255.

- **AN ASSERTION CAN READ GREEN BECAUSE OF THE ORDER ITS OWN SETUP RUNS IN, and
  this is the sharpest instance the project has had.** RULING EY was found only
  because a reviewer moved a line. The Art-Net band channels write on a band
  CHANGE and their memories start at `-1`, so the first frame of an *unpatched*
  universe reads band 0 and acts on it — it hauled the Beetlejuice sign 11.36m
  to its FLOOR stop. (RULING EZ has since taken the sign off a band entirely,
  so that reproduction no longer fires — the LESSON is what this entry is for,
  not the case.) The case written to prove the sign SAFE calls `deskOn()`
  (which delivers a frame, which establishes band 0) **before** it puts the sign
  on its stop, so its 120 measured frames are a no-change band and it passes.
  **The assertion written to prove the thing safe is the thing that concealed
  the hole.** When a system is change-driven, ask what state the SETUP left the
  change-detector in, and place the subject before the detector is armed.

- **A generated document is only as honest as the set it MEASURES; the rest is
  prose wearing a measurement's clothes.** `tools/artnet-map.js` claimed
  "nothing here is typed from a table" and then rebuilt two of its channel
  tables by re-indexing the same constants the game indexes, never calling
  `artBands` at all. Three mutations — swapping the two channels, reversing the
  bands, killing one outright — each produced a **byte-identical map**. Same for
  red/green/blue, folded into one measurement, so swapping red and blue changed
  nothing. **For every block a generated file claims, name the function it
  DRIVES and mutate that function to prove the file moves.** If it does not
  move, the claim is prose and the warrant is void for that block.

## Tests — stepping the frame, and state that carries

- **The real frame is `updateFades` → `updateRig` → `updateStorm`, and stepping
  only the last one measures a rig that never moves.** `updateFades` walks
  `f.level` along the cue's fade and `updateRig` turns that into `f._lvl`, which
  is what everything downstream reads. A loop of `updateStorm(1/60)` after
  `fireCue` therefore leaves the fixtures wherever the PREVIOUS test left them —
  which made a correct RULING CC build fail its own blackout assertion at 0.550.
  Step all three, and carry a clock: `updateRig` takes `(dt, t)`.

- **A test that reloads the show proves nothing about per-frame state.** The
  first CC blackout check called `showLoad` and then asserted `SHOW.bjFillNow`
  was low — but a fresh load has nothing registered, `bjUpdateSetFill` returns
  on its first line, and `undefined > 0.02` is false. It passed against a
  mutation that made the fill a fixed level and would have lit every blackout in
  the show. **If a per-frame system needs registered state, register it inside
  the test**, then assert.

- **Deriving "which scenes are still stand-in" is not the same as knowing.** Two
  attempts at the shared-material assertion both reported a leak that was not
  there: naming four scenes as "the ones he never modelled" (earlier tests in
  the same file land fixtures INTO the cemetery), then deriving the list from
  `userData.bjApplied` (which `loadSetModels` sets and `bjApplyModel` does not,
  so a suite calling the apply directly leaves every scene looking untouched).
  **A test about "ours versus theirs" should build its own state**: reload,
  snapshot, land exactly one thing, compare.

- **Snapshot the property, not a pattern that resembles it.** "No stand-in
  material has a white emissive" flagged two — the sign's panel and its arrow
  are BUILT with `emissive:0xffffff` and an `emissiveMap`. What mattered was
  that nothing CHANGED, so record `{emissive, emissiveIntensity, emissiveMap}`
  before and diff after.

## Parked sets, and stand-ins (RULINGS BQ / CE)

- **A position fitted to HIS model parks the STAND-IN in the picture.** The
  exterior's wing park was sized off his fitted 8.6m house and measured clear;
  the stand-in it replaces is a **12.6m painted drop** — a drop fills the opening,
  which is why it used to fly — so the same offset parked the fallback at x −4.70,
  in the middle of a 13.6m picture. The attic went the same way in the other
  direction: sized to his model it put the stand-in **0.90m through the Palace
  brick**. **The stand-in is the BIGGER case and it is the one that plays** on a
  fresh clone, over slow wifi before a 27MB file lands, and in **every suite**,
  because jsdom fetches nothing. Size a park to the stand-in and let his model be
  the comfortable case. Two new assertions caught both, and only because they
  measured world boxes rather than reading the constants back.
- **`sceneOff` meant two things and BQ split them.** It meant *not drawn* AND
  *not seen*, and those were the same thing while a struck set was switched off.
  A parked set is drawn ON PURPOSE, so every test of "can the audience see it"
  written as `!sceneOff` silently inverted: the dress deferral (RULING AY) decided
  a parked wagon was in full view and **deferred the swap for ever**, so the room
  was called on still wearing the old dressing — the exact pop AY exists to
  prevent. The condition is now drawn **and** (`sc.on` or still travelling): on is
  seen, mid-exit is seen, parked is not. Same family as `userData.moves` meaning
  both "don't freeze" and "crew keep off".
- **Layers were doing two jobs too** — not drawn and not raycast — and BQ only
  wants the first back. A parked mesh gets `raycast = NOOP` instead, restored only
  for meshes that did not already carry their own (a decorative instanced batch
  does, deliberately, and deleting it would put 1,400 seats back on every pick).
  Measured: leaving parked sets pickable costs **9.23ms — 83% of a 90Hz frame —
  from the wings looking at the parked house**, against 1.11ms with the opt-out,
  and only 1.0x from a seat, because off-axis the bounding sphere rejects for
  nothing. Where you point is the whole cost; the seat figure is the misleading
  one. `tools/parked.js` keeps both.
- **A wrapper group inserted to carry a park breaks whatever reads the scene's
  structure.** The first version wrapped each scene's children and the model
  importer — which strips the built-in shell out of `sc.group` before landing a
  whole house — found the wrapper instead of the shell, so his house landed **on
  top of** ours. `sceneMvAdvance` writes one axis and nothing else, so two movers
  over the SAME group are free as long as the axes differ: the wagon keeps z and
  the park takes x. And if you do wrap, wrap **after** the scene is fully built —
  registered beside `sceneTravel`, the interior's park wrapped the shell only and
  the parked room measured 27.6m wide, three dressings still standing on stage.

## Probes

- **A probe that reports a ruling as a fault is worse than no probe.**
  `tools/models.js` was written before RULINGS CA/CB/CD and went on calling
  their deliberate results defects: "OVER the opening by 3.56m" for a set the
  owner ruled may overrun the border, "DOWNSTAGE of the arch" for a sign that
  hangs there on purpose. Three false faults in a five-row table is enough to
  stop trusting the two real ones. **A probe that judges has to read the same
  declaration the code does** — it consults the manifest now and prints "3.56m
  masked by the border (CB)".

- **Measure a set in its CONTAINER's frame, not the world's.** The same probe
  read the three houses at z −24.8..−11.8 and called them 2.98m too deep,
  because the wagon parks at `BJ_WAGON_BACK` −10 and a world box reports the
  parked offset as the set's position. On stage they sit −14.8..−1.8.
  `box.applyMatrix4(inv(container.matrixWorld))` — and `updateWorldMatrix(true,
  …)` first, because the landed subtree is frozen and its ancestors may be
  stale.

- **The number you would have guessed is not the number.** RULING BY's cost went
  into a spec as "~0.031ms, affordable" and measured at **4.29ms — 38.6% of a
  90Hz frame**, a factor of 100 out, against 0.0018ms for the 12-triangle
  stand-in it replaced. `groundAt` raycasts every `WALKABLE` entry once for the
  player *plus once per settling body*, and three.js `intersectObjects` collects
  and sorts EVERY intersection, so **there is no early exit and a miss costs the
  same as a hit.** A 99k-triangle mesh cannot go on `WALKABLE`. The estimate
  would have shipped a frame-rate cliff onto the one platform the whole budget
  system exists to protect. `tools/walkcost.js` keeps the number.

## The CF–CM round — six more ways to be wrong

- **A BACKTICK IN A PROBE COMMENT BIT THREE TIMES IN ONE ROUND.** It is listed
  twice above already and it is listed a third time because frequency is the
  finding: quoting an identifier in prose (`` `portal` ``, `` `follow > 0` ``,
  `` `open` ``) is the single most natural thing to type in a comment, and the
  probe is one template literal, so it closes the string and the suite dies at
  PARSE time pointing at an unrelated line. **Sweep for it mechanically** rather
  than trusting care — find the `const probe = ` line and its closing backtick
  and grep every line between:
  ```sh
  node -e "s=require('fs').readFileSync('tests/beetlejuice.js','utf8').split('\n');
           /* ...report any line between the probe delimiters containing a backtick */"
  ```
  Three parse failures in one round is three round-trips that a five-second check
  removes.

- **`null >= 0` is TRUE in JavaScript.** A follow-chain assertion read
  `!(CUES[i].follow > 0)`, and RULING CK introduced a legitimate follow of ZERO
  (two cues on the same second), so it was loosened to `>= 0` — which silently
  reclassified the two deliberate `follow:null` holds as cues that arm the next
  one. The suite said "0 holds, expected 2" and the *code* was right. Loosening a
  strictly-positive test to non-negative is never a safe edit where `null` is a
  meaningful value: test the type first.

- **A negative check against a state the assertion already satisfies proves
  nothing, and reads as a weak assertion.** "The START OF SHOW rail call fires
  nothing" was written straight after `showLoad`, which leaves the board standing
  **at** cue 0 — so a mutant that called `cueFiredByHand(0)` moved the pointer
  from 1 to 1 and the house from 0.30 to 0.30, and every check passed against a
  build where the fly rail started the show. **Move the system away from the
  state you are asserting it does not reach**, then assert. Sibling of "a test
  that reloads the show proves nothing about per-frame state".

- **A test that picks its subject by the property it then asserts agrees with
  itself.** The re-anchored focus-leak test first selected "the next cue whose
  aims are not up" and then checked its aims were not up. Take the subject **by
  position** (the next cue in the stack, whatever it holds), never by the
  measurement. Same family as the test that reimplemented the beam formula.

- **The furniture trap, one level up: it is the TESTS that go stale.** Moving
  `PAL_DEEP` 4.5 → 8.5 took the shed and every piece of furniture in it correctly,
  because they are all expressed off `PAL_BACK`/`PAL_DEEP` — that lesson had
  taken. What broke was **four suites** still probing literal `-25` and `-35`,
  numbers measured against the FIRST position of this wall, which are now shed
  floor and open stage. Anything a test probes inside a movable structure has to
  be expressed off the structure (`SHEDS.palace`, `ROOMS.shed`) or it fails on a
  building that is perfectly correct.

- **A wall fitted to the STAND-IN leaves HIS model in the street** — the exact
  inverse of the RULING BQ trap, and it hid for the same reason in reverse. The
  Palace was made 4.5m deeper for the wagon in 2026-08-10, measured against the
  stand-in interior (7.68m deep, clears by 2.26m). His house is **12.98m** and
  stood **3.28m through the brick**. The assertion that guards it lives in the
  synchronous probe, which fetches nothing, so it had only ever measured the
  stand-in and always passed. **Whichever is bigger is the case the number has to
  hold** — check both, every time, and put the assertion where the model
  actually loads.

- **A probe reading the wrong field prints an empty section, which is a probe
  lying quietly.** `tools/deeper.js` looked for `sc.park` (does not exist) and
  then `sc.pmv.park` (exists only for a set that grew a SECOND mover) and
  reported "nothing travels upstage" about a building with a 13m attic parked
  8.8m up it. RULING CE's tracked sets park on the mover they already have, so
  the field that names a park is exactly the one that misses them. **A section
  that prints nothing needs a line saying so** — and then you notice.

- **And the sibling of that, one field further out: a probe reading a game
  `const` that was never in its handout gets `undefined` and prints a confident
  wrong answer.** `tools/parked.js` reaches the game through `window.__P`,
  because `SHOW`, `D`, `FLY` and friends are `const`s of the eval program and
  never become window properties. A new helper read `P.CUES` — a `const` too,
  and **not** in the handout — so `for(const c of P.CUES || [])` iterated
  nothing, returned null, and the probe reported the house wagon as "DECLARES A
  PARK AND NEVER MOVES" about a wagon that moves ten metres. The `|| []` is what
  turns a missing handout into a silent lie. **Throw on a handout that is not
  there**, and add the name to the `__P` list the moment you first read it.

- **A comment that says something is IMPOSSIBLE is a fact with a date on it.**
  RULING BQ parked the house wagon sideways and wrote down why it could not go
  upstage: "12.98m does not fit between the backdrop at -10.90 and the brick at
  -21.5". True when written. RULING CL then moved the brick to -25.5 **for a
  completely unrelated reason** — his house stood in the street at the curtain
  call — and the gap became 14.60m. Nothing connected the two, because the
  impossibility was recorded as prose rather than as an assertion, and the set
  went on parking in a wing for a reason that had stopped being true. **When a
  comment rules something out on a number, name the number** — the next person
  to move it then has something to grep for.

- **A BOX HAS VERTICES ONLY AT ITS CORNERS, so sampling a merged frame per
  vertex measures nothing between them.** It bit twice in one PR, in opposite
  directions. Sampling "the top edge over x = −6" of a straight bar running from
  −7.9 to +0.2 found **no vertex at all** and threw against a perfectly correct
  frame. Then a sill test counting vertices under y 0.5 *between the legs* found
  none either — because the sill's four corners are at x ±7.75 — and **passed
  against a build with the sill put back**, which the negative check caught and
  nothing else would have. `mergeParts` output is boxes: 8 vertices each,
  wherever the geometry visually is. Ask a question a corner can answer —
  "is any vertex above this line", "does any TRIANGLE span the centre low
  down" — or walk the index buffer.

- **The escaped apostrophe in a probe bit for a fourth time**, and it is written
  up twice already. Worth only the frequency note, and one detail: it dies at
  EVAL with `missing ) after argument list` pointing at the eval CALL SITE, so
  the stack reads `tests/beetlejuice.js:<the eval line>` and looks like a fault
  in the game source rather than in the assertion you just typed.

## The CZ–DF round — the probe was the bug

- **A SIGHTLINE PROBE THAT CASTS FROM ONE EYE MEASURES THE KINDEST SEAT IN THE
  HOUSE.** `tools/parked.js` cast from `(0, 1.35, 12)` — the middle of the
  stalls — and reported every park MASKED for two rounds. The binding case is
  the **extreme side seat**, which looks diagonally across the picture and
  straight into the OPPOSITE wing; that is why real masking is set to the worst
  sightline in the house rather than to the axis. Fifty eyes (stalls, mezzanine,
  balcony) now, and the answer still held — but it was luck that it did.
- **AND IT AIMED AT THE OPENING RATHER THAN AT THE SET.** A grid of rays across
  the picture answers "what is in the picture"; it can only find a parked set by
  accident, and it reports a confident 0% for a set standing three metres to the
  side of where the rays were pointed. Cast from each eye **at sample points on
  the thing you are asking about**, and ask whether it is the FIRST hit.
- **A BOX HAS VERTICES ONLY AT ITS CORNERS, WEARING ITS OTHER HAT.** The known
  trap is that per-vertex sampling measures nothing BETWEEN the corners. This is
  the inverse: sampling each mesh's world-box corners plus its centre gave the
  imported houses — **ONE merged mesh each** — exactly nine sample points, eight
  of them in mid-air metres from any geometry. Every ray missed and the probe
  printed `0/450 UNSEEN`. Walk the **position attribute**, strided to a budget,
  so every sample is ON the surface.
- **ESTABLISHING WHAT A COMPLAINT IS *NOT* CAN BE MOST OF THE WORK, and it is
  what stops a wrong fix.** "Sets go fully out past the wings so they cant be
  seen" reads as a sightline fault. Twelve thousand rays from fifty seats proved
  every park already invisible, so **any assertion written on visibility would
  have passed against the very build he objected to.** He wanted the WINGS clear
  — working space, crew, entrances, the locking rail — which is a question about
  where a set stands, not about who can see it.
- **WHEN A REQUEST COLLIDES WITH AN EXISTING RULING, THE COLLISION IS THE THING
  TO ASK ABOUT.** Read strictly, "no set should be parked in a wing" leaves only
  the fly tower, because the wings ARE the sides of a 44m stage. Acting on that
  put six of seven sets in the air, inverted RULING CE ("as few sets fly as
  possible"), threw away the CQ/CS side entrances, and cost four assertion
  reversals — all reverted by one sentence of correction. Two questions had
  already been asked; the third was the one that mattered and it came last.
  **The empty space was BEHIND the sets, not in front of them:** the bedroom
  cleared the masking by 0.49m with six metres of wing standing unused outboard.
- **A MUTATION CAN PROVE THE WRONG CLAUSE.** A negative check that gives the
  flash cue a `portal` field trips the assertion's own *guard* clause and never
  reaches the emissive check underneath it — so it reads as a fired check while
  leaving the real one unexercised. Aim a mutation at the MECHANISM (here,
  breaking "a cue that says nothing puts it out"), and confirm which clause
  spoke.
- **A CLAUSE THAT CANNOT FIRE SHOULD SAY SO IN THE FILE.** CZ's ordering check
  compares the frame and the music against the house, and all three land in ONE
  call — so it can only ever be equal. It is kept as a guard for whoever splits
  `updateHouseWait` later, and labelled, rather than left looking live.
- **A LITERAL MEASURED FROM A CONSTANT BECOMES A TRIPWIRE FOR THAT CONSTANT.**
  "The netherworld is not thinned as well" was written as "deeper than 4m", a
  number taken when `BJ_AFT_DEEP` was 0.55. RULING DD took the set to 4.42m —
  0.34m from tripping a bound that was never about depth at all. Express the
  check against the constant it is really about (`BJ_AFT_DEEP`, `BJ_THIN`), or
  the next retune fights an unrelated literal.
- **HIDING ARCHITECTURE FOR ONE PRODUCTION: THE RESTORE DOES NOT BELONG TO THE
  SHOW THAT HID IT.** RULING DG takes the gold proscenium down for Beetlejuice.
  The obvious place to put it back is the show — and that leaves the arch down
  the first time a strike happens by another path, which the **stage swap** is.
  `prosGoldSet(true)` lives in `showStrike`, unconditionally, so it runs for a
  production that never touched it and costs four visibility flags. The negative
  check fires from the other side: with the restore removed, the next show finds
  0 of 4 pieces up. Also **collect, do not reparent** — `p2i`'s `buildRooms()`
  sorts `world.children` and files whatever exists at that moment, and these are
  all on `STATIC`; a group slipped in between changes what both see for five
  productions to serve one. And **visible-false is not hidden**: the layers have
  to go off too, or the arch is still in every raycast.
- **A TEST CAN BLOCK THE SWITCH ITS OWN COMMENT ADVERTISES.** DG keeps the CY
  rake as a one-line switch — and flipping it failed the suite with "nothing on
  the top side", because a fixed ±0.6 window round a flat header cannot contain
  a bar whose ends move ±0.887. The escape hatch was nominal until a negative
  check tried it. **If a comment says "one line to undo", spend the build
  proving that.** The same check also showed it is one line in `p5h` AND one in
  `p4`: leaning the frame alone leaves the blinders on a flat line, which is CY's
  own assertion doing its job.
- **A CHECK THAT ALWAYS STEPS TO COMPLETION CANNOT SEE A MID-TRAVEL BUG.** Every
  clause of the sign-stops test drove a haul and then stepped until it arrived,
  so `flyExtraAtStop` reading the mover's **target** instead of its live offset
  passed all of them — the desk row would have named the place it was heading for
  the whole way there. Assert the in-between state explicitly: eight frames in,
  the row must read "moving".
- **AND THE BACKTICK IN A PROBE COMMENT BIT A SIXTH TIME.** `probe-lint.js`,
  written last round for exactly this, caught it in five seconds — it had simply
  not been re-run after the probe was edited. The rule is not "be careful", it
  is **run the lint after every probe edit**.

## The EL–EW round — one test mistake, fifteen times

- **THE COMMONEST WEAK ASSERTION IN THIS REPO IS A SETUP THAT ALREADY SATISFIES
  IT.** Fifteen assertions in one round were green against builds that did the
  OPPOSITE of what the assertion's own name claimed, and almost all of them
  were this: a duration check on a rig whose durations were already zero; a
  "switching off snaps nothing" comparison taken on a rig already dark; a
  parked-line case that began with the line standing still; a BACK case entered
  at a pointer where refused and worked both leave 1; a "walked into the Palace"
  case that began with the handover already cleared. The rule that catches it:
  **move the system away from the state you are asserting it does not reach,
  and prove you moved it** — then assert. Every one was found by a negative
  check that did not fire, and by nothing else.
- **A MUTATION CAN BE MASKED BY A CLAMP THAT AGREES AT BOTH ENDS.** RULING EQ
  maps a fly target onto `[minTrimOf, OUT_TRIM]` through `flyTo`, which clamps.
  A mutant that ramped from the DECK instead landed on the right value at byte
  0 (clamped up) AND at byte 255 (the grid is the grid) — only byte 128
  differed, 11.75m against 13.56m. **Assert the middle of any mapped range**,
  not only its ends.
- **AND BY A SECOND GUARD THAT DOES THE SAME JOB.** Two band guards each
  covered the case the other missed, so removing either alone left the suite
  green — which is how a band memory keyed on `SHOW.key` survived, and it is
  wrong, because **reloading the same show builds fresh scene objects and the
  name has not changed.** A redundant guard and a missing test read identically
  from outside; the only way to tell them apart is to go and look at each check
  that did not fire.
- **"IT DID NOT MOVE" IS NOT THE ONLY OBSERVABLE.** A parked lineset that keeps
  its old target does not move — the speed is zero — so a position assertion
  passed. What was wrong was `ls.moving`, which never cleared, so `Snd.railStop`
  never ran and the rail motor loop played for the rest of the session on a
  line that had not moved for ten minutes. Ask what ELSE a wrong version would
  leave behind: a flag, a sound, a commanded-but-unreachable target.
- **A GATE LIST WRITTEN FROM THE UI MISSES EVERY PER-FRAME WRITER.** RULING EM
  named the writers to gate by walking the board's controls. A control writes
  when a hand moves; the ones it missed write every frame and therefore always
  win — the firelight, `audFxStep`, a running script, and two sliders that
  bypass `setSection*` entirely. **And one of them could never be turned off
  again**: `SHOW.flicker`/`AUD.fx` are cleared only by `showCueFx`, which only
  `fireCue` reaches, and the gate was on `fireCue`. Gate on the RULE ("nothing
  writes a fixture or a circuit while X"), never on a list of callers.
- **A HALF-REFUSAL IS WORSE THAN EITHER WHOLE ANSWER.** `standByAtTheTop`
  called `fireCue`, took its refusal *and its toast*, then wrote all 39
  fixtures itself. The operator got told the board had yielded, and watched it
  write anyway.
- **AN UNPATCHED UNIVERSE IS THE LIKELIEST FIRST REAL USE, AND ZERO IS A
  COMMAND.** A desk patched only for the light channels sends zeros on
  everything else. Zeros shut the house curtain in front of the audience
  (channel 309) at **0.42 of its full draw a second** — about 2.4s end to end;
  `ls.open` is a FRACTION and "0.42/s" read as metres for two rounds — and, as
  ET was first written, commanded every set mover home, walking a parked 19.5m
  attic onto the deck while it is drawn. Anything that reads a byte as a
  POSITION needs an answer to "what does 0 mean when nobody is driving this",
  and the flys' answer (a speed byte, where 0 is parked) is the pattern.
  **Updated 2026-08-16, twice in one day.** The traveler is answered by its
  lineset's speed byte; the set movers by RULING EX making 0 no command; and
  **the SIGN by RULING EZ**, which took it off a band and onto its own
  target/speed pair, so a zero speed byte parks it. **Only channel 307, the
  house dressing, is still unanswered** — RULING EY rules the fix and
  FUTURE.md carries the work. Four ways of saying "0 means nobody is driving
  this", arrived at one at a time, each after somebody measured a dead
  universe — which is itself the lesson: **nobody found any of them by
  reading the code.**

  **And RULING FC then added a fifth family that is ruled to have NO answer at
  all.** The proscenium neon's intensity is a LIGHT, so byte 0 is a real
  command meaning black, exactly as it is for the 39 lanterns — the same 512
  zeros black those too, so it reads as "the desk is dark" rather than "the
  game broke". That is not an oversight; it is the line between scenery and
  light, and FC is the first time this project has had to draw it. The test
  for it needs a SENTINEL rather than a starting position, because `deskOn()`
  delivers zeros and "byte 0 blacks it" is otherwise the state the setup left.
- **A FIX WRITTEN IN RESPONSE TO A REVIEW IS ITSELF UNREVIEWED CODE, AND IT IS
  THE LEAST-WATCHED CODE ON THE BRANCH.** The branch has just been read
  end-to-end, the findings are being closed out, and the fixes go in under the
  glow of a review that happened *before they existed*. RULING FC's first
  review found the interval gate failing open on the portal; the fix widened
  the gate from `a.portal` to a `deskOwnsIt` that **also gated `HOUSE.house`** —
  a second behaviour change, correct as it happens, with **no assertion behind
  it at all**, because the case had been written for the portal. It merged as
  "reviewed" on the strength of a review that never saw it. **Read the fixes as
  a diff of their own, and ask what each one WIDENED**, not just whether it
  closes the finding.

  **And the same trap the branch had just documented reappeared inside the
  fix.** One commit earlier this file gained the note that the FC case needs a
  SENTINEL because `deskOn()` delivers zeros. The gate added in the very next
  commit had exactly that hole again — the desk's own frame writes
  `HOUSE.house` to 0, so *"it is not 0.5"* is the state the setup left. Writing
  a trap down does not inoculate the next commit against it; the assertion
  plants `HOUSE.house = -1`, a level no byte and no queue can produce.

  **The mirror clause is what proves a gate has not simply failed the other
  way.** "The desk did not stomp it" and "nothing wrote it at all" look
  identical from one assertion. The Palace clause asserts the level is
  *withheld*; the Arc clause asserts the same level *lands*. Without the
  second, a gate that failed SHUT everywhere would have read as a pass — which
  is the exact failure the first review had just caught in the other direction.
- **A NEGATIVE RESULT IS ONLY AS GOOD AS THE OPPONENT YOU TESTED IT AGAINST.**
  The relay refuses `SO_REUSEADDR` and its comment says a port clash will
  therefore be loud. A session measured QLC+ running alongside the relay, saw
  no `EADDRINUSE`, and wrote into STATE that **no clash is ever raised and the
  comment's reasoning is wrong.** Both halves of that were too broad. Measured
  again on real hardware: **QLC+ vs the relay genuinely does not clash** —
  QLC+ sets `SO_REUSEADDR`, so the relay binds beside it even when QLC+ holds
  `0.0.0.0` *and* `::` — but **relay vs relay raises exactly the loud
  `bind EADDRINUSE 0.0.0.0:6454` the comment promised**, and the second process
  dies instead of silently splitting the packet stream. The guard was never
  aimed at QLC+; it was aimed at a second copy of itself. **Before writing off
  a defence as unnecessary, check which attack it was written for** — "I did
  not see it fire" is evidence about the case you ran, not about the guard.
- **A BUILT ARTIFACT IN A MERGE CONFLICT HAS EXACTLY ONE CORRECT RESOLUTION:
  REBUILD IT.** `the-house.html` is committed built, so two branches touching
  `src/` always conflict in it too. Never resolve it by hand or by taking a
  side — resolve `src/`, then `sh build.sh`. And stripping conflict markers
  mechanically can WELD TWO COMMENT BLOCKS together: the `=======` line sat
  between one block's `*/` and the next block's `/*`, and removing it made the
  whole of the second header live code.
- **`decodeURIComponent` IS NOT THE ONLY WAY A URL KILLS A SERVER.** `GET /%`
  throws `URIError` out of an http handler and exits the process. Guarding the
  decoder does not help `GET /a%00b`: `%00` decodes cleanly and `fs.stat` then
  validates its path SYNCHRONOUSLY and throws before the callback exists. Guard
  the decoded STRING.
- **A LEXICAL PATH GUARD DOES NOT SEE THE FILE'S OTHER NAMES.** NTFS keeps 8.3
  aliases, so a dot-segment refusal that reads the URL served `/GIT~1/config` —
  4040 bytes of `.git/config` — while `/.git/config` correctly returned 403.
  Judge the RESOLVED path (`fs.realpathSync.native`), which also collapses a
  symlink out of the tree. Keep the lexical test too, BEFORE it: a dotfile that
  does not exist must be *forbidden*, not *not-found*, and inside a git
  worktree `.git` is a FILE, so the difference is reachable.
- **`reuseAddr` TURNS "PORT TAKEN" INTO "RUNNING FINE, NO PACKETS".** A second
  UDP bind succeeds, the FIRST binder keeps receiving everything, and the new
  process prints a banner claiming success. EADDRINUSE is the diagnostic that
  saves the evening.
- **TCP AND UDP PORT SPACES ARE SEPARATE** — reserving a free port with a TCP
  socket says nothing about the UDP port of that number.
- **A TEST THAT SKIPS WHEN IT CANNOT FIND ITS SUBJECT ASSERTS NOTHING.** A VR
  case guarded with `if(hit)` passed for a whole round because `VR.hits` is
  empty until the console is DRAWN. Draw it, then fail loudly if the region is
  missing.
- **A SUITE CAN LACK THE `requestAnimationFrame` SHIM AND CALL THE FRAME LOOP
  UNTESTABLE.** `stages.js` pumps `window.__raf` by hand; a suite that does not
  install `w.requestAnimationFrame = cb => { w.__raf = cb; }` cannot step the
  loop, and everything that only happens on a frame gets written off.
- **A CHANNEL MAP MUST BE COMPUTED OR IT SILENTLY REPOINTS.** 274 is
  `1 + 7 × 39` and 302 is `274 + 2 × 14`. Written as literals, one more lantern
  moves every channel after it and the map file lies. And a test that asserts
  `base === 1 + 7 * FIXTURES.length` is satisfied by the literal too — **prove
  the derivation by growing the rig** and watching the bases move.
- **A SPEC'S OWN PROSE CAN BE WRONG ABOUT THE DATA.** RULING ET says "the attic
  tracking in from x −14.20"; the built record is home 0, out −19.50. Read the
  records, and say in the report that the sentence will not match.
- **A PROTOCOL'S NOMINAL RATE IS NOT A DEVICE'S ACTUAL RATE, AND A TIMEOUT SIZED
  OFF THE NOMINAL ONE HAS NO MARGIN AT ALL.** `ART_STALE` was 2.0s because
  Art-Net "sends ~44 frames a second", which reads as 88 frames of headroom. The
  first real QLC+ run printed 5–6 packets per 10 SECONDS while idle — the desk
  sends on change plus a slow keepalive — so the real margin was 0.2s, and in
  the slowest window none (RULING FB raised it to 5.0s). **Every timeout in this
  repo that was sized off a datasheet number rather than a measurement is the
  same bug waiting**, and the way it surfaces is not a crash: it is a gate that
  flaps, which reads as flakiness rather than as a wrong constant. Ask what the
  device does when NOTHING is happening — that is the case the spec sheet never
  covers.

## Environment

- **A `const` in its temporal dead zone throws on a PLAIN reference, not just
  through `typeof`.** The `typeof` half is recorded above; this is the same trap
  reached the ordinary way. `BJ_HOUSE_UPSTAGE` was declared with the other fit
  constants, ~300 lines BELOW the `const BJ_MODELS = {…}` that reads it — and
  because a manifest is an initialiser rather than a function body, it runs at
  load, in the dead zone, and took the entire build down with "Cannot access
  BJ_HOUSE_UPSTAGE before initialization". Function declarations hoist and
  `const`s do not: **anything a top-level object literal reads must be declared
  above it**, not merely somewhere in the same part.

- **`* text=auto eol=lf` decides binary by CONTENT HEURISTIC, and media is a
  coin toss.** The blanket rule exists because `build.sh` breaks under CRLF, but
  a `.m4a` or `.glb` that lost that guess would be rewritten on checkout — and
  nothing in this repo can hear or render, so it would never be caught. Since
  RULING BI committed the recordings, `.gitattributes` names the extensions
  `binary` explicitly and a test asserts it. Add new media extensions there
  before committing the first file, not after.
- **A commit pushed to a branch whose PR is ALREADY MERGED is stranded, and
  nothing says so.** GitHub does not reopen the PR and does not open a new one;
  the push succeeds, the branch moves ahead of `main`, and the work simply is
  not on `main`. It happened to the record corrections at the end of the
  BA–BE round — merged `#123`, then pushed a follow-up to `bj-act-two`, and the
  owner spotted the missing PR before the repo did. **After any follow-up push,
  check it actually landed:**
  ```sh
  git fetch && git merge-base --is-ancestor <sha> origin/main && echo on main
  ```
  A late correction needs a NEW branch off fresh `main` and its own PR — and
  its text usually needs rewriting too, because "open as of this writing" stops
  being true the moment the parent merges.
- **A literal copied out of a conditional's FALLBACK branch, and quoted for
  three rulings as if it were the value.** `p9` builds the fly ropes at
  `const railX = fr ? fr.rail : -D.stageW/2 + 2.8`. Someone read that line,
  wrote down **x −19.2**, and RULINGS CE, CS and DF each sized a park against
  it and each cited `p9` for it. There is always a crew frame, so the branch
  that runs is `fr.rail` = `XR + 2.8` = **−30.2** — an 11m error, because `XR`
  carries `D.wingSR` and `-D.stageW/2` does not. It cost the wider half of a
  wing: the gap between the legs and the rail was believed to be 7.00m and is
  **18.00m**, so a 13.06m set that "obviously did not fit" fits with 2.94m to
  spare. **A number read out of a `?:` is only the number if you also checked
  which branch runs.** Read the value, don't read the expression — and if a
  ruling turns on it, have a probe print it (`tools/wing.js` does).
- **The two side walls are NOT at the same |x|, and four places assumed they
  were.** `XL` is `D.stageW/2` = 22; `XR` is `-(D.stageW/2 + D.wingSR)` = −33.
  Two suite sweeps and `tools/parked.js` all tested both sides against
  `±D.stageW/2`, which declares an 11m strip of real deck to be outside the
  building. `D.wingSR` exists precisely to say the stage is not symmetric, and
  every one of those checks was written as though it did not.
- **Measuring a symmetric PAIR gives you the same edge twice.** `tools/wing.js`
  measured `GOODS.legs` — both cloths — and reported `0.00m of cloth` and a leg
  masking from 12.20, because the pair's box has |x| min and max both equal to
  the *outboard* edge. Measure ONE of them. Same family as the box-has-corners
  trap: the geometry answered honestly and the question was wrong.
- **A classifier whose tests are not mutually exclusive answers with whichever
  it asks first.** `vrSetWhere` asked "is it upstage of the backdrop" before
  "which wing", and a park can be both — so a set standing in the stage-right
  wing at z −12.90 read as `upstage`, sending a man in a headset behind the
  cloth to look for something beside him. When the buckets overlap, order them
  by which answer is *useful*, and say so in the file.
- **AN INSTRUMENT THAT BORROWS A CLAMP INHERITS ITS CEILING.** `vrPerf` recorded
  the game's `dt`, which `p7` clamps to 50ms so a model load cannot teleport the
  show. Correct for the movers; fatal for a meter — **every frame worse than 50ms
  was recorded as exactly 50**, so it could not report below 20Hz however bad the
  frame was. Two rounds of readings were taken through it. The tell was there in
  the number: **48ms is two off a ceiling**, and a reading that lands just under a
  known limit should be suspected of *being* the limit before it is believed. The
  meter now takes the raw figure and carries its own, far higher, ceiling.
- **A capability can already be sitting in a vendored file.** The lighting plan
  justified a three.js upgrade partly on `EXT_meshopt_compression`, dated "r132+"
  from the upstream changelog. The GLTFLoader vendored in `p5i` **already has
  `setMeshoptDecoder`, the extension constant and its full handler**, and the
  decoder script is published for r128. An upstream version number tells you when
  a feature appeared upstream, not whether this repo has it. Grep the repo first.
- **A published addon FOLDER can vanish, not just a build.** three.js's
  non-module `examples/js/` is 200 through **r147** and 404 from **r148** — so the
  version the UMD ceiling points at has no drop-in addons at all. And
  `KTX2Loader` was **never** in `examples/js` at any version, only ESM: a thing
  can be missing from every version rather than added in a later one, which reads
  identically to "not found yet" until you check two versions instead of one.
- **Test code inside a PLAN is prose until somebody runs it.** The lighting plan's
  assertions were written against a `boot()` / `assert(W.thing)` harness that
  exists in neither `vr.js` nor `full14.js` — both use `P(name, fn)`, which throws
  on failure, and reach game globals bare because they eval the script in their
  own scope. Read the neighbouring cases and copy their shape; a plan's code block
  is a statement of intent about what to assert.
- **A cache-buster can live nowhere at all.** `?v=N` is typed onto the URL by
  hand — it is not a string in `src/`. A plan step saying "bump it in `p1.txt`"
  sends you looking for something that was never there; bumping it means writing
  the new number into STATE.md and HANDOFF.md.
- **A BACKSLASH IN A REGEX INSIDE A PROBE TEMPLATE IS EATEN BEFORE `RegExp`
  EVER SEES IT, AND `probe-lint` DOES NOT SWEEP FOR IT.** The suites and probes
  are template literals, so `/houseGrade\(\s*x/` reaches the evaluator as
  `/houseGrade(s*x/` — *"Unterminated group"*, at parse time, taking the whole
  file down before a single case runs. The lint catches backticks and singly
  escaped *quotes*; this is a third member of that family it does not know
  about. Either double the backslash or, better for asserting generated text,
  use `indexOf` — exact and immune.
- **A CAP THAT DECIDES *HOW MANY* WITHOUT DECIDING *WHICH* KEEPS THE WRONG
  ONES — AND THE TWO OBVIOUS REPAIRS ARE BOTH ALSO WRONG.** `vrCapBeams`
  already records half of this ("sorting that against a world camera kept the
  wrong 14 beams"); RULING DN's glow cap walked into all three versions of it
  in one round, and only a *ratio* test found any of them.
  1. **List order.** `FIXTURES` is in rig order and rig order starts at the FOH
     bar, so a cap of 12 taken off the top keeps twelve lanterns *behind* a
     player at downstage centre facing upstage: 2.6% of screen uncapped,
     **0.0% capped**, while still paying for twelve instances.
  2. **Nearest-first** moves the blind spot instead of closing it. From a
     stalls seat the nearest twelve are that same FOH bar directly overhead:
     1.7% uncapped, **0.0% capped** — *worse* than the bug it replaced.
  3. **"In front of the eye plane"** keeps a lantern 80° off axis, which is
     ahead and comfortably off the screen. At downstage centre that is most of
     the near rig: the capped session kept **4% of the glow the eye could
     see**, and every clause of the test was green, because they all asked
     "did it draw something" rather than "did it draw what is there".
  The rule that works is a generous view **cone** then nearest-within-it, and
  the cone is deliberately wider than the frustum you can measure — the desk
  projection is the only one reachable in an XR session, a Quest's vertical is
  ~2.06× it and the screen diagonal ~2.04×, so erring wide costs a slot while
  erring narrow drops a halo the headset can see, with no tell. **The
  assertion that finds all three is the same seat measured twice, capped and
  uncapped, compared as a ratio.** "It drew something" is not the claim.

- **`instanceColor` REACHES A FRAGMENT ON r128 ONLY BECAUSE THE TWO SHADER
  PREFIXES DISAGREE — and the obvious "fix" makes every instance BLACK.**
  `T.ShaderChunk.color_pars_fragment` in r128 declares `vColor` for
  `USE_COLOR` alone; it has never heard of `USE_INSTANCING_COLOR`, so on the
  chunk text alone a per-instance colour could not survive into a fragment.
  What saves it is `WebGLProgram`: the **fragment** prefix emits `#define
  USE_COLOR` when *either* `vertexColors` **or** `instancingColor` is set,
  while the **vertex** prefix emits it for `vertexColors` only. Read the chunk,
  conclude it is broken, and set `vertexColors = true` to "repair" it, and the
  vertex shader then declares `attribute vec3 color`, the geometry has none,
  WebGL supplies `(0,0,0,1)` for a missing generic attribute, `vColor *= color`
  zeroes it, and the whole batch renders black — with no error anywhere.
  RULING DN's glow leaves `vertexColors` off for exactly this reason. **Check
  the prefix, not just the chunk**; the two are not the same source of truth.

- **`UniformsLib` cannot be extended after load, and the test that checks it
  will pass anyway.** `ShaderLib` merges and **clones** its uniforms at module
  load — `ShaderLib.standard.uniforms.fogColor` is not the same object as
  `UniformsLib.fog.fogColor` — and `WebGLPrograms.getUniforms` clones again per
  material. Adding `UniformsLib.fog.myThing` reaches nothing, while an assertion
  that reads `UniformsLib` directly goes green over a shader that will not
  compile. The only seam that hands a material a **shared** uniform object is
  `onBeforeCompile`.
- **A shader chunk names r128's varying, not the one in the docs.** r128 calls
  it `fogDepth`; a later release renamed it `vFogDepth`. Getting it wrong is a
  compile error that **passes all nineteen suites**, because jsdom stubs
  `WebGLRenderer`. Read the chunk out of the vendored artifact
  (`T.ShaderChunk.fog_fragment`) and assert the name, so the tripwire fires if
  three.js ever moves under you.
- **`transformed` does not exist in every shader that includes `fog_vertex`.**
  The SPRITE shader includes `fog_vertex` but neither `begin_vertex` nor
  `project_vertex`. Read world position off `position` (always declared) and
  apply `instanceMatrix` under `#ifdef USE_INSTANCING` the way `project_vertex`
  does.
- **An unsupplied uniform is 0, and 0 is rarely neutral.** A material that
  declares `gradeTint` and never receives it reads `vec3(0)` and renders
  **black** — a hole in the picture, not a subtle drift. Give every injected
  effect a `mix` term that defaults to 0 = bypass, so an incomplete registry
  degrades to "exactly as before" instead of to a fault. Then assert the
  coverage, because that failure is now silent.
- **A byte count is a proxy; the hash is the proof.** A negative check that
  swaps two strings of EQUAL LENGTH leaves `the-house.html` the same size, so
  "prove the mutation changed the build" stays silent while the build really did
  change. Compare the sha, and prove the ORIGINAL string absent as well as the
  mutant present.
- PowerShell 5.1 mangles `git commit -m` with double quotes — message to
  file, `-F` it.
- Never `git add -A` while agent worktrees exist under `.claude/` —
  gitlink pointers ride into the commit (`.gitignore` covers it now,
  but don't lean on it).
- The Quest Browser caches HARD — bust Pages with `?v=N` (bump N) or
  clear site data before deciding a fix "didn't work".
- `.gitattributes` pins LF because `build.sh` breaks under CRLF.
- **A tunable uniform is not a kill switch.** `scene.environment` put cube-UV
  sampling — up to 16 dependent texture taps — into every standard fragment,
  and `ENV_INTENSITY`/`envMapIntensity` only scale the RESULT: the taps run
  identically at intensity 0, so a blackout paid full price and the LIGHTING
  page's knob could not recover a microsecond. If the cost is in the shader,
  the off-switch must change what compiles or what is bound (RULING DT), not
  what a uniform multiplies by.
- **Opacity 0 is not hidden, and neither is intensity 0.** An additive quad at
  opacity 0 still submits a draw call and still rasterises (39 of them did,
  every frame, for two rounds — RULING DR), and a light at intensity 0 is
  still a full per-fragment iteration in every standard material (a yard lamp
  nothing ever drove — RULING DW). `visible = false` is the only gate the
  renderer respects, on meshes and on lights.
- **The r128 lights-state hash carries `castShadow`'s VALUE and the light
  COUNT.** A same-value assignment is free; a flip re-acquires a program for
  every lit material (a compile the first time). So write `castShadow` only on
  change, keep churn out of the shadow slots (RULING DS's permutation), and
  gate lights on MEMBERSHIP — a venue walk — never on a driven number that
  fades through zero (RULING DW).
- **r128 `Texture.needsUpdate` is SET-ONLY.** Reading it returns `undefined`
  forever, so a test that observes it passes vacuously against any build — the
  DV assertions' first draft passed against a build with no gate at all.
  Observe `texture.version`, which is what `WebGLTextures` actually compares
  before uploading.
- **Count the GATHERED set, not the object census.** A light whose own
  `visible` is true under a switched-off root is not in any fragment loop —
  `projectObject` returns above both the push and the recursion. The audit
  read "13 always-on PointLights from both buildings" out of a census; all 13
  were one building's, and the venue gate had existed all along (RULING DW).
  Walk ancestors the way the renderer does before declaring anything on.
- **A ratio with mixed denominators prints a confident lie, and a probe that
  reads the BUILT file measures stale bytes.** A raw `traverse` numerator over
  a `traverseVisible` denominator printed "62%" where like-for-like was 54%
  (tools/draws.js, caught in review); and an src-only edit leaves the probe
  measuring the previous build — `sh build.sh` before every re-measure, and
  the probe prints the built file's byte size so a stale build shows itself.

- **One eager frame runs before `buildLoad()`, and `buildTick` is in it.** The
  p7 boot tail is `init()` → one deliberate eager frame → `buildLoad()`, so
  anything marking the save dirty during construction flushes an EMPTY world
  over the player's build seconds before the load reads it — and the load then
  faithfully restores the nothing it just wrote. Latent from the day the save
  shipped, because nothing at boot had ever called `buildDirty`; the studio
  grids called it a hundred times through `removeBody` and it fired at once.
  Fixed by `_saveReadDone` (#218): **the gate is the READ, not the flag** —
  set it as `buildLoad`'s FIRST line so its early returns open it too, or a
  player with no save yet can never make one. **If you add anything that
  builds or strips at boot, this is the trap it springs.**
- **A path only ever asserted NEGATIVE is a path with no test at all.**
  `buildTick` has two write routes — the 1s dirty flush and the 10s heartbeat.
  Both were held shut by assertions and neither was ever proved to *write*:
  neutering the heartbeat branch outright left all 21 suites green. "It did
  not fire when it shouldn't" is not evidence it fires when it should. Every
  gate wants both directions, which is the mirror clause of RULING FC wearing
  a second hat.
- **A `sed` rename stops at the files you list, and the docs are not in them.**
  Renaming `_buildLoaded` → `_saveReadDone` across `src/` and `tests/` left
  `FUTURE.md` naming a symbol that existed nowhere in the tree. A reader greps
  it, finds nothing, and concludes the fix was never landed. **Grep the WHOLE
  repo after a rename**, docs included.
- **The bundle is strict in a browser and SLOPPY in the harness, and the
  suites depend on the difference without saying so.** `'use strict'` is the
  first statement of the last `<script>` (p2), but every suite extracts the
  script with a greedy `html.match(/<script>([\s\S]*)<\/script>/g).pop()`,
  which spans the FIRST opening tag to the LAST closing one and glues every
  inline script into one blob. The directive loses its position, so `w.eval`
  runs sloppy — which is the only reason a probe may assign to a bundle
  symbol that does not exist yet. **Tighten that regex to take the real last
  script and every such probe becomes a `ReferenceError`**, pointing at the
  probe rather than at the regex.
- **An initial value is unobservable after boot, so pin it at the SOURCE.**
  The save gate's `var _saveReadDone = false` cannot be checked from inside
  the page: by the time any probe runs, `buildLoad` has set it true, and a
  case that tests the gate has to manufacture the pre-load state. Flipping the
  initialiser to `true` ungates the eager frame for every real player and
  leaves both boots green. `tests/build.js` pins it against the BUILT FILE AS
  TEXT instead — the one place the boot-time value still exists.
- **Some guarantees are only PARTLY expressible as a test, and the honest move
  is to write down which part.** "This flag is false at boot and only
  `buildLoad` opens it" took five review passes and still is not fully pinned.
  The behavioural property — *the save was read before it was written* — is
  unobservable on a clean build, because nothing at boot calls `buildDirty`,
  which is exactly why the bug stayed latent from the day the save shipped. So
  `tests/build.js` pins it three ways instead: a four-clause probe case, the
  declaration's literal value, and the COUNT OF ASSIGNMENTS in the bundle
  (exactly two — the declaration and `buildLoad`). Each of the first two was
  defeated in review by a build that passed 21/21 and exited 0: the value pin
  by PROSE quoting the declaration above it, the declaration pin by
  `_saveReadDone = true;` on the following line. **Known residual: the
  assignment count is text, so a write spelled another way still gets past
  it.** Recording the hole beats pretending it is closed — and beats a sixth
  pass on the scaffolding of a three-line fix.
- **A rendered view only audits what the camera points at.** The first Midtown
  pass hole-hunted with magenta-background renders from a dozen viewpoints and
  shipped a model whose largest hole — the whole corner east of the stage-right
  wall — faced away from every one of them. The second pass found it in one run
  with an inside-out raycast (`BVHTree` over the GLB, 240 directions from a grid
  of interior points; a ray that hits nothing has left the building). **Audit
  enclosure with rays, and use renders to look at what the rays found.** The
  doorways that are meant to be open show up too, so read the exit cells.
- **A texture's MIRROR extension is not a free seamless tile.** It makes the
  repeat continuous, but it folds every feature at the seam: the brick's mortar
  lines became butterflies and a conduit elbow in one corner of the crop became a
  row of brackets across the whole back wall. Crop the feature out, cross-fade
  the edges into each other, and REPEAT.

## The Hamilton set round (2026-10-11)

- **A round that cannot run the suites ships red without knowing it.** #221
  committed `assets/midtown-auditorium.glb` on a machine with no Node, and
  `beetlejuice.js` "every delivered .glb is in the index, and assets/ holds
  nothing the manifest ignores" failed on it from that commit until the next
  session installed Node and ran `npm test` for an unrelated reason. Two PRs
  merged on top. **If the suites cannot run, the record must say "not run",
  never "green", and the first thing the next session with Node does is run
  them before changing anything.** The assertion now accepts a file that
  `assets/README.md` declares as third-party and not yet wired in.
- **Installers launched from the agent's tools cannot write under
  `AppData\Local`.** The ETC Eos installer failed twice at its Augment3d MSI
  with Windows Installer **1622** ("cannot open the installation log file"),
  elevated via `-Verb RunAs` or not; a dummy `msiexec /l*` probe reproduced
  it — Temp and the `Local` root are writable, any new folder under `Local`
  is not — and the sandbox-off switch is refused by the permission layer. The
  identical file double-clicked from Downloads installed first time. **Copy
  the verified installer to Downloads and ask Jack to run it**; do not spend
  rounds on the installer.
- **Blender 5.x has no COLLADA importer** (`bpy.ops.wm.collada_import` is
  gone). `tools/blender/hamilton_set.py` parses the DAE itself — an Assimp
  export is flat enough (one node, `<polylist>`/`<triangles>`, a node matrix
  carrying the mm→m scale) that 60 lines of `xml.etree` do it. Bind materials
  **per `instance_geometry`**, not from one global symbol table: every geometry
  reuses the same symbol names, and a global dict collapses ten materials into
  one.
- **The agent's Bash tool truncates a long heredoc and reports `unexpected EOF
  while looking for matching quote`** at a line number inside the heredoc.
  Twice in one session, both past ~100 lines, both with a correctly quoted
  `<<'EOF'`. Write the file with the file tool and run it; keep heredocs short.
- **A floor filter at y = 0 removes the underside of the slab and leaves its
  top.** The Hamilton deck is 0.2 m thick; "all three corners within 3 cm of
  zero" dropped the bottom face and the first render still had a brick floor
  with the apron curve. Filter on "all corners below the slab's top" and let
  the wall faces, which span far taller, survive.
- **A linked texture exports with `baseColorFactor` 1.** Setting a material's
  Base Color and then linking an image to it exports the image and forgets the
  colour, so three timbers in three tones came out as one pale grain. Bake the
  tone into a per-material copy of the map (or use a Mix node the exporter
  understands).

## From the fixture-model round (2026-10-11)

- **Blender's `Object.bound_box` goes stale after `mesh.transform()`.** It is a cached box,
  refreshed on depsgraph evaluation, not on the mesh edit. `tools/blender/fixtures.py` scaled a
  model, then measured it for the hang point, the tilt axis and the lens, and every number came
  off the PRE-scale box: a 12 cm birdie hung 1 m from its origin and a followspot read 17 m long.
  Measure from `o.data.vertices` through `matrix_world` (the script's `world_bbox`), never from
  `bound_box` after you have touched the data.
- **A SketchUp export can hide a metre of junk in one mesh.** The birdie came with a 1 m stray bar
  of 14 loose vertices in the same mesh as the can; "scale the long axis to 12 cm" made the can
  1 cm. Histogram the vertices along the axis before trusting a `size` rule; `clip` in
  `fixtures.json` deletes vertices outside a box.
- **GLTFExporter r128 throws `reading 'width'` on a texture whose image never decoded.** The ETC
  pack's height and normal maps loaded as textures with no image; null the slot before exporting
  (`fixview/export.html` does). This is how a DAE gets into Blender 5, which has no COLLADA
  importer: three.js ColladaLoader → GLTFExporter in a browser page served over http.
- **`bpy.ops.object.transform_apply` refuses multi-user mesh data** ("Cannot apply to a multi
  user"); glTF imports of SketchUp components share data between instances. `o.data =
  o.data.copy()` first.
- **Research agents share the browser pane's tab.** A subagent navigated the tab I was
  screenshotting to Sketchfab mid-batch. `tabs_create` your own tab and pass its id everywhere.
- **The desk-side screenshot of a hidden Browser pane is blank**, not an error; the page is
  fine. Read it with `read_page` / `javascript_tool`, or render to a canvas and POST the PNG to a
  local server (`scratchpad/serve.py` pattern) and open the file.

## From the Midtown preview round (2026-10-11, the build-mode evening)

- **With two models in one scene, find which model a thing belongs to before touching either.**
  "Remove the metal beam": the beam was hidden in one set mesh, then cut out of two more, and it
  stood there every time — it was the SCAN's hanging iron, not the set's. Hide meshes one at a time
  and look; a `visible = false` round trip costs seconds, a wrong cut costs a round. And the
  reverse: `ham_iron` was hidden on the theory it held the beams, and it held the posts' foot blocks.
- **Before the first frame, a group's world matrices are stale.** A copy rebuilt at load from its
  source box came back with no parts, because the set group had been scaled and turned but never
  rendered, so `mesh.updateMatrixWorld(true)` (which only walks DOWN) saw the old parent matrix. Any
  geometry test at load that goes through `matrixWorld` wants `scene.updateMatrixWorld(true)` first.
- **An in-page "fix" the user cannot see is a fix that did not happen.** Widened proscenium planes
  in the wall's own flat grey read as "you just removed the proscenium"; a dark lit frame read as
  "still no proscenium"; a copy placed exactly on its original read as "it's not letting me copy".
  The third time, the cause was the same: the result was invisible from where he was looking. Put
  the result where the eye is (the frame in a visible material; the copy's part count in the note
  beside the button; the gizmo switched to Move) before arguing the geometry is right.
- **Three guesses at where a thing goes is two too many.** Stairs were built toward centre, then
  backstage, then toward the audience and stage right; each was wrong for him. After the second,
  the right move was the copy tool that let him place the set's own stair himself — which he did in
  one go. When the owner is watching and correcting, hand over the tool.
- **A Python heredoc with a Windows path in a normal string dies on `\U`.** `C:\Users\...` inside
  a triple-quoted string is a `\Users` escape: `SyntaxError: (unicode error)`. Use forward slashes
  in record text, or a raw string. It silently cost the record half of one commit.
- **The pane's dev server dies with the pane.** Every time Jack closed the Browser pane the
  `preview_start` server went with it and the next `navigate` was "denied or failed". Check
  `preview_list` and start it again before navigating; `tabId`s change too.
- **His export's names restart at "box 1" every session.** Baking a second export beside a first
  gives two "box 1"s; suffix them at bake time.


## From the rig round (2026-10-11, the evening of agents)

- **Before the first frame, `root.updateMatrixWorld(true)` does not refresh the
  root's PARENTS.** The set GLB's root is seated, turned 180° and scaled inside
  two groups; code that ran after `placeSet` but before any frame raycast the
  set at its unturned, unscaled position and reported a brick clash that was not
  there. Call `scene.updateMatrixWorld(true)` (or the top-most ancestor's) before
  measuring anything in world space at load. `applyCut` already does; the
  rigging builders learned it the hard way.
- **An unpinned Decimate moves the hang point.** Collapsing a fixture model to
  800 triangles dropped the Viper's clamp top 2.6 cm and lifted a ColorBlaze 1 cm
  off the floor, and `tools/fixtures-check.js` caught both. Pin the vertices at
  the hang end (a vertex group on the modifier) — and only that end: pinning
  both ends stalls the collapse over budget.
- **`lens.getWorldDirection()` is +Z, not the beam.** `assets/fixtures/README.md`
  says the lens's local −Z is the beam, so the beam is the NEGATION of
  `getWorldDirection`. Use `new Vector3(0,0,-1).transformDirection(lens.matrixWorld)`.
- **A quaternion applied to the whole fixture tilts the clamp with the body.**
  The rig file's `quat` is pan×tilt ('YXZ'); split it — yaw on the unit, tilt on
  the `head` — or every clamp leaves its pipe.
- **The browser was on the wrong GPU, and nothing in the code could have fixed
  it.** Jack's laptop has an Intel UHD and an RTX 5060; Chromium used the Intel
  chip, so "heavier things run fine" and "this lags" were both true. Measure
  `WEBGL_debug_renderer_info` before optimising anything (midtown.html now prints
  it on load); the fix is Windows Settings → Display → Graphics → the browser →
  High performance, which only Jack can set. `powerPreference:'high-performance'`
  is a request, not a guarantee.
- **Instancing did not help a GPU-bound page.** 1,222 → 121 draw calls cut CPU
  render 3.5 → 1.3 ms and RAISED GPU time 0.5–4.7 ms, because an InstancedMesh is
  culled as one object and off-screen units get drawn. Measure which side is
  bound (frame time vs pixel ratio, vs triangle count) before reaching for it.
- **`renderer.info.render.calls` excludes the shadow passes in r160** —
  `info.reset()` runs after them. Shadow cost shows only in GPU time.
- **A load-time `await requestAnimationFrame` never resolves in a background
  tab.** The "Compiling…" wait hung the loader until the tab was fronted. Race it
  with a short timer (a load wait, not game timing).
- **Three agents in one file works only with pre-cut regions.** Stubs inserted
  by the parent (one function each, a shared import, the call line already in
  place, a name prefix per agent, Edit-only, never Write) — and one agent's
  half-written helper still broke the page for another for a minute. Expect it.
- **The Browser pane only draws the fronted tab**, so a background tab's rAF
  stalls and its screenshots come back stale or scaled; agents sharing the pane
  must time synchronous renders (`gl.finish`) rather than frame intervals.
- **The Bash tool's heredoc limit bit again** — a ~100-line heredoc holding a
  Python script died with `unexpected EOF`, and nothing before it in the same
  command ran either (bash parses the whole script first). Write the file with
  the file tool, then run it.

## From the walk, lobby, walls and rig-trim round (2026-10-11, late night)

- **The Palace's 0.62 m step-up walks straight over this scan's seats.** The
  cushions stand 0.45–0.51 m above the legroom and the set's gallery rails 0.57 m
  above the gallery, so a Palace-sized step climbed the rows and stepped off the
  gallery. `midtown.html`'s walk uses 0.40; every stair in the house rises 0.17 or
  less. Measure the furniture before copying a step height between venues.
- **The fitted set's galleries are too low to walk under standing.** At 0.62
  scale their undersides are 1.48–1.61 m off the deck, so a 1.75 m walker cannot
  get from centre stage into a wing; the crouch (C) exists for that. At 1:1 the
  problem goes away and the walls become the problem instead.
- **A thin thing between the wall rays is not stopped by the rays.** The walk's
  level rays sit at 0.46, 0.8, 1.2 and 1.7 m over the feet; a 5 cm stanchion belt
  at 0.855–0.905 slipped between them and the walker was stopped 0.25 m late by
  the overhead check instead. Put thin barriers ON a ray height, or add a ray.
- **The rear "doorways" are passages from the side aisles, 1.2 m below the back
  cross-aisle.** The brief gave the lobby agent the cross-aisle floor (y 2.10);
  the passages' floors are y 0.85–0.90. Measure the doorway itself, not the
  floor beside it. The lobby floor follows the passages.
- **A ray at the whole scan costs about 12 ms here (no BVH).** Thirty measuring
  rays made a 400 ms load. Cut the scan down to a box with `towerNear` first;
  the lobby's measuring went 440 → 125 ms that way.
- **The pane's screenshots are useless under viewport emulation, and its canvas
  is tiny.** With an emulated size the capture drew the page in one corner; the
  live canvas is about 405×84 px once the header wraps, so GPU timings taken in
  the pane mean nothing. For a real frame: `renderer.setSize(1280, 800)`, render,
  `toDataURL`, POST to a small local receiver, read the PNG.
- **Toggling a light's `visible` changes the light count, so every lit material
  recompiles.** Timing lights on against off needs a long warm-up after each
  toggle, and on the Intel chip the pane's numbers still varied 2× between
  identical runs. Count the lights; do not try to time them there.
- **`preview_start` reports the port taken when another session's server is
  already on it** — and that server serves the same files from the same root,
  so just navigate. Two agents in the same checkout on 8080 was fine; a worktree
  needs its own port and its own `.claude/launch.json` (gitignored, so absent in
  a fresh worktree) and a copy of the untracked fixture GLBs.
- **A cut box in world coordinates means a different part of the set at a
  different set scale.** Jack's delete boxes were made with the set fitted
  (0.62); re-applied with the set at 1:1 they would have eaten other geometry.
  Every cut and copy now records `set` (the scale it was made at; absent means
  fitted) and the set is re-seated to it when the cut is re-applied.
- **A fill plane is two triangles the size of a wall, so a centroid cut takes
  all of it or none.** `wallSplit` splits every house triangle a box would only
  partly take along the box's faces before the first cut (220 → 776 triangles).
- **The Midtown deck is not wall to wall.** `deck_fill` runs x −5.8…5.6
  downstage of z 3.9; under the old stage-right wall there was always a void.
  Cut the wall and a 1:1 set stands over a 0.86 m drop there.
- **"Edit the baked pieces" lifts pieces, never cuts**, so an export can drop a
  baked piece but cannot drop a baked cut. Pieces replace, cuts append.
- **The rigging's raycasts cost 11–14 ms each at 1:1** (the scan and the set
  are a handful of 56k / 66k-triangle meshes). Sixty of them made every Set
  fitted / Real size click take over a second; one pass that keeps only the
  triangles in a thin box round each ray (`trussRays` via `towerNear`) brought
  a rebuild to 150 ms.
- **Two agents in one file worked this time because their regions did not
  overlap AND they had separate checkouts** (a worktree with its own port and
  its own copy of the untracked GLBs); the cherry-pick back was clean. Same
  checkout, same file, same time is still the trap above.

## From the lighting-engine round (2026-10-11, five Opus agents)

- **The pane's JavaScript tool returns `undefined` for a THREE object.** It
  cannot serialise one ("Object reference chain is too long") and reports
  nothing rather than an error, so `lx.byChannel(7)` read as broken for a
  round when it was fine. Return names, numbers and `toArray()`s, never the
  object.
- **A `SpotLight` costs every lit pixel even at intensity 0.** On the Intel
  chip each one in the scene is ~1.5 ms a frame (front row) whether it shines
  or not, because it is in every lit material's shader. A fixed pool is still
  right (toggling `visible` recompiles everything), but size it small: the
  engine runs four, not eight.
- **313 additive cones are the whole frame.** Everything at full went 30 →
  102 ms; drawing the cone's far side only with a leaner shader and a budget
  of 120 cones a frame (strongest in view) brought it to 54. Pools and the
  glare cloud cost ~2 ms together. Beams are the thing to budget, not lights.
- **Additive pools wash to white.** Forty Vipers in R80 on one spot, or
  twenty templates at 80% over the same deck, clip per channel and read
  white, not deep blue. Looks that read keep a few units per spot or lower
  levels; `j-2-look-*.png` needed the electrics at 25%.
- **A grid ray and a brute three.js raycast disagree on back faces.** The
  collision-grid walk hits any triangle; `Raycaster` skips the back face of a
  single-sided material, so ch222 "missed" its own tower in the brute check
  until that check went double-sided. Make the reference double-sided before
  calling the fast path wrong.
- **The rig file's clamp height plus the model's lens offset can put a lens
  under the floor.** Three shins are clamped at 0.33–0.39 m and the Source
  Four model hangs its lens 0.39 m below the clamp: light starts inside the
  deck. Nine ColorBlaze strips sit under set rails. The check reports them as
  fails on purpose; they want a placement ruling, not an engine fix.
- **Moving a unit without re-aiming it is a bug that hides for a round.** The
  house booms went 2 m onto the walls two rounds ago and nobody looked where
  their beams went until there were beams: the seats. `rigTrim` re-aims every
  trimmed row at where the file's beam met the deck; anything that moves a
  unit must do the same (`fitBoomsToWalls` now does).
- **A canvas gobo drawn on first use stalls the frame.** "Dust" takes 342 ms
  to draw at 512²; all fifteen patterns ~0.46 s. Only "Open" is made at load.
  Unfixed: draw them behind the loader, or at 256² where it does not matter.
- **A warm-started least-squares solve drifts.** The Lustr's seven-emitter
  fit, re-run from its last answer, moves each emitter ~0.03 while the colour
  stays put within 1e-4. Cache the answer; never re-solve on a restore.
- **`preview_start {name}` in an agent reads the MAIN checkout's
  `launch.json`,** not the worktree's, when the agent's cwd is the main
  checkout. Start `python -m http.server <port>` in the worktree by hand (and
  kill it after: it outlives the agent).
- **The pane opens a `file://` tab for the edited file after every edit** and
  fronts it, stalling the localhost tab's rAF. Close the stray tab and front
  yours before any frame-timed measurement.
- **Three agents in one file, the clean way:** the engine agent first, alone,
  leaving comment-headed regions with WORKING stubs (`lxColourOf`,
  `lxWheelOf`, `buildLightsPanel`, `lxCheck`); then two agents in separate
  worktrees on separate ports, each in its region plus a one-line hook; both
  cherry-picks clean; then the check agent alone in the main checkout. Later
  agents extended earlier regions by WRAPPING the stub's name (`lxSet`,
  `lxPanelTick`) rather than editing another agent's text.

## From the projected-pools round (2026-10-11)

- **A flat decal cannot show a gobo on anything but a plane.** Jack's two
  screenshots: the parade's pools hung flat in the air beside a stair, and a
  FOH gobo lay flat across raked seats. The pool is now projected
  (`LX_POOL_FS`, a deferred decal over one depth pass); it has no shadow, so a
  surface behind a lit one in the same cone is lit as well.
- **Gathering each pool's triangles on the CPU does not scale on this set.**
  Every scenery triangle in each cone, from the collision grid: 1.94M
  triangles over 304 pools and 5.5 s for a refresh (Source Fours on the set's
  brick alone 720k). Do it on the GPU from depth instead.
- **A deferred decal's cost is the screen area of its VOLUME, not of the lit
  patch.** With a fixed 3.5 m band in front of every landing point, 304 pools
  cost +47 ms from the front row (tall cones of air over the deck); with the
  band fitted to twelve rays across each cone, +3–4 ms. Keep the band tight.
- **Normals from `dFdx`/`dFdy` of a rebuilt position speckle every
  silhouette** (a seat back's edge takes its slope from the row behind).
  Sample the four neighbours' depth and take the nearer of each pair. And
  derivatives taken after a `discard` are undefined; take them first, or not at all.
- **One `<script>` of 5,000 lines shares one scope.** A new `const lxB` or
  `LXD` beside an existing one is a SyntaxError that kills the WHOLE page;
  `MIDTOWN` never appears, and a wait-for-it loop just times out. Read the
  console first, and grep a short name before declaring it.
- **The demo cannot be watched in real time while the pane is hidden**
  (no rAF). Drive it with `lxDemo.play(i); pause(); advance(s); settle(true)`
  and render by hand.

## From the whole-show round (2026-10-11)

- **A YouTube playlist called "the soundtrack" may be fan lighting videos.** Jack's playlist (and a later link) were
  fan lighting-design renders on the album audio. Read the titles before planning around a source.
- **The Eos CSV's group membership is in the Group rows' TIME_DATA column** ("101>104", "121 116 111"), not in LEVELS.
  And its LOCATION_X/Y/Z for MOVERS is offset ~(−3.58, −2.76, +8.55) from the patch frame — ignore it; the focus
  points (X/Y/Z_Focus) ARE in the patch frame.
- **Real cue islands track from cues that are not in the file.** A reconstruction that runs into a real island must
  put every channel back to the real tracked state (in the dark, before the island's FTB/first cue) or the real cues
  land on the wrong colours and positions. Every segment agent built a "leak" check for exactly this.
- **A light's spread is 1/R², not 1/R.** Single units looked right at 1/R; a whole show's worth of 110° strips washed
  the set white. Calibrate a pool's brightness against a REAL cue photo, not against one unit alone.
- **The engine's aim solver (`lxSolve`) misses near-vertical heads by up to 20 cm, and the miss depends on where the
  head started** — so seek and play-through disagreed by 25 cm until the show player re-solved from each answer.
  The fix belongs in `lxSolve`.
- **Agents share the scratch directory: one rewrote another's helper** (`recv.py` came back on a new port, saving to
  its cwd — the repo). Give each agent its own file names, and read a helper before running it.
- **Synced lyrics are a timing source, never content.** LRCLIB matched all 46 album tracks to within a second; keep the
  sheets in scratch, scan the output for 4-word runs, and reword notes that paraphrase a line.
- **python's `http.server` (how the page is served locally) has no Range requests, so an `<audio>` streamed from it
  cannot seek** — set `currentTime` and it plays from the top, silently. Load a long file into a Blob first.
- **`assets/audio/` already has a whitelist rule** (`assets/audio/*` plus `!` exceptions for the committed Beetlejuice
  files). Adding `assets/audio/` as a directory rule would override those exceptions. Anything new there is ignored
  already; check with `git check-ignore -v` instead of editing `.gitignore`.
- **A light added ON TOP of a surface loses the surface** ("a wall loses its texture, one solid colour"). Multiply by
  the surface's own unlit colour (the albedo pass). And never floor a dark albedo — it flattens the texture; scale it.
- **`MIDTOWN.lx.check()` while the show plays reports ~80 false fails** (the show re-drives what the check sets). Stop
  the show first.
- **Augment3d's renders draw the MAC Viper's CMY differently from textbook CMY** (C88/Y55 is teal in ours, indigo in
  theirs). The data is right; do not "fix" the export to match a photo. **Corrected 2026-10-12: the data is right AND
  the photos are right** — a real cyan dichroic is a deep blue-cyan that passes little green, so C88/Y55 IS blue on a
  Viper. The engine's ideal flags ([0,1,1]) were the wrong model; `LX_CMY_FLAGS` holds measured-looking transmissions
  (cyan [0.05, 0.3, 1]) and the ambers (M33/Y86, M68/Y100) stay amber. Fit a colour model to the photos before
  declaring the renderer wrong.

## From the cue-review round (2026-10-12)

- **A hidden Browser pane gets no animation frames.** `requestAnimationFrame` never fires while the pane is hidden,
  so anything awaiting a frame (a capture, a tween, `setAnimationLoop`) hangs until the 45 s tool timeout. Draw
  synchronously: `MIDTOWN.frame()` runs one full frame (the pools' depth pass included) and `canvas.toDataURL()`
  right after it has the picture.
- **python's `http.server` lets the browser cache `midtown.html`.** After an edit, a plain reload served the old
  file; `MIDTOWN.frame` "did not exist". Navigate to `midtown.html?cap=N` with a fresh N after every edit — and after
  REVERTING one, or you compare against the version you meant to throw away.
- **Additive decals blended straight onto the sRGB canvas add in encoded values, not light.** Two half-bright pools
  overlapped to white (366.01's ring was one white blob). Accumulate pools in a linear buffer and encode once, with a
  knee that rolls off the brightest channel and keeps the others' ratio (`LX_ACC_KNEE`), or every overlap goes white.
- **The export's two Viper profiles share one gobo wheel, but the labelled palettes only name the main profile's
  channels** — so `learn_gobos` knew slot 2 = Construction for channels 1–40 and emitted `"slot:2"` for 91–100,
  which the player silently ignored (654 gobo changes dropped: every ring look on the second profile stayed on its
  template). Share a learnt table across profiles of the same fixture. The gobo table in `hamilton-eos.json` now
  has `6.4` (Open: the beam palettes that hold it are labelled for the OTHER wheel).
- **`gotoCue(q)` on a cue with a follow of 0 shows the FOLLOWING cue's look** (204 → 204.01): both fire at the same
  T. A cue photo of such a cue is a state the player never holds; compare the follower.
- **The tracked rows of a parted cue (`TRACK_TYPE b`, part blank) are values already in effect, not moves** — the
  converter puts them in the cue's own `ch` with the cue's time (none → the 5 s default). In Eos they do nothing; in
  our player they re-assert the real state over 5 s where a reconstruction had drifted. Not a bug, but a 5 s fade on
  a FTB's blank-part rows is NOT the FTB being slow: the real moves are in part 1 at 0 s.
- **Eight agents on one Browser pane: each in its own tab** (`tabs_create`, pass the tabId), never the shared one,
  or two agents' `gotoCue` calls interleave on the same page and both read the other's state (the cue pointer
  jumped to "638" mid-test: another agent had loaded a different show file into the tab).
- **Eight agents on one machine: give each its own PORT, and say so.** Two reviewers picked 8097 for their preview
  server; the second one force-killed the first's python to take it. Name a port per agent in the brief (8090 + N),
  and never kill a listener you did not start.
- **A helper that reads a file from another session's scratch breaks the moment that folder is gone.** `audio.py`
  read the album's loudness bins from the PREVIOUS session's `shots/`; three agents each wrote their own copy before
  anyone told me. Copy a helper's data with the helper.

## From the automatic-actors round (2026-10-12)

- **Stopping a pointerup to "take" a click leaves OrbitControls holding the button down.** r160's OrbitControls
  registers its pointerup on the canvas at pointerdown; a capture-phase listener on `#stage` that calls
  `stopPropagation()` on the pointerup starves it, and the next mouse move rotates the camera with no button
  pressed. Take a click from the page's own handler by clearing its `press` (same module scope) instead; stop
  only a pointerdown the orbit must never see (a marker drag).
- **A capture listener on `#stage` also catches clicks on every panel inside `#stage`.** The first cut of the
  Blocking panel picked markers behind its own buttons. Check `e.target === canvas` first.
- **A pool's depth band stops 0.4 m short of what it lands on, so a body standing in it is lit to the shins.**
  `lxPoolBand` fits the cone to the scenery its twelve rays meet; anything taller standing in it (an actor) is
  outside the band and discarded. `actPoolBands` widens the band of every lit pool with an actor in it, each
  frame — any new thing that moves through pools needs the same.
- **The Browser pane's `preview_start` reads the MAIN checkout's `.claude/launch.json`, not a worktree's.** A
  config written in the worktree was "not found"; the main one's `the-house` serves port 8080 from the main
  checkout (Jack's). Serve the worktree with a background `python -m http.server <port> --bind 127.0.0.1` and
  `preview_start({ url })`.
- **A hidden pane gets no animation frames, so the show clock does not move** (`document.visibilityState`
  "hidden"): Play looks dead. A screenshot brings the pane up and the clock runs; `MIDTOWN.frame()` and the
  check functions do not need frames.
- **`MIDTOWN.show.state` can throw on `main`** (fixed on `actors`, PR #234: the adapter answers 0) once the YouTube adapter is the show's audio and YouTube cannot
  play: `showState` reads `SHW.A.currentTime.toFixed` and the adapter has no time. A test that calls
  `showAdvance` (which ends in `showState()`) throws with it — `actCheck` steps `showTick` + `lxTick` itself.
- **A seek-equivalence check that seeks to the SAME moment it just played to proves nothing about history.** The first
  `MIDTOWN.actors.check()` played up to T, then seeked to T: a deliberately broken label that only updated on small time
  steps passed, because the stale value the seek left behind was the value play had just set. Seek FIRST, as a jump from far
  away (600 s), then play — now the broken label fails it. `show.check()` (the cues) seeks after playing too; its state is
  re-folded from scratch on every seek, which is why it holds there.
- **Eight agents editing one file corrupts it, even "each in its own section".** During review 2,
  `tools/blocking/props.py` was broken twice by concurrent edits: a duplicated block in the docstring, and a quote
  error. Each agent's exact-string Edit read the file, and another's write landed in between. It was repaired both times.
  - Sections make edits small; they do not make them atomic.
  - After a parallel round, read the shared file whole, parse it (`ast.parse`), and run it before trusting any output.
  - Better: give each agent its own file and let the shared one import them.
- **Python's `open(path, 'w', newline=BAD)` truncates the file, then raises.** A rewrite script with
  `newline='\\n'` (a doubled backslash) emptied `tools/blocking-plot.py` and only then failed with
  `illegal newline value`. Recovered from git. Write to a temporary name and rename, or validate the arguments before
  opening for write.
- **A Browser pane that is hidden or squeezed renders a tiny canvas, and every measurement taken from it is wrong.**
  The merge round's first frame-cost numbers (24 ms) and its twelve proof shots came off a 302 × 52 canvas — the pane
  was collapsed to a strip. `MIDTOWN.renderer.domElement.width/height` first; for numbers and pictures,
  `renderer.setSize(1280, 800, false)` and the camera's aspect before measuring.
- **`python -I` leaves the script's own directory off `sys.path`.** A generator that does `from lib import *` (its
  sibling) fails under `-I` though `python export.py` works. Insert `os.path.dirname(os.path.abspath(__file__))`
  into `sys.path` at the top (the copies in `tools/blocking/` do).
- **A blackout test that counts every channel in the cues calls dark cues lit.** The editor first counted any channel a cue
  set above 0: six Color Force channels (764, 766, 803–806) sit at 57 % through Act One's end, but no unit answers them (no
  `type` in the Eos file, not in the rig), so eleven of the page's blackouts — the end of Non-Stop among them — read "lit".
  Count only the channels a unit in `assets/hamilton-rig.json` answers; then all 892 cues agree with the page's own dump.
- **A clock that clamps to "just before the end" and then asks "is this the music?" re-seeks at every boundary.** The
  editor clamped each song's clock to its length − 1 ms, and its music test was `at < length − 1 ms`: false there, so the next
  frame ran the silent clock across the boundary and force-seeked the element into the next song — two seeks per song
  boundary, each landing by Chrome's VBR index and stalling the clock, so sound and clock drifted (1,125 s in 1,231 s). While the
  element plays, IT is the clock (`S.clock = 'audio'`), across boundaries, with no seek; the silent clock is for lead-ins,
  tails and no file only.
- **A hit test by "nearest centre" steals clicks from a small shape drawn beside a big one.** In the editor's Simple mode a
  carried prop's square sat d/2 + 0.22 m ahead of its carrier, drawn UNDER her dot; a press on the half of the square nearer
  her centre found her (45 % of a desk's visible square at 48 px/m), so Jack dragged the person and could not put the prop
  down. Draw the small thing on top, clear of the big one, and give it its own button.
- **`JSON.stringify` writes −0 as 0.** The editor keeps undo steps and its draft as JSON; the merged file has a few `-0.0`, so
  an undone edit no longer downloaded byte-identical. Snapshot with a replacer that keeps the sign (`toJ` / `fromJ` in
  `blocking.html`).
- **A frame-time clock clamped per frame runs slow when frames are slow.** The editor clamped each frame's dt to 0.25 s; in a
  throttled pane (a frame every few hundred ms) the silent lead-in ran at half speed. Clamp only against a long gap (1 s).
- **A `<canvas>` given only `width: 100%` in CSS takes its height from its 300 × 150 attribute ratio.** The editor's scrub
  bars grew to 670 px each while the pane was hidden (no frame had sized them yet). Give a canvas a CSS height.
- **A speed check that does not know about offstage flags reports invisible moves.** `MIDTOWN.actors.check()` flagged 19
  legs at up to 128 m/s after the merge — every one between two `off` waypoints (a body crossing the wings in the dark).
  The page's check now skips them, as the merge always did; keep the two checks' rules the same.
- **At "Set fitted" the set has holes the cuts made at that scale**, so a floor ray that finds the gallery at
  real size can fall through to the deck there. Author blocking at Real size (the default).

## From the limbs round (2026-10-13)

- **The decimated mannequin is not a clean manifold.** `assets/mannequin-woman.glb` (quadric clustering) has 608
  non-manifold edges and 333 open ones. Cutting it into parts and capping each part's open loops with fans failed three
  ways: loops break at pinched vertices, a zigzag rim's area vector points either way (so a whole cap comes out inside-out,
  dark or see-through), and a fan over a long contact patch is spikes. `tools/mannequin-rig.py` closes the cuts with a
  voxel LINER instead (RULING FS). If you ever fan-cap a scan, wind each fan triangle on its own toward an outward
  reference, never the loop as a whole.
- **A voxel surface built from the cells the scan passes through sits OUTSIDE the scan** (by up to a cell) and pokes through
  it everywhere — a blotchy second skin. Build it from the cells wholly inside (not the shell), then set it a few mm in.
- **A scan with the arms against the body has no surface there.** The sleeve was fused to the hip and the armpit; whatever
  rule cuts the arm off, the body's side under it does not exist in the scan. Give the crease to the BODY (a tighter
  distance rule on the body's side of the arm): a hole in the arm's inner side faces the body and is seldom seen, a hole
  in her side faces the house.
- **An `animate` that skips unseen bodies leaves their limbs stale**, so a limb comparison that includes unseen bodies fails
  for no reason. `MIDTOWN.actors.check()` compares limbs only for bodies seen on both sides (a seen / unseen disagreement
  is counted as a visibility failure).
- **The first timing run after a page load is ~10 ms high** (75 ms frames read 84–104 on the first of three runs, every
  time). Take several runs and drop the first before comparing a before and an after.
- **Clicking a viewpoint button and capturing in the same script captured the old view.** Two shots taken a click apart
  in one call (`v-back`, then `v-front`) came out byte-identical. Click, let a call return, then capture.
- **A table copied into three tools drifts.** The prop kinds' sizes lived in the page, the merge, the plotter and a
  partial copy inside `props.py --check`. The partial one lacked `crate`, so the check crashed the first time a reviewer
  used a crate. Copy the WHOLE table, and name it the same in each place, with a comment saying where the others are.
- **The Browser pane is shared with the other agents.** In review 3, another agent navigated the fronted tab to its own
  page in the middle of my checks. My next call then ran against the wrong page (`window.MIDTOWN` undefined).
  - Pass `tabId` on every browser call once there is more than one agent.
  - Re-read `location.href` before trusting a result.
- **A corrective step judged against the ORIGINAL request undoes itself.** The sound tap measured a skip's landing
  error e and seeked by −e, which was right. But the next check still computed the error from the first request's
  want / req, saw e again, and moved it back. So a back skip resumed about e from where it was asked: 11 s, 16 s.
  The symptom looked like the browser's history defeating the fix; it was the bookkeeping.
  - Every corrective action must re-arm its check with the state it created: here, the target advanced by what has
    played, and the new request.
  - Test a closed loop by its RESULT (where it is, against an independent clock), not by its own "synced" message.
- **A helper that rewrites a waypoint from `pos()` dropped the level.** `seg1/lib.py` `turn()` copied x and z only, so
  everyone who turned on the gallery stepped back down to the deck for that waypoint (the page's floor ray follows the `y`
  hint). It now carries `y`. Any helper that copies a position must copy `y` with it. Check a gallery scene by sampling
  `sim()`'s level, not only x and z.
- **This machine's Bash tool rejected a heredoc** (`unexpected EOF while looking for matching '`) whose body held apostrophes
  or a `'''`, even with the delimiter quoted — the command never ran. Write the text to a scratch file with the Write tool
  and `cat` it, or patch with a small Python script that reads its replacement text from a file.

## From the blackout round (2026-10-12)

- **A reconstructed "pull-in" that leaves one pool on a black stage IS a blackout to the person watching.** Eight
  reviewers judged cues from stills and wrote "everything down to Hamilton in warm" at 5–10 % on the surround; from
  the house that is 3–5 % of the frame, and Jack called every one of them a blackout, and the ones that came before a
  button "too early". Measure, don't judge: `CAP.scan` (HANDOFF, this round) renders every half-second from the house
  camera and prints the mean luminance per cue; anything under ~0.06 that is not a real FTB wants a surround.
- **Both audio paths were checked before touching a single `at`.** "The timing got off really bad" turned out to be
  the pull-ins above, not the clock: the one-file soundtrack's `tracks[].file` starts all sit on a measured silence
  (`shots/soundtrack-env-20ms.f32`, copied with `audio.py` this time), and the YouTube uploads are the album's length
  to the second (`getDuration()` through the IFrame API — poll until `getVideoData().video_id` is the one you cued,
  or you read the PREVIOUS video's duration). Check the clock first; it is cheap, and moving `at`s to chase a
  perception would have broken every real island.
- **Merging two cues' `ch` maps is per CHANNEL, not per key.** `dict.update` on the channel level replaced
  `{"cp": 28, "i": 60}` with `{"i": 75}`, so the lustrs kept the previous song's palette and the "full warm stage"
  came up blue. Merge `{**a[k], **b[k]}` for every key, and render the result: the offline fold cannot see it,
  because it does not resolve `cp`/`preset` references the way the player does.
- **Removing a blackout cue is not a deletion.** The next cue only sets what it lights; everything the blackout took
  out stays lit through it. Fold the intensity state up to the removed cue, and move its zeros into the next cue (as
  channels, with the groups expanded, so a group zero cannot override a channel the next cue sets).
- **A browser does not seek a variable-bitrate MP3 where you ask.** Chrome seeks a VBR file with a Xing table by that
  table — 100 cells, each byte position a 1/256 of the file (33 s of audio on a 2.4-hour file) — lands on the cell's
  byte, calls it the cell's nominal time, decodes on to the requested time and REPORTS the requested time: what plays
  was up to 52 s away. Playing from the top is exact, so nothing shows until someone skips ("when I skip it
  misaligns"). Measure it, don't reason about it: route the element through Web Audio (`createMediaElementSource` →
  a ScriptProcessor summing RMS per 20 ms), match the live envelope against the file's stored one (normalised
  cross-correlation, a ±70 s window — a narrower window finds a confident wrong peak in repetitive music, and 4 s of
  capture can lock onto a repeated phrase; 8 s is safe), and the offset is the landing error. The frame index
  predicts it to 0.1 s for 98 cells — and two cells decode from the cell before, which no model would have said.
  The fix lives in the show file (`soundtrack.seek`) and `showSoundSeek`; a different copy of the album needs the
  table rebuilt (`mp3toc.py`, then `probes.py` to check).
- **A browser's seek is history-dependent: a table of landings holds only for a region the page has not played.** As the
  file plays, the demuxer indexes every frame it reads with the time it believes it is at; a later seek lands on those
  entries, labelled with whatever error the run that read them carried. So the open-loop table (above) was right going
  forward into fresh territory and wrong going back ("works going forward but doesn't go back"). The only clock to trust
  is the sound: tap the element through Web Audio and match its loudness against the stored envelope after every seek
  (`sndTick`). Two things that bit on the way: `createMediaElementSource` reroutes the element's output through the
  context, so a context that never runs (no gesture) MUTES the music — make the context on the Play click and tap the
  element only after `ctx.state === "running"`; and the first Play often comes before the file's blob has landed, so
  the tap must also start from the blob handler (the click's activation still allows it). Test it the way it fails:
  run across a table cell, skip away, skip back, and read `MIDTOWN.show.sound`.

## From the dancing round (2026-10-13)

- **A comb fit always prefers half the tempo.** A comb's mean onset strength over the beats is highest on the sparser grid,
  because half the tempo keeps only the strong beats. The first pass of `tools/beats.html` measured Alexander Hamilton at 68
  BPM and The Schuyler Sisters at 51. The octave has to be RULED, not scored. `tools/beats.html` takes the count a dancer
  counts, 70–140.
- **Snapping a canon to the beat swallows it.** The first cut added `canon` to `at` and then snapped to the nearest beat, so
  a 0.25 s ripple at 80 BPM (a 0.75 s beat) put all four bodies on the same beat. Snap `at`, then add `canon` (page, editor,
  merge alike).
- **A `//` comment pasted into the MIDDLE of a long line comments out the rest of it.** It happened twice:
  - `actTick`'s update line lost its `ACT.T = T; … }`, and the page died with "Unexpected end of input".
  - The editor's `window.EDITOR` lost every method after `beatAt` (`recClear is not a function`).

  An exact-replacement script that adds a note mid-line must use `/* … */`.
- **Python's `open(p, 'w')` on Windows writes CRLF.** Every file the apply scripts wrote came out with CRLF line ends.
  `midtown.html` alone had 8,811. Git warned "CRLF will be replaced by LF". Write with `newline='\n'`, or put the bytes back
  before committing.
- **A spine that tips forward turns its children's "forward" toward the floor.** The arms are children of the spine. In the
  crawl the spine pitches 1.25 rad, so the arm's rest (hanging) points down and BACK, and "forward" points down. The first
  crawl's arms flailed behind her. Write limb angles relative to the parent's frame, not the world's.
- **YouTube's transcript endpoints are gated.**
  - `timedtext` returns an empty body without a PO token.
  - `youtubei/v1/get_transcript` answers 400 "Precondition check failed", from Python and from the page alike.

  What worked: in the Browser pane on youtube.com, hook `XMLHttpRequest` / `fetch`, then make the player reload its caption
  module (`player.unloadModule('captions'); player.loadModule('captions'); setOption('captions','track',{languageCode:'en'})`).
  Read the player's own `timedtext` response. Wait for the ads to finish first: their captions come through the same request,
  so filter by `v=<id>`. For frames, draw `<video>` onto a canvas AFTER `requestVideoFrameCallback`. Seeking a paused video
  and drawing on `seeked` drew the same stale frame nine times.
- **The editor's whole-file export is a byte check.** A field the merge writes and the editor does not keep — `moves` here,
  props' `model` in FU — breaks "byte-identical when nothing is edited" silently, at the first actor or prop that has one.
  Check `EDITOR.fileText() === EDITOR.sourceText()` after any format change.

## From the video capture round (2026-10-14)

- **Python 3.15 has no torch, torchvision or onnxruntime wheel** (checked 2026-10-14: torch 2.14.1 stops at cp314,
  onnxruntime 1.31 too). Jack's machine has 3.15 only; the `tools/vision/.venv` must be made with `py -3.13` (or
  3.14) or stage 2 cannot import ultralytics. Stage 1 (numpy, OpenCV, imageio-ffmpeg) does install on 3.15.
- **The repo lives in OneDrive, so `video/` would sync 1.5 GB of footage.** `video/` is a directory JUNCTION to
  `C:\Users\jackf\Videos\hamilton-clips` (`cmd /c mklink /J`, no admin). Git sees a plain directory; the ignore
  rules apply through it; `INDEX.json` and `README.md` inside are tracked. A fresh clone has no junction — make it
  before importing, or the clips land in OneDrive.
- **A `{**stats}` merge with a key that matches the data key overwrites the data.** `align.anchors` (the list)
  was folded with `anchor_stats()` whose count was also called `anchors`; the list became an int and the next read
  crashed on it. Counts are `count` now. Name a summary field after what it summarises, never after the thing.
- **A single 10 s envelope window hits 0.45 on the WRONG number.** The first global search of the alignment
  accepted it and the whole chain followed (28 s off on a synthetic Guns and Ships). A global find must stand clear
  of its runner-up AND agree with a neighbouring window correlated on its own; a chain only ever moves ±2 s a step.
- **Python's `open(p, 'w')` on Windows writes CRLF — again.** The in-place patches to `run.py` through
  `open(p, 'w').write(s)` turned the whole file CRLF; `file` shows it. Normalise before committing (`sed -i 's/\r$//'`)
  and write committed files with `newline='\n'`.
- **The JDownloader playlist grab names files by title and fetches the audio separately.** `Title - Hamilton
  (Original Cast 2016 - Live) [HD] (1080p_24fps_H264-128kbit_AAC).mp4` plus a `.m4a`/`.opus` beside it; the mp4 is
  muxed with its audio. `?` in a title becomes `¿`. The `index --import --rename` route places them by title words.
- **A low rms from five or six set points in one plane proves nothing about the camera.** Rail + gallery edge + the
  centre lip let the lens and the distance trade off freely: the same frame solved at 9 m / 90° and 60 m / 11°, both
  under 6 px. Only a physical prior plus the bodies' height through the candidate camera pins it; points spread
  across the width at deck level do it without the cue. (2026-10-14, the calibration round.)
- **The "known good" reference was itself a wrong solve.** AGENT-CALIB.md told nine agents Guns and Ships s16 was 45 m
  back at 24°, and the solver's `HOUSE_CAMERAS` carried it; it was misidentified posts. A reference an agent is told
  to trust must have been checked by a second method (the bodies' height, a sibling shot) first.
- **"A camera on the stage means the points are wrong" is false for a film shoot.** We Know has on-stage cameras at
  the SR lip and several numbers a pit camera at deck height; a hard bound on camera height rejected real cameras.
- **Re-aligning stage 1 silently stales stages 4–5.** `frames --no-decode` rewrites every frame's `at`; `out/` keeps
  the old ones. `floor` then `ident` must follow any re-alignment (ident now warns when it has to match by nearest frame).
- **Agents sharing one scratchpad overwrite each other's helper scripts by name** (`crop.py`, `sheet.py`, three
  times). Give each agent a subfolder in the brief.
- **The stair units move between numbers.** Set points for them hold within a song at best; across songs they pulled
  solves off by 18–200 px.

- **A grid change silently moves every `bar=` / `beat=` entry in that track.** `dance.py` turns bar and beat into
  a time through `assets/hamilton-beats.json`, so re-gridding Guns and Ships by two beats made every "bar N beat 3"
  entry resolve two beats late until it was re-placed as "beat 1"; My Shot's beat-2/beat-3 work-arounds became
  wrong the moment the tempo changes went in. After any grid edit, re-place that track's entries by bar and read the
  merge's "off the beat" warnings. (2026-10-14, dance round 2.)
- **`with` is a Python keyword.** `dict(with='burr')` is a syntax error; `dance.py` takes `with_=` and `put()` writes
  it out as `"with"`.
- **A move overrides a sit, and the sit does not come back.** The later-wins rule (FV) means an upper-body move given
  to a seated body stands her up for the rest of her seat. Two seated actions are HELD in `dance.py` for a seated
  layer that is not built; do not "fix" them by shortening the sit.
- **The Browser pane serves `midtown.html` from cache** (transferSize 0): a plain reload runs the old code after an
  edit. Navigate to the URL with a fresh `?r=N` each time.
- **With the Browser pane hidden, `requestAnimationFrame` never fires.** A `javascript_tool` script that awaits it
  hangs to the 45 s timeout and then runs later, when the pane is next shown. Drive the page's own synchronous
  frame (`MIDTOWN.frame()`) instead.
- **A body-frame `dvReach` reads the spine and pelvis angles already in V.** Set the lean before calling it, or the
  hand lands where the upright body's hand would, off by the lean.
- **On an arm abducted to horizontal, `dvArm`'s forward raise rotates about the arm's own axis** and shows nothing;
  swinging it behind needs the twist (Euler XYZ). Same family as the four orientation-sign traps: check a palm
  POSITION with the IK, never by eye.
- **A long `python - <<'EOF'` heredoc full of quotes fails in the Bash tool with "unexpected EOF".** Write the
  script to a scratch file and run that.

## From the second-house round (2026-10-14, one Opus agent)

- **Two clones of one GLB share geometry.** `scene.clone()` copies objects, not buffers: `cutBeams` edits a
  geometry in place and `lobbyHoles` REPLACES one and disposes the old, so the first house's cuts and holes would
  have landed in (or freed the buffers under) the second. Every mesh of a clone gets `geometry.clone()` before
  anything touches either house — even for an edit that swaps geometry rather than changing it.
- **`lobbyHoles` only took a fill at the identity transform** (an exact `matrixWorld` check) — a moved copy was
  refused as "not a plain fill" and left whole. It now takes the copy's x offset.
- **Furniture placed at fixed x is not "in the room".** The bar's front counter sat at x 7.4 and the benches at
  literal x; widening `LOBBY.x1` alone left the bar standing in the middle of the room. Key every fitting off
  `L.x0` / `L.x1` / the openings, as the box office already was.
- **A baked piece made "to the walls" of one house reaches into a neighbour.** Jack's stage-floor slab (box 21,
  42 × 39 m) ran ten metres past house 1's wall, harmless until Theatre 2 stood there — then it was a black box
  across that stage and a 3 cm step in its floor. Trimmed at Theatre 2's wall; check every baked piece's extent
  whenever scenery is added beside the house.
- **The console tool's `pattern` is a plain substring**, not a regex: `lobby|walls` matches nothing.

## From the doors round (2026-10-15)

- **A gap thinner than the body between two collision surfaces lets the walk's middle ray through.** A closed pair
  of door leaves with a 6 mm meeting gap stopped a walker square on at 0.18 m, not the body's 0.25: the middle ray
  (reach 0.25) went through the gap and only the shoulder rays (reach 0.18) hit. Close every such gap for the rays
  (the doors have an astragal on each face), or the walker's eye ends up inside whatever is behind it.
- **A leaf you open on E swings THROUGH a walker standing in its sweep.** The doors no longer open for the walker
  coming near (they open on E), so the old stall — a runner from the house meeting a leaf mid-swing — is gone; but
  E reaches 2 m, and a walker in the passage within a leaf's width of the frame who presses E has the leaf pass
  through their body (the walk stops movement, it never pushes). They are not trapped: the leaves' boxes are
  FrontSide, so a ray starting inside one misses its faces and they walk straight out. Make a leaf DoubleSide, or
  give the doors a push, and that changes.
- **A vertical fold reads flat under the hemisphere light.** The hemisphere shades by how far a normal points up, so
  every face of a vertical pleat gets the same light, and the unlit passages have nothing else: a pleated curtain
  rendered as one flat dark panel. Its pleats are shaded by a stripe map on the cloth's own u (`curtainPleats`, as map
  and emissive map), which bunches with the pleats.
- **An agent's worktree may be cut from `main`, not the branch the brief names.** This round's was at `main` while
  the work belonged on `second-house` (whose `midtown.html` is 8 KB bigger). Check `git merge-base --is-ancestor`
  before the first edit; a fast-forward was enough here.
- **An isolated worktree agent cannot edit the root checkout's `.claude/launch.json`**, and `preview_start` reads
  only that one, so the "add it to the root's" fallback is refused. Start `python -m http.server <port>` in the
  worktree by hand (in the background) and open your own tab at it.

## From the Theatre 2 works round (2026-10-15)

- **A cut applied once at load vanishes on the first bake or undo.** `reapplyAll` restores every geometry in
  `originals` (every mesh any cut has touched) before it re-applies the lists it knows. A box applied anywhere else
  is gone the next time it runs; Theatre 2's booth and desk boxes live in `HOUSE2_CUTS`, which `reapplyAll` applies
  with the others, scoped `only: 'house2'` so they never reach house 1 or the set (and his boxes never reach Theatre 2).
- **`towerNear`'s pre-transformed copy is not bit-identical to casting at the meshes.** The scan's meshes carry the
  GLB's node transforms; a ray against the merged world-space copy lands ~1e-8 m off a ray against the originals.
  Printed to 3 decimals it is the same line, but the geometry built from it moves — so the first house's desk still
  casts at its own meshes (byte-for-byte as before), and only Theatre 2's uses the copy (~0.2 s off the load).
  The first house's desk measure costs ~1.3 s of the load; switching it to the copy is a ruling, not a free win.
- **Two booths, one group name.** The walk's collision grid takes scene children by name (`followspot booth`,
  `lighting desk`); Theatre 2's groups carry the same names (`userData.house = 2` tells them apart). Anything that
  ever looks a booth up BY NAME (`getObjectByName`, `find(o => o.name === …)`) now gets the first of two.
- **The Browser pane runs the page at ~1.5 fps when the Claude window is not in front.** The frame loop caps `dt`
  at 0.1 s, so game time runs 6× slow there: a 0.7 s door swing took ~5 s of wall time and a 3 s walk moved 1.1 m,
  which reads as "the doors are slow" or "the walk is stuck". Count `requestAnimationFrame` over two seconds before
  trusting any timing in the pane, and give a walk-through ten-second waits; the numbers in his Chrome are right.

## From the backstage round (2026-10-15)

- **Theatre 2's fills are two triangles each, and nothing splits them.** `applyCut` drops a triangle by its centroid,
  so a door-sized box on `h2: back_brick_lo` (one 14 × 5.4 m quad) takes the whole wall or none of it; `wallSplit`
  splits only house 1's meshes. The stage doors' box (`BACKSTAGE_CUT`) has `buildBackstage` split Theatre 2's meshes
  along its faces first (`wallSplitMesh`, before the first `reapplyAll`: a mesh already in `originals` cannot be
  split cleanly). Any new box on Theatre 2 needs the same. And keep its faces off the deck: the scan's deck
  (`h2: Object_5`) runs to z 8.81 under the brick, so a box from 8.80 would have holed the stage floor.
- **`HOUSE2_CUTS` and `VIEWS` are evaluated long before `BACKSTAGE` is defined.** A literal there that reads
  `BACKSTAGE` is a temporal-dead-zone ReferenceError and the page never loads. The backstage pushes its box into
  `HOUSE2_CUTS` from its own section, and its view is written out in numbers.
- **A SpotLight casts nothing here, so it lights through walls.** A down-cone from the backstage ceiling reaches
  anything lit (MeshStandardMaterial) inside its cone, on the far side of any wall — a light in the corridor behind
  house 1 would have lit the set's upstage platforms. The backstage's two hang where their cones meet only the block
  and Theatre 2 (whose materials are unlit). Check where a cone lands before hanging one.
- **A dark map times a dark emissive is black.** `emissive × emissiveMap` (both linear): the vinyl's grey map under an
  emissive of 0x262626 glowed nothing and the corridor floor rendered black away from the lights. An emissive-lit
  floor needs an emissive near white when its map carries the colour.
- **The hidden pane can give no animation frames at all**, not just 1.5 fps: `requestAnimationFrame` fired 0 times
  in 2 s this round. Drive the walk from the console with the walk's own code — `MIDTOWN.walk.step(0.05)` and
  `MIDTOWN.doors.tick(0.05)` in a loop with `MIDTOWN.walk.keys` held — and draw with `MIDTOWN.frame()`.
- **Frame times in the pane drift by ±5 ms between loads** on the Intel UHD (Back of house read 24 ms, then 29–36 ms
  for the same page). Only an A/B inside one session (toggle `visible`, re-measure, interleaved) separates a cost of
  a few ms from the drift.
- **An InstancedMesh inside a group the walk's grid takes by name puts ONE copy of its geometry at the origin.**
  `colliderMeshes` reads `o.geometry` through `o.matrixWorld` and never the instance matrices, so the mirror bulbs (121
  spheres) would have been one phantom sphere at (0, 0, 0) on house 1's stage, in the walk's grid and the lights'
  landing rays. The bulbs are a scene child of their own (`backstage bulbs`), outside the regex.
- **A counter at 0.75 m with knee space does not stop the walker.** The walk's wall rays sit at 0.46 / 0.8 / 1.2 / 1.7 m
  over the feet: the 0.8 ray passes over a 0.75 top and the 0.46 ray goes through the knee hole, so only the centre's
  head check (`rayUp`) stops the body, by then half under the top. The make-up counters have a closed front (drawers to
  a plinth); anything meant to stop the walker needs a face across 0.46 or 0.8. Things 0.40 m or lower are stepped ON.
- **A vertex-coloured MeshStandardMaterial glows a flat grey, not its own colour.** `emissive` is a uniform; vertex
  colours tint only the diffuse. The fittings' `bsColour` multiplies `totalEmissiveRadiance` by `vColor` in
  `onBeforeCompile` (with its own `customProgramCacheKey`), so a red costume glows red in the unlit rooms.

## From the worklight round (2026-10-15)

- **A real light on these stages lights the backstage through the back brick.** The corridor floor behind either stage
  lies within a degree or two of the upstage deck as any lamp on the stage sees it, so no lamp position and no circular
  cone lights the one and not the other, and three.js has no per-object light mask (and a SpotLight casts nothing here).
  The worklights' light is a term in the materials' shaders, clipped to each stage house's box (`wlPatchScan`,
  `wlPatchLit`): nothing behind the brick, and no real light, so it costs no frame while off.
- **The scan is double-sided: an `abs(N·L)` term lights a wall from behind.** The first worklight lit the proscenium's
  audience face from a lamp upstage of it. A face of the scan takes the light only when the lamp and the eye are on the
  same side of it (`a * dot(N, cameraPosition - P) > 0`).
- **A multiplier cannot light the scan's deck.** Its texture averages ~0.9 % (the engine's pools found the same,
  `LX_DECK_ALBEDO`); five times near-black is near-black, and ×1.5 in linear is ×1.2 on the screen: the first worklight
  changed the frame's mean 34 → 38 and looked like nothing. It adds a lift in the material's own colour (`diffuse`, which
  is base × the slider, so the two still multiply).
- **A level ray cannot see a horizontal lip.** House 1's stage-left wall has one at y 3.44, 4 cm proud of the face; rays
  every 0.25 m all read x −9.50 and the conduit ran through it. Faces are read off the walk's collision triangles
  (`wlFaceMax`). And a triangle crossing the measuring box clamps it: a rig pipe's end 3 cm off that wall (z 1.04–1.09)
  put the conduit 0.3 m off the wall until the switch moved to z 1.20.
- **The rig's grid of pipes is ONE mesh** (x −9.70…9.90, z 0.57…7.79, y 7.6): its bounding box says anything by the
  stage's side walls under it "meets the rig". Behind any box test against a rig mesh, test its triangles (`wlMeshIn`).
- **One straight walk line in house 1 is luck.** From centre stage toward the stage-left wall, the set's front posts stop
  the lines at z 0.40–0.50 and 0.65–0.70, and SL Boom 2's tower (z 0.91–1.51) the one at z 1.1; z 0.6, 0.8 and 1.0 reach
  the wall. A check that walks tries several lines. It drives `walkStep`, which prints the walk's one perf line per
  session — save and restore `walkPerf` around it.
- **Materials made after the shaders compile miss a patch-everything-at-load.** The actors and their props (24 materials)
  load after `compileAsync`; the worklights sweep the scene once a second (~0.6 ms over ~5,300 objects), so they are
  patched before anyone switches on.
- **`MIDTOWN.lx.work()` is not a getter.** Its defaults are (1, 0), so it SETS the work look to full, at once — called to
  read the level mid-show, it undid the show's fade. There is no read-only way to the work level from the console.
- **The pane's screenshot can be a frame behind `MIDTOWN.frame()`.** A toggle, a frame and a screenshot showed the state
  (once the view) before; take it twice. And the hidden pane throttles timers as well as frames: a `setInterval` sampler
  never finished inside the tool's 45 s — read state across separate calls instead.

- **The show has two ways to start playing.** `showStart` runs at the Show panel's OPEN (the preshow), and the Play that
follows goes through `showPause`, never `showStart`. A hook only in `showStart` (the worklight's, at first) misses
every Play from the preshow or a pause: switched on with the panel open, the light burned through the act. Hook what
"the show is playing" means, in both places, and make the hook idempotent so a second Play does not overwrite what Stop
restores.

- **A check that reads the record, not the thing.** `wlCheck` tested `r.box` (the JavaScript copy) while the shader
clips with the uniforms `uWlBox0/1`; a uniform stretched into the backstage lit the corridor and the check passed. A
check of a GPU-side value must read the GPU-side value (or prove the record equals it), and its pixel views must
include the place a failure would show — the corridor behind the house, not only the stage.

## From his act-1 and act-2 notes round (2026-10-15)

- **A brief's song title can name the wrong track; the checklist row is keyed by the track id.** The act-2 brief said
  "2-11 Washington on Your Side"; 2-11 is The Adams Administration (Washington on Your Side is 2-08). Jack's note
  ("jefferson come on at 19") sits on the `2-11` row of his blocking checklist. Read the row by id
  (`ArtifactData get songs/2-11`) and the title from `assets/hamilton-show.json` before you edit a generator.
- **Walking a scattered company into a line by NEAREST place makes them walk through each other.** For the 2-23 curtain
  call, a hungarian (least total distance) assignment into a 20-place line crossed 16 pairs (down to 0.04 m). Two fixes,
  and they work together. First, give each group its places in the order of where they stand (sort by x). Second, make
  them all leave together and arrive together (a stop with a small `dwell`, then one leg). Both ends of every path are
  then in order, and with one shared ease the order holds the whole way. What is left is the pairs that change order
  between groups. Sample the poses (0.05 s) and look at the minimum distance; do not trust the assignment.
- **A line filing off through one turn point squeezes its two end bodies together.** The two end bodies are 0.55 and
  0.80 m from the turn and reach it 0.25 m apart. Time each body's arrival at the turn by her PLACE in the file
  (0.55 + 0.58 k metres at 1.3 m/s, `k` from the end), not by her own distance; the page's "leave just in time" then
  peels the line from the end.
- **A generator's own range assert can forbid what the format allows.** `gen_seg8.py`'s `wp()` asserted `at <= LEN[track]`.
  But 2-23 has an OPEN tail (RULING FQ), so the curtain call after the music (2-23 211.8 to 240) could not be written.
  The assert now exempts the last track. Look for the same assert in any generator that writes into a lead-in or tail.
- **A `y` on a waypoint does not stand a body on a prop.** `y` is only where the page's floor ray STARTS (`actFloor`: the
  path height + 0.6 m, cast down through the walk's collider), and the collider is built from the set's static meshes:
  props are not in it. Lafayette's waypoint with `y` 0.8 (gs-table's top) passed the merge without a word (any number
  over 0.1 is kept, and only gallery heights are checked against the map), and the page still posed him at y 0.045,
  inside the table. "On top of a piece" needs the page to treat a placed prop's top as floor; until then, check
  `MIDTOWN.actors.pose(id, T).y`, not the file. **Since `prop-standing` it does** (`actGround`): an explicit `y` within
  0.1 m of a placed prop's top, more than 0.25 m over the ray's floor, with her inside its footprint. A `y` that is NOT at the
  top (a desk's 0.8 written for a 0.5 box) still leaves her inside, silently. Check the pose.
- **A merge can commit its conflict markers into `assets/hamilton-blocking.json`, and the page then stands NOBODY.**
  `60d0cd8` (his-notes ← notes-seg34) holds a `<<<<<<< HEAD` hunk in Lafayette's 1-20 / 1-21 / 2-01 waypoints. The page's
  only sign is one console warning (`actors: the blocking could not be loaded — Unexpected token '<'`) and "0 actors"; every
  check still passes, because there is nothing to check. Before any page work on a merged branch, run
  `grep -n '^<<<<<<<' assets/*.json`. To verify engine work meanwhile without touching the file, load a resolved copy from
  the console: fetch the text, drop one side of the hunk, `MIDTOWN.actors.load(JSON.parse(...))`. The fix is to
  re-run the merge from the generators, not to hand-pick a side.
- **"After the blackout" can be in the next segment.** 1-17's button fade ends at exactly the track's end (175.3 + 2.7 =
  178.0), and the next track has no lead-in or tail, so 1-17 178.0 and 1-18 0.0 are the SAME instant on the global clock: a
  waypoint at each is "time does not increase". An exit after the fade is written as a dwell on the last waypoint in one
  generator and the `off` in the next one's; both generators' "starts / ends offstage" self-checks then need the actor
  exempted (`CARRIED` in `seg3gen.py` and `gen4.py`).
- **`MIDTOWN.set` is not the blocking's frame.** It is turned 180° from `MIDTOWN.actors.group` (same origin): a camera
  placed at a set-local (0, 3.5, 9) through `MIDTOWN.set` landed backstage. Aim in `MIDTOWN.actors.group`'s frame
  (`localToWorld`), the frame of `assets/hamilton-blocking.json`.
- **Moving one formation's centre reshuffles everything after it.** 1-20's rally arc was centred on Mulligan; moving him
  moved the arc, `assign_ring` gave the drill block different bodies, and the battle, the night pools and the furniture
  carriers after it all changed (props.py's hard-coded `YT4` carriers no longer matched). Keep a formation's anchor where it
  was unless the note is about the formation, and diff the generator's own prints (`FURN`) before and after.
- **`dance.py`'s `at=` snaps to the nearest DOWNBEAT, not the nearest beat.** Satisfied's rewind was written `at=46.74`
  (the cue) and has started at 47.33 since round 2 (the next bar), 0.6 s after the stage began to rewind; the merge's
  "more than 0.1 s off a beat" warning cannot catch it, because the snapped time it receives is on a beat. For anything
  that must start inside a bar, give `bar=` and `beat=` (`beats.py <track> <seconds>` names them).
- **Moving an exit in one song moves the entrance in the next.** An actor walks on from wherever her last waypoint left
  her, offstage or not. Sending Lafayette off DSR in 1-08 (he used to wait in his MSL wing all song) made him walk on in
  1-09 from DSR, straight through Burr. After changing an exit, park her again in the wing her next entrance expects
  (an `off` waypoint there: off-to-off legs are not seen), and run the proximity check on the NEXT song too.
- **A rewind that retraces the forward paths keeps their crossings and adds the ones the forward walk never had.**
  Forward, the bodies walked into the toast one after another; run backwards all at once over the same 6 s, five pairs
  met at 0.1-0.3 m. Also, anyone who does NOT rewind (Laurens, glass up) is a fixed obstacle standing on someone's way
  back. Lafayette's way back crossed Laurens's spot, and no timing fixes that. Stagger who leaves when (a small search
  over leave / arrive offsets worked), and route round the bodies that hold still.
- **Segment 2 (`gen_seg2.py`) has no proximity check of its own** (segment 1's `lib.check()` has one). `seg1/lib.py`'s
  `sim()` works on any segment file once the waypoints are put on one clock (track starts from `hamilton-show.json`
  `tracks[].len`). Compare against the committed file's list rather than reading the list cold: 1-09 to 1-11 already
  have dozens of sub-0.4 m passes (couples, dancing).
- **Hand-placing `MIDTOWN.camera` in set-local metres: the set's frame is turned 180 degrees in the world.** Set-local +z
  (the house) is world -z, and `MIDTOWN.set.position` is not that frame's transform: `MIDTOWN.actors.group.localToWorld`
  is. A camera placed with the set's offset alone looked out of the stage into the house's seating, a grey wall. With
  the Claude window behind, the pane's screenshot timed out. What worked: `MIDTOWN.frame()`, then in the same task
  `drawImage` the WebGL canvas onto a 2D canvas, then POST `toDataURL()` to a tiny local receiver (a scratch Python
  server on another port, `mode: 'no-cors'`), which saves PNGs that the Read tool can open.
- **A re-aimed mover keeps its new focus in every later cue that does not set one, across songs.** Cues track. Moving
  Burr's AF (ch2) to centre for 1-01 Q65 also moved it in 1-02, 1-03 and 1-05's top. Viper 6, marked onto Washington's
  balcony, lit the balcony rail through 1-02 and 1-03. The fix: give the unit its old landing back as `focus` in the first
  later cue where it is dark (a move in the dark). Then re-dump and run `tools/pool-dump-diff.py` against a dump made before
  the edit. Every line should be a cue you meant. `tools/spot-audit.py --fix` does the restore itself.
- **A restore must give back the colour, gobo and zoom too, not just the focus.** The 2-06 gallery keys were set to gobo
  Open, and 2-07's construction wash came up Open. Burr's DSR key changed the AF's colour into 1-06. The diff shows
  these as `g1>0` and `#ffe8b5>#fff6dd`. Take the old values from the cue file at the commit before.
- **"Set a key, then pop it" loses the value that was there before.** A script set `"i": 0` on 1-20 Q589's 1 / 5 (they were
  at 100). A later "undo" popped the key, which left them at the tracked 55. To undo an edit, restore from the old file;
  never delete a key.
- **A reach test on a balcony or gallery passes or fails by the head's starting pose.** A mover has two pan / tilt solutions
  for one point, and the lens is off-axis. Viper 6 reached Washington's SR balcony from three starting cues and hit the rail
  from the fourth. 5 cm further on, it cleared from all of them. Test with `REACH` (`tools/pool-dump.js`) after seeking to the
  cue BEFORE the one that aims it. Then confirm in the dump.
- **The `"*"` channel key means every Eos channel, including the 72 that have no unit.** A fade-to-black written as
  `{"*": {"i": 0}}` sent `show.check()`'s "channels without units" from 16 to 88. Zero the rig's channels by name
  (`assets/hamilton-rig.json`).
- **A follower at the same moment as a parted real cue makes the real cue a zero-length hold in the dump.** The dump reads
  each cue just before the next one's GO. The real cue is therefore read at its own GO, before its delayed parts fire.
  In 2-05, 866's part 2 brings 13 / 18 up 2 s in, so the dump said 1% for them. The page has them at 70%.
- **A track's last cue was dumped past the track's end, so it showed the next song's first cue.** The bug was
  `until = max(len, at + 1)`. `tools/pool-dump.js` now reads a last cue at the track's end, and only the open tail of 2-23
  gets the extra second.
- **Where a beam lands is not who it lights.** Lafayette on a piece at 0.8 m, and Eacker in his box, are lit by beams that land
  on the deck behind them. A pool-centre test at the deck says nobody. Follow the beam's axis down to the person's own floor
  height (`tools/spot-audit.py`), and count nobody below the point where the beam stopped (a rail).
- **A cue that names someone may be the cue that takes her away.** "Lee goes - his key out" and "Burr exits - warm collapses"
  name the person who is leaving. A named-miss test must skip exits, or it re-lights the person on her way out.
- **Python inside a Bash heredoc can turn `\b` into a backspace.** A `str.replace` written as `"r'\b(...)"` inside a
  heredoc'd Python program put a 0x08 byte into the source. The exit regex then matched nothing, and nothing failed. Check a
  regex line with `repr()`, or edit it with the Edit tool.
- **`show.check()` plus a whole-show dump in one `javascript_tool` call runs past its 45 s limit.** The page keeps working, so
  the files land late and partly. The audit that ran meanwhile read half a show. Split the dump (`DUMPALL(0, 23)`,
  `DUMPALL(23, 46)`) and count the files before reading them.

## From the Theatre 2 desk round (2026-10-16)

- **A refused WebSocket is an error line in Chrome's console, every time, and no page code can stop it.** `onerror` is
  silent and nothing throws, but Chrome itself prints "WebSocket connection to 'ws://127.0.0.1:9454/' failed" for each
  attempt. A refused `fetch` prints a line too. A hidden iframe whose load is refused prints nothing. So the T2 desk knocks
  with the relay's `/probe` page in a hidden iframe, which answers with a `postMessage`, and only then opens the socket.
- **Chrome will not navigate an iframe again once it shows a refused load's error page.** The second `src` set on the
  same iframe failed with `net::ERR_BLOCKED_BY_CLIENT`, so after the first try the knock never reached the relay. Make a new
  iframe for each knock.
- **This page's colours are linear, and DMX colour is not.** three r160 has colour management on, so `new
  THREE.Color('#eb3d33')` holds (0.83, 0.05, 0.03). `tools/jt-qlc.py` writes a look's hex into the channels as sRGB
  fractions, so decoded channels go in with `setRGB(r, g, b, THREE.SRGBColorSpace)`. A wheel colour parsed with
  `Color.set` and then mixed with channel values gets converted twice.
- **The Browser pane's console log is kept across reloads in one tab.** A "console clean" read after a reload still shows
  the errors of the page before. Open a fresh tab for the reading that counts.

## From the compile-and-lag round (2026-10-16)

- **An unrolled loop in a patch goes into every material that takes the patch, and on the Intel chip (ANGLE/D3D11) it
  takes seconds to compile.** The JT rig's `jtK` unrolled 32 copies of `jtTerm` (gobos and all) into every lit material.
  Each program took ~6.5 s to compile cold, against ~0.2 s plain, and there were ~70 of them, so the load sat on
  "Compiling…" for minutes. Every material that loaded late (the JT set's models) then froze a frame for its compile, and
  so did every material when the rig first came on. Now the terms are rows of a float texture (`JT_U.uJtTex`, filled in
  `jtlApply`), read with `texelFetch` in a real loop: the same picture to the pixel, the same frame time, ~0.5 s a
  program. Measure a cold compile with a random `defines` entry: Chrome caches compiled shaders by source, so changing
  only `customProgramCacheKey` times a cache hit (85 ms, not 6.5 s).
- **Anything that loads after the load's `compileAsync` compiles on its first frame on screen, on the main thread.**
  `warmLate()` patches it (the worklights, the JT rig) and runs `compileAsync` as soon as the JT models and the actors are
  in. Something new that loads late should call it too.
- **The Browser pane runs on the Intel UHD**, and so may his Chrome. The page prints the GPU at load (`midtown: rendering
  on …`). With the T2 rig up, a 1080p frame costs ~100 ms there (~55 ms with no terms); the CPU floor is ~15 ms (≈800
  draw calls).

## From the film round (2026-10-24)

- **A facing could snap in one frame, three ways, and nothing flagged it.** `actors.check()` moves every sample 5 ms clear
  of waypoint times, so a yaw that STEPS at an instant passes seek = play on both sides of the step. Three causes, all fixed
  (`arrive` / `yawOut` in actCompile, the editor and the plot): a turn on the spot (a zero-length leg: no tangent to arrive
  along), a `facing` on a dwell-0 waypoint, a leg shorter than ACT_TURN (the next turn started from the wrong yaw). To find
  steps, pose at T ± 4 ms over every waypoint's T and leave (the 2026-10-24 scan found 1,769 over 20°). Two waypoints at
  ONE instant still step: a data matter for the generators.
- **A segment agent's find-and-replace reached another segment's section.** Segment 5 renamed `desk-chair` →
  `writing-chair` in its own props and the replace also hit four comment lines in segment 8's `dance.py` section; the merge
  conflicted there. Diff each agent branch's hunks against its own `# ===== SEGMENT N` markers before merging.
- **The spot audit's fixes can land where nobody is.** `--fix` aims at a person, but the dump after it is the truth: in
  this round one re-aim landed in the house (z 8.4) and Eacker's swap stopped on the SL gallery rail again. Always
  re-dump, re-audit and `pool-dump-diff.py` the two dumps; take back by hand what landed wrong (revert the cue's line
  AND its restore follower).
- **`MIDTOWN.actors.list` is a getter, not a function** (`MIDTOWN.actors.list.length`).

## From the Van Wezel round (2026-10-24)

- **GLTFLoader renames nodes**: "exterior: tex 29" arrives as `exterior_tex_29`. Match the loaded names, not the file's.
- **A console raycast hits the invisible `TransformControlsPlane`** (Build mode's gizmo): filter it out of any hand-made
  pick, and give the Raycaster a `camera` when the scene has Sprites (the head tags).
- **The Van Wezel GLB is in feet** (a 60 ft proscenium): `tools/van-wezel-optimise.py` scales it; never scale it again
  in the page.

## From the orchestra-pit round (2026-10-24)

- **House 1's stage floor is Jack's slab, not the set's deck.** Box 21 (bake 3) is a SOLID box y −0.155…0.845 over x
  −19.1…10.4, z −1.38…11.0: its top (0.845) is the floor everyone stands on and its front face (z −1.38) is the lip the
  house sees; the set's deck (0.816, ending z −0.40) and the scan's fill (0.796) are buried inside it, and so are the rail
  blocks along the apron (boxes 6, 6b, 18, y −0.19…0.81). Measuring "the stage's front edge" off the set or the scan gives
  z −0.40; the footlights (ch602–607) stand on the real lip at z −1.43…−1.02. Anything under the stage must hollow the slab
  too (THE ORCHESTRA PIT carves it once at load: `pitCarve`, split along the boxes and dropped — reapplyAll never restores a
  baked piece, and a delete box never reaches one).
- **A beam cone that lands on the deck at a slant dips its far rim under the deck.** The cone ends at the landing point on
  its axis, so for a FOH beam half its far end is up to R·sin(angle) below the floor: hidden by the deck from above, drawn in
  full from under the stage. All units at full painted light shafts across the pit's ceiling until `LX_BEAM_FS` discarded
  fragments under y 0.84 in house 1's stage house. Hiding a beam mesh from the console to test this proves nothing: `lxDrawn`
  re-sets every beam's and the pools quad's `visible` each frame (the budget) — compare all(1) against blackout() instead,
  each followed by `lx.refresh()` (without it all(1) changes nothing).
- **A pool's depth band reaches under the deck.** The decal lights whatever the depth pass sees inside its band (front 0.4,
  behind 0.6 + span/6), so a body standing in a hole in the deck is lit to the knees by a pool on the deck round the hole.
  The pit's materials have a black albedo (`userData.base`, read by `lxAlbedoOf`); the MD's hips and legs too, his torso,
  arms and head (which come up through the opening) keep theirs.
- **Under a stage, every scene light shines straight through the deck.** The hemisphere, the work spots (two of them cast no
  shadow) and the engine's real lights reach any MeshStandardMaterial below the stage. The pit's materials drop the scene's
  light in the shader (`pitPatch`, after `lights_fragment_end`) and add their own lamps' terms; the MD's fade the scene's
  light back in over the deck's top (`PIT_ABOVE`), so his head is lit with the stage.
- **rigArmTo cannot lift a hand above the shoulder.** Its abduction is `atan2(dx, max(0.05, −dy))`: a target level with the
  shoulder or above it throws the arm straight out sideways (the first violinists held their arms out like a T). The pit's
  players and MD use a two-bone IK in 3D with an elbow pole (`pitArm`).
- **The actors' name tags are drawn with depthTest off**, so they show through every wall and floor — in the pit, through
  its ceiling, while the show is on. Not the pit's doing (the tags are drawn over everything by design), but very visible there.
- **A door hinged on its west jamb opens across a way in from the west.** `hangLeaf` hinges at x0 and swings +z; open, the
  leaf stands perpendicular to the wall and blocked the cross passage. The pit's door is hinged at x1 (`pitHang`, doorLeaf's
  s −1); `doors.check()` reads its reveals and sweep the same way.
- **With the Browser pane hidden the page gets NO animation frames at all** (not merely slow ones): a test that waits on
  real frames hangs. Use the page's synchronous steps (`MIDTOWN.frame()`, `MIDTOWN.company.debug.step(dt, n)`) or front
  the pane.
- **House 1's SL prompt corner is a pocket**, closed by the set's SL brick at z 2.08 and SL Boom 2's tower (x −7.35,
  z 1.21). The prompt desk had to move upstage of the worklight switch to fit (x −8.72…−8.17, z 1.13…1.98).
- **A layer over the actors must be off inside `actors.check()`.** The company's backstage walk owns the poses while
  `CO.on`; the check now saves and clears it, then restores it. Any new layer needs the same.
- **A lit material in the booth catches the lobby's SpotLights through the walls** (a SpotLight here casts no shadow): the
  operators use an unlit matcap.

## From the Van Wezel doors, foyer, lift and backstage round (2026-10-24, night)

- **A raycaster skips meshes on a layer it does not have.** Van Wezel's basement is hidden from the other views by layers
  (`vwBackGate`), so any ray cast against it needs `ray.layers.enableAll()` first, or it finds no floor.
- **Two builders measuring the same thing from different lists.** The foyer faced the side walls round the model's 8
  portals while the side-doors builder made 13, so the facing walled the 5 new ones shut. Build the dependant after the
  measurer and read its list (`buildVwFoyer` reads `vwSide`).
- **A ceiling height chosen before the doors above it.** The foyer's 9.80 ceiling cut the top portals' heads (10.48).
- **`visible = false` takes a mesh out of the walk's grid** (`colliderMeshes` skips anything not shown). For a wall the walker
  must still meet but nobody sees, keep the mesh visible and give it a `visible: false` MATERIAL (`VW_GLASS_BLOCK`, `underMat.block`).
- **The Browser pane's screenshot can lag one draw behind** a camera move made in script: take it twice before trusting it.

## From the four-stop lift and seating wagon round (2026-10-24, night)

- **`vwCutBox` rebuilds the whole mesh it touches**, copying every triangle through JS arrays. Cutting the wagon bay's mouth
  in 84 slices through `house_lit` (22k triangles) took 8 s at load. Cut only the triangles near the region: split them into
  a mesh of their own, cut that, merge it back with the rest (`vwWagonBuild` step 4: under 0.1 s).
- **A top-level `const` read by another top-level object literal is in its TDZ** when it is declared further down the file:
  `VW_LIFT_API.wagon = { spec: VW_WAGON }` threw as the script ran and took the page down (`house2Mesh` failed after it).
  Read it through a getter, or declare it first. Functions that only run at build time are fine.
- **The lift's SEATING stop depends on what it carries.** With the seating wagon on, the lift's top stops 15 cm under the
  stalls (`L.liftY`) so the wagon's deck meets the floor; anything comparing the lift's `y` with `stops.SEATING` (the stair's
  deploy, the edge guard) must go through `liftY` / `surf()`.

## From the booths' gear round (2026-10-24, night)

- **The Van Wezel model's walls are ONE double-sided plane, not a slab.** The follow-spot booth's front wall is a single
  surface at r 35.38…35.39 about (77, 13.13), its radius scattering by ~1 cm along the arc; a mauve lining 1.2 cm inside it
  (centred, 8 mm thick) still stood 2 mm proud of it at x 65…68 and showed from the stalls as pink patches on the black
  band. Anything dressing the inside of a model wall must clear the plane by more than its scatter (the linings sit 2.4 cm
  in) — and look at it from the house, not only from inside.
- **Another builder's `http.server` may already hold a port.** A helper started on 8098 failed to bind, and the page's
  requests reached someone else's SimpleHTTP (404s, then a CORS error). Pick an unusual port and curl it first.


## From the Van Wezel answers round (2026-10-25)

- **A colour measured off the model follows whatever look the model has.** The booth agent's worktree still had the
  photographs' mauve ceiling and measured mauve; on the branch with the model's colours back the same code measured the dark
  purple. Measure at build rather than hard-code a colour that matches "the ceiling" or "the floor".
- **An open hatch over a row of windows.** With the follow-spot booth's new full-width windows, rays from the front seats ran
  in through the low bays and up the ladder's roof hatch to the catwalk: a black screen behind the hatch hides it.
- **The Van Wezel lift's slanted sides border the foyer's carpet (0.875), not the stalls floor,** and the front row's cushions
  stand only ~10 cm off its curved front: anything standing round the well measures the floor under each post.
- **The lift's hull reaches 2 mm past the stage's front wall** (z −0.150 against −0.1524): anything on the lip's face below the
  deck stands in the lift's path (the pit panel at x 71.75 does).
- **Widening a model's room by moving its vertices drags hidden faces into view.** The stage-right wing was widened by moving
  the shell's side-face vertices out 3 m (its look kept whole); the roof's parapet soffit (exterior_tex_27 at 28.16, under
  the loft's roof, hidden in the old wall's void) came along and showed as a purple band over the new strip. Move, then look
  up from inside, and cut what the void hid. Also: the loft's cut box must keep the model's x — run with the new wall's x it
  would have cut the stretched front face (z 0.61) out of the strip.

## From the Hamilton-in-the-Van-Wezel round (2026-10-25)

- **The Claude Browser pane, hidden, gives NO animation frames at all** (not 1.5 fps: a 3 s count of `requestAnimationFrame`
  came back 0). A tool loop paced on rAF never runs there. `MIDTOWN.vanWezel.hamilton.compare` steps itself on MessageChannel
  turns (`vwHamYield`), and anything the frame loop builds late (house 1's band, the prompt desk) needs `MIDTOWN.frame()`
  calls, or the gate's own lazy build, before a check can see it.
- **The pane served a cached `midtown.html` after an edit.** A plain `navigate` to the same URL ran the old page (no new API on
  `MIDTOWN`). Add a cache-buster (`?v=N`) on every reload after an edit.
- **House 1's stage floor is NOT the scan's deck (0.80).** Jack's baked slab, box 21 (bake 3), lies over it with its top at
  0.845: the walk, the actors and the lights' landing points are on 0.845, and the set stands 4.5 cm down in it. Anything
  mapping house 1's stage elsewhere maps 0.845 onto the other floor (VWHAM.off), not 0.80.
- **A picture taken into a render target must be the drawing buffer's size when pools are lit.** The pools read the depth pass
  at `gl_FragCoord / uRes` (LXDEP, sized to the canvas); a smaller target samples the wrong pixels. The proof renders at the
  drawing buffer's size.
- **`lxDrawRec` writes a beam's `matrixWorld` straight from its `matrix`**, skipping the parent. With the lighting group moved
  (LX_OFF), the beam budget's frustum test ran before the next `updateMatrixWorld` and saw every new beam at house 1. The
  gate updates the group's matrices after the engine's tick and before the budget.
- **Mirroring a whole subtree mirrors what is offstage too.** The company waiting in house 1's dressing rooms showed up,
  head tags and all, in the Van Wezel's house. The mirror shows an actor or a prop only while its source stands on house
  1's stage (VWHAM.stage).

## From the Broadway street round (2026-10-25)

- **Python's text mode on Windows writes CRLF.** `open(p, 'w')` turned every `
` into `
`. Git's autocrlf hid it in the
  diff, but pass `newline=''` when rewriting the page from a script.
- **The walk's grid lists a triangle in every 0.5 m cell its box touches.** A slanted 300 m road as two triangles would fill
  the whole grid. The street's ground is tiled at 2.5 m (`stGround`).
- **`visible = false` on a group takes it out of the walk's grid,** so hiding the street indoors would drop it from the grid
  if the grid were rebuilt then. `colliderMeshes` takes the `street` group's meshes whether drawn or not.
- **Jack's stage slab (box 21) runs to x −19.1, outside house 1's west wall.** A building put beside the house stood over
  it (`street.check` found 32 vertices). Measure every baked piece's extent before building next to a house (as in the
  second-house round).
- **`hangLeafAt` hangs ONE leaf unless `pair: true` is given.** A 2.2 m doorway without it got a 2.08 m single leaf, which
  swept 2.1 m past its 1.3 m limit (`doors.check` caught it).
- **The lights' albedo pass draws every visible mesh with a stand-in material,** except transparent ones with opacity < 0.6.
  The sky dome and the pools are transparent at 0.5 so that pass skips them.
- **With the pane hidden, a check that waits on a timer can hang the console tool.** Start a long check (`lx.check()`,
  `actors.check()`) in a `setTimeout(…, 0)`, store its result on `window`, then read it in a second call.

## From the Van Wezel fixes round (2026-10-25)

- **A pointer-lock refusal counter that never resets locks the mouse out for good.** Chrome refuses `requestPointerLock` for
  about a second after Esc; two quick clicks then made `canLock()` false forever (it reset only on a successful lock, which it
  no longer asked for). Any give-up must expire on time.
- **The mirror's lighting is the engine's in house 1's frame:** moving a mirrored unit moves only its body. Its beam (and glare)
  must be redrawn from the new lens to the same landing point each frame in the Van Wezel (`vwHamBeamFrom`), and marked dirty on
  leaving, or the shaft starts in mid-air where it used to hang.
- **A hidden pane throttles `setTimeout` too, not only rAF** (a poll at 300 ms came back after minutes). Start long work from one
  call and read its result from a window variable later; don't await timers in the tool call.
- **`MIDTOWN.show.cues` are summaries** (`q`, `track`, `at`), not the engine's cues: `show.gotoCue(summary)` left the show "on"
  with no time and the pit's MD pose threw every frame. Use `show.seek(c.track, c.at)`.

## From the costume round (2026-10-25)

- **A splice that appends a `// comment` to the start of a one-line function comments out the rest of it.** Twice in this round a
  scripted `replace` of the front of a long one-line `function … { … }` ended the new text with a trailing comment, and the old
  tail after it (`… actRetag(a); ACT.dirty = true; }`) became part of the comment: "Unexpected end of input", no line number.
  Put the comment at the end of the whole line. With no `node` here, find such an error in the Browser pane: fetch the page,
  cut the module out, strip the `import`s, and `new Function()` it in pieces split at `function` / `const`.
- **Two `python -m http.server` on the same port both start on Windows** (it allows the second bind). The pane then got
  another session's checkout from 8137 — the old page, no error. Use a port no one else uses, pass `--directory`, and `curl` a
  string only your edit has before you trust what the pane shows.
- **"Change off stage, at her last exit before the track" puts a look on a whole song early** when she went off before the
  song before and stayed on through both (Seabury's coat in The Schuyler Sisters). The exit must end close to the track
  (`COS_TUNE.back`), else change at her first exit in the track itself.
- **Under the worklight alone, dark costumes read mid-grey and the tops of heads read pale**: it is very bright from above. A plain
  `MeshStandardMaterial` of the same colour looks the same; judge the colours in a cue, not in the work look.

## From the actor white-out round (2026-10-25)

- **The pools are added AFTER tone mapping, onto the sRGB frame, at a gain fitted to the deck.** Anything brighter than ~10 %
  that is also lit by real lights clips: a costume under a followspot got 8–13 × its albedo and drew flat white. Scaling the
  body's albedo in `lxAlbedoOf` does not help: the pool shader's dark-texture boost (×4 under 6 % luminance) scales a dark
  costume straight back up, and any cap still lands on top of the real-lit, tone-mapped body. A surface that has its own
  lighting must take the pools inside its shader before tone mapping (`lxBodyMat`), not from the screen quad.
- **three r160 forces alpha 1 on an opaque `NormalBlending` material** (`#ifdef OPAQUE`). To mark pixels in a pass through
  the alpha channel, the marking material needs `blending: NoBlending` and its opacity set.
- **A stale `LXACC` is read by anything that samples it in a render the depth pass did not prepare** (`wlShot`'s small target,
  a frame with no pool lit). Gate it on the quad being up (`LX_BODY_ON`).
- **Seeking then reading an actor's pose straight away can give different numbers in two tabs**: the settle and the walk run
  off the frame. Compare clip measurements at fixed cameras with the same framing, and trust ratios, not pixel counts.

## From the crew-walks round (2026-10-25)

- **Ask which house before building.** Jack's "lighting booth", "spot booth", "the band", "places" in this round all meant the
  **Van Wezel**, not house 1 (he said so after the first question, which assumed house 1). With three houses, the word alone does
  not say which; ask once, early.
- **The page is three.js 0.160, not r128** (the import map). A `WebGLRenderTarget` with a default texture (no colour space)
  draws every material with a LINEAR output — a second set of shader programs: the booth monitors' first draw froze for 4.7 s.
  Give a target that the screen shows `texture.colorSpace = THREE.SRGBColorSpace`, the screen's own output.
- **A top-level table that names a later `const` throws at load** ("Cannot access 'VWHAM' before initialization") and kills
  everything after it in the module. Read it at build time instead; and a default parameter takes the default only for
  `undefined`, not for `null`.
- **The one-file soundtrack's time a little before a track's start is a landing error, not the track before.** `showSoundTick`
  walked back a track when `currentTime + soundOff` fell short of `tracks[ti].file`; at Act Two's GO that took the show into
  1-23, its tail paused the music and the act break came round again. It only moves forward now, and from the act break's
  silence the element plays on to 2-01 (no seek: `SHW_PLAY_ON`).
- **`decodeAudioData` refuses the 140 MB album whole** ("Unable to decode audio data"). Decode it in 6 MB pieces and place each
  on the true time by matching its loudness against `assets/hamilton-soundtrack-env.u8` (tools/rumble.html): every piece matched
  at 0.93–0.998.
- **Over the front half of the Van Wezel's house ceiling there is 0.3–0.6 m under the roof** (the ceiling at 19.15, the roof
  19.4–21): nothing walks there. The crew way goes over the roof instead.
- **A cluster offset round an offstage spot can land on the deck** (PLACES: ±0.55 m round a wing spot put two ensemble bodies
  onstage). Test "on the deck" after the offset, not before.

## From the places-upstage round (2026-10-25)

- **The passage under the gallery (z 9.0…9.3) is in front of the set's back wall, not behind it** — the brick is at z
  9.35…9.66, and the backstage slab starts at 10.0. `CO_PLACES.z` at 9.0 let act 1's tops for Hamilton, Washington and King
  George (−1.8…−0.7, 9.01) count as off the deck, and all three stood in full view under the gallery at Places. Measure the
  wall (a ray along +z through the set's meshes) before drawing a line by it.

## From the booth-monitor round (2026-10-25)

- **The pools' sum is screen-sized and read at `gl_FragCoord / uRes`** (the pools' quad, a body's shading). Drawn into a
  smaller target (the Van Wezel's 480 × 270 booth monitors), the picture took the bottom-left corner of it, stretched: a second,
  ghosted view over the stage (Jack: "it looks like it is showing two views at once"). Set `LXDEP.uRes` to the target's size
  for that draw, and put it back.

## From the full-house round (2026-10-25)

- **A `//` comment added in the middle of a one-line block comments out the rest of that line**, its closing brace with it:
  the page died at load with only "Unexpected end of input" and no line number. There is no node here to `--check` with;
  read each edited line to its end.
- **The cross aisle's riser:** row 15 (the first after the cross aisle) stands ~0.5 m over the side aisle at portal 6, so a
  walk from the nearest portal finds no floor within a step. Take the nearest portal whose aisle leg reaches the row
  (`vwAudNearest`), not the nearest.
- **A hidden Browser pane stops `requestAnimationFrame`, and with it every door's swing** (`MIDTOWN.doors.toggle` sets the
  want; `doorsTick` moves it). To test something that waits on a door, step `MIDTOWN.doors.tick(dt)` by hand.
- **Random noise bursts at random times are static, not applause.** Applause is people clapping steadily (each ~4 a second),
  each clap a band-passed pop around 1-2 kHz. Check a made sound by its spectrum and its loudness over 10 ms windows
  (`audience.applause.buffer()`) before playing it: Jack hears whatever a test plays.

## From the entrances round (2026-10-25)

- **A top-level name already taken kills the page** ("Identifier has already been declared": `VWS` is THE STAGE HOUSE's).
  Grep a new top-level const before using it.
- **Two agents in one file work when the shared numbers are committed first.** The lead put `VW_ENTRANCES` on the branch
  before either started; both built against it, and their branches merged without a conflict.
- **A fake `DOORS.list` entry for a test needs `box` and `hit`** (`box: [1e9, -1e9, …]`, `hit: []`), or `doorsHit` throws
  inside the frame.
- **The foyer's carpet (0.875) and the terrace outside the glass (0.865) differ by 10 mm:** a "bare carpet" test at 0.02
  takes spots outside the glass; it is 5 mm now.
- **Things the single-file ways only just missed:** the balcony's columns at r ≈ 53.85 every ~5° round the ring, the hallway's
  skin ~0.25 m off the side corridor at s 20–24, raised pieces at d 4–4.5, the stairs. A way with a width must be measured
  per point.
- **A JS string with `\'` written from a Python script broke the page** ("Unexpected identifier"): use double quotes there.
- **Staff built on a frame tick are missing while the pane is hidden:** a check right after load failed 3 lines until they
  were built; `entrances.check()` now builds them itself.

## From the house-1-empty round (2026-10-26)

- **The walk's collision grid is not only the walk's.** `col` (buildCollider) is also the floor the actors stand on
  (`rayDown`, `groundAt` in their routes), where every beam of the lighting engine lands (`lxCast`), and what the house checks
  measure. Taking house 1's set out of it to let the walk through would have dropped the company through the set's floors and
  moved every pool in both houses. Hidden-but-solid-for-others is a ghost triangle (`col.ghost`) that only the walk's own
  queries skip (`colPlayer`, set in `walkStep` and `placePlayer`).
- **`colliderMeshes` drops what is not shown.** Hiding a group for the eye takes it out of the next grid build unless the
  shown test is told otherwise (`vwHam.h1` counts as shown).
- **The Van Wezel's mirror copies `visible` from its source** (`vwHamCopy`). Hide house 1's production only while the camera is
  outside the Van Wezel, and show it again before the mirror syncs.

## From the slow-motion round (2026-10-26)

- **The Browser pane, hidden, runs no frames at all** (not 1.5 fps: `requestAnimationFrame` never fired in a minute), and
  `mcp__ccd_view__show_pane` cannot show it when the session is not open in a window. Anything timed off the frame (a rate, a
  fade) was measured in a headless Chrome instead, driven by `tools/cdp-eval.py` (its header has the recipe).
- **Kill that headless Chrome by its port, never `taskkill /IM chrome.exe`:** a filter on the image name took every Chrome
  process on the machine, Jack's own included.
- **A media element's `src` change resets `playbackRate` to `defaultPlaybackRate`:** set both, or the next track plays at 1×
  under a ¼× clock (`showRateApply`).
- **The sound tap assumes 20 ms of music per 20 ms bin:** at any other rate its matches would send corrective seeks to the
  wrong place, so it listens only at 1×.
- **python's http.server has no Range requests,** so a seek into a streamed file (the exit music started mid-span) sticks at
  0 locally; start the test inside the first 1.5 s of the span, where no seek goes out. Pages serves ranges.

## From the ghost-light round (2026-10-26)

- **"localhost" in the Browser pane can reach another session's server.** Another process listened on 0.0.0.0:8093 while
  mine was on 127.0.0.1:8093; the pane's `localhost` got the other one, an older page, and every reload "lost" the change.
  Serve on 127.0.0.1 and open `http://127.0.0.1:<port>/`; check `[...document.scripts]` holds your new code.
- **A top-level const read by another top-level const before its line is a TDZ error that kills the page** (`GHOST.houses`
  read `VWHAM.off`, defined 8,000 lines later). Read such values at build time, not at module evaluation.
- **Terms in the material shaders do not reach light drawn elsewhere.** Darkening a house in the shaders left the rig's pools
  (LXACC, their own pass: the ghost lights patch `LX_POOL_FS` too), Theatre 2's rig (many units drawn as real lights and pools:
  the ghost light takes it to blackout) and every unpatched MeshBasic (the Van Wezel's `house_unlit` is shared with the side
  doors' copies, so `vwHam.dims` leaves it out) as they were.
- **2.5 % reads dark, 7 % does not.** A linear multiplier of 0.07 still looks half lit after the sRGB curve; and a light's
  falloff of 1 / (1 + d²/2.4²) gave walls 10 m off 14 % — a bare bulb wants ~1 / d².
- **Screenshots of a hidden pane's WebGL canvas lag and time out.** Draw (`MIDTOWN.frame()`), `drawImage` the canvas into a 2D
  canvas in the same task, and read its pixels or post the JPEG somewhere you can open; don't judge brightness from the
  screenshot tool. And a hidden pane gets NO `requestAnimationFrame` at all now (0 in 10 s): anything ticked by the frame
  (JT's Auto, the band, doors) does not run.
- **The Bash tool turns `\n` inside a heredoc into a real newline** before Python sees it: a JS string written that way broke
  across lines. Make such edits with the Edit tool.


## From the Carol Morsani round (2026-10-26)

- **A GLTFExporter model can hide its colour in COLOR_0.** Carol Morsani Hall's seat cushions have a material with no colour
  at all (white) and their reds only in per-vertex colours; an optimiser that rebuilt the colours from the materials made
  every seat white, and Jack saw it at once. Read COLOR_0 (normalised bytes or floats) and multiply it in.
- **A converter that walks only the root's children misses groups.** The model's "SPOT BOOTH - TO DO (placeholder)" was a
  group; its sign (a floating "SPOT BOOTH - TO DO" over the gallery) came through. Walk every node, and drop by ancestor.
- **One mesh in a model can be enormous**: an unnamed 420 × 110 m skyline quad 260 m behind the river made the hall's bounds
  400 m wide. Print every mesh's bounds before placing a model.
- **"The doorway is clear" is not "the way goes through".** All 20 of the hall's doorways were open, but each tier's side
  passage wall ran 0.6 m past the house's side wall, across the side aisle: the six side doors led nowhere. Walk past the
  doorway to where it is meant to take you (`MIDTOWN.carolMorsani.check()` walks into the side aisles).
- **A check that runs (Shift) at a 0.05 s step cannot climb a ship's ladder**: a running stride is two 0.15 m treads, 0.43 m
  of rise, over the 0.40 step. `stWalkTo` runs; the hall's check walks.
- **Unaccelerated rays at a merged 300k-triangle model are slow**: a 2 cm scan for the apron's edge (350 rays) added ~4 s to
  the load. Halve the interval instead (8 rays).
- **A street of lots that run back in z cannot take a building square to a slanted street** without a wedge each side (the
  street is at −16°: 89 m deep drifts 25 m east). The wedges are plain blocks of their own plan (`b.poly`).

## From the Hamilton-archive round (2026-12-19)

- **The set's model was also Build mode's palette.** `registerModelTextures` made the `set:` looks from the set's meshes, and
  Jack's own pieces in house 1 (his proscenium's posts and header, the apron's front) wear `set: post` and `set: rail`. With no
  set, `applyTexture` returns on a name it does not know and the pieces go plain, with no warning. The maps are now also in
  `assets/build-textures/` (`registerBuildTextures`). Before taking a model out, grep `BAKED` for the looks it supplies.
- **The show's data is fetched at the end of `buildLightsPanel`, not when the Show panel opens** (the region's comment says
  "lazily"). A check run the moment the loader hides says "not loaded"; wait for `MIDTOWN.show.state.loaded` and for
  `MIDTOWN.actors` / `MIDTOWN.follow` to exist. With no production, `MIDTOWN.show.production === null` is the sign instead.
- **`ghost.check()` fails in headless Chrome on main** ("Theatre 2 on changed Stage 1's view"). It was recorded as PASS from
  the hidden Browser pane, where no frame is drawn. Compare against main in the same browser before calling a failure yours:
  serve `git archive <main>` from a scratch folder on a second port and run both side by side.
- **A check's result on the old page turns up in the next page's console capture.** `Runtime.enable` replays the console
  messages the tab already holds, so a "warning at load" can be the last page's `check()`. Clear the list at `Page.navigate`.
- **A `//` comment added after an opening `{` on a one-line arrow body comments out the rest of the body.** The page then stops
  at "Loading the house…" with one SyntaxError and no line you would look at. `node --check` on the module script (cut out of
  the HTML, with as many blank lines before it as the HTML has) names the line in a second.
- **Writing `midtown.html` can fail once with "Invalid argument"** while OneDrive or the Browser pane has it open. Test that
  the file opens for update before opening it for writing (which empties it), and retry.
- **`python -I` hides the user's site-packages** (Pillow lives there on this machine): run a script that needs it without
  `-I`, and only on files you made.

## From the Understudy phase-1 round (2026-12-19)

- **"Is there a production?" was asked three ways:** `PRODUCTION` (truthy), a field of it (`PRODUCTION.rig`), and
  `SHW_URLS.show`. A production with no set and no rig (The Understudy, phase 1) is truthy with every field missing:
  `PRODUCTION ? PRODUCTION.rig : null` gives `undefined`, not `null`, and the bare `PRODUCTION` tests would have called house
  1's operators and shown Jack's set pieces. What is house 1's or the mirror's asks for `PROD_H1`; a file asks `PRODUCTION &&
  PRODUCTION.x || null`.
- **`showMatchAll` clears `SHW.files` and revokes every URL in it.** Files put there by code (a playlist's own) vanish on the
  next "Load album audio…" unless they are re-seeded inside it (`undFiles`), and a non-blob URL must not be revoked.
- **`showUI(false)` redraws only when the show's second changes.** With the clock held (the intermission's countdown) nothing
  on the panel moves unless the caller forces it once a second.
- **With `PROD_H1` null `vwHamHouse1` hides `LX.group` on every frame, in the Van Wezel too,** and `lxDepthPass` returns early
  when it is hidden: no beam, pool or glare of the engine is drawn anywhere. The Van Wezel's own lights must be exempted there
  before anything of the engine can be seen on its stage.
- **`VW_BACK.stairs.SR` is at x 61.8–63.0, which is stage LEFT** (stage right is +x in the Van Wezel); `.SL` (91.0–92.2) is the
  stage-right stair, the one the crew climbs. The labels are the model's.
- **node is on this machine now** (`C:\Program Files\nodejs`): cut the module script out of the HTML (as many blank lines
  before it as the HTML has) and `node --check` it after every edit.
- **A fresh headless profile asks for `/favicon.ico`** and logs its 404: the browser's, not the page's.

## From the Understudy phase-2 round (2026-12-19)

- **A FOH unit aimed at a point high over the deck hits the wall above the proscenium opening.** The lighting file hangs the
  FOH mover pipe at world y 11.45, 1.2 m in front of the Van Wezel's proscenium face (opening head y 10.30), and focuses its
  movers at points 5.4 m over the deck: every beam landed on the plaster a metre from its lens and the audience saw two big
  flat lilac discs (the lenses' glare, facing them). `undFocusClear` (THE UNDERSTUDY'S LIGHT) brings such a focus down at
  load until the beam clears the head by 0.3 m. Look for it with `lx.beam(id).hit` and its `dist`: a lit unit landing
  within 2 m of its lens is aimed into the building.
- **`MIDTOWN.lx.all()` with no argument sets every lamp's level to `undefined`.** Do not call it to list units; use
  `lx.units`.
- **`show.evenCheck()` returns a Promise**: a checks script that does not await it reports `{}`.
- **Headless Chrome via `tools/cdp-eval.py`-style clients: `Log.enable` replays the profile's earlier entries** (the favicon
  404) on every new connection; it is one old entry, not a new error each time.
- **A `// comment` spliced into the middle of a one-line `for` header comments out the rest of the line.** node --check finds it
  as an unmatched brace many lines later. Put such notes at the end of the line.
- **The scratchpad is shared with the other agents of the session.** Another helper wrote its own `cdp.py` over the builder's
  mid-session; keep scripts in a subfolder of your own.
- **Adding a THREE light to the scene recompiles every lit material's shader** (the light count is part of the program):
  the stage door's lamp is an unlit box, not a PointLight.
- **Seeking to the end of Act One's last item lands in Act Two's lead-in, not in the interval** (`showSeekT` gives the lead-in
  to the next track, and the hold only happens when the clock RUNS out). To reach the interval: seek half a second before the
  end and play.
- **`python -I` ignores PYTHONIOENCODING**: a cp1252 console dies on a "→" in the output; reconfigure stdout in the script.

## From the Understudy watch-through (2026-12-19/20, the stage manager)

- **Appending a `// comment` to a REPLACED part of a one-line statement comments out the rest of that line.** Three times in
  one round (a `chain(…)` of the stage door's ways lost its second half and `prop-table-sr` vanished from the graph; a
  `const …, cur = …` lost `cur`): `node --check` catches only the cases that break the syntax. Put the note on its own line
  above, and let `vanWezel.day.check()` (it lists places the ways do not know) run after any edit of the ways.
- **`!m.blending` is false for every three.js material** (NormalBlending is 1). The scenery's dimming list filtered on it and
  collected nothing, so "the stage dims with its light" never ran and nobody noticed. Test the list's size, not the look.
- **The show takes the WORK LIGHT to 0 at Play** (`LX_API.work(0)`): it is the scene's hemisphere, the only light a lit
  (Standard) material has besides the engine's pools. A set built of lit materials goes black in any dim cue. The
  Understudy keeps a floor that follows the cue (`undWorkFloor`).
- **The costumes share ONE vertex-coloured material** (`cosMat`): an emissive fill (`m.emissive = colour × k`) reaches only the
  plain per-colour bodies, and on a vertex-coloured material it would add one flat colour. The fill is a shader term
  (`COS_FILL`) over `diffuseColor` (which carries the vertex colour).
- **The show at its top, paused, is on the OVERTURE's first cue** (the preshow cues sit in the lead-in): a cue-carried house
  level there is 0. The preshow's house has to be read from the first cue explicitly.
- **The Van Wezel's audience leaves only through an open stalls door**; with them shut after the curtain the house sat on
  through the exit forever.
- **Checks straight after `show.stop()`**: the scenery's state (and the walk's grid) follow on the next frame, so
  `vanWezel.check()`'s route can meet Act One's set on the deck and fail. Wait a second of frames first.
- **A Raycaster over the whole scene throws on a Sprite unless `raycaster.camera` is set.** (And the page's three.js is the
  CDN's 0.160 module now, not r128: `Box3.setFromObject` wants a real Object3D.)
- **"Pure function of the clock" crowds still need a speed limit.** The changeover's crew followed pieces sampled 5 s apart, in
  the file's order: 7–31 m jumps. Sort by time, sample at 1 s, and cap the drawn body's speed (`UND_SCEN.catch`) with a snap on
  a seek. Find these with a sweep of the clock in small steps measuring each body's step (the watch-through's `jumps2.js`
  pattern), not with stills.
- **People on one node**: a place in a task list is a POINT; 11 crew "on the stage" stood in one body. Any shared place wants
  a spot per person (`undSpot`), and a spot on the deck wants clearing of the set's pieces for the state the set is in.

## From the Understudy lighting designer's pass (2026-12-20, THE UNDERSTUDY'S AIR)

- **A `// note` appended to a replaced statement inside a one-line `for (…) { …; … }` comments out its closing brace** — again.
  node --check then reports "Identifier 'B' has already been declared" twenty thousand lines later (the function never closed, so
  its `const`s are top level). Never append a comment to a replaced fragment; put it on its own line.
- **Python on Windows writes `\r\n`**: `open(p, 'w')` turned every line of `midtown.html` into CRLF (git normalised the diff, the
  file on disk was not). Write with `newline='\n'`.
- **The deferred light has no shadows.** A source in the wing behind the dock wall lit the wall's onstage face as brightly as if it
  stood in front of it. Put wing sources onstage of the walls as spots aimed away from them, and keep ranges short.
- **The pools lift a very dark texture ×4** (a stage deck reads ~7 %): a soft source over the whole deck lit through that lift
  flooded the floor in the look's colour. The air pass lifts by ×2 at most.
- **A scenery lamp that is a string or an instanced set reports the group's ORIGIN as its position** (hd-hanging-lamps, the
  festoons, the Christmas strings: 0, 0, 0 = downstage centre). Skip a lamp at the origin; skip a lamp whose mesh (or a parent) is
  hidden — the other act's lamps keep their level while flown out or struck.
- **The lighting file's colour names are at its root (`colours`, rgb 0…100), not in `atmos`**: a name that was not found fell back
  to white and every coloured source drew white.
- **Testing a pass by hiding its mesh from the console proves nothing**: the per-frame tick shows it again before the next drawn
  frame. Zero its gain (`show.light._air.d.gain`) instead.
- **three 0.160's `copyFramebufferToTexture` takes (position, texture)**; later versions swapped them.
- **The interval's frame rate halves with the air on** (107 → 57 headless): the air forces the depth/albedo pass, and the
  changeover draws ~1,300 meshes, so the scene is drawn twice. `show.light.quality(0)` is the escape.
- **The blocking's props are boxes unless the production models them** (`undPropModel`): a 0.7 × 1.5 m coat or a work light on its
  stand read from the house as a blank white panel once the rest was lit.

## From the Understudy movement programmer's pass (2026-12-20)

- **A backtick in a comment inside a GLSL template literal ends the template.** The page then dies with "Unexpected identifier"
  at the shader's line. Never write `x` (backticked) in a shader comment.
- **A shader that never compiles logs one error and the pass silently draws nothing.** The air's haze had a second `o` and
  never ran; everything after it was tuned without it. Read the console of a fresh load for `VALIDATE_STATUS false`.
- **A masked blend needs the move before to fade on its own clock.** A walk-cycle entry that gives only the upper body (and only
  as she walks) dropped the move before it in one frame; and a move cut short in its blend-in jumped to all of it when the next
  began. Weigh the previous move by its own blend-in and blend-out, not by the current one's.
- **Anything tied to walking speed jumps when she stops** (the speed falls to 0 in a frame or two): a held arm scaled by it
  swung 0.8 rad in a frame. Hold poses outright.
- **Measure motion with a sweep, not stills:** `MIDTOWN.actors.und.at(T)` poses every body without rendering; 30 Hz over the
  whole show takes seconds and finds pops (joint speed > 30 rad/s), head snaps and sliding feet that no still shows.
- **The actors' update is cheap (0.6 ms); their draw calls are not.** 25 bodies were 614 meshes, drawn twice (the air's depth
  pass). Count `renderer.info.render.calls` with the group hidden before optimising the update.
- **Parts hidden by layer, not by `visible`:** a part made invisible hides what hangs on it (a prop in her hand); the camera's
  layer test is per object, so a part on another layer is skipped and its children still drawn.

## From the Understudy code review (2026-12-20)

- **A check that reads the wrong field passes for ever.** `vanWezel.scenery.check()` read `own.pass`; scenery.js's `check()`
  returns `ok`. `undefined !== false` is true, so it printed PASS whatever it found. When wrapping another module's check, test the
  wrapper with a deliberately failing case once.
- **three 0.160 culls and raycasts a SkinnedMesh by ITS OWN `boundingSphere`** (computed once, from the first pose it is seen in),
  not the geometry's. Setting `geometry.boundingSphere` does nothing for it; set `mesh.boundingSphere`.
- **A shared scratch object returned from a function leaks fields between callers** (`udP` in `undPersonPose`): an early return
  that skips a field's assignment hands the next reader the previous person's value. Reset every field at the top.
- **An index into one list used for another** (`crew[ri % n]` for a list of role ids) reads plausibly and is wrong for every
  entry. Look the id up.
- **A Blob per recording is 44 MB over the evening**, and `showMatchAll` does not revoke the ones with `src`; revoke on reload and
  hold only the items about the clock.
- **"Download" of an edited production file must write back what the editor does not edit** (its top-level keys, each actor's
  extra keys, the business fields) — and not what another layer added at run time (the choreographer's waypoints).
- **Stills of a fast move miss its peak.** A kick at 144 bpm is at the top for under 0.1 s; frames 0.2 s apart showed only knees.
  Measure the peak (the ankle's height swept at 100 Hz) before judging from a strip, and hold a kick's peak over two keys.
- **The air's look trims and the global `gain` act on the same light:** body light is `gain.body × look.body` (the look field is
  new: `body`, default 1). Trim an act's looks there, not with `gain`, or Act One moves too.
- **A hidden tab runs the audio but not the frames.** Recordings play on and their `ended` events still move the evening item to
  item, but every stretch counted off `dt` (a lead-in, Act One's tail, the intermission, a silent item) stops dead, so the
  evening came back held at the interval with the hall's clock long past; at 1.5 fps (the pane behind) `dt` is clamped at 0.1
  and the interval took ~100 minutes. Don't reach for `setTimeout`: the frame that comes back measures the wall time `dt` did
  not cover and walks the evening forward through the same steps (`undCatchUp`), owing time only from the later of the last
  frame and the last audio event — while a recording plays, the recording is the clock and nothing is owed. Test by stalling
  `requestAnimationFrame` from the console, not by sleeping the main thread (that delays the audio events too).
- **Pause in a lead-in is not the preshow.** "At the top" was `lt ≤ 0`, which is the whole 10 s lead-in: Pause there brought
  the house music back. The top is `lt ≤ −pre`. A fetch with no timeout freezes a clock that waits for it: abort on a stall
  counted from the tick, retry, then let the item run its known length silent.


- **Light layers added after tone mapping clip to flat white (2026-12-20).** Every Understudy light layer (pools quad, air, haze, beams, glare, bloom) is added in display space; on the 8-bit canvas their sums stopped at 1.0 and whole surfaces went white. Fixed by THE HEADROOM (`undRender`): a half-float target flagged `isXRRenderTarget` so r160 still applies ACES + sRGB into it, auto-exposure, then a hue-keeping Reinhard shoulder. Any sprite that hides itself in render targets must allow that target (`!t.isXRRenderTarget`).
- **A "watch it" button that plays the interval fast makes people sprint (2026-12-20).** The header's Set buttons play the changeover by hand (`USC.man`); at 90 s for a 15-minute interval the crew ran at ten times speed. Offer real speed, and name the speed on the button.
- **Extra shadow passes that render `scene` re-link every lit material (2026-12-20, the looks pass).** Three keys a render state by the SCENE, not the camera: a depth pass of `scene` through a camera on its own layer collects no lights, the light-state version bumps, and the next main pass rebuilds every lit material's program state. Put every light on the pass's layer too (`USH.lightScan`). Also: hide the branches with no casters for the pass (the traversal was most of a map's cost), set `scene.matrixWorldAutoUpdate = false` for it, and hold `shadowMap.needsUpdate` so the pass does not eat the real shadow update.
- **r160 `ivec2` uniforms want an Int32Array, and loops want `textureLod` (2026-12-20).** An `ivec2` uniform given a `THREE.Vector2` uploads nothing (the int setters index `v[0]`). On ANGLE/D3D a `texture2D` inside a loop with a `break` logs "gradient instruction used in a loop" — a console warning: sample with `textureLod(…, 0.0)` there.
- **A setting changed between two `MIDTOWN.frame()` calls may not show in the second (2026-12-20).** `frame()` only draws; the air's per-frame state (`undAir`: gloss, effects, looks) is set by the page tick. An A/B capture must wait a `requestAnimationFrame` after the toggle, or both pictures are the same.

## From the lag pass and the polish round (2026-12-20)

- **Measure on the real GPU, and read where the time goes before guessing.** Headless Chrome with `--use-angle=d3d11 --enable-gpu
  --ignore-gpu-blocklist --disable-gpu-vsync --disable-frame-rate-limit` renders on the laptop's RTX 5060 (check
  `WEBGL_debug_renderer_info`); a CDP `Profiler` run over 10 s of frames gives ms/frame per function. The show was **CPU-bound on
  draw calls** (3,500 a frame; three's per-draw work — setProgram, uniform uploads, projectObject — ~2 µs each), not the GPU.
- **The pools' depth pass draws the scene a second time.** Every draw you add costs twice in the Understudy (the albedo/depth pass and
  the main pass), three or four times on a stage pool's shadow map. Count `renderer.info.render.calls` with `autoReset = false`
  around one `MIDTOWN.frame()`, and per pass by wrapping `renderer.render`.
- **A part-built body is ~19 draws.** The day's people were 16 rigid part meshes + 3 costume pieces each (557 draws for 31 of them);
  `cosSkin` makes a dressed body one SkinnedMesh with its parts as the bones (parts on UND_HIDE: layers do not inherit, so what
  hangs on a part still draws). Use it for any new body.
- **A material shared by a Mesh and an InstancedMesh or a SkinnedMesh re-chooses its program at every switch** (getProgram →
  getParameters, ~5 µs each). So does a transparent DoubleSide material (three draws it twice, back then front, and bumps
  `material.version` both times: `needsUpdate` from inside `renderObject`). Find them by wrapping `renderer.renderBufferDirect` and
  comparing `renderer.properties.get(material)` with the object. Fixes: the albedo pass keys its materials by kind; thin/glass/additive
  two-sided materials get `forceSinglePass` (THE LAG PASS scans now and then).
- **`renderer.render(scene)` walks every matrix (9,000 objects, ~1.1 ms) each call.** Two full passes a frame walked it twice; the
  main pass now skips it when the depth pass of the same frame already did (`LXDEP.fresh`, `undMainPass`). Anything that moves an
  object between the two passes must call its own `updateMatrixWorld`.
- **Per-frame `scene.getObjectByName` is a whole-scene search** (0.3 ms): cache the object while it still has a parent.
- **A head re-aimed by snapping every frame is "not moving" to the engine:** the rock layer sets pan = panTo, so each head re-cast its
  12-ray depth band every frame (3.4 ms in Act Two) and its landing ray (more). `lxDrawRec` now treats a head aimed again this
  frame as moving (the plane estimate) and casts the band once it holds still (`LX_CASTB.settle`); past 0.8 ms of casts a frame a
  moving head lands on the plane of its last real landing for up to 6 frames (`LX_CASTB`).
- **The first Play compiled 28 programs in the frame (~5 s frozen on D3D)** — what is not visible at load is not in the load's
  `compileAsync` (it takes only visible objects): the day's people, fingers and faces (made on first need), the air's passes, the
  depth pass's albedo variants. `perfWarm` compiles every mesh's program, seen or not, through a stand-in of its own kind in a scratch
  scene (`compileAsync(scratch, camera, scene)`: the real scene's lights, so the keys match), with the render target set as the pass
  that draws it (a linear target for the albedo pass: `outputColorSpace` is in the key). Left: ~0.9 s at the first Play.
- **A face shell is part of the head for the light.** Its skin drawn over the head showed the triangle cut as patches under coloured
  light (the shell lit a hair differently), and in the depth pass the shell's albedo became what the light landed on (a pale head went
  salmon). The shell now draws only its features (`discard` elsewhere) and is hidden from the albedo pass (`userData.faceShell`).
- **actUpdate runs only when the show's time changes**, and faces and fingers are made there by the camera's distance: with the show
  paused (photo mode) a camera walked up to a performer found her faceless. A camera 2 m from the last pose re-poses.
- **Glow planes behind a box face are never seen:** the back bar's two warm glows sat at db + 0.083, inside the page's own dark panel
  (db + 0.08 … 0.10). Put a dressing plane in front of the face it dresses, and look at it.
- **`MIDTOWN.lx.check()` depends on what has been shown before it** (73 / 73 on a fresh load; 34 / 73 after the camera has been in
  the Van Wezel's stalls or after `scenery.check()` has run — the same at ea358a2 and 75db326): the FOH pros-pipe units then land
  ~2.6 m from the lens on something at y ≈ 8 over the proscenium. Not a regression of the lag pass. **Found in polish round 2**: the
  collision grid built without the stage's set (see that round below).

## From the Understudy's polish round 2 (2026-12-20)

- **A gate that hides a group by `.visible` takes it out of the collision grid at the next rebuild — and puts nothing back until
  one.** The Understudy's scenery root is hidden while the camera is outside the hall; the page loads outside, so the grid was
  built without the stage's set (1.07 M triangles instead of 1.42 M) and the pools landed through the dock and the risers until
  something else rebuilt it. `lx.check()`'s scale step rebuilds it (placeSet), so the check read 34 / 73 "back at real size it lands
  2.6 m from where it did" — that was the before/after of two different grids, not a scale fault. A gate-hidden group is now
  `userData.gateHidden` (colliderMeshes treats the stage under it as shown). Do NOT let the house dressing in the same way: the
  audience finds its rows' walkway floors on the grid at load (14 → 12 / 14 with it in).
- **Moving scenery is not a fixed surface.** The show curtain flown out at 8 m stood in the FOH pros pipe's beams in the grid;
  `userData.noCollide` (on the piece or a parent) keeps a flown / travelling piece out.
- **To find what a beam lands on, raycast the scene from the lens** (`lens.matrixWorld`: origin col 3, beam −col 2) with a
  `Raycaster` whose `camera` is set (Sprites throw without it) and print each hit's parent chain. The grid stores triangles only.
- **`MIDTOWN.show.pause()` toggles.** A capture helper that calls it unconditionally resumes a paused show every other call — A/B
  pictures taken "at the same moment" then differ in pose. Pause only `if (MIDTOWN.show.state.playing)`.
- **Extra bones in a dressed body's skeleton are free** (one bone texture per skeleton; the shader is unchanged): THE SWING adds four
  sway bones, children of the part a loose thing hangs from, with their own boneInverse at the pivot; loose vertices share their weight
  between their part and the sway bone. `actors.check()` compares only RIG_NAMES parts, but keep anything on a bone a pure function
  of T anyway (sample the pure pose at T − jΔ, never last frame).
- **A turn on the spot is walking too, for the foot lock.** The tango follow turned 1.2 rad/s with 0.1 m/s of travel: her distance
  walked barely moved, her planted feet twisted under her, and her speed hovering round the gait's fade made the lock jump 1–15 m/s.
  Count radians × a foot's arc (UND_PIVOT.r) into the distance and the speed.
- **A shader attribute a geometry may lack needs a default** (`material.defaultAttributeValues.aFur = [0]`): a disabled attribute
  array reads whatever generic value the slot last had from another program.

## From the booth pass (2026-12-20; the owner: "it lags out when i try to go in the booth")

- **In three 0.160 a render target is a second set of programs.** `getParameters` keys every program by its target: any target that
  is not `isXRRenderTarget` is "linear, no tone mapping", whatever its texture's `colorSpace`. The Van Wezel booth's seven show
  cameras drew into plain targets, so the first step into the booth compiled the whole visible scene again in one frame (111
  programs: 12 s on a warm page, 76 s on the first run). Flag such a target XR as THE HEADROOM's is (`rt.isXRRenderTarget = true`,
  texture `SRGBColorSpace`) and the canvas's own programs draw it; with 8-bit storage give it `internalFormat = 'RGBA8'` (an sRGB8
  target would encode the encoded picture again) and show it with a material that skips `colorspace_fragment`.
- **A texture is uploaded the first time a drawn thing uses it.** Stepping into the booth uploaded 175 (its gear, and everything the
  window and the monitors see — the basement, the crew way's 1024×3840 sign, Carol Morsani's): two frames of ~0.8 and ~1 s.
  `compileAsync` does not upload textures; `perfWarm` now queues every unsent texture and `perfTick` sends them ≤ 3 ms a frame.
- **A chained `onBeforeCompile` puts its patch in the key, in the order it was applied.** THE WORKLIGHTS' and Theatre 2's scans patch
  each lit material when they find it, in either order and sometimes a frame apart, so a face or a hand made in front of the camera
  compiled up to four programs (bare, one patch, both in either order) — and the warm-up's stand-ins, never in the scene, were never
  patched, so they warmed nothing. `perfWarm` warms faces and hands under all five patch states, pre-patches the day's and the
  costumes' shared materials (worklight first, so their order is fixed), and warms those on a plain mesh as well as a skinned one.
- **A second view of the scene repeats everything that is the camera's, and only that.** A booth monitor's picture ran the pools'
  depth pass for its camera (needed: the pools are screen-space) but also the stage pools' shadow maps (the lights' own, already made
  this frame) and the 9,000-object matrix walk twice; `LXDEP.mon` skips the shadow pass, the scene's matrices are not walked again.
  Seven monitors drawn in the frame you enter was ~100 ms: they now come fresh one at a time, never two within `VWM.gap` frames, not
  while the row is out of view, at `VWM.hz` a second shared round them (half at 'lite', stopped at 'lighter' — each keeps its last
  picture). `MIDTOWN.vanWezel.showCam.set({hz, gap})` for measuring.
- **Frustum culling does not know about walls.** From the booth the camera's frustum takes in Theatre 2's set and rig, house 2, the
  understage, Midtown's doors and lobby, Carol Morsani — ~900 draws a pass, twice a frame, none of it visible. THE BOOTH'S CULL
  (`vwMonCull`) hides every top-level group (or a child of a big mixed one such as `doors`) whose box misses `VWM.hall` for the
  drawing only, and shows it again straight after, so the collision grid and the scans never see it hidden. Its box test skips
  lights, skinned bodies (a skinned mesh's box is its bind pose at the origin: `vw crew`'s box is 0.4 m wide at x 0), instanced
  meshes and points — and the Van Wezel GLB's own box runs from x 30 to 136, so the hall's box is written out.
## From archiving Johnny Tremain (2026-12-20, THE THEATRE 2 SWITCH)

- **`git mv` of a folder carries its git-ignored, local-only files with it — in that checkout only.** Johnny Tremain's ten
  CGTrader models (`.gitignore`) moved into `assets/archive/johnny-tremain/models/` in the worktree that did the move, but on
  any other checkout (Jack's own folder) they stay behind at the old path after the merge, and the restored set shows their
  stand-ins. Move them by hand, update the `.gitignore` lines with the folder, and say so in the ARCHIVE.md.
- **Switching a production off is not only "don't fetch".** The rig's material patch (`jtlPatchScene`) ran from `warmLate()`
  on every lit material in the scene whether a rig was hung or not (each one chained a shader with the `uJt*` terms, at 0).
  With no Theatre 2 production it now returns at once; anything a production adds to every material needs its own gate.
- **A before/after pixel test of a hall needs everything time-based held or masked:** the fps readout, the Van Wezel's
  audience counter ("In line N") differ run to run (mask them), and a handful of pixels on the set may differ by a level or
  two (17 of 750,000 in one view here). Set the camera directly (`camera.position`, `orbit.target`, `orbit.update()`, `MIDTOWN.frame()`), not through
  `go()` (it tweens over frames).
## From the owner's notes, the curtain and the morning reset (2026-12-20; "skip to techs reset the stage ... just telported the cast to the stage")

- **A stopped show keeps its clock where it stopped, and THE AUTOMATIC ACTORS are posed at that clock whether the show is on or
  not.** The night after the bows hid them (`undNightOn()` in `actUpdate`), but going back to the day — "Next morning", a Day
  button, a Skip back from mid-show — left the show off with its clock at the bows (or mid-Act-Two), so the whole cast stood on
  the stage in the morning while the day's own bodies were still at home. Whatever puts the day before the curtain must send the
  show's clock to its top (`undShowHome()` in `undDaySet`, and in schedule mode's new day): a stopped show is at its top there.
- **"Skip to" a moment that is a window of the day clock must land at the window's start, not before the people in it arrive.**
  The old "Next morning" set the clock to 200 minutes (before the crew call at 180) and the reset ran 172–152: at 1× nothing
  happened for 28 real minutes, so the techs "didn't come". THE MORNING RESET's moment is its own start, with its crew already
  at their wing spots (`undResetSpot`, a day task compiled in with `until`).
- **A sampled timeline that only runs in one state reads as "nothing moves" from any other.** `undScenSample` in the preshow
  (the morning check of a set stage) found every piece still, `USC.moves` empty, no plan, and sampled again every frame. It
  now switches the scenery to the interval's state for the sampling and back (as `undScenCheck` already did).
- **Handing a body from the day's pose to a sequence's and back must meet where the day has her.** The changeover's crew
  walk on from fixed wing points; in the morning those points were not where the day had walked them, a pop at each end. In
  the morning (`W.am`) her place before her first piece and after her last is her own day pose (`undPersonPose` at the day's
  time), the window has `UND_RESET.lead` s at each end where no piece moves, and at home the day's pose is drawn untouched.
- **The ghost light's dark term outweighs the house lights.** With the ghost light still on, the house at full read almost as
  dark as at the working light: the morning's house lights only show when the ghost light goes out, so the carpenter strikes it
  as they come up (`UDAY.houseOn`).

## From the early booth (2026-12-20)

- **A warm-up that is not finished warms nothing.** The booth pass measured its entry after the page had sat a minute. On the
  live page Jack pressed VW Booth soon after loading and it froze again: `perfWarm` had run one pass, and ~150 programs were
  still to compile (3.5 s in one frame headless on the RTX with a cold shader cache; longer in a real first visit). A heavy
  view (`GO_HEAVY`) now waits in `go()` until a warm-up pass has found nothing new and the texture queue is empty
  (`perfWarmReady`, 60 s at most); the note bottom right says so. Measured after: pressed 3 s after ready, the camera leaves
  at 17 s and the longest frame from then on is 290 ms. **Measure an entry at the earliest moment a person can ask for it.**
- **The first ~20 s after the page is up still freeze by themselves** (about 12 s in frames over 200 ms on a cold cache,
  nothing pressed): `compileAsync` does not keep the first compiles off the frame under ANGLE/D3D11. Open.

## From the closing songs (2026-12-20; the owner: "add those in now")

- **A slow frame is "hidden time" to `undCatchUp`.** A seek into the last item followed by Play made one long frame; the
  catch-up walked the owed ~1.6 s, crossed the Sarajevo hold point inside the walk and put the rest (0.74 s) into the song, so
  on a first, cold start the finale began 0.74 s in. That is the design (the time owed is spent where the evening would be),
  but it means any audio-driven moment reached by a catch-up step starts late by the frame's gap; do not "fix" a late start
  there without reading HIDDEN TIME. The first load of a Blob-backed song also sits at `readyState` 0 for about a second: the
  hold waits for it (the stall guard gives up only after 20 s of no progress).
- **A `// note` added after a replaced statement in the middle of a long one-line object or loop comments out the rest of the
  line** — hit twice more this round (`MIDTOWN.show`'s one-line object, `undDayItemE`'s loop): use `/* … */` or put the note at
  the true end of the line. Both were found by grepping the new comments and reading each
  line's end, before any run: do that, `node --check` alone may not catch it.

- **A changeover replayed in a new place keeps its dead time — and backwards, its dead time comes first.** The interval's 900 s
  end in ~3 minutes where nothing on the deck moves (the last piece is home by ~721 s); THE MORNING RESET ran them backwards from
  its start, after a minute's lead, so after "Skip to · Techs reset the stage" the crew stood in their wing spots for four real
  minutes (the owner: "the techs just like stood in the wings and did nothing"). The checks passed: they count hands on moving
  pieces, not what a person sees after the click. The morning now plays only the working span (`undResetSpan`), each hand walks
  out to her first piece at once and works it till it goes, and a set stage is checked on a walk of its own (`undChkRoute`).
  Test a Skip the way he does: a fresh load, the click, then positions every second for minutes at 1×.
- **A flown piece's keys spread over its whole slot fly it at a crawl.** Every fly run in the changeover was keyed across its
  slot (13.5 m in 60–120 s: 0.12–0.23 m/s). `api.flyRuns` in scenery.js re-keys each run to a real fly speed (peak 0.8–1.2 m/s)
  where it was in the order — out leaves when it did, in lands when it did — so seeks stay pure.

## From the encore (2026-12-21; the owner: "bows then the cast plays wizards in winter then they go off and christmass eve thing plays")

- **Everything that "looks" at the moment reads `UND.d.items[SHW.ti]` and `SHW.lt`.** The rock layer (undLightTick), the air's
  look (uairLookNow), its hits and effects (undAir, undFxDraw), the LED walls and the kits all asked the clock's item for its
  keyframes, beat and effects, so a stretch inside an item's open tail (the encore, after the last scene) could not have a look of
  its own. They now ask `uclItemNow()` (the clock's item, or the encore's 'ucl-wiz' / the going home's 'ucl-home' with their own
  seconds). A new reader of the item's look must go through it too, or it will show the bows' look in the middle of the encore.
- **Cues of your own on top of the engine's go through showFireTo and showSeekT, never the frame.** The encore's light (UCL_LX) is
  compiled by the engine's own `showCompile` into acts, fired from `showFireTo` (play, the silent clock, `showAdvance`, a catch-up)
  and merged in `showSeekT` before its snap. Fired from the tick instead, `show.check()`'s silent advance and a seek would differ.
  An engine cue that would fight them (the production's "House up" at +104) is skipped in `showFire` by a flag on its acts.
- **Many bodies sent to one point at once pop as each disappears there.** The walk-off first sent everyone on a side to THE NIGHT's
  one wing point together; `undAvoid` pushed each body aside from the one beside it, and when that one reached the point and went
  `off` the push vanished in a frame: 23 jumps of 5–10 m/s. They now go in single file, nearest first, 0.55 s apart (more than
  UND_AVOID at the walking speed). Find these with a 30 Hz sweep of `actors.und.at(T)` measuring each body's step, as before.
- **A rAF stall test must queue the callbacks and replay them.** Replacing `requestAnimationFrame` with `() => 0` drops the
  page's pending frame and its render loop never starts again (everything after reads a frozen clock). Push the callbacks into a
  list and hand them to the real `requestAnimationFrame` when the stall ends.
- **`lx.check()` (69 / 73), `vanWezel.check()` (route) and `vanWezel.day.check()` (4–7 runs through something) FAIL once the day
  is in THE NIGHT** — the same on main 4cd16d8 (checked in this round). Run the checks on a fresh load, or before the night.
- **`?production=hamilton`: `show.check()` is `pass: false` on main 4cd16d8 too** (seek-equivalence passes; it is the archive's
  channels without units). Not this round's; recorded so the next one does not chase it as new.
## From the Overture's load-in and the slow curtain (2026-12-21; the owner: "the curtain waits longer to go up and takes longer", "props … get brung out during the overture")
- **The curtain's "Play with it out stays out" rule held the curtain out on a seek back.** It compared the curtain's height
  with LAST frame's (`C.k`), so seeking from 1:00 (out) back to 0:15 found it "already out" and kept it out until the out cue:
  harmless with the old cue at 2 s, a curtain missing for 25 s with the new one at 26.7 s. Decide such a thing once, as the show
  starts running (`UND_CURTAIN.startOut`), never from the previous frame.
- **The changeover's wing stores overlap each other.** In the stage-left store the lane at set x 9.3 passes within 0.7 m of the
  cases parked at x 10 (1.2 m wide), and road-case-2's store run passes road-case-1's spot: the interval already pushes pieces
  through parked ones, out of sight. Running a strike backwards inherits that; order the pieces leaving a store shallowest first
  where the show allows, and count wing passes apart from meetings on the stage (`loadIn.check()` does: `wingPass`).
- **The blocking puts props where scenery stands.** The gong sits in road-case-3's footprint, the cannon in road-case-4's, the harp
  in road-case-2's, and Mayor Bev stands inside a1-clutter-dsl from 0:40 to 1:45 of the Overture. All are tolerated while both are
  simply there; anything that MOVES one of them in or out has to be timed around the other (sweep the actors' and props' poses
  against the piece's footprint every half second before choosing a time).
- **A setter that fixes its set from the first call must not take an empty first call.** `setLoadIn({})` on the first frame named
  no pieces and every later map was ignored; name only from a non-empty map.
- **`day.check()` fails after a show is played and stopped** (17 runs "through something solid" on main too, 0 on a fresh load or
  with the day set): a state-dependent finding, not the load-in's. Run it on a fresh load to compare.
## From the real clock (2026-12-21; the owner: "the time you have skipped foward resets at real 12. and the games clock sycs to the real one")

- **A day built as a window has no state outside it.** The day clock ran from 200 minutes before the curtain to 36 after the
  bows; everything else was a clamp at one end. Opened at 03:00 (mb clamped at 200) the stage showed the bows' scenery lamps lit
  and the LED wall up, because "the show's lamps out" (`undNightShut`) was written for the night's phase only. Once the clock is
  the real one every hour is reachable: sweep all 24 (`day.realNow('HH:00')`, read the state) and look at the dark ones.
- **A jump must set the house as well as the clocks.** `undDayJump` into the show from a page that had never reached places
  started the show to an empty house, and the day's events between the old clock and the new fired at once (`cross()` from 200
  to 0: the line-up, so 32 people queued on Broadway mid-show). The same in schedule mode's late join, and a jump into the night
  past the house going home left 1,600 seated at 21:00. A landing now seats the house (`undDayHouseAt(0)`) when nobody is in,
  and clears it past 9 minutes after.
- **`vanWezel.check()`'s route ends on a set piece when the stage is as the bows left it** (y 2.912, the stage 2.557: FAIL).
  It passes on a set stage (18:30: PASS). A page opened at night or in the morning before the reset now shows last night's
  stage, so run that check at a time the stage is set, or after "Set: Before the show".
- **"Back to real time" while the curtain holds would start the show** (real time is past the curtain): the button is hidden
  while it holds. And what is kept for a reload is the offset from before the hold, so a reload lands where the evening would be.
- **Test a clock change with the clock injected, not by waiting**: `?clock=2026-12-21T23:59:40` on load, or
  `MIDTOWN.vanWezel.day.realNow('23:59:40')`; it runs on at 1× from there, so midnight comes in 20 real seconds.

## From Theatre 2's evening (2026-12-21; the owner: "you can only hear the music of the theater your in", "if your not i that theater it doesnt actually load anything")

- **python's http.server answers the site's root with `index.html`, not a folder listing.** A probe that walks down from `./`
  to find out whether a folder exists (so it never requests a missing file, which Chrome logs as a 404 error) reads the page's own
  HTML and finds no `href="assets/"`: every recording looked absent. Start the walk at a folder that is known to be there
  (`assets/`); `uclProbe` starts at `assets/audio/` for the same reason.
- **A second clock must follow the shared skip's JUMPS, not the offset.** URC.off drifts every frame while the Van Wezel's curtain
  holds for his GO (it falls behind real time) and while its day runs faster than 1×; Theatre 2's clock copying URC.off would have
  slid its own show backwards while The Understudy waited at places. Theatre 2 keeps its own offset and adds only a change over
  `T2_DAY.jump` min in one frame (a skip, Back to real time, real midnight).
- **A switch whose default stops being `null` changes what `?theatre2=none` meant.** It used to work because `'none'` was not a
  key and fell through to the default, which was null. With a default production it fell through to that production. The lookup
  names `'none'` explicitly now; any new `?x=none` switch needs the same.
- **Starting the show yourself is not "the curtain reached".** The hold rule (present at the curtain → hold for Play) watches for
  the phase going from the house open to the show; Play or a seek from the house-open phase makes exactly that step, and held the
  show he had just started. Mark his own start (`prevPhase = 'show'`) before the next frame looks.

## From the Heist's people and sound (2026-12-21; Theatre 2's five, their blocking, the real recordings)

- **A pose with no start time sampled a clip at infinity.** A body with no `pose` beat yet had its pose's start at −∞, so
  `T − start` was ∞, the clip's frame NaN, and every joint NaN: the body was there, posed and dressed, and invisible (its head's
  world position NaN). Give a missing start a finite stand-in; look for NaN in `parts[*].quaternion` when a body vanishes.
- **Wrapping `onBeforeCompile` the same way on different materials shares one shader.** three.js keys a program by the material's
  `customProgramCacheKey()`, which is the `onBeforeCompile` source by default; a wrapper closure has the same source on the body,
  the faces and the hands, so they would compile once and draw each other's shader. Set a key of your own that includes the
  wrapped key (the set module's `patchSL` chains it: give it something distinct to chain).
- **A set's collision boxes are its pieces' outer bounds.** The Heist's sitting bear (2.2 m box) and tree (1.24 m) together cut
  the elevator off from the floor in a walk grid, though a person passes between them on stage; three of the set's named places
  stand inside the shelves' boxes. Look at the free floor (`MIDTOWN.theatre2.people.map(t)`) before trusting a place or a path.
- **A grid that runs past the back wall finds the room behind it.** The office and the elevator car are behind the back wall's
  box: a nearest-free search from a place in the car found free floor in the car itself, a pocket with no way out, and A* failed.
  End the grid at the wall and walk the last leg straight through the doorway.
- **A python edit that puts a `//` comment mid-line comments out the rest of it.** Inserting `,   // (…)` into a one-line object
  ate its closing `};` and the page did not load — `node --check` on the extracted module catches it; run it after every edit.
- **`python -m http.server` can drop a fetch while the page loads forty things at once** ("Failed to fetch" for the jointed body):
  the actors were left without bodies for the session. Theatre 2's company fetches the jointed body again if the actors' load
  failed.
- **Python's `open(…, 'w')` on Windows writes CRLF.** Rewriting `midtown.html` through it changed every line ending (git's
  autocrlf hid it in the diff, but not in tools that read the working copy): write with `newline='\n'`.
- **`rigArmTo` cannot raise a hand above the shoulder.** Its side-view IK clamps the arm's lift-out to `atan2(dx, max(0.05, −dy))`:
  with the target above the shoulder that is the arm straight out to the side — hands up, a wave, a torch aimed level all came out
  as a T-pose arm. Set the upper arm's swing and spread directly for anything at or over shoulder height (THEATRE 2'S COMPANY's
  `up()`, and the torch arm aimed by yaw and pitch).
## From the checks at any hour (2026-12-21; the real clock made every hour reachable, and three checks depended on it)

- **A lit lamp's beam is not a surface.** The scenery's lamps draw their beams as additive, open cones shown only while the lamp is
  lit; the Act One work light's cone (48 triangles) was in the collision grid or not depending on its level when the grid was last
  built. `lx.check()`'s scale step rebuilds the grid, so on a first run the movers behind it compared a landing 24 m away (no cone)
  with one 0.4 m from the lens (the cone): 69 / 73, intermittently, at any hour. `colliderMeshes` now leaves out every mesh whose
  material is additive and writes no depth. To find such a thing: log `col.n` before and after a forced rebuild
  (`MIDTOWN.walk.col.stale = true`), then raycast the scene along the failing unit's beam and print the parent chain.
- **A check of the building must not stand on the production's set.** `vanWezel.check()`'s route (lobby → stage) ended on Act Two's
  centre platform whenever the stage was as the bows left it (now midnight to the afternoon reset). It now walks with the
  Understudy's stage out of the grid (`userData.noCollide` on 'understudy: stage', a rebuild) and puts it back after.
- **A way home that starts a step off its node must go back through the node.** `undNightCompile`'s `go()` replaced the route's
  first node with where she stood (her place + `undSpot`'s offset) and walked straight to the second: the box office through the
  foyer's wall, the ushers at the street doors through the entrances' panels (`day.check()` FAIL from the bows on). It keeps the
  node now when she is off it. The box office's own post stood in the foyer wall's face (z −36.5, the wall at −36.55): moved to −37.05.
- **Run the checks across the clock, each on a fresh load** (`?clock=HH:MM`): 03:00, 10:00, 16:40, 19:00, 19:45 (show stopped),
  20:50, 23:30. A pass at one hour says nothing about the others.

## From the house by the clock (2026-12-21; the open item: "the house is empty when the page opens at 19:20")

- **A landing inside a window that a crossing starts must not start it from scratch.** The line-up was an event of the clock
  crossing 45 minutes before; a page opened (or skipped, or landed by the real clock) at 19:20 cleared the house and lined
  everyone up again, so the house was empty ten minutes before the curtain. `undDayHouseFill(m)` runs THE AUDIENCE's own steps from
  the line-up to m with the street and stalls doors as the day has them over those minutes, then puts each door's openness back.
  `undDayEvents`' first frame counts as a crossing (`lastEv` starts at Infinity): only a clock that WALKED into the line-up (the
  last frame within a minute of it) lines up from scratch.
- **The mirror: landing in the going-home music found a full house with its stalls doors shut** (the jump seated it; the doors are
  opened on Sarajevo's first note only while the show PLAYS through it). `undAudLeaveAt()` runs the leaving for the seconds since
  `vwAudLeaving`'s moment, from a house that has not started to go.
- **A skip is kept across reloads** (`localStorage['midtown-day-offset']`): a test that loads `?clock=` after a `day.jump()` in the
  same profile lands at the clock PLUS the old skip. Clear the key before each test load.

## From Glenda's clipboard and the dock door (2026-12-21; the slow curtain hid her featured moment)

- **Moving a cue's time hides whatever the old time showed.** The show curtain's later, slower rise (out 26.7 → 42.7 s) put Glenda's
  featured raise (20.7 s) behind it. It is now on bar 11 of the Overture (32.7 s, beat 40, bar 3 of the fanfare's second phrase, as
  it was bar 3 of the first): from the stalls the hem is above her by about 33 s. Before choosing such a slot, sweep every body,
  the load-in's pieces and hands against her every half second (`show.seek` + `actors.list[].pose`, `scenery.loadIn.at(T)`):
  here crew 3 passes 1.0 m away at 32.5 s and is 1.5 m off by 33 s; nothing else within 3 m.
- **A lighting cue's words are not a scenery move.** Cue 5's "the dock door rolls up on truck headlights and blowing snow" was never
  wired: `api.setDock` was called by nothing, the roll-up door stayed shut all Overture, and the twelve DOCK entrances of und-01
  walked through it. THE DOCK DOOR IN THE OVERTURE drives it off the show's clock (up with cue 5, down on the ding); the door is
  `noCollide` (moving scenery). The DOCK entrances in later scenes (the critic in scene 1, Lars in scene 6) still meet a shut door.
- **The dock wall is angled (58°)**: from the centre stalls Glenda at her mark stands beside the doorway, not in it; she is framed
  in it from the house-left side of the stalls.

- **A panel built once from a list that can grow keeps the list it was born with.** The Day panel's moment buttons were made when it
  first opened; opened before the closing songs were found (or before he picked them), it never showed "Encore" and "Going home".
  `undDayJumpBtns()` rebuilds them whenever the moments' names change (checked each time the panel draws). Test it by loading with
  `assets/audio/local/` moved away, opening the panel, then handing the files in with `MIDTOWN.show.closingFiles([...File])`.
- **A Skip lands at the moment a viewer can see, not when its cause starts.** "House lights on" landed at the head electrician's
  walk's start (`UDAY.houseGo`): ~20 s of a dark hall while he climbed the crew way. It lands `UND_LIGHTS.skipLead` (2.5 s) before
  he reaches the board (`UDAY.houseOn` − 3); the lights start 5.5 s after the click (measured: landing d −10572.0, houseOn −10566.5).
## From the sound of the place (2026-12-21; the owner's queue: "sound that fits where you stand")

- **The first `AudioContext` of a page costs the main thread 0.1–0.2 s** (the browser opening the audio device: 120–180 ms
  measured headless, while the page was still settling) and building a graph with a generated impulse response another
  15–70 ms. Done in one frame that is a visible hitch at the first click. THE SOUND OF THE PLACE makes the context on one
  frame, the graph on the next, the crowd's voices on the one after (`SOP.made` says what each cost).
- **A context made before any gesture logs "The AudioContext was not allowed to start"** — a console warning on every load.
  Make it on the first click or key, or once one of the page's own `<audio>` elements is already playing (autoplay is then
  allowed), and route an element only after `ctx.state === 'running'`: a routed element in a suspended context is silent
  (the Hamilton sound tap's trap, again).
- **In Chrome the element's own `volume` still scales a `MediaElementAudioSourceNode`'s output** (measured: 0.8 → 0.4 is
  −6.5 dB, 0 is silence), so the Show panel's volume can stay on the element and the graph only shapes the place. Measure it
  in another browser before relying on it there.
- **A `// note` after a statement in the middle of a line comments out the rest of it** — hit once more (a second biquad's
  note swallowed the next filter's declaration; the graph threw "Overload resolution failed" at `connect`). `/* … */`.
- **Reverberation time does not say how wet a place is.** The tail measured after a stop is the reverb alone, whatever the
  send: the stage and the back row both measured 1.75–1.78 s. Compare the tail's level 50–150 ms after the stop with the
  steady level instead ("wet": back row −3.9 dB, centre −7.0, front −9.9, on stage −14.6).
- **The spectral centroid of pink noise can fall when a place gets brighter.** Opening a stalls door 2 m away made the foyer
  louder and its sound fuller, and the centroid fell (1.9 kHz → 0.5 kHz): the relay's thin ceiling speaker, which had been
  most of what was heard, was masked by the door's low end. Read the band levels, not the centroid alone.
- **A suspended context PAUSES the elements routed through it — and the element's `currentTime` is the show's clock.**
  Measured: with the context suspended for 2.5 s the show's clock moved 0.04 s. Never route before the context runs, and
  resume it the moment it stops (its own `statechange` event, which needs no frame: a hidden tab), not only on a click.
## From the load pass (2026-12-21; the owner: "Make the page load faster ... and cut the freeze when a new song starts")

- **"The page is up" was not "the page is done".** The loading screen went at ~8 s, then the page froze by itself for ~10 s of
  the next 10: The Understudy's scenery script was only asked for at the first frame, its 200 files after its build, then the
  day, the actors, the dressing — each built in one frame as it came in, and the collision grid rebuilt for each (5 times,
  0.2–1.1 s). The Van Wezel button pressed at once froze up to 24 s. Measure the first minute AFTER the loader with frames, not
  the time to the loader (`tools/perf-load.py`: frames over 50/100/200 ms, and where their time went, by a CPU profile mapped onto
  the long frames). THE START-UP now holds the loading screen until nothing is in flight, everything is warm, and frames run quiet.
- **A quiet test must not depend on how fast this machine draws.** "No frame over 60 ms for a second" never came on a run with
  the profiler on (every frame ~70 ms): the loader stayed its full 75 s. A frame is calm if it is under 60 ms OR under twice the
  median of the last 31.
- **A counter of loads in flight must leave out what has no resource-timing entry.** GLTFLoader fetches a model's embedded images
  through `blob:` URLs — same origin by `new URL`, but no resource entry ever comes, so 84 "files" stayed in flight for ever. Count
  http(s) only.
- **The warm-up's "already done" key must carry what changes a program, and nothing that changes every frame.** A material patched
  by THE WORKLIGHTS' 1 Hz scan, or flagged `forceSinglePass` by ONE PASS FOR SEE-THROUGH TWO-SIDED SURFACES, after the warm-up had
  compiled it, is a NEW program (customProgramCacheKey, side / flipSided / doubleSided bits in the key) and was compiled in the frame
  it was first seen (the Van Wezel's lobby dressing: 0.9 s on the first visit). The key now has `customProgramCacheKey()`, `side`
  and the flag, and both scans run before each pass. Do not key by `material.version`: some materials bump it every frame and the
  warm-up then never "finds nothing new".
- **Three's `compileAsync` waits on one program per material** (`properties.get(material).currentProgram`): a material compiled in
  two variants (skinned and plain, back and front) resolves when the last one is linked, not all. Check `renderer.info.programs`'
  own `isReady()` instead.
- **`vwCutBox` unindexed and copied, vertex by vertex into JS arrays, every mesh whose BOX met the cut — then threw it all away when
  no triangle did** (1.5 s of the load). Test the triangles on the geometry as it is first.
- **The collision grid's builder spent its time in closures, not maths.** `span(t, f)` with an arrow function a triangle, and
  `Vector3.fromBufferAttribute().applyMatrix4()` a vertex: inlined (the same formula, the divide by w kept) it builds the same
  arrays, bit for bit (hash-compared), in under half the time.
- **Headless frames are not a person's frames.** The Claude Browser pane and a background tab run no or few frames; the measuring
  stick is a fresh-profile headless Chrome with `--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist` at 60 Hz (perf-load.py) or
  uncapped (perf-walk.py). A fresh profile is a cold Chrome shader cache, but the NVIDIA driver's own cache (DXCache) is shared, so
  a real first visit on another machine compiles slower than measured here.
- **A program is keyed by the light state of the scene it is drawn in, even for a shader that uses no lights.** The full-frame
  passes (THE HEADROOM's, THE GLOW's) draw in scenes of their own with no lights; warmed in the lit scratch scene they were other
  programs (numSpotLights 15 vs 0, shadows on vs off), and 7 compiled the first time the Van Wezel was seen from Broadway. Warm a
  pass in a lightless scene, for each target kind it draws into (canvas: srgb; a plain render target: srgb-linear).
- **The warm-up skipped sprites, and the pools' depth pass draws sprites, points and lines in their OWN material into its linear
  target** (meshes get an albedo stand-in): the stage's worklight heads and the house's snow, 9 programs on that first look.
  Find such things with a walk: `tools/perf-walk.py` puts the camera on every walkable spot, four facings, and records the first
  frames there (`arrive`) apart from the steady ones; then diff `renderer.info.programs` around the worst spot and find the
  objects by `renderer.properties.get(material).programs`.
- **Theatre 2's show loads when the camera is first in Theatre 2, and a view button's tween counts.** Pressing "Van Wezel" from
  the start view flies the camera through Theatre 2's box; that built The Heist's set (413 objects) and compiled 55 programs in the
  frames of the flight (measured after merging main, 2026-12-21: the Van Wezel button pressed at once, 27 frames over 100 ms, worst
  0.6–1.7 s). The walk sweep found the same on foot at Theatre 2's door (x 12, z −9…−12: 18–30 s on a cold cache, both main and
  this branch). It is outside THE START-UP's wait; whoever owns THE THEATRE 2 SWITCH: load it behind the loading screen
  (`MIDTOWN.theatre2.load()` from bootStart) or let the warm-up compile it before it is shown.

## From the smooth bodies (2026-12-21; the owner's queue: "replace the mannequin bodies with proper smooth human bodies")

- **The "free downloaded character" was itself a jointed doll.** The Quaternius UAL mannequin in `anim/ual-show-clips.glb` is a
  segmented figure with purple joint rings; the smooth Quaternius Universal Base Characters are a 122 MB zip. Look at a model
  before planning round it. The body is now built in code (`tools/smooth-body.py`: a distance field on the rig's own joints).
- **Surface nets' winding came out inside-out**, and nothing showed it: the costumes' material is two-sided, so the body looked
  right while every normal pointed in — the garments' thickness pushed the clothes INTO her and the face's shell (cut by
  `normal.z > 0.2`) came out empty. Check a mesh's winding numerically (Σ face normal · (centroid − mesh centre) > 0).
- **A capture that hides "everything but the body" hides what hangs on the hidden parts.** The parts are meshes too (on layer
  UND_HIDE once dressed); setting their `visible` false took the fingers and the face's shell with them. Hide by layer-0 only.
- **One colour per vertex draws every hem, cuff and lapel as the mesh's saw-tooth**, and so does the strongest-part-per-vertex
  line (arm vs. trunk). Moving the edge vertices onto the true line made lumps; averaging the paint over points part way along
  each edge (only where a neighbour differs) gives a soft straight edge, and the trunk's "front" taken from the direction round
  her (z / √(x² + z²)), not the normal, keeps a jacket's front edge from wandering over a bust.
- **A body built per look × per shape costs ~15 ms warm, ~75 ms cold**, and the encore dresses 25 at once: a 2 s freeze. They are
  made ahead in idle time (`smoothWarm`); anything that adds a look must be warmed too or it builds on the frame that needs it.
- **A look's pieces (belt, apron, tie, coat tails) are cut once per look for whoever wears it** (crew blacks are worn by men and
  women): sized to the widest form, then taken in per body by the ratio of her profile to the widest (`smoothFit`).

## From the stage's clips (2026-12-21; the owner's queue: "use the downloaded dance and movement clips for the cast on stage too")

- **"The idle clip under the choreography (0.67 rad)" was a joint the drawn legs never set.** `rigLeg` writes a thigh's swing (x)
  and roll (z), never its twist (y): a recorded idle or a move that twisted it left the twist there for the next frame, so a seek
  and a play differed. Any pose writer that sets only some of a joint's axes must start from a cleared joint (`rigAnimate` now
  zeroes all fifteen first). The check compares Euler angles, so a stale axis shows as a mismatch, not as a NaN.
- **A move's legs are joint angles, not foot places: every knee bend and hip roll slid the feet.** Pinning an ankle to where the
  move's legs would put it "with the hips still" changes nothing when the move itself bends the knee; pin it to where it WENT DOWN
  (a track sampled once per move entry, `danceFeetTrack`), take "down" from the full chain (the pelvis's drop included — from hips
  at rest every squat read as a foot in the air), keep the foot's turn as well as its place (a flat foot turned about its ankle
  slides its toes), and convert through the body's own offset in BOTH directions (a move that rocks her about her place).
- **Plant each move before blending two.** Planting the blend let the previous move's unplanted feet through: a 2.4 rad pop of a
  foot at every change of move.
- **The blocking stops a run dead in one frame** (1.5 m/s to 0 in 1/30 s). Anything switched by her pace — the move's legs back in,
  the idle's legs in — must read her pace over a short window (`p.spAvg`, five poses 0.08 s apart: pure), or it pops.
- **A cached per-entry track must not read "now".** A pair's move reads her pose (dancePair): sampled with today's pose its track
  would depend on the moment it was first met (seek vs play). Pose her at each sample's own time.
- **`undAvoid` pushed the tango's lead away from the follow `undPartner` was bringing to him** — a 0.3 m jump at link starts. A pair
  in a hold must be exempt from any separation pass.
- **Measure foot slide on FLAT feet** (heel and ball both down): a toe dragged in a tap is not a skate, and counting it hid the real
  sources. Break the slide down by cause (standing in a move, travelling in a move, plain) before fixing anything — here 80 % was
  "standing in a move".
## From the Heist's polish (2026-12-21; light on the people, the dances, Theatre 2's sound)

- **A pause in the same frame as a seek pauses at the OLD second.** `theatre2.show.pause()` stores `T2S.perf.P`, which the next
  frame's tick updates; seek then pause at once froze the show where it had been (every picture of a pass looked the same).
  Seek, let two frames run, then pause.
- **A follow spot aimed at the feet misses the face.** From a booth 8 m up and 16 m out the cone runs at about 26°: aimed at the
  floor under a person it passes her head a metre upstage. Aim at her chest (about 0.95 m up) and size the cone there; the
  floor pool then lands behind her, as a real follow spot's does.
- **Helpers share one scratchpad folder.** Two sessions forked from the same coordinator write into the same scratchpad: a
  `cdp.py` or `helpers.js` of one was overwritten by the other. Work in a subfolder of your own.
- **A shrunken collision box is a promise about the floor, not about the picture.** The bear's walk box at 0.52 keeps the
  elevator reachable; at 0.62 every walk to the elevator fails and falls back to "straight there" (through everything). Sweep the
  visible footprints (`theatre2.people.pose` at a few thousand seconds against the boxes at their seen size) before changing it.
- **Theatre 2's people needed The Understudy's assets.** The jointed body and the recorded clips (`LIFE.C`) were fetched only by
  THE AUTOMATIC ACTORS / THE PEOPLE, LIFELIKE under The Understudy (`LIFE.on` is `VW_NATIVE`): on `?production=none` or
  `hamilton` the first seated pose read `LIFE.C.Sitting_Enter` of null and the evening stopped. Theatre 2 now fetches what is
  missing itself in its lazy load (`t2pNeeds`), compiling the clips without turning `LIFE.on` (Hamilton untouched), and
  `show.check()` poses the five through the whole show every 1.5 s.
- **A new group's first frame links every program it needs — and compileAsync of the group alone does not help.** Entering
  Theatre 2 froze the page 8 s (`none`) to 35 s (default): `getProgramInfoLog` in the main pass. The worklights' and Theatre 2's
  scan patches go into the program key and are applied by scene traversal after the group is added, and the pools' albedo pass
  draws into a linear target (another key). Add the group hidden, run the patches, then THE LAG PASS's `perfWarm()` and wait for
  it (`t2Warm`): about 2.5 s of short gaps instead.

## From the world clock (2026-12-21; J1 of "Hamilton alongside": the real clock taken out of the Understudy)

- **A clock that follows another's JUMPS must take its baseline from real time, not from the other's value at its own
  first tick.** Theatre 2 set `T2S.urcOff` to the shared offset the first frame it ticked. On the Understudy's page the
  shared clock only readies ~6–30 s in, after Theatre 2 has ticked at 0, so a kept skip arrived as a jump and was followed —
  by luck. With the clock ready at page ready (`?production=none`, `hamilton`), Theatre 2 first ticked AFTER the kept offset
  was loaded, took it as the baseline and never followed it (the world at 20:25, Theatre 2 at 18:40). The baseline is now 0.
- **Theatre 2's company needs the Understudy's clip library.** `t2pClip` reads `LIFE.C` (Sitting_Enter, Fixing_Kneeling, …),
  which is only loaded when `LIFE.on` (`VW_NATIVE`). On `?production=none` / `hamilton` the first sit pose throws
  "Cannot read properties of null (reading 'Sitting_Enter')" and Theatre 2's evening stops (`T2S.failed`). On main too
  (e211a10: land at 19:05, `theatre2.day.set('19:30')`, then `'19:05'`). The Midtown side's page (no Understudy) will hit it
  every evening: the clip library must load for Theatre 2's people whatever the production.
- **The kept day offset drifts across reloads on the Understudy's page.** A run that lands mid-show tracks the show's clock
  against the real one and saves the difference: −0.16 min after one load, −0.43 after the next. Below 0.5 min the note
  still says "real time". Clear `localStorage['midtown-day-offset']` between timed test runs, or read `clock.offset`.
- **Test harness: CDP's `Runtime.enable` replays the PREVIOUS page's console** when a fresh connection attaches before
  navigating. Errors "from" a page may be the last page's: read the URL in the stack, or attach once more after the run.
- **python's http.server refuses connections under a burst** (`ERR_CONNECTION_REFUSED` in `evenCheck()`'s 41 HEADs while the
  show streams): `evenCheck` then fails; run it again before believing it.

## From the houses' timetable and Hamilton native in house 1 (2026-12-21; J2 and J4 of "Hamilton alongside")

- **A `//` note swallowed a whole marquee for two months.** Johnny Tremain's archiving (002cf3c) put `// (THE THEATRE 2 SWITCH: …)`
  in the middle of `ST_OURS`'s second line; the Van Wezel's entry after it became part of the comment. Nothing failed: the street
  hands its fronts out by index, so the Van Wezel read STRAZ CENTER · CAROL MORSANI HALL and Carol Morsani a Broadway house's
  (SHUBERT · HELL'S KITCHEN), on every production. No check reads a marquee: look at the street after touching `ST_OURS`, and
  grep a one-line array's comments for `[` after the `//`.
- **A page that promises "exactly as it was" may not fetch anything new.** `?production=hamilton`'s requests are part of what is
  compared with main; a timetable that fetched even a 7 kB JSON would have changed them. The houses' tables are an inline const
  (`HOUSES_TIMING`) written by `tools/houses-timing.py` between `// <houses-timing>` lines (`--check` says whether it is stale),
  and `MIDTOWN.houses.check()` compares them with the loaded show or evening wherever one is loaded.
- **A Skip label that names "the last moment passed" by LIST order is wrong once several houses are listed** (house 1's crew call
  after Theatre 2's curtain). Off the Understudy's page the label is the latest moment by time; on it, the Understudy's own list
  decides as before.
- **An empty mirror must not be synced.** `vwHamSync` walks `setGroup` against the mirror's copy; with an empty stand-in group (the
  Van Wezel's own production, now house 1's own too) every frame would find the children differ and clone the whole again. Skip the
  sync wherever the mirror is a stand-in (`VW_NATIVE || H1_NATIVE`).
- **Hamilton seen in house 1 is ~1,490 draws at the back of house before Play** (the archive's page, with house 1 emptied: ~320;
  the Understudy's page: ~300). The part-built bodies (~19 draws each), the rig's LOD units and the pit's band are all drawn there
  now; measure before J5 changes anything (`renderer.info` around one `MIDTOWN.frame()`).

## From the weekend matinee (2026-12-21; J3 of "Hamilton alongside": the owner, "on weekends have matines")

- **`day.check()` depends on where the camera is.** Its crossing test confirms each hit on what is DRAWN, and the Van Wezel's
  basement, flies and set are gated by the camera: from house 1's back of house (the page's opening view) it passes, from
  `vanWezel.backstage.view()` it finds ~60 "crossings" on main too (Wednesday 21:30: 63). Run the day checks from the opening view,
  before moving the camera.
- **`sound.check()` fails whenever the stalls doors stand open** (the side foyer's "door shut" is measured with the ushers' doors
  open: the house opening, the house going home): main fails it the same at Wednesday 18:50, 19:00, 19:10 and 20:50 as the branch
  does at those times and at Saturday 13:20 and 13:40. Not a matinee fault; run it at a shut house (03:00, 16:40, mid-act).
- **The day's crowd-free positions are not a pure function of the clock.** `undFree` keeps a spot clear of the set AS IT STANDS when
  the day is compiled (`UDAY.freeFor` is the scenery's state then), so two loads of the same page at 19:00 put the locals and the
  company in the stage-left wing a few decimetres apart on main itself. Compare people's positions between two pages with that in
  mind (or at hours with nobody on the deck).
- **A later performance's people must not arrive.** Compiled as the evening always was, the company of a second show is "not in
  yet" before its own arrival time (`c.first`) and in street clothes before its change (`c.chg`): at the hand-off from the matinee
  they would vanish and come back through the stage door. The evening of a two-show day is compiled FROM INSIDE
  (`undPersonCompile(p, i, { t0, c })`, first and chg −∞) from each person's place between the shows (`undBetweenHome`), which is
  also where the matinee's after walks her — one function, so the hand-off cannot pop.
- **Anything keyed on "minutes before the curtain" means the morning on the day's first show only.** A later show's UDAY.mb runs
  past UND_DAY.max between the shows; `mb > 180` read as "before the crew's call" (the ghost light on, the dark house, the morning's
  checks, the Day panel's words) — each one asked `undSecond()` first. The night's own am-keyed pieces (the ghost light, the strike,
  going home) ask `undBetween()`.
- **A sweep that lands minute by minute costs a whole page per minute** (a landing runs the house's own simulation). The check holds
  the timetable and the live day together through the live day's own pure mapping (`undDayMap`, which urcTick and every landing use)
  rather than by landing 1,440 times.
## From Hamilton's frame cost (2026-12-21; J5 of "Hamilton alongside")

- **An idle page's rAF interval is not its frame cost.** The pages without the Understudy draw on demand: idle, nothing is drawn
  and Chrome's animation frames come on its own ~57 Hz beat (17.2–17.5 ms) even with `--disable-gpu-vsync
  --disable-frame-rate-limit` — J0's "flat 17.2 ms" on `?production=hamilton` and `none` was this, not a cap and not their cost.
  Count `renderer.info.render.frame` across a timing window; to time drawing, call `MIDTOWN.requestRender()` every rAF.
- **The breakdown was the rig, not the people.** At the back of house 1, stopped, 1,129 of 1,493 draws were the 313 units' far
  LOD levels (base, yoke, head, lens a unit; every unit is past `LOD_NEAR` from the house), twice that playing (the pools'
  pass). The 20 jointed bodies were ~610 of ~3,700. `renderer.info.render.calls` with `autoReset` true only shows the LAST
  render call of a frame: set it false around one `MIDTOWN.frame()` to count the depth pass too.
- **A Float32Array never equals the doubles it was filled from.** Comparing `instanceMatrix.array[i] !== matrixWorld.elements[i]`
  to skip an upload was "changed" every time (25,000 uploads in 20 s): compare against `Math.fround(x)`.
- **Hiding a mesh with `visible = false` keeps it raycastable** (three's Raycaster tests layers, not visibility), so the
  instanced far levels hide the units' own meshes that way and the pick, `lxPose`, the outline and `lx.check()` still work on them.
  The LOD's level is picked in `scene.onBeforeRender` (after three's matrix update, before its own `LOD.update`): same rule, same
  answer, no frame of lag.
- **Compiled is not ready: a program's first USE can still wait for the driver.** `compileAsync` (perfWarm) finished long before,
  yet the first Play spent 90–200 ms in `getProgramInfoLog` on four programs (the dressed bodies and a prop, both passes): ANGLE /
  D3D finish a program at its first draw. Draw it once, unseen, while the page is idle (THE DRESS REHEARSAL), or the freeze lands
  on the first frame that needs it. Find them by wrapping `gl.getProgramInfoLog` and `renderer.renderBufferDirect` for one frame.
- **The machine pages under four helpers' Chromes** (free RAM 100–550 MB of 16 GB): single frames of 100–600 ms come and go at
  random, and the page's own pixel-ratio fallback (`SLOW_MS`: 60 drawn frames averaging over 40 ms) can drop the canvas to 0.8 in
  the middle of a measurement, which blurs every edge of a picture compared with another run. Check `renderer.getPixelRatio()`
  before and after a run; compare pictures within ONE page (`gl.readPixels` after `MIDTOWN.frame()`, toggled in the same task)
  rather than across loads; use medians.
- **A gobo's texture is made and sent on a cue's first need.** Seeking into Satisfied (1-11) froze ~400 ms in one frame
  (`texSubImage2D` inside the pools' pass: several 512² gobo canvases sent at once) on main too. THE DRESS REHEARSAL sends them
  after it, one per idle frame (~32 ms each, 16 of them); seeks there are ~25–35 ms now.
## From the sides (2026-12-21; J6 of "Hamilton alongside": the portal between Midtown and the Van Wezel)

- **Don't stand the camera in the Van Wezel's hall while The Understudy is still being built.** The first portal put the camera at
  its destination before the loader's compile; the hall then drew every frame while its company, choreography and scenery were
  still compiling, and the day landed (WCLK.ready) at 100 s instead of ~18–30 s (headless, the RTX). The camera now waits at
  house 1's back of house (nothing of the Understudy in sight) until the production has landed, then moves, then a warm-up pass.
- **Hurrying THE LAG PASS's warm-up before the production has landed slows the landing** (`PERF.scan` forced low from `ready`:
  landed at 60 s). Its passes compete with the production's own building; hurry them only after.
- **The Understudy's page makes ~260–350 requests; the browser's resource-timing buffer keeps 250.** A check that reads
  `performance.getEntriesByType('resource')` misses the rest silently unless the page raises it at the start
  (`performance.setResourceTimingBufferSize`, THE PRODUCTION SWITCH).
- **A check may move the camera across `await`s** (the booths' and the mirror's routes, photo captures). Anything that acts on
  where the camera is (THE SIDES' crossing on foot) must read the walker's feet (`player.pos`), not the camera, and an orbiting
  camera must never cross by itself — otherwise a check could reload the page in the middle.
- **The Heist's header button is not in `header .views`** (it stands after Blocking); anything that walks the views' buttons must
  add `#t2-toggle` by hand.
- **Test harness: a wait for "the new page is ready" passes on the OLD page** if the condition is true there before the
  navigation lands (a crossing's reload). Wait for something only the new page can say (`MIDTOWN.portal.state.side === 'vw'`).
- **A scripted walk through a crossing must stop at the commit**: the page goes then; stepping on with the same live side counts a
  second crossing that can never happen.
- **`vanWezel.day.check()` FAILS with the camera in the Van Wezel's hall** (19–41 runs "through something solid" at 18:30),
  on the fixed `?production=understudy` page too (go('v-vanwezel'), then the check): it passes with the camera at house 1's back
  of house, where every earlier round ran it. A crossing arrives IN the Van Wezel, so after one the check reads FAIL; run it
  from `v-back` (the same page) to compare. Not chased this round.

## From house 1's evening (2026-12-21; J7 and J8 of "Hamilton alongside": Hamilton on the clock, its sound gated)

- **A page that lands a show has had no click.** Every source then refuses to play (`play()` rejects with `NotAllowedError`).
  THE SHOW took that as a failure: `showAudioFail` turned the music off for good (`audioOn` false, never asked again), the
  announcement's failure let the clock run on at once (the evening jumped half a minute, and with the show as the clock the shared
  offset followed it), and the exit music asked again every frame (a console warning per frame). On house 1's page all three now
  wait for the click (`h1Blocked`): the clock runs on in silence (the announcement its length), and the first click or key starts
  each at the clock's second (`h1Unblock`, inside the gesture). Test it in headless Chrome WITHOUT
  `--autoplay-policy=no-user-gesture-required`, clicking with CDP's `Input.dispatchMouseEvent` (a trusted gesture).
- **Chrome may allow autoplay on a page that had no click** when the same tab interacted with the site before a navigation
  (`navigator.userActivation.hasBeenActive` is false all the same). Do not predict a refusal from `hasBeenActive`; handle the
  rejection. (It is still the right test for making the sound tap's AudioContext, which logs a warning when made too early.)
- **YouTube's player answers `getCurrentTime()` 0 until its video loads, and sits at its cue while autoplay holds it.** THE SHOW
  reads the music as its clock; a landing at 1-12 + 84 s went back to 1-12 + 0.8 s the moment the player was ready, and the game's
  clock (following the show) jumped back 83 s. On house 1's page a player that is not playing is not read; the clock runs on
  without it and the player is put on the clock's second when it starts.
- **Landing in the interval is reached by running into it**, not by seeking to it: the archive's `hold` on 2-01 is entered when the
  clock runs out of 1-23's tail. Seek to 20 ms before the tail's end and advance the silent clock 50 ms (`undDayJumpAt` does the
  same for the Understudy); a seek to the end itself leaves the show in 1-23 with no hold.
- **A landing's own work is time.** Seeking the whole cue list, the rig and the company takes ~1 s of one frame; a reading taken
  right after it is ~1 s behind the timetable until the next frame walks the show on by the wall time it missed. Compare a landing
  with the table in the same synchronous call (`house1.check()` does), or a frame later.
- **A check that moves the shared clock must say so to the clock's followers.** `house1.check()` skips WCLK.off to twenty times and
  back; house 1's tick treats any change of the offset it did not make as a skip and lands again. The check sets `H1E.lastOff`
  (and the wall time) after putting the clock back, or the next frame lands once more.

## From the second load pass (2026-12-21; the owner: "Make the page load faster (it takes about 9 seconds)")

- **A `<link rel="modulepreload">` before the import map makes the map too late, and the page dies.** Preloading
  `three/addons/…` (which import the bare `three`) in the head: "Failed to resolve module specifier 'three'", nothing runs.
  Module preloads go AFTER `<script type="importmap">`; plain `rel=preload as=fetch` (the GLBs) can go anywhere.
- **A fetch that takes over a `<link rel=preload>` gets no resource-timing entry of its own.** THE START-UP's in-flight counter
  (MT_LOADS) ended a fetch at its `fetch` entry, so the three preloaded halls stayed "in flight" and the loader held its full
  75 s. The preload's own entry (`initiatorType 'link'`) is the end; a fetch whose preload is already in is not counted.
- **Resizing the canvas while the graphics card is busy blocks the main thread.** The header grows a row or two while the
  page is built, and each growth resized the canvas: a new drawing buffer, and the main thread waiting on the GPU's queue
  (0.4 s and 1.4 s, measured). Behind the loading screen the canvas now keeps its first size and takes its real one as it goes.
- **A frame drawn while the warm-up's programs are still linking waits for them.** three asks every new program's info log at
  its first use (`checkShaderErrors`), and that call blocks until the link is done: 1.25 s of the load was
  `getProgramInfoLog`. Draw nothing behind the loader while `renderer.info.programs` has one not `isReady()`.
- **Raycaster.intersectObjects against a merged hall model tests every triangle of every mesh whose box the ray meets** (the
  Van Wezel's model is ~57 big meshes): ~5 ms a ray, and the pit guards cast ~160 straight down (0.8 s of the load). For many
  parallel downward rays at static meshes, `fastDown(list)` files the triangles by x/z once and uses three's own
  `Ray.intersectTriangle` in each mesh's frame — the same hits, in three's order (hash-compared: every geometry identical).
- **An image texture is decoded where it is first uploaded.** An HTMLImageElement given to a texture as it loads is decoded
  inside `texImage2D`, on the main thread, in a frame; `await img.decode()` first (off the thread), then hand it over.
- **Shrinking a texture at load costs its full-size decode and a canvas resample on the main thread** — the Understudy's 65 MB
  of 1k/2k maps drawn down to 256–1024 px. `tools/presize-textures.py` writes them at the size used (and keys them by that
  size, so a changed size falls back to the runtime shrink); the page's transfer halved, 131 → 66 MB.
- **Building more before `ready` made the load LONGER.** The Understudy's set built before the 'Compiling…' step (so its files
  were asked for sooner) put its programs into that step's `compileAsync`, which waits for every one: `ready` came ~5 s later
  and the loader went at ~19 s instead of ~14.5 (interleaved A/B). Built at its first frame, its programs are compiled by the
  warm-up while the engines start. Measure a reordering; do not reason it.
- **Theatre 2 now loads on ARRIVING, not on passing through**: the camera in Theatre 2 for T2_LOAD.dwell s with no view's
  flight under way (the Van Wezel button's flight crosses its box; the previous round's note). Its show is still not loaded
  behind the loading screen; that is the next step if a walk in at once still freezes.
- **Measuring tools:** Chrome's debugging port listens on 127.0.0.1 or on [::1], run to run (perf-load.py tries both). A pixel
  comparison of two loads needs the same instant: freeze `Date.now` / `performance.now`, then `MIDTOWN.clock.realNow(t)` and
  draw (main against main is the noise floor: the fps readout, the clock line, anything driven by frame dt). Do not edit a file
  the measuring server is serving while a run is going — measure a frozen copy (`midtown-cand.html`).
- **Python on Windows writes `\n` as CRLF in text mode.** A whole-file rewrite of midtown.html with `open(p, 'w')` turned every
  line ending; git's `eol=lf` hid it in the commit, but pass `newline='\n'`.
## From house 1's day (2026-12-21; J9 and J10 of "Hamilton alongside": Hamilton's crew and company through the day)

- **The wings of house 1 are 0.5 m wide and the towers stand at chest height.** Between the set's side (x ±8.65) and the fly
  walls the walkable column is x −9.35…−8.85 / 8.95…9.45, with the side booms at x ±9.5; the deck is open at chest height only at
  z 3.1 (house right) and z 4.6 (house left) — a floor map taken with knee-height rays alone showed it clear everywhere. Map with
  rays at 0.6, 1.0 and 1.4 m (the walk's own `rayH`) before laying a route; the prompt desk is reached round the apron, not from
  the wing (the proscenium wall ends the wing at z 2.3).
- **House 1's house has a row of seats between its cross aisle and the desk** (`groundAt` 1.2 at z −9.3): the desk is reached
  down the house-right aisle to the row behind it (z −9.0), not along the cross aisle.
- **The pit's players stand in invisible blocks** (`pitMats.block`, one per station): a straight walk to a chair crosses the
  others'. Walk the aisles (west, the front row, the gap between keys 2 and the riser, the east side) to a step clear of her own
  block; the last steps in are hers (the day's check exempts a seat's own tail, as the company's route check exempts its mark).
- **`'sit'` with no chair is a crouch in mid-air.** The dressing rooms' chairs are the fittings', not at anyone's spot: stand.
- **Drawing everyone in range from the house cost 15 ms a frame.** The rooms and the corridor behind the stage are in the house's
  frustum (behind walls the depth test still pays for): 21 ms at the back of the house with 44 day bodies drawn, 5.9 without.
  Draw only those THE BUILDING says can be seen from where the camera is (`H1_SEES`): 7.6 ms.
- **Worktrees share their refs.** Another helper's `git fetch` moves `origin/main` under you: a comparison copy taken with `git
  show origin/main:midtown.html` after your merge can be a newer main than the one you merged (the Van Wezel's day check then
  "differed": it was J3's matinee, not this change). Merge first, then take the copy; or take it from `git merge-base`.
- **The shared scratchpad is shared.** Another helper rewrote `cdp.py` in the session's scratchpad mid-round; keep tools in a
  folder of your own.

## From the Midtown audiences (2026-12-21; J11 of "Hamilton alongside": house 1's and Theatre 2's people on the clock)

- **A floor grid made with `rayDown` sees a closed door's leaves.** The tops of the lobby's street-door leaves (2.08–2.53 m) and
  the curtains' tops read as floor where the doorway is, so every way from Broadway into the lobby was cut and nobody was sold a
  seat. Sample the grid with the doors and curtains swung open (`mdaOpen`) and put them back after each slice.
- **A step's rise is not a lobby's rise.** The house grid lets a move rise 0.26 m (the raised blocks' stairs); the same rule in
  the flat lobby walked people over the backless benches' rails (18 cm proud). Each grid takes its own rise (the lobby 5 cm).
- **Pulling a grid path straight by trying every later cell from the end is O(n³)** with the line-of-sight test: on the lobby's
  long ways it hung the page and headless Chrome died ("ready: false", then the DevTools socket reset). Double forward, then halve
  back (`mdaDescend`).
- **Broadway's building line is not the Midtown block's front.** `stBuilt.F` (THE STREET's frame) runs from the block's west corner
  toward the Van Wezel's circle, south-east: 2.5 m along it from the Midtown doors is 6 m south of the skin, outside a lobby grid
  that ends 3 m out. Walk the frame along Broadway and leave it for the plaza a few metres short of the doors.
- **A legroom 0.35 m wide disappears under a 0.15 m body clearance.** The rear blocks' rows lost their way along the row (their
  middle seats unreachable); 0.10 m keeps every row's legroom connected (the bodies brush the cushions, as people do).
- **The seated bodies' shader is the Van Wezel's (`vwLiveMat`) with its uniforms bound to `VWA_LIVE`.** A second house reusing
  it must swap the uniforms in its own `onBeforeCompile` after calling the original (`mdaHouseStep`), or Theatre 2 claps to the
  Understudy's songs on the Understudy's page.
- **A check of people against the walls must open the doors they pass**, as the ways' check does: at 18:50 house 1's curtains are
  shut (its house opens at 19:30), and a body evaluated at "5 minutes before the curtain" stood inside the house-left curtain.
- **The local `main` moves.** Comparing a worktree with `git show main:midtown.html` after another PR merged compared it with a
  different page (the Understudy's day check: 290 walks here, 571 there). Compare with the commit the branch was cut from.
- **`python -I` ignores `PYTHONIOENCODING`.** A CDP helper printing the page's console (en dashes, arrows) died on Windows' cp1252;
  `sys.stdout.reconfigure(encoding='utf-8')` in the script.
- **`vanWezel.audience.check()` reads 13 / 14 with the camera in Theatre 2** (281 offsets "within 0.2 m of a wall" on the
  Understudy's page at 18:50), on the commit this round was cut from too: run it from house 1's back of house (14 / 14) to compare.

## From the switch (2026-12-22; J12 of "Hamilton alongside": the end-to-end proof, the sides on for the plain URL)

- **A `THREE.Raycaster` tests layer 0 only.** The Van Wezel's backstage, basement and stage set are drawn only from inside the
  hall (BACKSTAGE's gate puts them on layer 31 from anywhere else), so a check that raycasts the scene saw them only when the
  camera was in the hall: `vanWezel.day.check()` passed from house 1 and failed from the stalls, and nobody knew which was
  true. A check's raycaster gets `rc.layers.enableAll()`, and a group hidden only by such a gate (THE UNDERSTUDY'S SCENERY marks
  it `userData.gateHidden`) counts as there.
- **A check that raycasts the scene finds the people in it.** The company and the crew are bodies too: skip anything under a
  group with `userData.body`.
- **A check that sweeps the whole day against the scene as it stands now gives a count that depends on the moment** (the Van
  Wezel's wagons and Act Two's pieces are somewhere else at 14:20 than at 19:10: 15 to 44 crossings). Compare it only at the
  same injected time.
- **A check of sound through doors must set the doors.** The audience holds the stalls and street doors open from the house
  opening, so `sound.check()` failed from 19:00 to the curtain (the side foyer as loud shut as open). Shut them all, open the one
  a place names, put them back.
- **`s.concat(sameCall())` is the same list twice.** House 1's wardrobe crew were handed the room's two spots twice over (and
  the company's homes had taken those), so four people stood in one place at its door; three more shared each prop table's one
  point. A scene scan for two drawn bodies within 0.3 m (`dbl`, the J12 proof's) finds this at once; the day's own check does not.
- **A call "behind the landing" can come before the thing it needs.** `h1Land` called THE DRESS REHEARSAL, but at page open the
  landing comes before the company is built, and the idle-frame path wants the show stopped and nothing drawn: a page that
  landed with the show on (the house open or mid-show) never rehearsed. Run such work while the loading screen or the card is
  up (`BOOT.on || SIDES.arriving`) and report it (`house1.state.rehearsed`).
- **`tools/perf-load.py` has fixed ports (8792 / 9792)**, and another helper may be using them: copy it with your own ports
  (and stop your own server and Chrome first if they are on those).
- **The working copy is CRLF** (`core.autocrlf true`): a scripted edit whose old text spans lines must match `\r\n`, or it
  silently matches nothing; assert the count.
- **A view at seat height and an audience on the clock meet.** House 1's "Front row" camera sits in a seat; once the crowd was
  seated it looked at the back of a head 0.9 m away. The seat a view's eye is in, and the one in front of it along its look, are
  not sold (`s.view`). A new view in a seated house needs the same.
- **`assets/understudy/` is not all The Understudy's.** The smooth body, the movement clips and the CC0 texture library there are
  shared (The Heist's set takes its textures from it: `sharedBase`); a rule "nothing under assets/understudy/ on the Midtown side"
  fails as soon as Theatre 2 is entered. `SIDES.allow` names them; enter Theatre 2 before reading `portal.check()`.
- **A place read from a body that is only posed when the camera is near.** House 1's day took the followspot operators' posts
  from their posed bodies (`op.g`), but THE STAGE MANAGER poses them only within `OPS.near` of the booth; a crossing that landed
  in Theatre 2 compiled the day with all three at the world origin, and spot 1's operator would have walked from the booth
  through the air to centre stage (`house1.day.check()` failed only after such a crossing). Read posts from what does not move
  (the followspot head in the rig, the desk chair's own place: `h1OpsAt`), and test a day after arriving somewhere far away.

## From the opening nights (2026-12-21: a house dark before its opening date)

- **A stopped show on a dark day "held at places".** The Van Wezel's day zeroes `UDAY.mb` whenever the show runs ("everyone
  where the show needs them"); his Play in a dark house did that, and once he stopped it `undHolding()` (phase before, mb 0, the
  show at its top) was true: the clock stood "held at places" in a house with no performance, and the hold branch of `urcTick`
  returned before anything could land the dark day again. A dark day keeps `mb` at `UND_DAY.max`, `undHolding()` is false there,
  and `urcTick`'s dark test runs before the hold branch.
- **"Preview a show night" lives in sessionStorage (`midtown-preview`) so it survives a crossing — and a reload, and the next
  test in the same headless tab.** A test of a dark house that follows a preview test sees an open house: clear it first
  (`MIDTOWN.houses.opening.preview(h, false)`).
- **A check that sweeps "this week" goes quiet when a house is dark all week.** `houses.check()`'s sweep, `house1.check()`'s
  twenty landings and the audiences' moments all compare two answers that are both "dark" before an opening, and pass. They run
  with the dates suspended (`opCheck`, `OPN.suspend`) and say so ("dark: opens …"); the dates have rows of their own.
- **`sed -i` in Git Bash rewrote `midtown.html` with LF line ends** (the checkout's are CRLF): every later CRLF-pattern
  replacement then failed to match, and git warned only in passing. Edit the page with a script that reads and writes bytes, or
  convert back at once.
- **The street frame (`stBuilt.F`) is not the Midtown front.** Its building line runs through the block's west corner toward the
  Van Wezel at an angle: in front of house 1 it is ~1.6 m south of the front, in front of Theatre 2 ~5 m (the plaza). A queue laid
  out along `F` from the doors stood half-way across the pavement, and west of the corner it ran into the next building (the
  audience counted it as "in the lobby": `mdaZone` is z only). Lay things by the front (`STREET.skin`) to the corner, then by `F`.
- **A queue head beside a pair of street doors walks into the open leaf** (`Midtown street doors` swing out over the pavement):
  the audience check's ways test, with the doors snapped open, found it. In round a point 0.8 m out.

## From Carol Morsani's back of house (2026-12-22; Jack: "build out the backstage area of the Carol Morsani hall")

- **A mesh on camera layer 31 is invisible to a `Raycaster` too.** three 0.160's `intersectObject` tests `object.layers`
  against the raycaster's. The walk's door test (`doorsHit`) ray-casts the leaves, so leaves gated by layers walked through
  shut doors while the camera was away; gate leaves with `visible` (the walk's grid reads no layers and keeps the zones).
- **PowerShell 5.1's `Get-Content -Raw` reads UTF-8 as the ANSI code page** and `WriteAllText` writes that back as UTF-8: every
  `→ × · ↑` became mojibake (twice over after a second pass). Edit text files with a Python script that opens them `utf-8`.
- **Furniture built "behind" its frame ends up in the wall or the next room.** In a frame turned to face into a room, the
  room is local +z; a helper that builds toward −z (shelves, lockers, kitchen counters) sinks into the wall, and a row built
  along local x runs out of the room when the turn maps x to −z (16 lockers ran 5 m across the crossover and stopped every
  route). The check's routes found both; build wall-standing things at z 0 … depth.
- **Holes in one wall can overlap** (an opening to the ceiling and a window over it): cutting them one after another left a
  wall across the opening. `wall()` now splits the span at every hole's edge and keeps what no hole over it takes.
- **A door that opens into a corridor blocks it when open** (the upstage corner doors swung into the crossover); open them
  into the room or the stage.
- **The model's proscenium is 1.0 m thick (z 1.2 … 2.2)**: nothing flies between those planes; plans made against "the plane
  z 1.2" (the Beetlejuice preparation's sign and show curtain) must move upstage of z 2.6.

### From the longer Heist (2026-12-21, main)

- **(The Heist, the longer evening, 2026-12-21) Places hung off a piece move with it, and closer together if it shrinks.** The wrap
  counter went from 2.30 to 1.60 m: `crayon-plan-1` and `-3` (fixed offsets along it) came 0.40 m apart. `show.check()` looks at
  one second; `MIDTOWN.theatre2.people.check(3000)` found it. Run the fine check after moving any piece the set's places hang off.
- **A dance move (`mv`) lasts until `move: None`.** Inside Job's last `reach-up` carried on through the timer and into five
  o'clock: two people with their arms up through a quiet scene. End every song's moves at its end (or the next scene's start).
- **A new look came in at once** (`fade` on a state runs that look's own k from 0 — `closing`, `dawn` — it is not a cross-fade).
  State cues take `xfade` (s) since 2026-12-21: the set's `lookBlend` and the people's light lerped between the two looks.

## Carol Morsani's audience (2026-12-22, branch morsani-audience)

- **PowerShell `Get-Content -Raw` / `Set-Content` re-encodes a UTF-8 file as cp1252 mojibake** (an em dash became three
  characters) and adds a BOM. Edit with the Edit tool or Python (`encoding='utf-8', newline=''`); to repair, encode the text as
  cp1252 and decode it as UTF-8.
- **A Dijkstra over a Float32Array distance re-relaxes forever**: the double sum `nd < d[b]` stays true after `d[b] = nd` rounds
  up to float32, so nodes are pushed again and again (a 0.2 s field ran for many minutes). Compare `Math.fround(nd) < d[b]`.
- **`setTimeout(0)` yields in a long in-page tool are throttled in a headless or hidden tab** (to a second, later a minute): yield
  with a MessageChannel post; and a CDP evaluate cannot get in while the page's thread is busy.
- **The hall model's floors connect only with the walk's own numbers**: a 0.3 m clearance round every floor node shut the gallery
  off (the way from the house-right spiral stair onto the gallery's landing is a metre wide past a glass balustrade's end); 1.9 m
  headroom and three wall heights were not the walk's (its head 1.75, its rays 0.46 / 0.8 / 1.2 / 1.7).
- **A doorway's distance field that may run back into the lobby is not that doorway's**: gallery seats came out "orchestra" (the
  orchestra door's field reached them round the lobby and up the stair). Keep a doorway's seat field inside the hall.
- **A `//` note after the opening `{` of a one-line `for` body** (again): the pavement's loop lost its body; `node --check`
  reported an "already declared" 3,000 lines on.

## From the street's fill (2026-12-21; branch `street-fill`)

- **`groundAt(x, z, y)` looks down from `y + WALK.step`.** A low piece's own lid (a planter at 0.55 m, a bench at 0.86) within
  a step of the probe reads as the ground: a "nothing floats" test that probes on top of a piece finds the piece. Probe beside
  it (`fillCheck` steps 0.12 m out of its plan).
- **A texture whose image is swapped after the warm-up is not sent again by it.** `perfWarm` remembers every texture it has
  seen (`PERF_WARM.texSeen`): a placeholder sent at load and a real 2048-px canvas put in later went to the GPU in the first
  frame the street was drawn. `renderer.initTexture(tex)` when the real image is in (behind the loader).
- **THE STREET's own check failed on main** ("nothing inside … its fronts": `h1 stage door: brick2 in AMBASSADOR (3)`): the north
  row's last lot ran 2 m past the Midtown block's back, into house 1's back lane (`H1_LANE.z0`). The lot now stops at the lane.
- **A check that raycasts the street from indoors sees nothing of it.** `stTick` hides THE STREET's group whenever the camera is
  in a house (back of house at load): the blank-wall sampling found "nothing within 70 m" until it counted that group as there.
- **A curved wall is not flat over 8 m.** The Van Wezel's glass (r 57 m) bends 0.14 m from the middle of an 8 m patch, 0.56 m from
  its edge: a flatness test measured from one corner calls it dressed. Measure from the patch's middle.
- **A symmetric keep-out round a queue's building-side line blocks the wrong side.** mdaQueue's `base` runs along the building;
  its files stand 0.75 and 1.4 m out to the street side. Offset the line to the files' middle (as mdaQueue does) and keep a body's
  width round that, or a forecourt behind the line reads as "in the queue".
- **Facing north on Broadway, east is on your LEFT.** The street's frame (u east-ish, w north) is a proper rotation of x, z, and
  the world's +z is north: a north-row front's outward normal is −w and a viewer's right on it is −u. Lettering on any face
  is laid out along `[n_w, −n_u]` (`fSign`, `fillPlanar`), or it reads backwards.


## From the watch-through fixes (2026-12-21; Jack, watching The Understudy: "sometimes it lags bad and the lights start to flash randomly. also the people sound like snare drums sometimes. also make it so the doors close automatically at the start"; "dont use military time")

- **A strobe written as a square wave sampled once a frame flashes at random when frames are slow.** `uairHits`' strobe was
  `floor(s × 12) % 2` over the whole frame: six full flashes a second at 60 fps (over the 3 a second photosensitivity line), and
  at the 5–20 fps of a stall the samples landed anywhere in it — flashes 0.15 s, then 0.34 s apart, with slow frames injected.
  Write a flash as an envelope (rise, fall) on a rate under 3 Hz and show a frame the MEAN of it over the time the frame stands
  for (`uairStrobe`), so every flash is seen once at any frame rate. `MIDTOWN.show.light.flashCheck()`.
- **A governor that steps back up after 6 s pops the picture every ~10 s on a borderline machine.** THE LAG PASS's step went down
  after 3 s over 40 fps and up after 6 s under it, instantly: the glow, the gloss and the shadows went off and on. And one
  400 ms stall counted as four slow frames (the mean took `min(dt, 0.1)`), so another program on the machine could step it.
  Now `PERF_CAP` 0.05, a 20 s hold after any change, 15 s and 70 % of the line to come back, a bar after a failed return, and
  the extras cross-faded over 2 s (`UAIR.liteK`). `MIDTOWN.perf.check()` drives `perfGovern` with stalls and a hover.
- **A hand prop's material compiles in the frame its carrier first holds it.** Act Two's first song froze 0.6–1.2 s every first
  evening (three runs of three): Glenda's pen. The warm-up compiles only what is in the scene; a kit is made when held. One of
  every kit kind is made hidden at the warm-up (THE KIT'S REHEARSAL), and kit materials take the worklight and Theatre 2
  patches as they are made (`ukitPatch`) — a new colour's material drawn unpatched, then patched by whichever scan came first,
  was two programs in two frames (Lars's white guitar). Same for the effects made at their first use (pyro, confetti, flame,
  snow, lasers, cannons): made hidden in `perfWarm`.
- **`perfSinglePass` flagged only visible materials,** so a hidden additive beam (the goal light's) was warmed two-pass and
  flagged — a new program — the frame it first showed. It walks every mesh now.
- **A pass built in front of the camera compiles in that frame even when the warm-up exists:** THE UNDERSTUDY'S AIR built at a
  landing (its data in after the start-up's last warm-up) froze 0.6–0.9 s. THE AIR'S GATE keeps it out until `perfWarm` has
  compiled it. And a lightless shader in the rig's group needs its lightless variants warmed too (the `inLx` branch skipped them).
- **Not every new program is a hitch:** `renderer.info.programs` grows when `compileAsync` finishes as well. Tie a new program
  to a long frame (and to the material whose `currentProgram` it is) before blaming it.
- **Applause made of near, loud, metronomic claps with a 0.3 ms attack and nothing under 300 Hz is a snare section,** and
  house 1's and Theatre 2's went in dry. Many people, loose, soft attacks, a body, a room (THE APPLAUSE, ROUND 2). A
  high-passed click over a 95 Hz thump is a snare and a kick: that was the foyer's footsteps. Built in one frame it was also a
  150 ms hitch at the first clapping: built a few people a frame now (`aplStep`). Measure a sound offline (its envelope's crest
  factor, its onsets, its spectrum) — nobody here can hear it.
- **An object literal on `MIDTOWN` naming a `const` declared further down the module throws at load** (TDZ) when the code
  runs before that line: `spec: VWD` killed the page. Use a getter.
- **The Van Wezel's stalls doors were shut by three separate paths** (the day's automatic start, the prompt desk's GO, the
  interval's clock with an audience); a Play from the Show panel left them open all act. One edge-triggered rule on the show's
  phase now (THE DOORS BY THE SHOW); a page that landed in the night still says `undNightOn()` while a check plays the show —
  take the show's own end, not the night's, for "going home".
- **A local `python -m http.server` can vanish under a shared machine's other jobs** (twice this round, nothing in its log): a
  page then loads as Chrome's error page and every MIDTOWN call says "not defined". Run it in a restart loop and check it first.
- **Clock times on screen go through `clock12` / `clock12s`;** `urcClock`'s 'HH:MM' is data (the URL, the console, the checks,
  the hsMs parser). `MIDTOWN.clock.check12()` scans the visible words for 13:00–23:59 or a leading-zero hour; running times
  ("21:30 / 46:36", "0:40.6") are durations and pass.

## From Beetlejuice on Carol Morsani's stage (2026-12-22; Jack: "add it to the carol morsani hall when its ready")

- **Flown sets stored out over the same strip of stage stand in each other.** The prepared plan flew the roof, the exterior and the
  Netherworld all from face 3.0 to a bottom of 13.2: parked, all three occupied z 3 … 8 between 13.2 and 22 m. A fly space holds one
  set per band of depth; stack-check every pair of flown pieces at k 1, not only against what is on stage. They fly in bands now.
- **A batten cannot pass a hung electric.** Any flown piece deeper than the gap between two electrics flies through one; the house's
  2nd and 3rd electrics are flown out for this show and the show's 2nd electric hangs upstage of the flown bands (line 35).
- **The back of house's check boxes a line's load by its geometry alone** (`m.geometry.boundingBox` translated by the pipe), not by
  the mesh's position: a load hung with `F.hang` whose z is in its position read as z 0, "outside the stage house". Bake the line's
  z into the geometry and take it back off the position.
- **A line's lowest pipe is its original load's** (`ln.low`, its goods' bottom on the deck): striking the house curtain (hiding its
  goods) leaves line 1's pipe at ≥ 13.02, so the sign hangs 5.1 m under it. Pick an empty line for a short load where you can.
- **A tick that only acts when the stage changes never builds what waits for its pieces.** Paused, T never changed, so the company
  (waiting for the jointed body, the clips and the smooth body) was not built for ~25 s until something dirtied the stage. Poll a
  pending build every frame until it is done.
- **A whole piece's box is not the piece.** A graveyard hill's box (its cut-outs, crosses, a tree) met a leg and a parked bedroom
  it never touched; test each mesh's box, and only between pieces whose own boxes meet.
- **`color.multiplyScalar` on an unlit material is linear:** 0.16 is 44 % on screen. The house "dimmed" to 0.16 still read as lit;
  the house out is 0.03.
- **`main` had merge markers committed in STATE.md** (the openings / morsani-backstage merge): grep for `<<<<<<<` after a merge.
- **Another helper drove my headless Chrome through the same debugging port** (both used 9394; my page turned up on their server's
  URL and their files in the shared scratchpad overwrote mine, `nav.js` and all). Pick an unusual port pair, keep your scripts in a
  folder of your own under the scratchpad, and check `location.href` before trusting a result.
- **A person's moment "in a wall" can be a floor test, not a wall**: the moments' test took 0.25 m off the floor where the ways' test
  took the walk's step (0.4 m); a way along a row's front edge passed both the ways' test and the walls, then failed the moments'.
  Test both with the walk's own numbers.


## From the night reset (2026-12-22; Jack: "make it so they do reset the stage as soon as all the audiance is gone")

- **The audience's landing ran in 0.4 s steps and played in 0.1 s ones, and the steps are not the same sim.** `vwAudStep` caps
  its out-flow's accumulator at 2 a step: at 0.4 s the house went home a fifth slower than at 1×, so a landing found more of them
  still in than playing to the same moment. `undAudLeaveAt` and `undAudGonePredict` now run `vwAudRun` (0.1 s inside).
- **A landing's crowd and a played crowd draw from the same seeded random at different points**, so "the house is empty" came
  ±10 s apart. The going home is seeded afresh at its start (`A.outOrder` made): played, landed or foreseen, the same house empties
  at the same moment (0.2 s apart in `nightCheck`).
- **The night's start moves when the closing songs are found after the landing** (`uclTail` counts them only once found; a load at
  night lands first). A moment kept in minutes of the night goes stale: the house's emptying is kept as seconds from the house
  starting to go (`UDAY.goneRun`) and turned into the night's minutes each time (`undGone`).
- **`undNightSet` runs inside `undDayJumpAt` before the house is placed.** Anything that reads the audience there reads the last
  page's (or a cleared) house: the reset's start was foreseen from an empty house. Read it after `undAudLeaveAt`.
- **`go()` in `undNightCompile` relabelled the wait before a task as the task when she was already there**: a crew member waiting
  out the reset read as checking the scaffold from the bows on. The crew push a zero-length seg instead.
- **A synchronous "play" in a check moves no doors**: the stalls doors open over frames (`doorsTick`), so nobody left. Step them too.
- **People under a scenery root join the walk's collision grid.** Carol Morsani's desk crew hung under `CMH.root` (named
  'carol morsani', traversed whole by `colliderMeshes`): a grid rebuilt while they sat (any earlier check in `checkAll` marks it
  stale) put their bodies in it, and the ways to their chairs failed "through something solid" — only inside `checkAll`. Bodies get
  `userData.noCollide`.


## From Beetlejuice's wings and sound (2026-12-21, `beetlejuice-wings`)

- **A media element's `src` reads back ABSOLUTE.** Comparing `A.src !== f.url` with a relative URL is always true, so the
  recording was re-set every frame: 2,000 range requests a minute and no sound after a seek. Keep the URL absolute
  (`new URL(path, location.href).href`); Blob URLs were absolute already, which hid it.
- **python's `http.server` answers no byte ranges.** A media element streams from it but cannot seek; Pages can. Ask with one HEAD
  (`accept-ranges: bytes`) and read the file into a Blob only where ranges are missing, and only when the show needs it.
- **A fly line's top is the pipe, not the cloth.** Storing a flown set "higher" ran three pipes past 26.0 (the check's travel row);
  each piece's highest store is 26 − its own height − its pick-up, not one number for all.
- **A border hides only what passes under it.** Rays that pass under a downstage border climb steeply and go over the top of the
  next one: the border's height and its distance from the next have to be worked from the front row's eye, not set by eye.
- **"Off" is not "out of sight".** An off-point one metre behind a door of a cutaway set is in full view of the side stalls; only
  the sight-line check (`carolMorsani.show.check()` rows 9 and 10) can tell where a body may be taken away.
## From the load-out (2026-12-22; Jack: "make an animation for fully taking everything for the understudy")

- A steel column of the store's portal frame stood in the middle of the dock door: every big piece's way was blocked. Skip a
  frame's columns where a door span crosses it.
- Occupancy from a mesh's vertices misses a big quad's middle: count cells by triangle-box overlap (loCells), solid meshes only.
- A reservation table for crossing ways deadlocked into hours of waiting; one piece moving at a time per gang/lane (a cursor) does not.
- "Resting on" by bounding boxes makes cycles in a scaffold (ledgers at one height "on" each other): the upper must be strictly higher.
- A retry after a piece was flown in must keep its "not before it is down" time; and a pit piece waits for the lift, in every path.
- groundAt from above finds a box's floor over a side aisle: walk an aisle's floor from the stage end up, a step at a time.
- Extending a walk's path without its time makes the walker arrive late and jump: re-time it, or insert a walk across.
- **A replacement that ends in a `// comment` swallows the rest of a one-line statement run.** Carol Morsani's planner had
  `through(door, …); for (const q of door) q.p.tHub = q.t;` on one line; an edit appended a comment after the first call and the loop
  went into the comment — `node --check` passed, every plan had NaN times. Check what follows an edited call on its line.

- A pose function that returns one shared object (loBodyAt's LO_Q) read into a list gives every entry the last one's values:
  copy the fields out before the next call (a probe counted 2.4 M "pairs within 0.45 m" that way).
- The browser kept the old `storage.js` across reloads (python's http.server sends no cache headers): fetch it with
  `{ cache: 'reload' }` before reloading when testing an edited classic script.
- A thing posed only when the load-out poses (its group's visibility copied from the scenery's gate then) goes stale when it is
  paused and the camera moves: copy the gate every frame.
- A bridging step that pushes a hold's start late leaves the body behind the piece it holds (the piece does not wait): bridge by
  taking the time from a wait before it, or walk back to where the next job starts.

## From the city engine (2026-12-22, `city-engine`)

- **A distance computed per vertex and interpolated is wrong over a big triangle.** The city's fog took `length(mvPosition)` in the
  vertex shader as a varying: over the city-wide ground quad (13 x 25 km, two triangles) and 250 m ground tiles the interpolated
  length was kilometres too long and the ground beyond the near ring came out pure fog colour while buildings at the same distance
  did not. Interpolate the world position (it is linear) and take the length per fragment.
- **A hash of an interpolated "constant" is not constant.** The windows' lit/unlit pattern hashed a per-building seed (up to
  65535) passed as a vertex attribute; barycentric interpolation gave 39999.998 and 40000.003 across one triangle and the hash
  flipped, striping every window. Pass it as a `flat varying` and round it.
- **`Math.max(...array)` on a tour's frames throws** (`RangeError`) past ~100 k entries — an uncapped headless page records
  1,700 frames a second; inside a `requestAnimationFrame` callback the throw only stops that callback and the promise waiting on it
  never settles. Reduce instead of spreading.

## From the front of house (2026-12-22, `front-of-house-detail`)

- **Python's text mode on Windows writes CRLF (again).** The Broadway round's trap still bites: read and write with
  `newline=''`. And a script that cuts a file between two `index()` hits must search after the round's own header — the same
  bullet title already stood 1,300 lines earlier and the cut took everything between.
- **The audience's plan walks through the belt lanes' posts.** The Midtown lobby's planned bodies pass within 0.17 m of the
  existing stanchion posts (the grid's room is 0.3 m, the way's lateral spread puts shoulders on them): a scanner hung on a post
  was "inside" 300+ times. Anything new by a house door goes on the wall past the casing (0.17 m out), and `MIDTOWN.foh.check()`
  walks every body of eleven performances against it — one performance passed where eleven did not.
- **An atlas packed as you go runs out.** Tall blade words in a shelf packer leave each shelf 980 px tall: the fourth front's
  prints fell off a 2048 canvas silently (black faces). Pack all requests at once, tallest first, and share a rect between
  requests with the same key.
- **A headless reload of the Van Wezel side lands on Midtown.** `location.reload()` after `MIDTOWN.portal.go('vw')` opens the
  plain page again (THE SIDES); go over with the portal each time, and wait for the side card to be gone, not only the loader.
- **The street's ACTUAL TIME reads the real clock, not `?clock=`.** A 9 pm `?clock=` still draws Broadway by day; pictures at
  night need `MIDTOWN.street.mode('night')` (and put it back to 'actual': it is remembered in localStorage).
- **Bulbs as spheres cost more than the marquee.** 92 k triangles of fronts were three quarters bulbs; flat 6-sided discs read
  the same at street distance for an eighth.

## From working the stage (2026-12-22, `operate-flys-props`; Jack: "make it so i can actually operate the flys and move around props")

- **A parent's `updateMatrixWorld()` in a per-frame read walks its whole subtree.** Reading 76 props' world poses each frame with
  `parent.updateMatrixWorld()` (the Understudy's stage frame holds the whole set) cost 16 ms a frame at the fly rail. Read
  `parent.matrixWorld` as the last frame left it (sets do not move their frames).
- **The walk's collision grid takes 0.25 s to build on the Van Wezel side (1.37 M triangles):** never rebuild it to pick up or put
  down a prop. Ghost the prop's old triangles (`col.ghost`, only the walk's own rays pass them) and make the moved prop solid as a
  turned box through `builtHit`.
- **A ray from inside the held prop hits the held prop.** Every floor and wall test for a carried or pushed thing runs with
  `colPlayer` on (the ghosts skipped) and the prop itself skipped in `builtHit` (`WS.skip`), or it stands in its own way.
- **A wall test straight ahead stops a pull as well as a push** (walking backwards with a wagon): test only when the move is
  forward.
- **The comment trap again** (From the load-out): an edit appended `// …` after `try { … }` on one line and swallowed its
  `finally` — `node --check` the extracted module after every scripted edit.
- **A material's `onBeforeCompile` may be wrapped later** by another pass (`prev.call(this, sh, r); fn(sh)`): add uniforms and
  attributes there, but check the compiled source (`gl.getShaderSource`) rather than the function when something does not move.
- **The scenery's show pieces carry their own rigging lines up past the grid**, so a piece's box is 15–19 m tall: a show line's
  height is shown as its bottom over the deck, and its low trim is the show's own lowest (else give-back clamps it off its mark).
- **A view across the street reloads the page** (`go()` → the portal): a check that visits houses to build their props must only
  visit views on its own side.

## From the load clock and the lag hunt (2026-12-22, `faster-load`; Jack: "it takes forever to load", "its also lagging really bad somtimes")

- **A disabled HTTP cache is not a cold visit.** `Network.setCacheDisabled` made the page's own early fetches (bootPrefetch, the
  pre-sized maps) count twice — once by the prefetch, once by the engine that wanted them — and inflated a "cold" load by ~7 MB.
  A fresh profile is already cold; to make the Van Wezel side cold after the Midtown page, `Network.clearBrowserCache`.
- **GitHub Pages gives every file the deploy's ETag.** `W/"<deploy>-<size>"` and `max-age=600`: after any merge every file —
  the 9.4 MB scan included — is fetched again in full on the next visit. Within 10 minutes of a visit nothing is asked for.
- **`getImageData` on a GPU canvas waits for everything the GPU has queued.** A 512 px grey wear map read back during the Van
  Wezel's load took 2.4 s in one task (the GPU was busy with uploads and links); the fur's height map 1.8 s. A canvas that is read
  back is made `getContext('2d', { willReadFrequently: true })` (a CPU canvas: no wait). Its strokes are then drawn on the CPU —
  the fur still costs ~1 s to draw; it is deterministic and could be a file. **But not a canvas whose numbers set a look:** the
  Van Wezel ceiling's 16 px colour sample on a CPU canvas averaged its map differently and the hall's upper ceiling band went
  dark. Compare pictures before and after any such change.
- **A customProgramCacheKey patch makes `compileAsync` before the patch useless.** The worklights' 1 Hz scan appends
  `|worklight` to every lit material's key; a module that compileAsyncs its group and then adds it to the scene has its programs
  linked again at the first draw (front of house: 3.4 s on Broadway). Add it hidden, run `t2Warm()` (patch, perfWarm, textures),
  then show it.
- **three's `compile` builds every program's source on the main thread**; only the GPU's linking is parallel. 124 new programs
  (Theatre 2 on arrival) is ~1.4 s of JS in one frame. With the page up, perfWarm now hands its stand-ins over a few at a time
  (`PERF_WARM.slice` ms a frame); behind the loading screen it still does them at once.
- **A long frame whose CPU samples are not the page's is the machine, not the page.** With eight helpers' Chromes on the GPU,
  render passes took 0.3–4 s in single frames (GL calls waiting) while the median stayed 12–22 ms; the same Broadway run with the
  machine quieter had 9 frames over 33 ms in 90 s instead of 497. Count the profile's samples inside a slow frame: under ~40 % of
  its time means the main thread was not running (tools/lag-hunt.py, `.claude/lagsum.py`'s "starved").
- **A pixel comparison at noon in a dark house says nothing.** The 2048 px scan maps differed by 0.0 in the house-light-off
  views and were plainly softer on the near seats with the house light up: compare textures with the light on them.
- **The 4096 px scan maps are kept** (six, 8 MB of JPEG, ~0.7 s of uploads, ~0.5 GB of GPU memory with mips): halving them was
  visibly softer close up. KTX2 would keep them sharp at a quarter of the memory (a tool download: docs/load-time.md).

## From working the stage, round two (2026-12-22, `backstage-detail`)

- **"A one-off hitch the first time" was every time.** Taking an Understudy piece re-merged the whole act's look without it
  (~150 ms) for each new set of pieces in hand; only the last set was kept. Measure the second and third take, not just the first.
  Cut a piece out of a merged mesh by a geometry that shares the merged buffers and skips its vertex ranges with `groups` (the
  material as a one-entry array): no merge, no upload, ~1 ms.
- **Never `dispose()` a geometry that shares another's attributes**: three's dispose removes the attributes' GPU buffers, and the
  original uploads again. Keep one such geometry per mesh and rewrite its groups.
- **A light that is ramped by a fixed rate per second never got there in a picture** (0.4 s of frames reached 3 of 24 cd): ease
  by a fraction of the gap, and wait for it before judging a light by eye.
- **A test that teleports the player then takes hold of a pushed thing was sent back to the last frame's place** — (0, 0, 0),
  across the street on the Van Wezel side, which is the portal: the page reloaded to the Midtown side and every later probe ran on
  a page still loading. Never restore a "last frame" position across a jump.
- **A box's centre is not where a thing is**: a guitar set's box holds its case and lead lying on the floor beside the stand. The
  centre of the vertices over a quarter of its height is.
- **Python's text mode on Windows writes CRLF**: open files with `newline=''` when editing them by script (git normalised it here,
  but a working copy of 47 000 CRLF lines is a whole-file diff to anything else that reads it).
- **Headless Chrome left on the game page renders at up to 165 fps and the laptop ran out of memory (16 GB) with several helpers'
  pages open**: one Chrome, below-normal priority, 1280×720, `about:blank` or closed between runs.

## From the menu bar (2026-12-22, `condensed-menu`; Jack: "can you find a way to condens down that menu at the top")

- **The header's controls now live in panels, not in the header's own rows.** Code that inserts beside a control with
  `parent.insertBefore(new, ref)` (pitUI, underUI) throws when `ref` has moved; `header.insertBefore` and `.views.insertBefore`
  are patched to insert beside `ref` wherever it is. New code: use `ref.after(b)` / `ref.before(b)`, or append to the header —
  the bar sorts it (`MIDTOWN.menu.home(el)`; unknown → More).
- **A control in a closed menu has a zero rectangle.** Anything that positions itself from a header button's
  `getBoundingClientRect()` (the Audience panel did) lands at the window's corner: anchor it under the bar instead
  (`#aud-pop.mt-anchored` uses `--mt-bottom` and `--mt-show-left`).
- **`header .views button` still finds every view button** (they sit in sections inside `.views`), but the Set row, the load-out
  and Beetlejuice are no longer in `.views`.
- **Test harness: `Emulation.setDeviceMetricsOverride` lasts only while the DevTools session that set it is attached.** A
  one-shot CDP script that sets the size, disconnects, then screenshots from a new connection gets the window's own size
  (1348 × 672 for `--window-size=1366,768`). Set the size and take the picture on the same connection.
- **Test harness: with the laptop out of memory a headless page draws no frames** (no `requestAnimationFrame` at all, timers
  still run, screenshots hang), so `MIDTOWN.portal.go()` sets `leaving` and never reloads (the reload waits two frames). Count
  frames before trusting a run; free memory first (one Chrome, closed between runs).
- **Test harness: SwiftShader (`--use-angle=swiftshader`) can no longer draw the merged page** (after #129–#131): its GPU
  process burned ~13 CPU-seconds a second and the page got 0 frames in 15 s. Headless Chrome with the laptop's own GPU
  (`--use-angle=d3d11`) draws it at ~150 fps; keep such a page loaded only while shooting (about:blank between runs).

## From Wrong Way's running (2026-12-23, `ww-show`; the owner: "make it a button to put it on the stage instead of understudy")

- **The load-out's manifest read after `setLoadout(true, 0)` came out wrong** (476 items instead of 239, 34 of them with no room in the
  bays, the plans half as long again). A tab that kept a struck stage took that path at every reload, so its load-in was the wrong
  plan. `loManifest()` is now called before `setLoadout` everywhere.
- **The air pass's sources have no shadows, so a room lit from inside lights the room next door through the wall.** Keep a source to a
  box (`uKA` / `uKB`, w > 0.5) where walls divide the stage.
- **THE HEADROOM's exposure snaps while `SHW.playing` is false.** Another show lighting the same hall has to say it is playing too.
- **A struck stage poses its resting cyc and its ghost light again every frame** (loPoseHall): putting them away from outside loses the
  fight. Ask the hook to leave them, do not undo it after.
- **Test harness: `return a; b; c` runs only a.** An eval helper that prefixes `return` to a line of statements silently skipped every
  click after the first; the page looked as if the button did nothing.
- **The light's albedo pass drew a transparent decal as a solid card** (Wrong Way's painted sun and wall stains were black rectangles
  under any light). A map with holes needs `material.userData.lxDecal = true`: blended over what is behind it, no depth.
- **Building a show while the start-up card is up kept the card up to its 45 s cap** (its count of files in flight never came back to
  0). A show kept for the tab waits for `BOOT.on` to be false.
- **The haze shader's `discard` under 0.002 shows as dark blotches with hard edges** when a scene's haze sits at that level. `uEdge` eases
  it to nothing (0 for The Understudy: its picture is unchanged).
- **Soft sources reach over the lip onto the pit wall and the front rows.** Every Wrong Way source is kept to the stage's box by default.

## From the escape rooms (2026-12-23, `escape-build`; Jack: "build a complex next to the midtown theaters that has a bunch of escape rooms")

- **A hidden object still costs a frame.** The page goes through the whole scene more than once a frame, seen or not (matrices, the passes' lists): ten rooms
  left in it with `visible = false` took house 1 from 7.7 to 13.6 ms after a visit, and `matrixWorldAutoUpdate = false` did not help. Take what is not shown OUT of the scene
  (`see()` in `assets/escape-rooms/complex.js`).
- **`compileAsync` on a material that is disposed while it links never settles** (three 0.160 throws in its own timer: "reading 'isReady'"), and `PERF_WARM.busy` stays true for ever.
  Anything that comes and goes warms its own programs and is left out of `perfWarm` (`userData.esc`).
- **Three keys every program by the scene's light counts, a plain ShaderMaterial's too.** A render target drawn from a group on its own (`renderer.render(group, cam)`) is a second set of programs:
  1.2 s frozen at the first monitor. Compile it both ways off the frame (`warm()`).
- **Borrowing another show's textures trips that show's check**: `wrongWay.check()` ("nothing of it fetched before the button") and `portal.check()` ("nothing of the other side's fetched") read the
  requests' paths. Copy a CC0 picture into your own folder.
- **A gap put into a queue by stretching the distances after the motion was worked out puts two people in one spot.** The line's motion is linear in the distance; a late joiner's place is worked out from the same
  sum. Stretch the starting distance once and let everybody walk it evenly (`mdaQueueJoin`).
- **Walk pressed out in the open puts you in house 1's stalls** (no roof within 40 m read as "outside the building"): on the street it is allowed now.
- **A place he can jump to from the menu must load from inside as well**: a start that waits for "the street is drawn" never comes when the first view is a windowless room.
- **The comment trap, again**: a `//` note put after `{` in a scripted edit swallowed the line. `node --input-type=module --check < file.js` after every edit.

## From filling Wrong Way's gaps (2026-12-23, `ww-gaps`; the owner: "fill the gaps")

- **`colliderStale()` on anything that changes during a show costs a whole grid** (1.1 million triangles, 130 to 180 ms, plus every lamp's
  landing). A set that moves wants a grid of its own, sliced over frames (`assets/wrong-way/walk-grid.js`), hooked into `builtHit`.
- **A `BatchedMesh` in the page's grid is taken without its instances' matrices**: all of Act One's wagons were piled at the stage's
  centre for the walk. Take the pieces' own meshes.
- **The lamps on an electric are units of their own, not part of the lineset**: flying a house line by `uFly` leaves its lamps in the air.
  Move `unit.position.y` with it and put back the very number it had.
- **A lineset's "clear" is its load's depth against what is under it at that depth**, not against the tallest point of what flies past:
  the Act Two loft is 7.3 m tall at its truss and 4.4 m under the border.
- **Front of house units have no idea a false proscenium is there**: their cones light it as eight ovals. Leave them out of the looks behind it.
- **A skirt skinned to the hips hangs through the chair of whoever sits.** Give the seated body the same mesh with the skirt's vertices taken
  in and weighted to the thighs and shins; share every other attribute, and never dispose it on its own.
- **Extending a change by scaling its clock speeds the scenery up**; adding a lead and a tail outside the moves keeps every checked crossing.
- **Test harness: the module cache survives a reload.** `Network.setCacheDisabled` or an edited module is the old one.
- **Test harness: without a click there is no sound context** and anything that waits for one looks broken: `Input.dispatchMouseEvent`.
- **An inserted `//` comment in the middle of a one-line function comments out the rest of it**: `node --check` every module after an edit.

## From The Trapdoor (2026-12-23, `trapdoor-build`; Jack: "make the escape rooms on the second floor. i want the first floor to be a full lobby")

- **A test browser keeps old modules.** `python -m http.server` sends no cache header, so Chrome guesses, and an edited `complex.js` ran as it was for an hour ("the fix did nothing"). Serve with `Cache-Control: no-store`, and delete the test profile once after changing over.
- **Stills of people look speckled when the frames run at 1,000 a second.** A near person fades in over 0.35 s of `dt`; sixty uncapped frames are 0.06 s. Wait a real second before the picture. In the game it is a short dissolve, as before.
- **A copied object is not the one you numbered.** `by[id] = { ...floor, i }` left `V.floors[i].i` undefined, and every lift's doors were "not on this floor". Hand out the numbered ones only.
- **A camera moved under the orbit controls comes back.** A scripted walk that sets `camera.position` and then turns Walk on walks the wrong way: set `orbit.target` too, before the next frame.
- **`const a = […], b = c` followed by a replaced `.map(…)`** put the `.map` on `c`. After a scripted edit inside a chain, run the page, not only the syntax check.
- **The Go to menu is checked at 1262 × 624**: twenty buttons more did not fit. One button that goes round (Staff areas) does.
- **A door that shuts by itself must let him reach it**: E works from 2.1 m, so it may not shut until he is further than that.
- **A list of "everything that is not mine" made while something of mine is loading hides it for ever.** `escCull` keyed its list on the number of the scene's children; a floor added to the scene and still compiling went into it, and the arcade was an empty room in the game while
  the standalone page was right. Mark a root as its own (`userData.trapdoor`) when it is made, not when it is ready. Look at every floor in `midtown.html` itself.
- **A body simplified in islands gapes.** people.glb's middle and far bodies had 832 open edges in 2,200 triangles (each texture island cut on its own, so the borders no longer met): waists and shoulders open close to, reported as "torn" or "speckled". Count the edges with one triangle before
  blaming a shader. They are now cut from the full, closed body by half-edge collapses that keep its vertices (`tools/city-people-lods.js` → `assets/city/people/people-lods.json`, a list of indices a level): 0 open edges, and the same figure at every distance.

- **A class that sets `this.key = '…'` loses its method `key()`**: nothing he pressed reached any game in the building, and every module's own page still worked. Name data and methods apart, and test keys with real key events in `midtown.html` (`trapdoor.check()` now presses some).
- **The browser keeps Esc for itself while the pointer is locked**: the page sees `pointerlockchange`, not the key. Whatever Esc ends must listen to both.
- **Changing over to the near body drew three bodies**: the mid one, the near one, and the far one through the holes; and two people at about the same distance swapped places in the near list for ever, half dissolved. Whoever is in the list counts as 0.8 m nearer now (`assets/city/people.js`).
- **three throws a shader away with its last user.** The near bodies' shader went whenever nobody was near, and was made again for the next one: the picture stood still 150 to 400 ms, on every floor. Make it beforehand and hold it (`Crowd.warmNear`: `usedTimes++` on the program).
- **A group added to the scene before `compileAsync` is drawn while it compiles**, all of it at once. Hide it first, then hand it over in pieces (`Venue.prime`).
- **One exception in a frame ends the page's loop for good**: a stand-in list that did not know a new kind of floor froze the game a second after he came near. `check()` calls the stand-in too now, though the real staff have taken its place.
- **"Over budget after he plays" was where he stood, not what he left**: laser tag was 218,000 triangles at the desk before any match too, because every vest on the rack went to full detail within 8 m. Count the same spot before and after before looking for a leak; give details a number, not only a distance.
- **Merge markers can be committed**: `git grep -n '^<<<<<<<'` before every push (this file had them on `main`).

## From the money (2026-12-23, `money-system`; Jack: "add the money system back")

- **`MIDTOWN.houses` and `opDark` answer for this tab, not for the calendar**: a preview, `?openings=0`, a struck stage or Wrong Way on the stage all
  change them. Anything that must be the same at every load reads `OPENINGS` and `DARK_DATES` themselves.
- **A hall's seats are not the seats it can sell**: Carol Morsani has 3,203 and people can reach 2,551 (house 1: 340 and 325). `fill` is a share of all of them, cut off at the reached ones.
- **A purchase or a tick kept beside worked-out figures**: keep only the first; the finished days in `midtown.money.days` carry a print of the prices and dates they came from and are thrown away when it changes.
- **The escape rooms' `visits.js` imports `three` through the kit**, so node needs it stood in for (`tools/money-node.mjs`, `registerHooks`), and a Worker cannot have it at all (no import map in a worker).

## From checks that failed only at some hours (2026-12-24, `ww-gaps-2`)

- **The Van Wezel's evening lands on the clock some seconds after the page is up** (`urcTick`, once the places are compiled; 30 s at the latest), and
  the day then goes on by itself. A check that borrows the stage had the show, the preshow light or the interval start in the middle of it, so
  `wrongWay`, `lx`, `vanWezel` and `vanWezel.loadout` failed between about 6:55 and 8:30 pm and passed at other hours. `wwHold()` waits for the
  landing, puts the day where nothing is going on, keeps its clock, and lands it again afterwards. Any new check that takes the stage goes through it.
- **`SHW.playing` is false in the interval.** "Is the show running" is `undShowRunning()`.
- **`loManifest()` read in the interval was wrong for the whole visit** (379 items for 239, no room for them in the bays): its sections are read
  off meshes that are merged at rest and separate in the changeover. A real fault, not the check's: a load-out begun then was the wrong
  plan. It reads the set at rest now, whatever the stage is doing.
- **A frozen day hangs a check that steps the day itself.** The hold lets go while a check's own synchronous part runs.
- **Two scripts driving one headless page abort each other** the moment one navigates: one at a time, and wait for `done`.
- **A piece's origin can be metres from the piece.** Plan a turn about its middle and give it back about its origin.

## From the street's long freeze (2026-12-24, `street-freeze`; Jack: load time and lag, again and again)

- **It was the city's people, not The Trapdoor's building and not the walk's grid.** The first time anybody near is wanted (the bars' staff, The Trapdoor's, its
  visitors), `assets/city/people.js` made four bodies, about 45 clips each and all the hair in ONE frame (1.6 to 3.4 s), then every member's clothes were
  draped in one frame a crowd (0.8 to 1.1 s each), then the first picture waited for the crowd's shader (1.3 to 3 s, twice). Back to back that is the 10 s.
- **An `async` function with no `await` between its steps is one frame.** What is long is a generator now (`yield` where it can stop), run by `sliced()`:
  7 ms a frame, 40 ms behind the loading screen; `whole()` runs the same one through for whoever cannot wait. Yield only between steps (the scratch
  vectors are shared), and keep the hot loop in an ordinary function: inside a generator the bones' bake cost several times as much.
- **Work that yields must not hand out its result half made.** `loadPeople` set its library before it was filled, harmless while nothing could run in
  between. Everybody who asks waits for the one promise now.
- **`compileAsync` on something already in the scene does nothing for the next picture**: it is drawn at once and waits for the link. THE PEOPLE'S GATE
  (`renderer.renderBufferDirect`, midtown.html) leaves such a thing out until its shaders are linked. Once drawn, a thing is never left out: a
  material shared by plain and instanced meshes has several programs, and one of them linking must not make the others vanish.
- **Leave things out only of the page's own scene.** The gate's first form took the people out of a picture drawn once from a scene of its own: an empty photograph.
- **A warm-up drawn into a scene of its own warms the wrong shader.** `Venue.prime` drew into a scene with no lights, so its programs were other ones
  than the building's (three keys them by the lights) and it waited for them in its own frames: 0.2 to 0.4 s each. The page's lights go in with it now.
- **`compileAsync` waits for one program a material.** One that is drawn plain, instanced and with instance colours has three: `Venue.warm` waits for all.
- **Linked is still not used**: the first `getProgramInfoLog` of a program that says it is ready took 0.15 to 0.5 s here (D3D11). Open: that is most of what is left.
- **Name the shader a frame waited for**: time `getProgramInfoLog`, keep its program, look it up in `renderer.info.programs` and through
  `renderer.properties.get(material).programs` for the meshes that use it. The profile alone says only "onFirstUse".

## From opening day (2026-12-25, `sponsor-black-screen`, `checks-any-hour`, `opening-day-fixes`)

- **A getter asked from the middle of a frame must stand an unloaded module.** `MIDTOWN.money.sponsorOf` had its list before its
  deals were read; The Trapdoor's lobby asked in between, it threw inside the frame and the picture stayed black until a reload
  (13 of 1,500 asks while loading). Guard every part it reads, not only the first (#207).
- **A check that counts a day's hours must take them from the dates.** `houses` counted 24 hours in the 23-hour day of the clock
  change and failed by 60 minutes for that week (#209).
- **A check that takes things must ask whether they can be taken.** `props` picked up props The Heist's actors were holding at
  about 7:35 pm on a show night; held props now refuse (#209).
- **A check of a first morning must not expect a history.** The photo wall has few frames filled on the day a place opens (#206).

## From people who sank through Carol Morsani Hall's floor (2026-12-25, `morsani-row-walk`)

- **A ray straight down a scanned floor can fall through a crack** a few centimetres wide and answer with the slab, or the lobby 13 m below.
  `tools/carol-morsani-audience.js` put those answers into the ways as points: at 30 places people sank 0.3 to 13 m for a step or more.
  Look 12 cm to each side before believing a drop.
- **`carolMorsani.audience`'s "in a wall" also means "no floor within a step".** The one it caught (seat 436, 12 May 2027) stood nowhere near a
  wall: the height of its way was wrong. Read the place in the check's notes, then ask which of the two tests it was.
- **A check that looks at eleven moments of ten evenings finds such a thing by luck.** The ways themselves are where to look: a point well
  under both its neighbours on a straight line.

## From a sixth show on the Van Wezel's stage (2026-12-30, `wks-show-engine`)

- **A look with no `exposure` paints everything that lights itself black.** `wwLightTick` puts the look's `exposure` on the renderer: undefined became
  0, and the painted sky, lit windows and signs were black while everything the air pass lights looked right. Every frame's light must carry it.
- **A shader's own sky under the air pass**: the albedo pass draws a ShaderMaterial white, so a front light bleached an arc on it. Mark such a
  material `userData.lxSelf` (nothing is added to it) and glows `lxSkip` (additive ones were drawn as black rectangles).
- **"What of The Understudy can be seen" is a different answer from every place.** `vwBackGate` and the show dressing's zones hide things until somebody is
  near, so a sweep made with the camera elsewhere finds nothing to hide. `wksUnd` sweeps again whenever the hall comes into view and at each scene.
- **Two modules, one name.** Both sets have a `trestle`; the crew's planner lost one of them. It writes the outdoors' as `trestle@out`.
- **A song may begin before its scene** (`song.at` below zero: the code). Anything that reads `at` must not take "less than nothing" for "no song".
- **A cloth in front of a lit set takes the set's light.** The air pass lit the green screen's picture with the town's lamps and laid that over the town. A see-through cloth
  is `lxSelf`, and `lxSkip` once open, so the light lands on what is behind it.
- **A key for "has the scene moved" must hold everything the scene is asked for.** `wksDrive`'s was id and seconds; after the bows both stand still, so the screen and the company
  froze. `closing`, `after` and `pre` are in it now.

## From the pass through The Worst-Kept Secret (2026-12-31, `wks-full-pass`)

- **A thing moved by a special case inside a scene must keep its place until its own track takes over.** The hedge that sidesteps 0.8 m lost the sidestep for the
  3.2 s between the end of the scene and its way off: it jumped back and forth, the crew's planner saw a move no one could reach in time, and put a man on the lit stage.
- **A flat colour beside a shader's sky needs `toneMapped: false` too**, or the two blues never match.
- **A lamp level of 0 is not dark**: the window panes carry the daylight at level 0. The light tells the scenery how much day there is (`outdoors.dim`).
- **A seek stops at the end of the bows**: the end screens only run while the show plays on past them.
- **Test harness: `checkAll()`'s rows are `{ check, result }`.** Filtering on `verdict` or `pass` finds no failure at all.
- **A source of the air pass knows no walls**: the green lights over the seats lay on the foyer's floor. A box cannot follow a fan-shaped hall; leave such a source out when the camera is not inside (`undPlaceIn() === 1`).
- **`front of house: atlas full` is a sign gone blank**, not a note: Carol Morsani Hall's name was missing from its marquee. Make the picture taller (`kit.atlas`).
- **A house has single dark dates as well as an opening** (`MIDTOWN.houses.opening.dark(h) === 'off'`): anything that says TONIGHT must ask.
- **A sign's text caught in a closure is not drawn again.** The letter boards redrew with the show they were built with. Ask `showInfo()` inside the drawing.
- **A cross-fade that begins before the last one ended snaps** if it only knows the one before. Mix down the whole list of what has not finished.
- **A clip chosen by a threshold (`seatK > 0.5`, a speed) changes in one frame.** Give both their share.
- **Names in the choreography's `lines` are the script's (`Crisp`), in `cast` they are ids (`crisp`).** A rule that matched neither did nothing, and every check still passed: measure the thing itself.
- **`where()` answers with the chest, not the floor.** The followspots added a chest's height to it and lit the air over every singer all evening. Look at where a followspot lands before trusting it.
- **`trapdoor` failed before the first session of the day** (1:00 am and 7:50 am; it passed at 10:20 am): `play.free()` says yes and `start()` rightly says the crew are still setting up. The check takes that answer now.
- **A row's own number read as its speed.** The Worst-Kept Secret's dancers shook: the blocking tool appended each entry's index to it for sorting, and read the sixth field as the rate; a short entry had its index there, so the 24th thing somebody did ran 24 times too fast. Step a dance frame by frame and count how often the hips turn round (the company check's `dances` row).
- **A browser cache in front of a planner.** `python -m http.server` sends no cache header, so a reload ran yesterday's `company.js` against today's file and 70 ways came out "stale". Serve with `Cache-Control: no-store` when a tool in the page writes a file.

## From Double, Double's engine (2026-12-31, `dd-engine`)

- **YouTube answers differently by address.** Seventeen music videos tried from `127.0.0.1`: sixteen refused (error 150). The same seventeen from `localhost`: sixteen played. Test the house music from `localhost`.
- **No sound context until a real click.** `sopShared()` waits for a gesture, so a headless test that only calls `play()` hears nothing of what goes through Web Audio, and nothing says so. Send a mouse click first.
- **Two recordings of one tune cannot be crossed over by two `<audio>` elements**: each starts some tens of milliseconds late, by its own amount. The hand-over schedules both on the audio clock, and the show's clock follows that.
- **A rule for a light cue by a song's section name must try `pre-chorus` before `chorus`.**
- **The stalls' steps to the stage hide the bottom right corner of a screen at the front.** Nothing that must be read goes there.
- **A set shut behind a closed screen is still drawn.** 89,000 triangles stood behind the login; the group is off while the screen is shut, unless the camera is up there.

## From the magic show's engine (2026-12-31, `magic-engine`)

- **A blackout is not black.** The forestage's stair, the pink step lights, the fly rail and the chairs' ends are painted with their own light (or lit by the scene's own lamps) and glowed in the dark. `wwUnlit` takes them down
  with the show's light while the camera is in the house, and puts them back.
- **A quad thinner than a pixel is shaded outside itself.** With four samples a pixel the varyings are extrapolated: a falloff like `1 - q*q` came out hugely negative, and in the half-float target "added" sparks were black. Clamp it.
- **A second view of the stage** needs the whole light pass, not a plain `render`: `wwLiveDraw` does what the booth's monitors do (`lxDrawn` from the other camera, `LXDEP.mon`), then turns the target's sRGB bytes back into light.
- **The browser's voices are not all in the computer.** Chrome lists Google's beside the system's, and those send the words away. `localService` says which.
- **A shader that moves its own corners is drawn unmoved by the light pass.** `lxAlbedoOf` swaps every material for a plain one: the magic show's lamp lenses became one black 2 m square at centre front, hiding everybody's
  legs, and looked like a piece of scenery. `userData.lxShape` keeps the shader's own shape. To find such a thing, hide meshes one at a time and compare the pixel; a raycast finds nothing.
- **`LineSegments` go through the light pass too**, a whole pixel wide and with their own depth: a 0.4 mm thread came out as a lit strip. `depthWrite: false`, and an opacity of as much of the pixel as it fills.
- **Two owners of one lift.** The load-out's struck pose sets the forestage lift every frame; the visiting show set it back every frame, and each time the whole collision grid was built again: 5 frames a second. Whoever has it says so
  (`WW.fore`), and the other leaves it. When a page is slow, take a processor profile before blaming what was added to the picture. And time nothing in the first minute: the page is still posing the Trapdoor's people.
- **Clear glass and thin smoke count as solid in the light pass** once they are drawn there in their own shape: the man behind them went dark. Where the shader's own alpha is under a half, discard.
- **A `//` comment put in the middle of a long line eats the rest of it**, and nothing complains: the after-show state was gone for a whole pull request. Put it on a line of its own.

## Round 2026-12-31: a visiting show's people out in the foyer

- **The hall is "dark" while a visiting show is on** (`opDark('vw')` is `'struck'`), and its day (`UDAY`) stands still: what has to follow the day there reads the timetable and the clock (`undPerfList`, `hsNowMs`), not `undDayNowMin`.
- **A cloned material must not chain the old `onBeforeCompile`**: the page wraps every material's for its own light, and a wrapped one wrapped again declares its varyings twice ("redefinition").
- **The audience's `p.pos` is worked out only while it is drawn.** Anything that asks where somebody is off the picture calls `vwAudWhere(A, p, p.pos)` first.
- **The first drawing of something is the dear one**: a reflection's own pass built its programs in one frame, 3.3 s, in the middle of the number. Draw each once behind the card, from a seat in the hall: from the other theatre nothing is drawn, and a test says all is well.
- **A long frame in a show may not be the show's.** Profile it twice in one page: what is gone the second time was background building elsewhere (here the Trapdoor's people). `window.MIDTOWN` is made again late in the load: a function put on it earlier is lost.

## From the magic show, rig to polish (2026-12-31 to 2027-01-01, #236 to #267)

- **A piece of music made for a number did not play, and nothing said so.** A one-shot piece is taken only if the scene is within 6 s of its length. Four scenes were longer, so each got the next loop instead, for two pull requests, while the report said
  each had its own. The check passed because it used made-up loops. Say when a piece is over (`over` in `SCORE`), and check with the real file: `under.wrong()` names any number with another piece than its own.
- **A sound that is not in the list is dropped without a word.** The running order asked for five that nobody had made. The show's check looks every name up now.
- **A list of scenes inside a prop goes out of date.** Two props named every scene they stand in; new scenes were added and the props vanished for the length of each and came back. When a scene is added, search for its neighbours' ids in every file.
- **A prop given to somebody and never taken from them is carried for the rest of the night**, into numbers it has nothing to do with. Every prop needs a last place.
- **The page makes a wall of every visible mesh of a set** (`wwSolid`), curtains too: nobody could walk into the wings. Cloth says it is cloth by name (`DRAPE` in `assets/magic-show/scenery.js`); a new one has to be added there.
- **A check can fail, or pass, on an empty stage.** The page hides a visiting set while the camera is outside the hall. A check that asks "is it shown?" all the way up to the scene then finds nothing at all. Ask the set itself, and fail when there is nothing to ask.
- **A budget looked at now and then misses the moment that breaks it.** Triangles were counted at 13 moments of each scene, without the sparks; the sparks at one cue were 5,000 over. Count just after every cue, with everything lit.
  And the sparks were drawn from the first of the list to the last one burning: send only those that burn.
- **The town goes on being built during the show.** Its background work landed inside a number as a long frame. What builds in the background asks first (`midtownHoldWork`).
- **A check longer than the time there is.** Work stops for a while every hour and takes the browser and the server with it. Start the long runs at the top of the hour, the one that matters first; write down which files each run was on, and say which is missing.
- **Scenery went through a wall on its way.** The check looked at where it stood before and after, not at the movement between. Sweep the whole way, a step at a time, and every part that moves by itself.
- **A light with an edge in the air draws that edge on whatever crosses it.** A light kept inside a box showed as a hard patch riding up on the front curtain, in thirteen numbers. Keep such light off the cloth's own depth until its hem is above it.
- **Compare with a control.** Two pictures of one moment differ when nothing has changed: lamps move, cloth stirs, a picture takes a second to settle. Take the same pair with no change at all, more than once, before believing what a comparison says.
- **A test that moves the camera while the page moves it too** gets a faint second picture over the first. Take the last look from the page's own camera.
