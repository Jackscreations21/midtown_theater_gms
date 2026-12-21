# The Heist at Pemberton's: scenery (`assets/pembertons/scenery.js`)

The one set of *The Heist at Pemberton's* (Jack's 45-minute caper musical, script: the Claude Doc "The Heist at Pemberton's")
on **Theatre 2**: the toy department on the fourth floor of Pemberton's department store, Christmas Eve 1962, from closing
time to dawn. One classic script, no imports, three.js handed in, the pattern of `assets/understudy/scenery.js`.
`pembertons-preview.html` (repository root) shows it on Theatre 2's own scan. **It is not wired into `midtown.html` yet.**

## Wiring (for the step that puts it in the game)

```html
<script src="assets/pembertons/scenery.js"></script>
```

```js
const pem = window.PEMBERTONS_SCENERY.build(THREE, { renderer });   // also: gltfLoader, realLights, beams, textures, base, sharedBase
scene.add(pem.group);            // already placed: world (20.00, 0.80, 2.30) = Theatre 2's stage-frame origin
// every frame:  pem.tick(dt)    (snow, the grotto's chasers, the tree's twinkle; nothing else moves by itself)
```

The seam in `midtown.html` is THE THEATRE 2 SWITCH: a `THEATRE2_PRODUCTIONS['pembertons']` entry (title THE HEIST AT
PEMBERTON'S) whose build calls this instead of Johnny Tremain's ground plan; `?theatre2=pembertons` to try it. Things the
wiring has to decide (not done here):

- **Light.** The set lights itself (below). Theatre 2's own hemisphere/worklight still adds to it; the look's `uSlEnv` scales
  the indirect part of every set material, so the game's ambient is tinted and dimmed with the look. The actors are not lit
  by the set unless the game calls `pem.patchMaterial(m)` on their materials (it adds the same light field to any
  MeshStandardMaterial; one more program variant each).
- **The collision grid**: `pem.group` is the set; movers (doors, throne, train, rug) carry `userData.live`. Use
  `pem.collision()` (boxes) rather than the meshes if the walk should not climb the shelves.
- **The clock**: the API only takes values. The show owns time: e.g. `pem.train(t)` with t advanced off `dt`
  (`t += dt * speed / pem.trainLength`).

## The stage (numbers from the code, not guesses)

From `docs/archive/johnny-tremain/set-format.md` and `assets/archive/johnny-tremain/set.json` (`measuredWorld`,
`measuredStage`, read off `assets/midtown-auditorium.glb`), and `midtown.html` (`HOUSE.deckY 0.80`, `HOUSE.glbArchZ 2.30`,
`HOUSE2.dx 20.0`):

| | Stage frame | World |
|---|---|---|
| Origin | centre of the proscenium opening, on the deck, on the proscenium plane | (20.00, 0.80, 2.30) |
| Axes | +x stage right (house left), +z upstage, +y up; world = (20 + x, 0.80 + y, 2.30 + z), no turn | |
| Opening | x −4.30 … +4.30, 4.40 high | x 15.70 … 24.30, header y 5.20 |
| Deck behind the arch | z 0 … 6.60 (back brick), deck runs to 6.70 | z 2.30 … 8.90 |
| Apron | z −2.65 … 0, x −5.60 … +5.95 | z −0.35 … 2.30 |
| Wings | SL x −9.45 … −4.30 full depth; SR x 4.30 … 9.60 upstage of z 1.6 | |
| Stage doors | back brick x −1.0 … +1.0, 3.40 high | |
| Lifts | front x ±3.0, z 0.30 … 2.70; back x ±2.5, z 3.60 … 6.00 (never moved by this show) | |
| Hanging iron | 5.10 … 5.44 over the deck (the set's ceiling stays under it, at 4.98) | |
| Sightlines | front row eye (0, 0.32, −4.30); back row (0, 3.10, −16.30) sees about 4.4 … 4.9 up a back wall | |
| **Measured here** | the scan's deck surface is **0.016 over deckY** everywhere on the stage (raycast in the preview): the set's floor cloth sits at 0.022 and the rug at 0.028 | |

The set inside that: side walls raked in, face at x = ±(4.25 − 0.11 z); back wall front face z 5.20 (0.15 thick); ceiling
4.98; the office (up left, x −3.85 … −1.85, to z 6.50) and the elevator car (up right, x 2.05 … 3.35, to z 6.35) behind the back wall; the back brick is at 6.60.
Everything sits on the deck: nothing below it, nothing on the lifts that moves.

## The ground plan (stage frame, metres)

| Piece | Where |
|---|---|
| Shelving (walnut, 2.50 high, 0.50 deep, cornice at 2.62) | SL: unit A z 0.15 … 3.00, unit B z 4.15 … 5.15; SR: unit C z 0.15 … 2.35, unit D z 2.45 … 4.40 |
| Stairwell door (fire exit) with a lit EXIT sign | SL wall, z 3.10 … 4.05 |
| Time clock, IN/OUT card racks | SR wall, z 4.92, 1.2 … 1.8 up |
| Office door (frosted glass, MR. PEMBERTON III · PRIVATE) and the safe | back wall x −2.85 (door x −3.35 … −2.35, 2.25 high, hinged SL, opens onstage); safe at z 5.97 |
| Elevator (brass doors, floor dial, red/green bulb) | back wall x 2.70 (opening 2.15 … 3.25, 2.20 high); dial centre 2.75 up, bulb 3.12 up |
| Call buttons, the time-lock plate, the key hook | back wall x 3.55, 1.05 … 1.75 up |
| Four arched windows (sky, city, snow behind) | back wall x −2.85, −0.95, 0.95, 2.85; sills 3.10 / 2.85 / 2.85 / 3.25; heads 4.61 |
| Santa's grotto platform (snow, 0.20 high) | x −2.25 … 2.10, z 2.95 (curved front) … 5.20 |
| Cottage front | x −1.45 … 1.05, z 4.75, walls 2.05 + gable to about 3.45 (over the platform) |
| Throne | home (−0.20, 3.98) facing the house; aside (0.82, 3.50) |
| Rug (white fleece, red border) and floor safe | rug x −0.90 … 0.50, z 3.25 … 4.45; the steel door 0.77 square at (−0.20, 3.85), hinged upstage |
| Tree (2.65 + star) | (1.10, 4.30), r 0.56 (moved 2026-12-21 from (1.62, 4.30), r 0.62: its boughs stood in the centre seats' lines to the elevator) |
| Mailbox for letters to Santa | (−1.82, 4.25) |
| Giant bear (sitting, scaled 0.78: 2.65 high) | centre (5.08, −1.12): the apron's down-right corner beyond the train's trestle, against the proscenium, turned 34° to the house's centre (moved 2026-12-21 from (2.40, 3.05), where it hid the elevator from the centre seats) |
| Rocking horse | (1.00, 1.80), turned −0.95 rad (more end-on to the house, out of the front row's line to the elevator; was (1.25, 2.05), −0.35); it rocks along its length on bow rockers |
| Wrap counter (1.60 × 0.62 × 0.95) | centre (3.08, −0.80) on the apron inside the train's loop, front turned 20° to centre (moved and shortened 2026-12-21 from (2.42, 0.85), 2.30 long: it hid the elevator doors' lower half from the centre seats); the paper rack at its stage-right end |
| Mannequin platform (oval 1.72 × 1.20, 0.24 high) | centre (−2.82, 0.95): kept out of the centre seats' sightline to the safe |
| Toy chest | (−1.45, 2.30) |
| Easel sign (LAST DAY …) | (3.20, 2.05), in front of shelf unit D's downstage end (moved 2026-12-21 from the apron for the counter) |
| Giant letter blocks | (−3.55, −0.75) on the apron |
| Train track (rail top 0.47) | visible: across the apron front z −2.30 on a slim brass trestle (posts every 0.9 m, a 12 cm bed: the front row sees the apron floor through it), and inside the bottom bays of units A and C (tunnel portals at their downstage ends, dark tunnels into the walls at their upstage ends); hidden: through the wings and behind the back wall (no rails there; nothing blocks the crossover or the stage doors). Loop length 36.4 m |

## API

| Member | What it does |
|---|---|
| `group` | The root, at world (20, 0.80, 2.30). |
| `look(name, k)` (also `setState`) | A lighting state, below. `k` 0..1 where the state takes one. Costs nothing: uniforms only. |
| `lookBlend(a, ka, b, kb, u)` | A cross-fade between two looks (call it every frame through a fade). |
| `state` | The current look's name. `lookNames`: every look. |
| `train(t)` | The train's place round the loop, t 0..1 (wraps). Cars out of sight (in a tunnel, the wings, behind the wall) are not drawn. `trainLength` = 36.4 m of loop. |
| `trainOn(bool)` | The headlamp (lens, glow, a short beam and a light of its own that moves with the train). |
| `bearHead(k)` | 0 sitting up … 1 tipped back 38° on a hinge at the back of the neck; the neck is open (Dez looks out). |
| `officeDoor(k)`, `safeDoor(k)` | 0 shut … 1 open (95°, onstage; the safe's door 112° to stage left). |
| `throne(k)` | 0 home on the rug … 1 slid aside (downstage right, turned). |
| `rug(k)` | 0 flat … 1 folded over to stage left (the cloth bends round a fold that travels; lifted mid-way). |
| `floorSafe(k)` | The steel door 0 … 105°; gold light comes up from 0.04 and is full by 0.45: the well glows, a gold column of light rises, a gold light lights what is above (faces, the throne, the cottage, the ceiling). |
| `elevator(k)` | Both brass leaves slide into the wall; the car's ceiling light comes up with them. |
| `floorDial(f)` | 4, 3, 2, 1 or 'L' (0); a fractional value swings the needle between floors. |
| `elevatorBulb('red' \| 'green' \| 'off')` | The bulb over the doors. |
| `toy(name, on)` | One toy's own light, on/off or 0..1. Names (`toyNames`): `dollshouse`, `train` (the coaches' windows and the headlamp), `star`, `robots` (their eyes), `carousel`, `tree`, `shelves` (the glow under every shelf lip), `chasers`. Also `safeLamp` (the banker's lamp by the safe). |
| `toysAll(k)` | Every toy light at once, and every toy's own colour lifted (the "every toy lights up at once" moment). |
| `toyMotion(name, k, amp)` | `soldiers` −1..1 (every soldier's head turns, ±70°; 0 faces front), `jack` 0..1 (lid flies open, the clown springs out with an overshoot), `horse` −1..1 (the rock, ±11°: drive it with a sine), `carousel` (turns: 1 = once round), `dance` (phase k, amplitude amp 0..1: the toys bob and sway, each on its own phase). |
| `toysBow(k)` | Every toy bows forward from its front edge (blocks and balls excepted), the big soldier, the jack's clown, the horse dips, the bear nods. |
| `parcels(k)` | The morning: 47 parcels in eight papers with ribbons and bows arrive one by one (each drops in and grows over 7% of k: counter first, then the floor by it, under the tree, by the elevator). |
| `gladysRibbon(k)` | A green ribbon and bow grows round Gladys (Fitch wraps her). |
| `snow(on)` / `snowNow(k)` / `snowScale(px)` | Snow past the windows fades in or out over about 2.5 s of `tick`; `snowNow` sets it at once; `snowScale` = viewport height / (2 tan(fov/2)) for the flake size. |
| `clock(hours)` | The time clock's hands (9 = nine o'clock). |
| `flashlight(from, to, on)` | Walter's torch: `from`/`to` in WORLD coordinates (arrays or Vector3), `on` true/false/0..1. A hard white spot of the field (25°, wide enough to hold four people at three metres) makes the pool on whatever it hits, a soft beam shows in the air, the lens glows. |
| `follow(i, to, level, colour)` | Follow spot `i` (0…4, `followCount`) from Theatre 2's booth (stage frame 0, 7.8, −13.5) onto the WORLD point `to` (a person's chest: the cone is sized there for a body and lands as a soft pool behind her on the floor), at `level` (0 off … ~2), in `colour`. Not part of any look: the game drives them (THEATRE 2'S COMPANY, `t2pFollow`). Writes only its own slot. |
| `mannequins` | `{ father, gladys, boy, girl }`: `{ group, home, h }`, for the game to carry Gladys off (it owns that motion). |
| `places`, `aisles`, `collision()` | Below. |
| `toWorld(x, y, z)` | Stage frame → world. |
| `lightUniforms`, `patchMaterial(m)` | The light field's shared uniforms; give any MeshStandardMaterial the field. |
| `tick(dt)` | Snow, chasers, twinkle, the eased snow fade. dt is clamped to 0.25 s. |
| `update()` | Re-applies the field (after moving `group`). |
| `stats()` | `{ triangles, draws, objects, textures, textureMB }` (what is drawn now). |
| `check()` | Below. |
| `ready` | A Promise: every image texture has landed. A missing file is a line in `warnings`, not an error. |
| `dispose()` | Removes the group, frees what the script made. |

## The looks

| Look | What the stage does |
|---|---|
| `open` | The store open: nine globe pendants in three banks, warm front light, the tree, the star, the grotto's windows, the shelves glowing softly and the chasers steady; night-blue sky through the windows with the city lit. |
| `closing` (k) | The banks go out front to back (bank 1 over 0 … 0.28, bank 2 0.34 … 0.62, bank 3 0.68 … 0.96); the front light falls to blue with bank 1; the shelf glow and the star go with the last bank; the night lights come up from 0.8. k 1 = `night`. |
| `night` | Blue night lights high on both side walls, moonlight and faint shafts through the windows, a low blue front wash, the tree warm, the grotto windows dim. |
| `lamp` | Dark round the office: the banker's lamp by the safe (a tight warm spot on the safe and whoever kneels there; the office walls catch it, the frosted glass glows), a cool blue edge from up left on the doorway, the night lights, the house's front light and the tree (brought up 2026-12-21, "the safe scene is too dim": the four at the doorway read from the back row). |
| `caught` | `lamp` with the safe lamp down and a little more blue: made for `flashlight(...)` (the look does not move the torch; call it). |
| `alive` | Inside Job: pink and blue front light, the toys glowing in their own colours, the shelves glowing pink (SL) and blue (SR), coloured light on both shelf walls, the grotto's chasers running and its light changing colour, the tree twinkling, a purple sky and shafts. |
| `dawn` (k) | The windows go night blue → rose (0.5) → gold (1) with the sun rising behind the city; shafts of light through the windows grow and turn gold; the front light warms and rises; the night lights fade out by 0.6. k 1 is the warmest, brightest picture of the show. |
| `bows` (k) | 0: full warm light, every lamp, the toys glowing, chasers steady. 1: everything down but a tight spot on the mannequin family (their own bow). |
| `blackout` | Only the EXIT sign. |
| `owed` (k) | *What We're Owed* (2026-12-21): the night with a street lamp's amber through the windows and on the window display (the mannequins' special), violet-blue front light, the tree and the grotto warm, the shelves a little lit, a dusky rose city; k 1 the window light gold (its reprise at dawn). |
| `mouse` | *Quiet as a Mouse*: cold steel-white moonlight hard through the windows, teal night lights, a cool white front wash (every face and foot readable), the shelves faintly blue, the toys awake. |
| `wrap` (k) | Five in the morning: a warm working lamp over the wrap counter (the stage-right wall slot, moved over the counter), the tree, a soft amber front light, the night lights low, the deep blue sky before dawn; k 1 the lamp at its warmest (*Paper and String*). |

## What is real light and what is faked

- **No three.js lights by default.** The set carries a **light field**: 24 virtual lamps as shared uniforms
  (`uSlPos`, `uSlCol`, `uSlDir`, `uSlAux`), a sky/ground hemisphere (`uSlSky`, `uSlGround`), `uSlEnv` (scales and tints the
  image-based and scene indirect light) and `uSlToy` (the toys' self-glow), added to every set material in
  `lights_fragment_end`. Spot cones, a soft distance falloff, wrap, a share of specular, a fur rim for the plush, and a
  "how much does it light the ceiling" factor (the pendants and night lights barely do). No shadows.
- Slots: 0–8 the pendants (three banks of three), 9–10 front light from the house, 11–12 the night lights, 13 the windows,
  14 the tree, 15 the banker's lamp, 16 the cool edge, 17 the flashlight, 18 the floor safe's gold, 19 the train's headlamp
  (it moves with the train), 20–21 the shelf walls in Inside Job, 22 the grotto (colour-cycling), 23 the mannequins' spot,
  24–28 the follow spots (`follow`). 29 slots in all (`NL`).
- **Lamps** are unlit lenses (MeshBasic) whose colour follows their level, with additive glow sprites or points: the
  pendant globes, the night lights, the EXIT sign, the elevator bulb and car light, the tree's 72 bulbs, the grotto's 51
  chaser bulbs, the star, the doll's house windows, the carousel's bulbs, the robots' eyes, the train's headlamp and coach
  windows, the shelf strips, the banker's lamp, the floor safe's well.
- **Beams** are soft additive cones (the flashlight, the floor safe's gold column, the train's headlamp) and the window
  shafts are one additive mesh the looks colour. `api.beams = false` hides them.
- **The sky** is one shader quad behind the windows (a gradient the looks drive, a sun glow, a skyline with lit windows
  and a church spire); the snow is one Points cloud in its own shader between the glass and the sky.
- `opts.realLights` is accepted for the wiring but nothing uses it yet (the TRAPS rule: adding a light to the scene
  recompiles every lit material). If the actors need the torch or the floor safe's gold, patch their materials instead.

## Places (world, `pem.places`; facing in degrees: 0 faces the house, +90 faces stage left, −90 stage right, 180 upstage)

| Place | World x, y, z | Facing | What |
|---|---|---|---|
| `bear-inside` | 25.12, 0.80, 1.25 | 34 | inside the giant bear (on the floor: the bear is at 0.78, its neck at 1.6); with bearHead(1) the head looks out of the neck |
| `bear-front` | 23.75, 0.80, 2.05 | -60 | by the bear, inside the train's loop (the bear sits beyond the trestle: climbed over, straight) |
| `toy-chest-inside` | 18.55, 0.86, 4.60 | -14 | crouched inside the toy chest (lid: toyChest(k)) |
| `toy-chest-front` | 18.74, 0.80, 3.87 | -14 | beside the chest, climbing out |
| `mannequin-fifth` | 17.75, 1.04, 3.52 | -15 | the fifth figure on the mannequin platform, among the family (0.24 up) |
| `gladys` | 17.24, 1.04, 3.50 | -6 | Gladys, the mother mannequin (stands here) |
| `mannequin-step-down` | 18.25, 0.80, 3.05 | -20 | the floor just off the platform |
| `wrap-counter-behind` | 23.29, 0.80, 2.08 | 20 | behind the wrap counter (Fitch's kingdom) |
| `wrap-counter-front` | 22.83, 0.80, 0.82 | -160 | the customer side of the counter, facing it |
| `crayon-plan-1` | 23.12, 0.80, 0.69 | -160 | gathered round the plan on the counter |
| `crayon-plan-2` | 22.36, 0.80, 0.91 | -160 | gathered round the plan |
| `crayon-plan-3` | 23.57, 0.80, 0.66 | 155 | at the counter end |
| `present-by-counter` | 21.95, 0.80, 2.05 | 20 | Fitch as a very large present, by the counter (its stage-left end) |
| `throne-seat` | 19.80, 1.00, 6.33 | 0 | seated on Santa's throne: feet on the platform (0.20 up), seat 0.68 over the deck Seat 1.48. |
| `throne-aside` | 20.27, 1.00, 5.65 | -60 | beside the throne, to push it aside |
| `rug-lift` | 18.85, 1.00, 6.15 | -90 | at the rug's stage-left edge, lifting it |
| `floor-safe-kneel` | 19.18, 1.00, 6.10 | -90 | kneeling at the floor safe (Opal, turning the dial in time to the band) Pose: kneel. |
| `floor-safe-around-1` | 20.52, 1.00, 5.90 | 125 | round the open floor safe, looking down into the gold |
| `floor-safe-around-2` | 20.20, 1.00, 5.43 | 155 | round the open floor safe, looking down into the gold |
| `floor-safe-around-3` | 19.45, 1.00, 5.40 | -165 | round the open floor safe, looking down into the gold |
| `floor-safe-around-4` | 19.05, 1.00, 5.70 | -125 | round the open floor safe, looking down into the gold |
| `floor-safe-around-5` | 19.80, 1.00, 5.20 | -180 | round the open floor safe, looking down into the gold |
| `office-doorway` | 17.15, 0.80, 7.38 | -180 | in the office doorway, facing the safe |
| `safe-kneel` | 17.15, 0.80, 7.62 | -180 | kneeling at the safe (Opal, the stethoscope on the steel) Pose: kneel. |
| `office-crowd-1` | 17.65, 0.80, 7.00 | 160 | crowding the doorway |
| `office-crowd-2` | 17.03, 0.80, 7.05 | -160 | crowding the doorway (moved out of shelf unit B's box) |
| `office-crowd-3` | 17.20, 0.80, 6.55 | -180 | crowding the doorway |
| `office-glass` | 17.35, 0.80, 7.10 | -180 | at the office door, a hand flat on the frosted glass (Walter) |
| `elevator-door` | 22.70, 0.80, 7.05 | -180 | at the elevator doors |
| `elevator-inside-1` | 22.30, 0.80, 8.00 | 0 | inside the car, facing out |
| `elevator-inside-2` | 22.70, 0.80, 8.00 | 0 | inside the car, facing out |
| `elevator-inside-3` | 23.10, 0.80, 8.00 | 0 | inside the car, facing out |
| `elevator-inside-4` | 22.30, 0.80, 8.40 | 0 | inside the car, facing out |
| `elevator-inside-5` | 22.70, 0.80, 8.40 | 0 | inside the car, facing out |
| `elevator-plate` | 23.55, 0.80, 7.05 | -180 | reading the brass time-lock plate (Marge) |
| `time-clock` | 23.26, 0.80, 7.22 | -90 | at the time clock, punching out (Walter) |
| `key-hook` | 23.55, 0.80, 7.10 | -180 | hanging the keys on the hook |
| `stairwell-door` | 16.59, 0.80, 5.88 | -90 | just inside the stairwell door (Walter enters here; the fire exit) |
| `window-measure` | 16.70, 0.80, 7.15 | -180 | at the up-left window, measuring it with a ribbon (the sill is 3.1 up) |
| `mailbox` | 18.40, 1.00, 6.05 | 160 | looking in Santa's mailbox (Fitch) |
| `tree-reading` | 21.05, 1.00, 5.65 | 20 | reading by the light of the tree (Opal) |
| `rocking-horse-push` | 20.67, 0.80, 4.58 | -54 | giving the rocking horse a push |
| `easel` | 22.91, 0.80, 3.66 | -157 | by the LAST DAY sign |
| `tiptoe-1` | 18.00, 0.80, 1.45 | -90 | the line across the stage for the tiptoe (facing stage right, in step) |
| `tiptoe-2` | 19.00, 0.80, 1.45 | -90 | the line across the stage for the tiptoe (facing stage right, in step) |
| `tiptoe-3` | 20.00, 0.80, 1.45 | -90 | the line across the stage for the tiptoe (facing stage right, in step) |
| `tiptoe-4` | 21.00, 0.80, 1.45 | -90 | the line across the stage for the tiptoe (facing stage right, in step) |
| `tiptoe-5` | 22.00, 0.80, 1.45 | -90 | the line across the stage for the tiptoe (facing stage right, in step) |
| `bows-1` | 18.00, 0.80, 0.85 | 0 | the bows line |
| `bows-2` | 19.00, 0.80, 0.85 | 0 | the bows line |
| `bows-3` | 20.00, 0.80, 0.85 | 0 | the bows line |
| `bows-4` | 21.00, 0.80, 0.85 | 0 | the bows line |
| `bows-5` | 22.00, 0.80, 0.85 | 0 | the bows line |
| `centre` | 20.00, 0.80, 3.80 | 0 | centre stage |
| `apron-centre` | 20.00, 0.80, 1.00 | 0 | the apron, centre |
| `prop-lunch-pail` | 22.41, 1.75, 1.69 | 20 | PROP: where Walter sets his lunch pail (on the counter) |
| `prop-fruitcake` | 17.07, 1.35, 8.27 | -180 | PROP: the fruitcake tin, in the safe |
| `prop-flashlight-counter` | 23.22, 1.75, 1.29 | 20 | PROP: where Walter sets the flashlight down |

## Aisles (`pem.aisles`, world rectangles the cast can walk)

| Aisle | World x | World z |
|---|---|---|
| downstage cross (apron, upstage of the train, between the blocks and the easel) | 16.95 .. 22.75 | 0.30 .. 2.00 |
| centre (clear to the grotto) | 19.40 .. 20.90 | 2.00 .. 5.15 |
| stage-left floor (downstage of the mannequins) | 16.90 .. 19.40 | 2.00 .. 2.60 |
| stage-left centre (between the mannequins and the chest) | 18.10 .. 19.40 | 2.60 .. 4.20 |
| stage-left lane to the stairwell door and the office | 16.35 .. 17.70 | 3.95 .. 7.35 |
| stage-right lane (counter to the bear) | 20.90 .. 22.00 | 3.60 .. 4.30 |
| up-right to the elevator and the time clock | 22.15 .. 23.75 | 6.45 .. 7.35 |
| the grotto platform (0.20 up: a step) | 17.80 .. 22.05 | 5.25 .. 6.90 |

## Collision (`pem.collision()`, oriented boxes in world: `{ name, center, size [w, h, d], rotY }`)

The shelf units, the bear, the mannequin platform (a step up), the counter, the chest, the rocking horse, the blocks, the
easel, the cottage front, the tree, the mailbox, the throne (where it is now), the train's trestle on the apron (knee
height: front and both sides), the back and side walls, the safe; and, while they are so, the open floor safe (a hole),
the shut office door and the shut elevator doors. The grotto platform is a 0.20 step, not an obstacle.

## `check()`

Returns `{ ok, errors, warnings, stats, budget, pops, jumps, places }`. It fails if:

- the budget is broken: **250,000 triangles, 60 MB of textures, 300 draws** (as drawn now);
- anything **pops**: every mover is swept in small steps (the train 400 steps round the loop, the others 60; parcels 200) and
  no mesh may change visibility or move more than 0.12 m in one step (0.25 for the parcels' drop) — except a train car
  passing out of sight, which must then be in a tunnel, a wing or behind the back wall;
- **any look changes geometry**: every look at k 0, 0.5 and 1 must leave every mesh's visibility as it was (looks are light
  only), and no light uniform may be NaN.

It puts every value back as it found it. Last run (2026-12-21, headless Chrome on the RTX 5060): **ok**, 0 pops, 0 jumps,
about **237,500 triangles** at rest and **240,800 with every parcel out**, **270 draws** (280 in the morning), **52 MB of
textures** (59 textures: the image sets at 512 px colour / 256 px detail, the parquet at 1024; canvases for the
wallpaper, the rug, the printed toys and signs; two 1024 decal atlas pages), about 0.17 s.

## How it keeps to the budget

- Every static piece is merged into one mesh per material (`bake`), the whole set once more at the end: about 70 merged
  meshes.
- Repeated toys are instanced (one draw per kind and material: soldiers, their heads, dolls, robots, boats, drums, tops,
  trucks, balls, letter blocks, small teddies, small horses; the parcels by paper), built at a few hundred triangles each.
- The soft things (the bear, the mannequins, the rocking horse, the small teddies) are smooth signed-distance shapes meshed
  by surface nets at a cell size chosen for the triangles, with their ambient occlusion baked into vertex colours.
- Printed faces share 1024 px atlas pages; image textures are cut to 512/256 px on load.
- Edge wear and tone variation are in the shaders (the Understudy's), not in textures.

## Preview

1. Serve the repository root (`python -m http.server 8080`).
2. Open `http://localhost:8080/pembertons-preview.html`. Buttons: every look (with a k slider), cameras (`seat` = Theatre 2's
   middle stalls, `frontRow`, `backRow`, `sideSeat`, close-ups of the bear, grotto, floor safe, safe, both shelf walls, the
   mannequins, the counter, the elevator, the train, an overview), a slider for every moving piece and toy motion, the
   train (run, headlamp), the flashlight, snow, the toy lights, `check()`.
3. `?w=1600&h=900&clean=1` for fixed-size pictures without the controls; `PREVIEW.shot(cam, { cam: {p, t, f}, setup: api => … })`
   returns a PNG data URL.

The theatre is the auditorium scan at x +20, unlit and dimmed (`hallDim`, default 0.22) as the game draws a house at show time.

## Assets

`assets/pembertons/CREDITS.md`: two Poly Haven CC0 sets downloaded for this show (curly teddy fleece, American walnut; 3.8 MB)
and nine CC0 sets already in `assets/understudy/textures/` (now shared: keep them). No models are loaded; everything else is
built by the script.

## Sight lines from the centre seats (checked 2026-12-21; the longer evening)

Until 2026-12-21 the bear (and behind it the wrap counter and the tree's boughs) hid the elevator's doors from the centre seats.
The bear went to the apron's down-right corner beyond the trestle, the counter onto the apron inside the loop (shorter, turned to
the centre), the tree and the horse a little stage left, the stage-right candy cane in to x 1.62. Rays from three centre seats to a
grid of 165 points on the elevator's doors (world x 22.2…23.2, y 0.85…2.95), the set as built: **front row (20.00, 1.12, −2.00)**
blocked only by the train's own trestle and train across the apron front (the band the front row always looks through: about 1 m
at the doors' foot) and 10 points of the tree's lowest boughs at the doors' bottom-left corner; **mid-house (20.60, 1.95, −6.40)**
4 of 165 (the tree's lowest boughs and the grotto platform's edge, at the doors' foot); **back row (20.00, 3.90, −14.00)** 9 of 165
(the same, and the counter's stage-left corner at the doors' bottom-right). The mannequins still hide the stairwell door from the
centre (unchanged).
