# Wrong Way: the Act Two stage (`assets/wrong-way/scenery-act2.js`)

Three places at once (docs/shows/wrong-way-script.md, THE STAGE): Annie's room, the memory box behind its sliding wall, the band's
loft across the top behind its own curtain; and the changeover that builds them. Preview and check: `wrong-way-act2.html`.

## Wiring

```js
const { build } = await import('./assets/wrong-way/scenery-act2.js');
const act2 = await build({ THREE, renderer, assetBase: 'assets/', show /* wrong-way-show.json, for its seconds */, envMap /* optional */, quality: { shadows: false } });
vanWezelStage.add(act2.group);            // where the Understudy's api.group goes: world (77.0, 2.557, 0), no turn, no scale
act2.setScene(id, t);                     // every frame and on a seek; id null or anything not in act2.scenes hides it all
```

- **Frame:** the Understudy scenery's api-local: origin the middle of the proscenium line on the deck, metres, +x stage right = the
  audience's LEFT, +z upstage. The room is x 0…7.9, the box x −7.9…0.
- **`scenes`:** `intermission` (t 0…900), Act Two's 17 items, `curtain-call`.
- **`practicals[name].setLevel(v)`:** `room-lamp`, `tv-glow`, `tv-volume`, `answering-light`, `room-window`, `amp-light-guitar`,
  `amp-light-bass`, `amp-light-spare`, `box-overhead`, `box-warm`, `box-porch-light`, `box-door-glow`, `box-house-tv`,
  `box-christmas-lights`, `box-candle`, `box-bar-sign`, `box-backbar`, `box-bar-window`, `box-tv-1`…`4`, `box-lamppost`, `box-sky`,
  `box-bulb`, `box-pier-lamp`. Until the engine takes them, `setScene` sets levels from the script's beats (`levels(id, t)` returns
  them); set `act2.autoPracticals = false` to own them. They are emissive meshes: no real light is made here.
- **`state()`:** `{ slider, tabs, curtain, secret }`, 0…1 now. **`changeover`:** the crew's jobs with seconds, pieces and crew marks.
- **`flown`:** the loft curtain and the loft, with line sets, trims, `get()` and `put(y)`.
- **`marks`** are `marks-act2.js`; `node tools/wrong-way-marks.mjs` writes `marks-act2.json` from it.
- `warm(renderer, camera)` once before it is shown (compiles and uploads with everything on, then puts it back).

## Heights (metres over the deck)

Loft deck 2.80, its underside 2.50, the room's ceiling 2.455, the dividing wall 2.50 (the script's 3 m will not go under a 2.8 m
loft), loft rail 3.90, loft back wall 6.95, the opening's top 7.74, the house border 9.69. The loft curtain's hem: in 2.60, out 9.05.

## How it is drawn

One mesh a material for the whole stage; each piece owns a run of vertices in each and is moved by writing that run, on the frames
it moves (`flush`). So nothing pops: a box piece in its store upstage is still there, in the dark. Each mesh's bounding sphere is
fixed. A thing that wants a piece's box reads the piece's group, not a mesh of its own.

## The box

Its back is a pair of black tabs, its sides have gaps upstage of two black legs. Pieces wait in a store (z 7 to 13.5), are wheeled to
z 8.9 while the last scene plays, go in through the parted tabs behind the shut slider, and are put away during the next scene.
Two resets are in sight because the script wants them: Wrong Way 70 to 90 s and Pool Shark.
Everything runs on one clock T (0 = the start of Act Two); the times are in the tables `K` and the `use(...)` lines.

## The concert (`assets/wrong-way/concert.js`)

The loft while the band plays: the owner, "make the bad stage look like a concert" (2026-12-23). `setScene(id, t)` drives it; nothing else
has to. It is a pure function of the item and the second (no clock, no random numbers), so a seek gives the picture playing gives.

| File | What |
|---|---|
| `concert-songs.js` | **the looks and the cues of every song**: colours, movement, levels, seconds. Change a look here |
| `concert.js` | the rig playing: 22 moving lights (8 behind the band, 6 over them, 8 on the deck), 5 blinders of four, ten uplights and the sun's halo on the wall, 6 LED banners, 8 light tubes, the riser's edge, the smoke |
| `concert-gear.js` | the truss on two towers, clamps, blinders' frames, two guitar stacks, two bass cabinets of eight, side fills, pedalboards, cables: filed into the loft's own meshes, so they fly in with it |
| `concert-beats.js` | written by `tools/wrong-way/concert-levels.py`: the time of every eighth beat and a digit of loudness a beat, measured from the recordings |

- **No real light.** Beams are one cone, instanced, aimed in the vertex shader; glare, pools on the deck and wall, smoke: additive. The wall's
  uplights are drawn on the wall itself. The band's own bodies are lit by the page (show.js `LOOKS`), whose song colours the rig keeps to.
- **Materials say `opacity = 0`** though they are bright: the page's light pass leaves out see-through things by that number (at 1
  it would draw every beam as a solid cone and light it).
- **Between songs** (and in Pool Shark, nearly): the rig is asleep, a breath of blue on the wall. Dark until the loft curtain lifts in Wrong
  Way; the beams stop at the curtain's hem on its way up. The finale goes out with Annie's light.
- **Blinders and strobes** are warm and rare. `check()` counts flashes of the whole loft at 60 frames a second: three in any second is the limit.
- **The cues' seconds** are where the recordings step up or drop in loudness, moved to the nearest beat. Measured, not heard.
- `act2.concert.look()`: `{ level, rig, wall, sun, hit, bloom, beat }` (colours linear) if the page should light the band from the rig.
- The painted block is near black now so that it takes light; the sun has a glow of its own in each song's colour, and is on the kick drum.
