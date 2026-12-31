# What the wiring needs

## Outdoors (`outdoors-scenery.js`)

- `build({ THREE, textureLoader, renderer })`; `api.group` at (77, 2.557, 0); every frame `setScene(id, t)` then `update(dt)` (the clouds, water, duck and cock only).
  In the intermission `t` is the seconds of the intermission. `SCENES[i].seconds`, `.song` and `.cues` are read when used, so set them before `build()`.
  `work` stays plan.js's.
- **Crew.** `pieces[id].w`, `.d`, `.hands` (footprint in metres at angle 0; 0 hands: the bus). `api.moves`: every move with its scene, seconds and way.
  The castle rolled up is 2.6 x 1.36. The hedge with shoes is worked by whoever is in it during the scene.
- **Cues it takes** (scene: name; found from the song when the show file has none): a1-s1 `hedge`, `sneeze`; a1-s2 `shutters`; a1-s3 `roof`; a1-s4 `bus`, `busGone`;
  a2-s1 `tombola` (the drum stops 14 s after it); a2-s4 `tombola`, `coconut`, `bulbs` (the lamps to full); a2-s5 `bus`, `duck` (it turns round in its glasses; the
  phone box door opens 3 s before), `unplug`. `api.cue(scene, name)` answers with the second in use.
- **By hand:** `api.hand('shutters' | 'busDoor' | 'phoneDoor', 0..1 | null)`.
- **Practicals:** `village windows`, `church glass`, `church clock` (the town hall's), `street lamps`, `moon`, `phone box`, `shelter lamp`, `fete lamps`, `trestle lantern`, `roof lamp`,
  `bus headlights`, `bus inside`, `bus blind`, `control eye`. `setScene` works them; `api.auto = false` hands them over. No real lights here:
  put a warm source under the bunting for `fete lamps`. `api.sky()` gives the sky's colours and brightness to light by.
- **Light.** The sky, the sky border, the roofs' cloth, windows and bulbs are unlit; the page's light pass still adds to the sky, so keep front light off it at night. The boughs
  and chimneys go black unless something reaches them. See-through things that glow say `opacity 0` on purpose: do not give those `lxDecal`.
- **The hall's own things** in the wings must go (`wwClear`), and the pit wants its black.
- **Walking into it:** `api.solids()` is walk-grid.js's `meshes`; mark the group `noCollide`.
- **Fly rail:** `api.flown`. The moon's `out` is below its `in` (it hides behind the hills). The marquee is on two lines, 18 and 22, but is listed once, on 18.
- **For the company, not built here:** the moustache, tree and chimney disguises, bicycles, umbrellas, ladder, the marching cow, the trench coats.

## The company (`company.js`)

- `build({ THREE, sets: { outdoors, indoors } })`, `await co.ready`, then every frame `co.setScene(id, t)` **after** the sets' (Len drives the bus from the bus's own place). No `people`: it has its own.
- `co.where(name)` for the followspots. `co.holds`: the player must not take these.
- **Sounds that belong to people**, if wanted: the sneeze (Song 1, Barry's third line), the stamps and claps of Song 12 are in the recording, Crisp's hip (Song 4, `last hit`), the
  clipboard snapping (`wks-a2-s5`, 2.4 s before Crisp's last line but one), glass breaking (`wks-a2-s4`, 7 s before Crisp is on her back).
- **For the indoors:** the hall door in `wks-a1-s7` should open at song +351 and shut at +359: she leaves after Colin's line.
- **Marks:** if any move, run `node tools/worst-kept-secret-choreo.mjs`.
