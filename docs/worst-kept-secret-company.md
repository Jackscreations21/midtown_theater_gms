# The Worst-Kept Secret: the company

Twenty-two people, everything they wear, carry and do, for every second of the evening. The entry is `assets/worst-kept-secret/company.js`;
the engine (`docs/worst-kept-secret-production.md`) calls it as Wrong Way's engine calls its company. Watch it without the game:
`tools/worst-kept-secret-company.html` from a local server (`?scene=wks-a1-s4&t=160&cam=stalls`, `?play=1` for the transport).

## Calling it

```js
const co = await (await import('./assets/worst-kept-secret/company.js')).build({ THREE, sets: { outdoors, indoors } });
await co.ready;                    // every costume and prop made, a few ms a frame
stageGroup.add(co.group);          // the sets' own frame: no turn, no scale
co.setScene(id, t);                // AFTER the sets' setScene (the bus carries its driver); t runs on past the scene's end through its change
co.where('Mabel')                  // [x, y, z] or null: any script name, or an id. For the followspots
co.holds, co.rests, co.now, co.stats(), co.check({ show }), co.dispose()
```

**Different from Wrong Way's:** it brings its own bodies, so `ctx.people` is ignored and `costumesJSON()` gives empty tables; `ctx.sets.outdoors.pieces.bus`
is used if it is there. Everything is a function of `(id, t)`: `update()` does nothing. It fetches 17 MB, and only when built.

## The people

`cast.js`: who, how tall, how they walk, every look, and the costume plot. The bodies are **Microsoft Rocketbox avatars** (MIT), the owner's choice
("use them"), recoloured for the show:

| | Figure | | Figure |
|---|---|---|---|
| Mabel | Female_Adult_09 | Hattie, florist | Female_Adult_01 |
| Colin | Delivery_Male_01 | Joan, of the jam | Business_Female_02 |
| Dot | Female_Adult_02, greyed | Priya, schoolteacher | Female_Adult_11 |
| Crisp | Business_Female_04 | Nora, farmer | Female_Adult_07 |
| Marjorie | Female_Adult_14 | Flo, of the pub | Business_Female_01 |
| Reverend Pym | Male_Adult_14 | Iris, librarian | Female_Adult_05 |
| Barry | Gardener_Male_01 | Ted, farmer | Wood_Male_01 |
| PC Plum | Security_Female_01 | Sid, of the pub | Business_Male_04 |
| Gerald | Male_Adult_03 | Winston, baker | Male_Adult_12 |
| Edie, eleven | Female_Child_01 | Tom, farmhand | Male_Adult_02 |
| Len, the driver | Security_Male_01 | Arthur, retired | Male_Adult_13 |

- With the real one and the duck they are the script's twenty-two Mabel Finches. **There are no Ministry agents**: the script has none (Control is a voice).
- PC Plum: Police_Female_01 is riot armour. The words and badges on the two guard figures are painted out; Plum's pistol is left out.
- **Edie is a child in every respect**: a child's figure, a child's clothes. The dance clips are never used on her.

## The files

| | |
|---|---|
| `company.js` | the player and the check: ways, tracks, looks, faces, what is held |
| `figures.js` | the bodies: the clips, hands reached to places (two-bone IK), feet, fingers, faces (jaw, lids, brows, eyes, the corners of the mouth) |
| `moves.js` | what anybody can be asked to do, in a 1.65 m body's metres: no figure's bones or proportions are in it |
| `wardrobe.js` | trench coats, aprons, the cassock, gowns, hats, wigs, false noses, the bush, the postbox, the cow, and every hand prop: cut to each figure, made in code |
| `people/` | the figures (0.5 to 0.9 MB each), their second recolourings, `clips.json` and `clips.bin` (54 motion-captured clips, 2.5 MB) |
| `assets/worst-kept-secret-choreo.json` | the evening. **Generated**: edit `tools/worst-kept-secret/act1.mjs`, `act2.mjs` |

**After the timing file, a mark or a line of the blocking changes:** `node tools/worst-kept-secret-choreo.mjs` (`--check` only reads it back). The blocking is
written against section names, sung lines, spoken lines and cues, so new timings move it. The tool finds a way round the furniture for everybody and
moves them apart from each other; places are the sets' marks, or metres.

A scene in the file: `cast[who] = { way, track }` (a way's row: leaves `a`, arrives `b`, points `p`, facing `f`; a track's row: second, move, look, rate), `holds`, `rests`,
`wears`, `moods`, `beats` (the song's beat at a second), `lines` (who opens their mouth, when: **no lyric is anywhere**), `moments`.

**A figure again:** `tools/worst-kept-secret/figure-convert.html` (its `CONVERT(name)` and `CLIP(name)`), then `figure-pack.py` with `GLTFPACK` set (without it nothing is
thinned and the cast is a third heavier), and `clips-pack.py`. Colours are in `figures.json`. The raw files are in the owner's Downloads, not here.

## Things to know

- **The code** (`wks-code`): alone in front of the falling code she creeps, does finger-guns, thinks better of a forward roll, talks to her watch, hides
  behind a teapot. The code goes up on the whole town looking at her; she runs into the hedge, and the hedge has shoes.
- **In sight:** Crisp's jacket and hair (Song 11, moment `loose`) and Mabel's apron (Song 7, moment `apron`) come off on stage. Everything else is changed off.
- **Quick changes:** into the epilogue 7 s (a coat off), into the bows 3 s and up: the coats go over what is under them. The check lists them.
- **The bows** (his: "make it so for the curtain call everyone is whereing ewhat looks like a desguise"): all in bad disguises, one thing whipped off as each bows and the
  rest kept on. Edie is the postbox. The last bow is the hedge's, on the last beat. Moments: `A` 3.8, `B` 8.2, `four` 12.6, `marjorie` 16.6, `postbox` 20.2, `crisp` 24.4,
  `dot` 28.2, `colin` 32, `mabel` 35.8, `together` 40.4, `hedge` 48.8.
- **Weight:** at most 198,000 triangles and 178 draws (the bows); most scenes 130,000 to 150,000. Posing all 22: 2 to 3 ms.
- **Not in it:** the bicycles of Song 1's finish.
- **Only ever seen as stills.** Nobody has watched it move.
