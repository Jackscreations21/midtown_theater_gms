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
is used if it is there. Whoever is on is a function of `(id, t)`; `update()`, each frame after it, places whoever is not (below). It fetches 17 MB, and only when built.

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
| `offstage.js` | where everybody is when they are not on, and its check |
| `assets/worst-kept-secret-offstage.json` | every way off and on. **Generated** in the page: `tools/worst-kept-secret-offstage.js` |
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

## Off the stage

The owner: "i also dont want all the people to apear on the stage . i want it to be like th eunderstudy where they walk up from there drssing romos then go onstage".

- **Before the show** everybody sits at their own mirror in the Van Wezel's dressing rooms (`ROOMS`: Mabel and Colin have the two star rooms; Edie is with Dot and Marjorie). Only
  Mabel is up already, in the wing, because the show finds her at her desk seven seconds after Play. Play is the call: the town leaves its rooms and walks to its places behind the screen.
- **A gap of three minutes and more** is spent in the dressing room: down the nearer flight of stairs, along the corridor, in at the door (it opens and shuts), and
  back up in time to stand in the right wing for 20 to 45 s first (up to 85 s where the wagons rolling past leave no other moment). **A shorter one** is spent in a wing they next come on by. Nobody has under 80 s to get from one wing to the other
  (`changeOf` in company.js picks the wing); the way round is behind the upstage black.
- **The ends of the acts**: `cues.off` of `wks-bows` (57 s) starts the walk off, waving, still in their disguises, and on down to the rooms; at the end of Act One it is half a
  second after the scene. Those with furthest to go leave first. After the last second of the show they walk on by the frames' own time.
- **Any second is a pure function of the show's clock**, so a seek puts everybody where they would be on their way. Clothes change half way through the wait.
- **They are drawn only for a camera that could see them**: from the house, through the proscenium; the dressing rooms and stairs from backstage.
- **After the blocking, the times, the sets' moves or the crew's plan change:** with the show on, `(await import('./tools/worst-kept-secret-offstage.js')).plan(MIDTOWN)`
  and save what it returns as `assets/worst-kept-secret-offstage.json` (two to three minutes; serve the page without a browser cache, or it plans for yesterday's blocking). Its `warnings` name anybody with a long gap it could not get down to a room: at present Len after Act Two, scene 1.
  Two crossings in the file were set by hand after the last run (Iris in the corridor at the interval, Priya in the wing before scene 6). It searches in space and time round the walls, the scenery as it moves, the crew and
  each other. A way is timed from its own end of the gap, so a scene that only gets longer needs nothing; `offstage: in step` in the check names any that no longer fit, and those people are not drawn until it is run.
- **The show's screen is what hides the stage**, 0.6 m upstage: nobody is nearer the house than 1.0 m while it moves or is in (`clearOf`, and the check's `screen` row). In a change everybody goes at once, those furthest from a wing first.
- **Len** (and Crisp behind him, in Act One) gets into the bus where it waits in the wing three seconds before it moves.
- **Rough:** what is in somebody's hand is not handed over or put down off stage; it goes with them out of sight and is gone. Down stairs and up them the walk is the level one.

## Dancing at the right speed

Jack: "they shake back and forthe really fast". A line of blocking made by a walk (`go`, `form`) had no speed of its own, and stage.mjs read the line's **number in the list** as
its speed: the 24th thing somebody did was danced 24 times too fast. 177 dances were over 4.5 turns a second (up to 27). Fixed in stage.mjs; the `dances` row of the check fails if
anybody's hips, back or head turn round more than 4.5 times a second for longer than a second. Where the bars of song 1 jump, the feet no longer do.

**No snaps, and to the house** (2026-12-31): `embody` mixes every clip and pose still on its way out (up to five), sitting with standing, one gait with another; a walk that doubles back turns over a step and a half.
`toHouse` opens whoever sings or speaks out to a profile when the blocking has them facing upstage; `HANDS` (moves with their hands on the set) and `MEANT` (where it is the joke) are let be.

## Things to know

- **The opening:** Mabel is at her desk (`wks-code`); the screen goes up on the whole town looking at her; she waves, bolts for the hedge, and the hedge has shoes. The desk goes down without her.
- **In sight:** Crisp's jacket and hair (Song 11, moment `loose`) and Mabel's apron (Song 7, moment `apron`) come off on stage. Everything else is changed off.
- **Quick changes:** into the epilogue 7 s (a coat off), into the bows 3 s and up: the coats go over what is under them. The check lists them.
- **The bows** (his: "make it so for the curtain call everyone is whereing ewhat looks like a desguise"): all in bad disguises, one thing whipped off as each bows and the
  rest kept on. Edie is the postbox. The last bow is the hedge's, on the last beat. Moments: `A` 3.8, `B` 8.2, `four` 12.6, `marjorie` 16.6, `postbox` 20.2, `crisp` 24.4,
  `dot` 28.2, `colin` 32, `mabel` 35.8, `together` 40.4, `hedge` 48.8.
- **Weight:** at most 198,000 triangles and 178 draws (the bows); most scenes 130,000 to 150,000. Posing all 22: 2 to 3 ms.
- **Not in it:** the bicycles of Song 1's finish.
- **The epilogue:** the town strolls off whistling round the ends of the screen after the last question, so Mabel is alone with it (and they have the time to change for the bows).
- **Only ever seen as stills.** Nobody has watched it move.
