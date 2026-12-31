# What the wiring needs

## For the engine

- `const sets = await (await import('./assets/double-double/scenery.js')).build({ THREE, textureLoader, renderer })`; `sets.group` at (77, 2.557, 0); every frame `setScene(id, t)`, then `update(dt)`
  (the mirror ball, the light-up floor, the televisions, rocking chairs, revolving doors). Write `SCENES[i].seconds` and `.cues` before `build()`; `work` stays plan.js's. In the intermission `t` is its own seconds:
  the lobby stands complete at about 12 minutes 10.
- **The screens** are yours: z 0.60, and line 10 (z 3.22). Nothing of the sets is nearer the house than z 0.86, nor stands within z 3.19 to 3.25 before 3.5 s of `dd-a1-s1`. The mirror ball (line 6) and the
  chandeliers (line 8) hang just in front of line 10: a border or a roller there may be 8 cm deep at most.
- **Each change:** the front screen in and the actors off by 4 s, the moves for 17 s, 4 s for the crew. The floor cloth changes 8 s into the moves, all at once: it must not be seen. The next place's practicals come
  on with its scene, not before, so take the light off in the change.
- **Cues used** (what is guessed when one is missing is in scenery.js, TK): a1-s1 `l1`, `s02end`; a1-s2 `s03`, `s03:verse 2`, `s03:verse 3`; a1-s3 `l4`; a1-s4 `s05`; a1-s5 `s06:strings` (or `s06:string break`); a1-s6 `l7`;
  a1-s7 `s08`; a1-s8 `s09`, `s09:chorus 3`; a2-s1 `s11`, `s11:break`; a2-s2 `s12`; a2-s3 `strike8`; a2-s4 `hook`, `walls`, `wallsOut`.
- **The walls** take from `walls` to `wallsOut`, 14 s at best and 9 at least; the two that slide to the sides may take a few seconds more if there is less than 13.
- **By hand:** `sets.hand(name, value | null)`, names in `sets.tricks`: chiefDoor, locker, stairLights, scroll, swivel, tvOn, ladder (-1..1), bookSteps, tableSpin, fridge, porchDoor, receipts, lift, liftArrow, postDoors (1..4: which
  door is open), hook (0.5 bent, 1 off), roofDoor, letters (0..1: eight, one after another), casements, picture.
- **Practicals:** `sets.practicals[name].setLevel(0..1)`; `sets.levels()` says what each scene starts from; `sets.auto = false` hands them over. By place:
  the frame `frame bureau`, `frame directorate`, `frame network`, `frame outfit` · Bureau `bureau windows`, `desk lamp`, `desk screen` · Directorate `stair lights`, `mirror ball`, `mirror ball eye`, `dance floor`, `gold bulbs L`, `gold bulbs R` ·
  Street `window bureau`, `window network`, `window outfit`, `window directorate`, `street lamps`, `canopy bulbs` · Network `network lines` (takes `network haze` with it), `televisions` · Reading Room `table lamps`, `shelf lamps L`, `shelf lamps R` ·
  flat `flat window`, `flat lamp`, `flat screen`, `pink phone lamp`, `fridge light` · Outfit `outfit lanterns`, `outfit windows`, `boot sign`, `boot sign star`, `outfit sky` · hotel `hotel windows`, `hotel sconces`, `front desk lamp`, `lift light`,
  `chandeliers`, `paper clip slide`, `small dance floor 1` to `3`, `room C lines`, `room D lantern` · roof `the city`, `hotel letters`, `skylight`, `stair lamp`, `roof bulbs` · office `office sign`, `office lamp`, `office screen`.
- **Real light under them:** none is made here. Worth a source each: the two street lamps (x ±5.55, y 3.1, z 5.2), the reading table (0, 1.2, 3.4), the lanterns on the porch (0, 2.4, 4.2), the chandeliers (y 5.4, z 2.8), a mirror ball at (0, 5.4, 2.3).
- **Self lit** (`userData.lxSelf`, not tone mapped): the hills, the city, the televisions, the hotel letters, the light-up floor. Keep other light off them.
- **Fly rail:** `sets.flown`. Two pieces share a line on 15, 31, 34 and 36: `act` says which is hung on it; the swap is made in the intermission.
- **Walking into it:** `sets.solids()`; mark the group `noCollide`. `sets.backstage = true` shows what is stored in the wings: set it when the camera is on the stage or behind it.

## For the crew

- `sets.handling[id]`: `{ w, d, h, hands, by }`. `hands: 0` are driven by winches in the deck (the walls, stair, towers, shelves, flat, porch). The twelve desks are the Bureau staff's own. `sets.moves` is every move with its scene, seconds and way.
- In the intermission Act One's pieces go out through the dock door in the back wall and Act Two's come in, one after another.

## For the company

- Marks: `MARKS` in plan.js. `held: true` was not measured (inside something, or on something that moves).
- The chairs of the Bureau are pieces of their own (`sets.props`, `chair of desk 1` to `12`): take one in hand with `sets.setHand`.
- **Not built here:** SYBIL's chair and pedal, ROBIN's fern, the newspaper, folders, trophies and cakes in anybody's hands, the mule, the pigeons, the cat, the stapler, the badges, the mug that says ROBIN, the rope ROBIN comes down on.
