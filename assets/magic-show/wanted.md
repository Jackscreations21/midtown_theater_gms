# What the wiring needs (BUILDERS ONLY: Jack, please don't read on)

World = (77 + x, 2.557 + y, z). Positions here are the contract frame of plan.js unless they say world.

## The hall: what has to open, and only while this show is in

| Mesh of `van-wezel-hall.glb` | What it is | Cut these boxes (world x; z) |
|---|---|---|
| `stage: tex 45` | the deck's slab, y -0.30 to 0 | one: 75.70 to 78.30; 5.70 to 7.10. Two: 72.05 to 72.95; 5.95 to 6.85. Three: 81.00 to 82.50; 8.10 to 9.60 |
| the page's own black dance floor (`VWS.dance`) and anything else lying on the deck | | the same three |
| `exterior: tex 25` and `exterior: tex 28` | the trap room's ceiling: single big faces at y -1.86 (and -1.68), x 59.3 to 94.7 | over the lower deck and its stair: 71.40 to 88.50; 5.20 to 10.20 |

- Our deck covers the holes flush (1 cm over the slab) from (67.7, 0) to (86.3, 11.75), with the same three holes and their lids in it. In a scene in which no lid stirs, one sheet stands for all of them (`lid sheet`).
- The lower deck stands on the trap room's floor (y -5.34), top y -2.20, x -5.6 to 6.6, z 5.2 to 10.2; its stair goes down from x 6.6 to 11.46 between z 6.9 and 7.9. It takes the understage prop store's floor areas
  there: hide what stands inside x 71.4 to 88.6 (world), z 5.1 to 10.3, below y 0.7 (world), while the show is in. The walk needs the platform, both flights and the ladder at (-4.5, z 6.02).
- **The house's four pairs of legs fly out** (sets 1, 13, 25, 37): ours stand at z 1.25, 4.22, 7.62 and 9.62. Its borders and electrics stay.
- The shells stay up. **No cyc:** the pale one the load-out leaves on set 29 hangs exactly where our Black does.
- **The orchestra lift** stands at SEATING from the doors to the last light out, the wagon of chairs on it ("The seats over the pit", below), **and the hall's own stair rolled out** at house right: everybody who comes up from the house walks along their row, down the house-right aisle, over the lift and up that stair (x -7.75, foot z -1.95, top at the lip). The company's own treads are gone.
- **Seats to keep free** (the company's own people sit there): `keptOf()` has them, from `co.evening.seats`. Four are on the wagon, each the chair on the aisle of its row: v12 row 1 (j -9), v8 row 2 (j -9.5), v7 row 3 (j -9), v13 row 4 (j -7.5). The rest are `night.js`'s, in the stalls. So of the 85 chairs on the lift, 81 are for the audience.

### Checked against the model and the page's code
- The understage columns (`stage: tex 46`, 0.31 square) stand at x 0, 3.66, 7.31, 10.97 either side and z 2.13, 5.49, 8.84, 12.19. No hole, lift, ladder or stair meets one; the nearest is 6 cm downstage of the first hole. They
  do come up through the lower deck.
- The wing stair holes (x 13.7 to 15.5) are clear of everything: nothing of ours goes past x 13.65.
- Line sets, counted from 0: 11, 14, 17, 19, 23, 29 and 3, 9, 32, 35, 38, 46 are free in `VWS_HANG`. The electric on 15 reaches from z 4.39 to 4.80 at its lamps; the front cloth (4.30 to 4.39) passes it with
  about a centimetre. The screen (3.68 to 3.84, on 11) passes the pars on 10 with 9 cm and the border on 12 with 3. Out trims are kept under the shells on 18 and 31.
- **Not checked in the running page:** the prop store's furniture as it stands, and the walk.

## For the engine

- Write `SCENES[i].seconds` and `.cues`, then `build()` (it calls `retime()`). `sets.auto = false` hands over every lamp. Each frame: `setScene(id, t, S)`, `update(dt)`, then `sets.reflect(renderer, scene, camera)` before the main picture.
- `sets.backstage = true` when the camera is on or behind the stage; `sets.below = true` when it is under it. A piece's `visible` changes only from scene to scene.
- **Screen:** `sets.screen.source(texture | null)`, `.show({ level, title, line, smoke, art })`, `.text(title, line)`, `.y`. The face is 7.0 × 4.1 (1.71 to 1). `sets.hand('screen', 'deck' | 'mid' | 'high' | 'out' | metres | null)`. **Ribbon:** `sets.caption(texture | null)`, 8.0 × 0.46 m, see-through where it is black.
- **Lamps:** `sets.practicals[name]` has `setLevel`, `colour([r, g, b], [halo])` (linear), `beam(level, length, spread)`, `fixtures`. Names: `portal lamps` (all three main trusses; and ` L`, ` R`, ` H`), `main truss 1` to `3`, `eye cloth`, `blinders` (` outer`, ` inner`, ` centre`, ` overhead`, ` floor`),
  `ring 0` the spade, `ring 1` ten round lamps, `ring 2` the line of pixels, `ring 3` the sixteen along the eye, `floor movers`, `low movers` (the two on the deck, then the six under the trusses' feet), `side lamps`, `truss movers` and `truss washes` (each ` overhead`, ` inner`, ` upstage`), `battens`, `floor battens`, `front cloth`, `frame edge`, `frame back lamps`, `hoop lamps`, `work lights`, `tail lights`, `car lamps`, `chest lamp`, `cage lamp`, `truss <name>` (the steel's own colour), `air near | middle | far`, `gauze` (`setDrop`), `screen`, `ribbon`, `silk front | back | lamps`, `curtain front | back`, `table line`, `cabinet columns`, `cabinet smoke light`.
- **One lamp:** `f.at`, `f.pan`, `f.tilt`, `f.point(pan, tilt)`, `f.aimAt(x, y, z)`, `f.set({ level, color, halo, haloLevel, beam, len, spread, star, tint })`. `color` is the lamp's, warm or cold; `halo` the LED behind it; `tint` 0..1 how far its beam takes the halo's colour. `star` turns a backlight into a wheel of rays.
- `sets.sparks(which, t, strength, dur)`: `L1`..`L6`, `R1`..`R6`, `H1`..`H9`, `F1`..`F6`, `T1`..`T4`, or `towers`, `header`, `proscenium`, `floor`, `falls`, `all`. t = seconds since it was lit, null = out.
- `sets.look(name, t)`: whole pictures to start from (`sets.looks`). `blackout` leaves nothing glowing at all. `sets.pool(i, X, Z, r, colour, level)` lays light on the deck (design frame: X = -x, Z = -z); `sets.sheen(0..1)` is the deck's shine; `sets.haze(v)`.
- **Light rules that the numbers depend on.** With the Black in, no haze low behind the pieces (`air` does it by itself; the air pass must do the same). In fa-10: `sheen(0)`, the deck lit no further than a metre from the cabinet, the wings dark, nobody beside it; look `glass` is that. In fa-04 and fa-07: nothing from upstage of z 7.2, `sheen` low.
- `sets.honest()`: every moving thing with its top speed; `sets.secrets()`: what must not be told from its background from `SEATS`, for the id pictures. `PREVIEW.tell(objects, seats, point, fov)` in the preview page measures it.
- **The house:** `house-dressing.js`, as the earlier shows' (`update(t, state, sceneId)`), plus `D.cue(sceneId, t)` each frame while the show plays, `D.set({ … })` by hand, `D.uv` and `D.uvLamps` (world) for the cards' other lamp. `await D.ready` before the first picture. The door cards: `sets.propSet.doorCards()` → eight fronts, the plain side's material and `uv.value`.

- **Work mode:** `sets.setWork(true | false)`. Everything of the show's light out, flat white on whatever is solid; off, and it is as it was. `sets.work` says which. It lights only the set: the people and the hall need the page's own `work`. It holds whatever the plot writes meanwhile.
- **The slow chase** is the set's own, in fa-preshow, fa-intermission and fa-after, on top of the level the plot gives `portal lamps`. It runs off `sets.update(dt)`; where the page only calls `update(0)`, as it does while the show is held, off the time between those calls. Nothing to add in the page.
- `inner lamps` and `column lamps` are gone: all three trusses are `portal lamps`.

- **The foyer's own frames and merchandise** (`foyer-show.js`): nothing to call. The house dressing paints this show's posters, shirts, signs, programmes and prices over the pictures the page made for The Understudy, while the show is on, and puts them back when it goes (`WW.house.named.found` says which it has). If `usdPosters` or `usdLobbyAtlas` in `midtown.html` move a picture's place, move it in `DRESS` there too.
- **The name** the audience reads is `TITLE.title` in `plan.js`: every letter of ours comes from it, but the runner on the tables, which is set by hand in `foyer.js`.
- **The card tables in the foyer** (`foyer.js`): six, and nothing to call for them to be there: `house-dressing.js` builds them, puts them in `MIDTOWN.scene` and takes them out with itself. All stand on y 0.875; world [x, z] below; the footprint is width × depth, turned by `yaw` (`rotation.y`). A card is taken from `guest`, facing the table (`guest.dir`), within `take` (2.0 m).

  | id | where | middle | footprint | yaw | guest | staff stand | staff looks |
  |---|---|---|---|---|---|---|---|
  | `foyer table` | between the middle gate and the house-left one | (80.95, -42.90) | 2.0 × 0.78 | -0.070 | (80.89, -41.96) | (79.53, -42.86) | (-0.070, 0.998) |
  | `foyer table centre hr` | between the middle gate and the house-right one | (73.61, -42.94) | 1.4 × 0.78 | 0.060 | (73.67, -42.00) | (74.74, -42.87) | (0.060, 0.998) |
  | `foyer table ring hr` | on the way round, house right | (57.67, -39.63) | 2.6 × 0.78 | 0.349 | (57.99, -38.75) | (59.33, -40.09) | (0.342, 0.940) |
  | `foyer table ring hl` | on the way round, house left | (96.33, -39.63) | 1.7 × 0.78 | -0.349 | (96.01, -38.75) | (95.09, -39.93) | (-0.342, 0.940) |
  | `foyer table corner hr` | where the way turns to the auditorium doors, house right | (42.96, -31.65) | 1.4 × 0.78 | 0.646 | (43.53, -30.90) | (43.94, -32.21) | (0.602, 0.798) |
  | `foyer table corner hl` | where the way turns to the auditorium doors, house left | (111.04, -31.65) | 1.7 × 0.78 | -0.646 | (110.47, -30.90) | (109.94, -32.30) | (-0.602, 0.798) |

  - Data without building anything: `import { FOYER }`, then `FOYER.tables` and `FOYER.store`. Built: `WW.house.foyer.tables[i]`, `.store`, `.box()`.
  - **How full:** `WW.house.foyer.tables[i].setLevel(x)`, 0 to 1, read back at `.level`. It shows at once: time it off `dt`. Every table starts at 1.
  - **Keep people and the walk off them:** `FOYER.on(x, z, pad = .3)` gives the id of what stands there, or null. Of the 1,677 waiting places it takes out 30: `foyer table` 6, `centre hr` 7, `ring hr` 9, `ring hl` 5, the card store 3, the two corner ones none.
  - They are not drawn from inside the auditorium or the stage (`see()`, called by the dressing's own `update`).
- **The eye cloth is in** in the interval (4 to 309 s) and in fa-11 (from 21 s) as well as in the card numbers: light `eye cloth` there too, low, or it hangs as a dark truss over the screen.
- The pusher of the chair in fa-03 is c8; the mat, card table and chest stand are pushed from another end than before.

## ACT ONE, NEW (branch magic-act-one; the introductions and the link are staged, the rest is not yet)

**Nobody on the stage (2027-01-01).** Every number's first person is now on before the last one's last is off, mostly from 5 to 15 s before the end of the scene before: a light on the front of the stage, x -3 to 3, z 2 to 3, through every change, from when the cloth begins to come in until the next number's own look. fa-12 is 308.8 s long: the dark before the bows is 2.8 s (`black` 306), nothing is done in it. Number 8's two come on at fa-07 254.4, as 7's cloth lands.

**fa-04, how much light it can honestly take.** What may not be made out is what stands at (0, 8.6), x -0.6 to 0.6, z 8.1 to 9.1, up to 2.1 m, and its arm, from z 6.6 back to it, at 0.6 to 1.8 m. So it is a matter of where the light ends, not of how much there is:
- **From the front only from high up:** lamps on the first truss (z about 3, 7 m and more up), aimed at whoever is at z 6.3 or nearer, with the upstage edge of the beam cut so that it passes the height of her back (1.75 m) no further upstage than z 6.7. Such a beam is on the deck by z 7.9 and never touches the thing. They may be as bright as you like.
- **From the sides:** across the stage along z 5.6 to 6.6, shuttered upstage at 6.7. As bright as you like.
- **Follow spots from the balcony** come in at only 12 degrees: one that passes over a head at z 5.3 still strikes the thing at 1.2 m. They are safe on anybody at x beyond 1.3 to either side, where the whole beam goes past it (Augustin at 1.9, Nell and Otis at 2.9 and further), and not on anybody nearer the middle than that: there only the truss and the sides.
- **Nothing** from behind or below upstage of z 6.7, no haze lit there, and the deck upstage of z 7.5 dark: a lit deck behind it is what gives it away.
That is enough for faces, hands, the hoop and the silk to be plain to the back row all through the number.

**fa-06, 70 to 86.** c7 and c8 bring the crash mat on its edge, its blue face to the house, let it down and slide it in under the cage. Warm white on it and on them from the front, along x -9 to -3, z 1.5 to 4.5, then on (-4.5, 6.4): it is meant to be seen for what it is.

**The eye cloth now comes in in 6.6 s, steadily, instead of 9** (`FC.y`; number 7's end is as it was). It goes out as before. Everybody who works behind it waits for it to be in and then runs, so the work starts later: fa-01b is 153.5 s long (the aeroplane is folded from 135.4 to 145.4 and rolled in from 145.8 to 153), and the ends of fa-02b, fa-03, fa-04b and fa-05 are a second or more longer. Each number's music still starts at its second 0 and every cue is where it was.

**For the engine**, fa-01b "The Four", 150 s, and fa-splice "The Late Spring", 90 s. **120 beats a minute, a bar 2.0 s, from second 0 of each.** `CUES['fa-01b']` and `CUES['fa-splice']` read cues that no longer exist: they must be written again with these.
- fa-01b, hits on bar lines: `through` 12, `back` 16, `lift` 28, `stays` 36, `bowing` 42, `snap` 46, `drop` 52, `blade1` to `blade8` 62 to 68.5, `leap` 72, `appear` 100, `hit` 122. The three biggest: 52, 72 and 100.
- Light: from `silk` 9 the frame lit from the front; from `shadow` 26 to `snap` 46 from behind, so that a shadow is thrown on the silk (the opening's own look); at `snap` front again. For `appear` 100 see "The engine and the great piece" below. Sparks again at `hit`.
- Speech: "This is Now You See Me Live." at 118 is said by all four together; the table gives it to `cass` because it holds one voice a line.
- fa-splice: `grow` 20 to `grown` 44, `turn` 52, `pluck` 60.
- Voices: Cass a British man, Sibyl (`silas`) a woman, Ren a man.
- `company.strokes()` now gives an empty list.

## The new pieces for Act One (apparatus.js, apparatus-plan.js)

Built, and in nothing yet. To bring one in: put its name in `IN` and write its moves in `TRACKS`, both in `apparatus-plan.js`; `plan.js` takes them in with its own, so `pieceAt`, `FOOT`, `VMAX`, `VOLUMES` and the checks know it from then on. Every track but the place is 0 to 1. To try one by hand: `sets.trial('boothA', { x, z, yaw, parts: { seat: 1, open: .5 } })`, null to let it go.

| id | tracks | size (x, z, y) | stands |
|---|---|---|---|
| `carousel` | struck from the show: not built, no tracks in `plan.js` | | |
| `houseL`, `houseR` | `.seat`, `.fall` (0.7 s, `fall`) | 1.35 × 1.6, 2.1 each | shut at (-0.675, 6.4) and (0.675, 6.4); home (10.70, 8.62) and (12.15, 8.62) |
| `boothA`, `boothB` | `.seat`, `.open` (0.4 s), `.lamps` | 1.05 × 1.05 on a step 1.66 × 1.66 × 0.12, 2.2 over all | (-4.5, 6.4) and (4.75, 8.85); they wait in the scene dock |

- **`seat`** lets a piece down off its castors: 1 before anything opens under it. 0.3 s is plenty. Until then there is a gap of about a centimetre at the deck.
- **The house, fallen,** lies from x -3.45 to 3.45 and z 3.5 to 9.3, 9 cm high, its card backs up: nobody and nothing may stand there.
- **The step of a booth** is there because the trap at (4.75, 8.85) is 1.5 m square and the cabinet 1.05: the step covers the trap. Whoever comes up stands on the platform at the deck's level, inside, and steps up 12 cm to come out.
- **The cover against the back black.** Cloth on cloth it cannot be told. What tells is what it hides: with it out on the stage keep the booms, the floor battens and the eye's lowest lamps dark, and the light on the deck upstage of z 7 as low as in the look `curtain`.
- **The mid stage Black is for fa-07 only**: that is a change to `BD.y` in `plan.js`, not made here.
- **`frame.small`** (0 to 1): a plate in the floor of the frame that drops and slides in under the rest. Its hole is 0.7 square set cornerwise, as the small platform is, and lies over (0, 6.4) when the frame stands at x 1.85. Not together with `frame.panel`: they stow in the same place.
- **The blades** are cards drawn long, ace to ten, 0.09 wide as before, for the slots are 0.10. A card of true proportions as long would be 0.68 wide and want slots to match.

## Apparatus, batch 2 (apparatus.js, pieces.js, apparatus-plan.js)

- **`boothA.ledge`** (0 folded, 1 level): a plate on its back wall, 0.90 by 0.22, 0.12 up. Both booths have a rail 1.25 up along the back and both sides. From the ledge's edge to the ladder is 0.77 m in a straight line, 0.63 across and 0.44 down: a long stride, holding the side rail.
- **`chest.floor`** (1 = its two leaves stood up inside it) and **`chestStand.shelf`**: to 0.2 the top of the stand opens under the chest, from there to 1 the shelf rises 0.30 (`sets.pieces.chestStand.shelfAt(u)` is its height over the deck, 0.70 to 1.00). What lies on it: 0.30 by 0.20 and 0.12 high. `floor` must be 1 before `shelf` passes 0.3. The apron of the stand is 8 cm deeper than it was; the rest of its outside is as it was.
- **The time machine** is two pieces, `timeL` and `timeR` (stage left's half has the dial), that meet at x -0.75 and 0.75, z 6.4. They share four tracks: `time.shut` (0.5 s), `time.ring` (times round, for the outer ring; the inner goes the other way), `time.lamps`, `time.seat`. Floor open 2.6 by 1.4, step 0.12, clear height 2.05. Front and both sides shut; the back is glass, and no seat has a line to it. Sparks on its crown: `sets.sparks('crown', t)` or `C1` to `C4`, for when it stands over the first trap.
- **`back.slit`** parts the full black at x 7.3, from 6.3 to 8.3. **`back.end`** draws its stage left end in 0.6 m. **`rig.load`** lifts the two hung trusses 0.6 more.
- **The dock:** `STRIKE` and `BRING` in `apparatus-plan.js` have every way, its time and its hands, and the set's check walks them. All of it behind a front cloth. Nothing of it is in the evening yet.
- **For the engine: the dock's door.** `vwStore.api.setDoor(k)` up (and the house's own black, `WW.back`, out) while anything goes through, as `wwDock` does for Wrong Way: a visiting show does not get that now. The dock's floor is 4 cm over the deck; the pieces' own y takes it.

### The three pieces of the new numbers 8 and 9 (built, in nothing yet)

- **`cannon`**: stands by its breech. `.tilt` 0 to 1 is 0 to 35 degrees, `.run` springs the barrel back 0.16, `.lamps` the bulbs round its mouth, `.seat`. Place (0, 6.4). Its barrel lies 1.25 up, 0.90 clear under the bore. At yaw 0 its mouth is to +x; `muzzleOf(pieceAt(...))` in `apparatus-plan.js` gives the mouth's place and the way it points. Yaw 27 points it at the target's place. Its footprint is not round its origin: `NEW.cannon.mid` is the middle of it, 0.77 toward the mouth, 3.00 by 1.50, 1.75 high. The set's own collision row does not know `mid` yet, because the piece is not in the evening: say when it goes in.
  The barrel is open from end to end, 0.70 across. The box of the carriage is open 1.14 by 1.00 inside; the opening in the barrel over it is 0.89 long and 0.61 wide. Level, the way down is straight under the breech. Raised, the breech's back end swings into it: 0.10 to 0.38 m toward the mouth is clear. So: level again, or come down on the mouth's side.
- **`target`**: `.burst` (0.3 s) tears the paper from the middle outwards, `.lamps`, `.seat`. Over the third trap, (4.75, 8.85). Inside, the floor is open 1.16 by 0.90. The rim's lowest point is 0.24 up: a step over it.
- **`halfA`** (stage right, a head and two hands) and **`halfB`** (stage left, two feet): `.lid`, `.stock` (the end's upper board up 0.17), `.bare` (1 = without the velvet skirt). End to end at x 0.575 and -0.575. Top of the table 0.72, of the box 1.34.
  **They fit.** Measured with the bodies of 1.70 m and 1.68 m in the built boxes, every point of them: nothing goes through a side, the lid, the well or the end boards by more than 5 mm. The first takes 0.96 of the 1.13 m of length and comes up to 1.12; the second takes 0.87 and comes up to 1.26, 7 cm under the lid. The two poses are `POSES` in `fold.js`, `fold(body, M, pose)` sets them, `inBox(piece, end)` says where the body goes.
  Without the skirt the black well is seen from every seat but S8 whenever the deck behind is lit (up to 179 of 255 in `routine`, 58 in `curtain`). With it, nothing of the well is seen. So the skirt is on unless you ask.
- **From the dock in the interval**, once Act One's strike is over (`BRING`, seconds of the interval; the set's check walks all of it):

  | piece | hands | goes | way | waits at | from there to its place |
  |---|---|---|---|---|---|
  | `cannon` | 3 | 200 to 242 | round the stage left end of the black | (-11.85, 8.62), yaw 0 | 13 s |
  | `target` | 2 | 220 to 258 | through the slit | (12.55, 8.62) | 9 s |
  | `halfA` | 1 | 246 to 276 | as the cannon | (-10.60, 10.65) | 15 s |
  | `halfB` | 1 | 249 to 282 | as the cannon | (-12.00, 10.65) | 15 s |

  `back.end` at 1 from 205 to 286, `back.slit` at 1.15 and `rig.load` at 1 from 230 to 260, the dock's door open from 198 to 275, the eye cloth in to 300. Three things are not as asked: the cannon cannot go through the slit (end on it would stand across the line of the legs); it waits 0.6 m further off than (-11.25, 8.62), where its mouth would be seen from S2, S4 and S6, so the lifter, turned, must stand at x -13.1 and no nearer; and the target waits at 12.55, for at 12.9 it is over the stair's hole.
- **The time machine straight to its place** (`BRING.straight`): `timeL` 46 s, `timeR` 8 s behind it and 45 s, 2 hands each, 53 s in all, `back.slit` and `rig.load` at 1, the dock's door open. The same way back.
- **The dock again.** The other production keeps a low thing at x -4.4 to -2.4, z 18.1 to 21.0 (`DOCK.kept`), which the ways of batch 2 went over. `houseL` therefore stands at (2.20, 18.55) now, and the time machine at (2.60, 23.40) and (4.30, 23.40). `plan.js` has `houseL`'s new corner.
- **What is drawn:** a piece past z 11.5, or upstage of the eye cloth for as long as it is in view only then, is not drawn unless `backstage`. `backstage` has to be true for a camera in the dock too; the page sets it from z 0.4 upstage, so it is.

### The lifter with the mid stage Black out (fa-04, the real page, main's light)

It is now one mast 0.12 wide on two low runners. At rest (45, 170 and 205 s) it differs from what is behind it by 2 to 7 of 255, always darker, never lighter: an eye does not find that. While somebody lies on it (70 to 140 s) there are points up to 28 of 255 and beyond that close to the lit body and the table, as there were with the Black in. The deck behind is what shows it, most from S10 and S1: the darker, the better. The unlit lenses of the eye and the trusses are grey against the black in that scene, and want to be dark.

## The great piece of the introductions (plane.js; `PLANE` in apparatus-plan.js)

- **`plane`** [x, z]: the front of the propeller's boss; all the rest is upstage of it. Waits at (0, 12.0), out at (0, 6.5). Span 8.9, 2.72 high, 6.57 long, the back edge of the wings 1.8 behind the propeller, wheels 1.70 apart. Turning, the propeller's lower blade comes 0.18 further forward than the boss.
- **Tracks:** `.prop` turns (the blades blur by themselves from about 3 turns a second and are gone at 5); `.lamps`; `.fold` 1 = 4.0 wide, for which it needs 10 s and nobody within 4 m of a wing tip; `.smoke` 0 to 1 once through, 3 s; `.up` 1 = hung 3.05 m over the dock's floor.
- **The cockpit** is 2.05 to 2.72 behind the propeller, 0.8 wide, its floor about 0.6 over the deck: whoever stands in it has his head at about 2.4. A step for the foot is on the picture's right side of the body.
- **`back.low`**: the lower middle of the full black, x -4.9 to 4.9, 3.4 high. Cut out of the same cloth, pleat by pleat, so there is no joint to find. 0 to 1 in 0.6 s (`line`, its own ease is in it).
- **`dock.mask`** (1 from the start of the evening, up fa-01b 139 to 143): a black tunnel in the dock, x -1.67 to 1.67, z 13.9 to 19.3, and black across the rest of the door. Down whenever `back.low` is up and the eye cloth is not in; up before the folded piece goes through the door and before anything else does. Blacks on the back wall either side stay.
- **As staged** (`PLANE` in apparatus-plan.js): `back.low` up at `appear` in 0.6 s, out 100.7 to 105.7, its propeller slowing from 108 and still at 112. Folded where it stands, at z 6.5 behind the eye cloth, 135.4 to 145.4: anywhere with its nose upstage of z 8.8 a wing tip goes through the back wall on its way round. In one roll to its hoists 145.8 to 153; `back.low` down fa-02 0 to 0.6; up fa-02 3 to 14.5. Everything else goes its ways under it.
- **Between numbers 8 and 9:** down in 11.5 s, out folded to z 6.5 in 7.2, spread there in 10: 30 s in all with four hands, the eye cloth in and `dock.mask` 0 until the tail is through the door, then 1. The middle of the dock, x -2.1 to 2.1 and z 15.9 to 22.6, must be empty while it comes down.
- **The dock plan:** the roundabout is out of it. `houseL` (3.60, 20.50); the lane is at z 23.60: cannon (-1.37, yaw 0, no turning any more), target (-3.30), halves (-5.05, -6.35), time machine (2.60, 4.30).
- **The roundabout** has no tracks and nobody on it any more, and is out of `IN`. What is left of it in `GONE`, `NEW` and `STRIKE` can go when the sets like.
- **The low step under the eye is gone.**
- **For the engine:** from before the doors until 32 s into fa-02 (four people come out by it last) the dock's door is open and the house's own black out, and the dock's shutter must really be up, not only the door counted as open: shut, it is a pale square straight behind the piece. No light in the strip behind the black (the house has two low lamps there, at x 2 and -2, z 12.6): out. On it: white and warm from the front, for blue light turns its cream and yellow blue and green. The plot has to leave `plane lamps` alone: they burn by the track.

## The engine and the great piece (fa-01b 96 to 150, and the first half minute of fa-02)

| second | what happens | what is wanted |
|---|---|---|
| to 100 | a bare stage; Augustin walks all round it, never upstage of z 6.3 so that he is in the light all the time, stops in the middle with his back to the house, comes round to (2.7, 2.7) and lifts both arms at `raise` 96 | light on him, a follow spot from 82 to 100, and on the deck downstage of z 7 only. Nothing on or behind the full black, no haze low upstage, the house's two low lamps (x 2 and -2, z 12.6) out from before the doors, the dock's shutter really up |
| 97 | | the sound of a starter, low, from upstage |
| 100 `appear` | the black goes up, it is there | the engine catches and roars; landing lights (by their track: leave `plane lamps` alone), blinders, everything for 3 s; then WHITE and WARM from the front on it, no blue |
| 100.7 to 105.7 | it comes down the stage to z 6.5 | the light goes with it |
| 103.4 | somebody stands up in the cockpit, (0, 2.0, 8.8), and waves | a spot there to 109 |
| 108 to 112 | the propeller slows and stops | the engine's sound runs down with it and is OUT by 112: their line is at 118 |
| 112 | the pilot gets down and goes off stage right | nothing |
| 124 to 130.6 | the eye cloth comes in | everything upstage of it out by 130, and no light there until fa-02 1: five people are at work behind it |
| fa-02 0 to 32 | behind the full black | nothing upstage of z 11.7. The door may shut at 32 |

## The pieces of the five great numbers (greats.js; batch 3)

Built, and in nothing yet: put their names in `IN` and write their moves. What hangs has its height as a track of its own, `<id>.y`, metres (12.5 is out of sight); `sets.trial(id, { x, z, y, parts })` to try one.

| id | tracks | what | place |
|---|---|---|---|
| `press` | `.y` (the plate's rim), `.belly` (1 shut, 0.4 s; it starts at 1), `.hatch` | 2.60 by 1.50 by 0.60, a rail round its back | (0, 6.4), set 22 |
| `pressL`, `pressR` | `press.posts`, one track for both: 0 = 2.60 high, 1 = 5.70 | two posts on a truck each side | (-1.42, 6.4), (1.42, 6.4) |
| `anvil` | none | 2.44 by 1.24, 0.90 high | (0, 6.4) |
| `glass` | none | 4.40 by 2.80, post 0.50 wide, 0.34 through | (0, 5.6) or where you like |
| `cardBox` | `.tip` (1 stood on its long edge, as it starts; 0 let down; 1.5 s) | a giant card box, open at the top, 5.0 by 1.5, 0.55 high; on its edge 0.62 deep, 1.52 high | (0, 5.20) |
| `ace` | `.y`, `.torn` | 4.60 by 6.40; eight strips, one after another, from the top down into the box | z 4.83, set 16, `.y` 0.12 |
| `whole` | `.whole` (0 to 1: drawn up), `.y` | the second card, on a roller in the back of the box; its batten draws it up out of it. The lower corner at the picture's left gone, 1.25 by 1.25, torn slantwise (`ACE.corner`) | z 5.73, set 20; it rides on the box until its `.y` goes over 0.5 |
| `court1` to `court3` | `.open` (0.3 s) | 1.25 wide, 2.36 high with its stand | (-2.2, 0 and 2.2; 6.4) |
| `wideSilk` | `.y` (its foot), `.fall` (0.7 s, `fall`) | 9.50 by 3.40; lamps `wide silk front`, `wide silk back` | z 5.98, set 21 |

- **The man in the press fits.** 1.66 m tall he lies 1.72 long, 0.51 wide and 0.27 thick with his hands on his belly (0.34 with his arms by his sides). The shelf is 2.36 by 0.56, 0.40 clear, along the back, its top 0.15 over the rim. In front of it, with the belly open, 2.3 by 0.8 is clear right up to the top, and the hatch over that is 0.62 square. Shut, no seat sees the shelf at any height.
- **The fall:** rim from 4.90 to 0.90, which is 4 m in 0.9 s under gravity (`fall`). On the anvil the rim sits flush and the points are 2 cm clear of it.
- **Behind a court:** 1.17 wide, 0.47 deep, 2.03 high, its floor 0.19 up. All four of them fit as they stand: the deepest is Cass, 0.41, and 1.81 high.
- **The strips, once down, are the box's.** From `ace.torn` 1 on they lie in `cardBox` and go where it goes, tipped or flat; `ace.y` then moves only the batten and its lines. With `ace.torn` back under 1 the card hangs whole or in part on the batten again. Nothing to set: the box reads `ace.torn` itself. Tear it with `ace.y` at 0.12.
- **The two cards and their box.** From the first tear to the last nothing of the ace is outside the box below its rim, nor through the wall in it; down, the strips lie under the rim; no seat sees the roll. The card's lower edge stays in the box all the way up. Its top is at 6.62 then, the ace's at 6.52: for the same height take `whole.y` to 0.12 in the last half second. After the number let `whole` back on to its roller (`.whole` to 0, `.y` at 0.215 again), then take the box: flown out it would hang through the press.
- **Where they wait, and their ways** (`BRING.greats`; the set's check walks all of it):

  | piece | waits | hands | seconds | way |
  |---|---|---|---|---|
  | `anvil` | (-10.95, 10.65) | 3 | 13 | along the back, down between the leg and the second truss |
  | `pressL` | (-12.55, 10.75) | 2 | 13, starting 1.5 behind | the same, turned end on (yaw 90) until it is clear of the black and the legs |
  | `pressR` | (-13.05, 10.75) | 2 | 15, starting 3.5 behind | the same, and round upstage of the anvil |
  | `cardBox` | (11.12, 12.25), behind the black | 4 | 15.2 with the letting down; 8.5 from `ready` (0, 12.25) | through the middle, `back.low` 1 |
  | `glass` | (11.05, 13.30), behind the black | 2 | 19.5 | through the middle, `back.low` 1 |
  | `court1` to `3` | the dock's lane | 1 each | 27, 28.5, 30 | through the middle, after number 10 |

  The same ways back, in the same times. For the press `rig.load` 1: the towers are then 2.87 and 2.90 up and the posts 2.60. Without it they do not pass.
- **The press away to the dock in the interval** (`away`): anvil 50 to 76.5 s, `pressL` 60 to 83, `pressR` 64 to 87, round the stage left end of the black with `back.end` at 1 from 50 to 64. They end at (-3.58, 21.85), (3.66, 22.15) and (3.66, 21.65), out of everybody's way and clear of the floor under the great piece. The frame need not leave. The box goes along to (-7.0, 12.25) in the interval, 300 to 315 s, so that there is a way round the stage right end of the black in Act Two.
- **Whoever goes from stage right to behind the black** cannot pass at x 8.6 to 13.6 any more: the box and the frame fill it. Round by stage left, or through the slit.
- **The house's own black** hangs at z 12.77, between the box and the frame: it has to be out when the frame is fetched. The two low lamps of the house at (2, 12.6) and (-2, 12.6), 0.30 high, stand in the way of everything that goes along behind the black.

## Walking about with the show on

- **Cloth is nothing to walk into.** The page makes walls out of every mesh of the set that is shown, except those with certain words in their names (`wwSolid` in `midtown.html`; `decal` is one). Every leg, black, front cloth, silk and curtain of ours carries the word: `sets.drapes` is the list, `DRAPE` in `scenery.js` the rule. A new cloth has to be added to it by name. Towers, pieces and boxes are hard.
- **A floor over every trap for the player, open or shut,** and in the platform of the frame (while it is shut; under it is the trap's own): plates named `walk floor`, in no layer, so that they are never drawn. What is drawn there is instanced, or has a hair's breadth in it, and the walk went through.
- The set's check walks from the stage to both wings and their stairs and round behind, in eight scenes.
- **The traps:** the player never falls through one, for there is no way out for him under the stage. The plates are in no layer: nothing is hidden by them, no check's ray meets them, and nobody of the company's stands on them. The check wants a plate over every trap at all times, and names, scene by scene, the ones a number has open. In fa-10 the first hole has the small platform's plate in it and only the diamond is open, 33.4 to 94, with the cabinet over it.
- **Before the show** the great piece fills the dock's door: nobody gets into the dock past it with its wings out. From side to side there is a way between it and the black, at z 11.25.
- The table in the last bay stage right (about x 14.7 to 15.6, z 11) is the hall's own prop table, not ours.

## The ushers and the card tables: what the engine must do

Three ushers (`h1`, `h2`, `h3`) fill the six tables before the doors, go round again when one runs low, and look round in the interval. They run on a clock of their own, because the stage's goes round and round until Play.
- **As the show comes on:** `company.setFoyer(house.foyer)` once both are built. The company then sets the tables' levels, the cupboard's doors and the two boxes itself: nobody else may call `setLevel` or `setOpen`.
- **Each frame:** `company.setFoh(s)`, s = seconds since the doors opened, less than 0 before them, on the day clock. The first round begins at -600 and is over by -290; nobody moves before -600. So from ten minutes before the doors, on every show day and before BOTH shows of a matinee day. Take s from that show's own doors: when it goes back below 0 for the evening show the day begins again, with the tables run down. A jump is played through at once. With no clock to go by, leave it: they stand at their places with every table full.
- **`company.crowd = () => [[x, z], ...]`**, world metres: everybody in the foyer who is not seated. The ushers walk round them.
- **A card taken:** `company.foh.take(table, s)`, the table's number or id, at the moment the guest's hand is there. 260 cards empty a table. Below half, somebody goes for a box.
- **Guests go round the ushers:** draw each at `company.foh.around(x, z)` instead of `(x, z)`. Nothing changes further off than 0.8 m.
- **Waiting places:** leave out every one for which `keep(x, z)` of `foh.js` is true: the strip along each table, a lane in to it, and the cupboard.
- **The interval:** `company.foh.look(s)` once, a minute in.
- **Drawing:** the three and their boxes are in `company.fohGroup`. The company's group is not drawn from the foyer, so take `fohGroup` out of it and put it in the scene at (77, 2.557, 0), shown when the foyer is.

## ACT ONE, NEW: what the engine must do (branch magic-act-one-b)

Seconds of each scene; every number's music starts at its second 0 and its hits fall on the cues. `QUIET`: nothing, in any of them. The screen is not used in the act: it stays out from the opening until the interval. **The mid stage black is out all through the act.**

| scene | s | music | cues |
|---|---|---|---|
| fa-02 | 140 | swagger | `cloth` 8, `open` 17.14, `shut` 34.29, `burst` 51.43, `rise` 68.57, `burst2` 85.71, `sweep` 102.86, `button` 120, `end` 125 |
| fa-02b | 173.5 | iron (from 0) | `cloth` 20, `posts` 24, `plate` 40, `rap` 50, `up` 60, `lie` 80, `fall` 100, `rise` 109, `top` 120, `down` 126, `button` 140, `end` 143 |
| fa-03 | 119 | trance (from 0, no glass) | `cloth` 19.2, `shut1` 38.4, `open1` 57.6, `shut2` 62.4, `open2` 76.8, `shut3` 81.6, `gone` 88.8, `both` 96, `button` 100.8, `end` 103 |
| fa-03b | 154 | brass (from 0) | `cloth` 16, `round` 32, `touch` 48, `ready` 56, `tear` 64, `torn` 72, `piece` 78, `give` 84, `whole` 96, `fit` 112, `button` 124, `end` 127 |
| fa-04 | 276 | soar | `ask` 0, `cross` 49.09, `lie` 54.55, `rise1` 76.36, `hoop` 103.64, `down1` 147.27, `silk` 163.64, `rise2` 196.36, `pull` 240, `entrance` 245.45, `set` 256.36, `roll1` 92.36, `tableOff` 201.36, `gone` 211.36 |
| fa-04b | 175 | mirror (from 0) | `cloth` 20, `on` 30, `swap1` 60, `swap2` 80, `swap3` 100, `swap4` 120, `leave` 125, `step` 140, `button` 160, `end` 163 |
| fa-05 | 163.5 | swagger (from 0, no stroll) | `cloth` 17.14, `in` 27.86, `wave` 36.43, `shut` 42.86, `open` 94.29, `shut2` 102.86, `lid` 137.14, `end` 150, `blade1` 51.43, `blade2` 55.71, `blade3` 60, `blade4` 64.29, `blade5` 68.57, `blade6` 72.86, `blade7` 77.14, `blade8` 81.43, `blade9` 85.71, `blade10` 90, `out1` 107.14, `out2` 109.29, `out3` 111.43, `out4` 113.57, `out5` 115.71, `out6` 117.86, `out7` 120, `out8` 122.14, `out9` 124.29, `out10` 126.43 |
| fa-splice | 90 | link | `tree` 12, `place` 16, `grow` 20, `grown` 44, `turn` 52, `turned` 55.5, `pluck` 60, `aEnd` 70, `end` 80 |
| fa-06 | 142 | brink | `volunteer` 11.43, `in` 26.67, `locks` 34.29, `curtain` 53.33, `T0` 60.95, `lift` 68.57, `hang` 80.95, `frantic` 91.43, `still` 104.76, `bang` 106.67, `horn` 110.48, `reveal` 114.29, `button` 129.52 |

Old cues that are gone and are still read: `reveal`, `broom`, `out`, `pick` … (fa-02); `stand`, `one`, `turn` … (fa-03); `choose`, `sign`, `match` … (fa-05). In `light.js`, `screens.js` and `underscore.js`.

**Light**
- **fa-02:** before the eye cloth to 8; then bright and warm on the two halves, which stand at x -4.5 and 4.5 with their insides to the house from 15 to 30. Hits at `open`, `shut`, `burst`, `rise`, `burst2`, `button`. At `burst` everything up at once on x 0, z 6.4.
- **fa-03:** two people in dark clothes inside two dark booths, at (-4.5, 6.4) and (4.75, 8.85): a follow spot or a mover straight into each from the front, whenever they are open, or nobody will see who it is. Shut (`shut1` to `open1`, `shut2` to `open2`, `shut3` to `gone` and `both`): down to the booths' own bulbs and a slow pulse on the bar. A hit on each of the other cues.
- **fa-04:** NOTHING on the deck upstage of z 7, no floor battens, booms or upstage washes, from 30 until `tableOff`: what stands at (0, 8.6) is black on black and only the lit deck behind it gives it away. In the test page's look it can be made out. The sets are measuring it.
- **fa-02b, Ten Tons.** Anvil, posts and plate at (0, 6.4). Before the cloth: on Ren at (0, 2.2). `cloth` 20: the anvil, hard and white from above. 24 to 34 the posts go up, 30 to 40 the plate comes down out of the dark to 2.0 m; a hit at `plate`. 50, 52.5 and 55 three knocks on iron. 60 to 68 it goes up to 4.9. `lie` 80: in on him, (0, 1.0, 6.1), red from the sides, all else going down to 100.
  - **`fall` 100:** it lets go, and lands at 100.9. The music is cut dead from 100 to 101.25: the only sound is iron on iron, as big as there is, AT 100.9, with a shake of the light and dust (no smoke between the house and the plate: the house has to see that nobody leaves). Then light on the plate only. 105 and 106.5 two knocks, and no answer.
  - `rise` 109 to 116.5: under it on the anvil a flat red jacket, (0, 0.9, 6.1): a tight spot from 110. The plate has a red canvas along its front rail (`press.front`), which drops on the hit at 120: he is behind it from 117.9, so nothing behind or over it may be lit before 119.9 to throw his shadow on it. `top` 120: everything up on him, standing at (0, 6.3, 5.8); a hit, sparks. `down` 126 to 134.
  - From `end` + 5 to fa-03 19 people and iron cross behind the eye cloth: no light upstage of it. `rig.load` is 1 from 0 to fa-03 9.
- **fa-03b, The Big Ace.** The card is 4.6 wide and 6.5 high at z 4.83, straight behind the eye cloth's line: flat light from the front, no hard side light on it, no movers through it. The two booths of fa-03 stand where they were, at (-4.5, 6.4) and (4.75, 6.2), for the whole number: dark, their bulbs out. 15.8 to 24 it comes down; `touch` 48; `tear` 64 to 68.4 it comes down in strips (paper tearing, eight times); `torn` 72, light into the box. 79 to 85 a spot on the corner as it is taken out at (1.9, 1.0, 4.4) and given to the guest at (3.1, 2.7), and on that guest until `fit`. `whole` 96 (95.4 to 97) it is drawn up at a stroke: a hit, all up. `fit` 112 the spot on (1.9, 0.7, 5.7), and a hit.
  - Nothing may light the inside of the box from above or behind between 15 and 72 or from 84 to 95. Behind the eye cloth from 0 to 15 and from `end` + 9: no light behind the black, `back.low` is up.
- **fa-04b, The Dark Glass, is made by the light and by nothing else.** There is no glass in the frame at (0, 5.6), which stands 10 degrees off square. Two tight lights behind it, from above and a little in front, each a pool no wider than 1.2 m and no spill: LEFT of the post for the house (x 0.3 to 1.2, z 6.3 to 7.2) and RIGHT of it (x -0.3 to -1.3, z 6.0 to 6.7), up to 1.85 high. `company.evening` has it as `X.glass.lit(E)`: 'L', 'R', 'LR' or ''. Left from `on` - 0.5; then as she passes the post the lit one snaps out about a second before each `swap`, and the other snaps up ON the `swap`: right at 60, left at 80, right at 100, left at 120; both from `leave`. Never both before that.
  - From 20 to `end` nothing else upstage of z 5.8: no floor battens, booms, backs, haze light or spill from the front. People cross there in the dark, one of them in red.
  - On her, at z 4.5: from the sides, across the stage, soft and low; nothing from the front that carries on through the frame. At `step` 140 everything up on whoever comes out, at (0.95, 5.2) and then down to z 2.6; a hit on each `swap` by sound, not by light on the stage.
  - Behind the eye cloth to 20 and from fa-05 0 to 10, `back.low` is up: no light behind the full black, the dock's door shut, `dock.mask` stays up.
- **fa-05:** the case at (0, 6.3) bright from all sides; a hit on each `blade1` to `blade10` (every two bars) and at `open`, `shut2`, `lid`.
- **fa-06:** the silk box stands at x 1.85 from the first second, drawn up. NO light on it from behind or above, and none inside, until `reveal`: a shadow on it would tell. Nobody mentions it. Everything is on the cage at (-4.5, 6.4) and up where it hangs. At `bang` a white flash on the cage and a blink of the rest; at `horn` the car's own headlamps; at `reveal` the whole rig.

**Sound:** as the JSON has it. New: `boom` twice in fa-02, `blade` on the bars in fa-05.

**The interval:** the dock's door (`vwStore.api.setDoor`, and the house's own black out) from 13 s to 265 s, behind the eye cloth, for what is struck and what is brought in. The eye cloth is in from 13 s to 300 s.

## ACT TWO, NEW: what the engine must do (branch magic-act-two)

**Seen from the seats in the whole-show pass, and put right:** the silver frame, parked at (10.6, 6.4), has a black of its own now, the **wing black** (`WING` in `plan.js`, its line `wing.y`, `sets.cloths.wing`): at the frame's end (x 8.0, z 5.24 to 7.56) and round its near corner to x 9.6. It comes in behind the eye cloth at fa-02 0.2 to 7.4, in the interval 262 to 269 (the mat goes by just downstage of it, 322 to 340), and after the show 324 to 331; it goes out at the splice 4.5 to 11.7 and in fa-11 174 to 181, before the frame is fetched. While it is in, nobody and nothing should cross x 8.0 between z 5.24 and 7.56, nor z 5.24 between x 8.0 and 9.6. In fa-01b the frame is parked from about 77 and the eye cloth is not in until 133: there it still shows. The mat was not seen on its edge (the plan has it lying flat; it stands); it stays where it was, just clear of the black. The target waits at z 8.76, and the overhead camera's arm points off stage: both showed a little. The check asks every seat about everything that stands waiting, three times a scene.

**Two more lines for the voices:** Sibyl, fa-04b 150.5 and fa-08 105.

fa-07 is as it was. Every other number's music starts at its second 0. `QUIET`: nothing. **The mid stage black is for fa-07 alone:** it goes out in the first 7.5 s of fa-08, behind the eye cloth, and is not seen again.

| scene | s | music | cues |
|---|---|---|---|
| fa-08 | 143 | sly (from 0) | `cloth` 18.46, `lid` 27.69, `getin` 34.62, `shut` 43.85, `feet` 46.15, `part` 55.38, `round` 73.85, `join` 97, `open` 101.54, `button` 110.77, `end` 115 |
| fa-08b | 166 | sky (from 0) | `cloth` 17.78, `ask` 22, `climb` 36, `engine` 53.33, `silk` 88.89, `gone` 106.67, `button` 124.44, `end` 127 |
| fa-09 | 124 | brink (from 0, to the end) | `cloth` 15.24, `show` 22.86, `climb` 45.71, `inside` 53.33, `wave` 57.14, `tilt` 62.86, `tilted` 68.57, `fuse` 76.19, `bang` 91.43, `ta` 95.24, `button` 106.67, `end` 110 |
| fa-10 | 171 | soar (from 0) | `on` 0, `behind` 43.64, `in` 65.45, `T0` 87.27, `smoke` 88.27, `white` 89.07, `clear` 92.77, `empty` 94.77, `spot` 95.45, `walk` 101, `bow` 130.91, `end` 141.82 |
| fa-10b | 139 | court (from 0; silent from about 124) | `cloth` 14.55, `turn` 21.82, `knave` 43.64, `queen` 58.18, `king` 72.73, `screen` 87.27, `ace` 101.82, `button` 116.36, `end` 119 |
| fa-11 | 313 | trance (from 0, carried round; the film is six phrases of it) | `ask` 4, `show` 38.4, `cloth` 57.6, `lamps` 69.6, `in` 79.2, `shut` 81.6, `flash` 86.4, `gone` 87.2, `film` 96, `filmEnd` 211.2, `back` 211.2, `table` 237.6, `lower` 247.2, `landed` 261.6, `open` 268.8, `held` 273.6, `give` 278.4, `button` 297.6, `end` 301 |
| fa-12 | 320 | hush; its recordings at 51, 60.14, 139, 190 | `gather` 0, `step` 28, `silkUp` 44, `shadows` 51, `sink1` 94, `sink2` 98, `sink3` 102, `sink4` 105.5, `swapBack` 108, `alone` 110, `tug` 124, `again` 127.5, `collar` 137, `snap` 139, `cards` 156, `gap` 176, `reprise` 190, `repriseHit` 277.65, `bonnet` 284, `black` 306 |

Every old cue of fa-08, fa-09 and fa-11 is gone (`lift1`, `blade1` …, `got1`, `last`, `key` …); fa-10 and fa-12 have most of theirs at new seconds.

**Light**
- **fa-08:** the two tables end to end at z 5, bright from the front. Hits at `shut`, `feet`, `part`, `join`, `open`, `button`. From `feet` on, a light on each end: a head and hands at x 1.2, two feet at x -1.2, and after `part` at x 2.9 and -2.9. The feet go all the way round from `round`, 15 s.
- **fa-08b, Gone.** To 17.78 before the cloth, on Augustin at (0, 2.2). `cloth`: it stands there as in the introductions, nose at z 6.5: WHITE and WARM from the front, no blue. 36 to 40 Pip climbs in, left of it for the performer, (-0.8, 1.2, 9). `engine` 53.33: it coughs, catches and runs; its own lamps come on by the track (leave `plane lamps` alone); a hit.
  - 78.9 to `silk` 88.89 a silk comes down before it, z 4.83. From 84 the front goes down and `wide silk back` comes up, so that its shadow with the turning propeller stands on the silk. At 90.5, on a hit of the music, `wide silk back` OUT and `wide silk front` up in the same tenth of a second: from then on nothing may come through the silk from behind, for it is going. All light upstage of z 5 out from 90.5 to 106.
  - **The engine's sound goes on, from upstage, as if nothing had happened, until `gone` 106.67, and is cut dead there, in the middle of a beat.** The silk falls in 0.7 s; the whole bare stage lit, wide and cold, by 107. Nothing on the full black itself. Then light for his walk all round where it was, 110 to 123. No sparks at 106.67: nothing is what happens.
  - Behind the eye cloth from `end` + 9 to fa-09 15, and in fa-08 from 124 on: people at work, no light upstage, the dock's door really open from fa-08 110 to fa-09 32. `dock.mask` and `back.low` go by their tracks.
- **fa-10b, Court Cards.** Pip before the cloth to 14.55. Three cards at z 6.4: `court1` at x -2.2 (the house's right), `court2` at 0, `court3` at 2.2. Bright and flat on their faces; while they are turned (21.82 to 36.4) their black backs are to be SEEN. `knave` 43.64 `court1`, `queen` 58.18 `court2`, `king` 72.73 `court3`: a hit and a tight light straight into each as it opens. 88 to 93 they are put together at z 5.35, x -1.9 to 1.9: **from 93 to 101.5 nothing at all upstage of z 5.6**, where somebody comes up behind them. `ace` 101.82: everything up on (0, 1.2, 6.4), sparks. `button` 116.36 on nine people in a line. Scene ends in the dark of the music's tag; people in front of the cloth from 126.
- **fa-09:** he is loaded with the cannon's mouth turned 38 degrees towards the house (`LOAD` in plan.js) and it is swung round to aim from `tilt` to `tilted`, when he has gone. From `climb` + 5 to `wave` he lies head and shoulders out of the mouth of it, at (2.2, 1.3, 4.6), one arm up and waving: a spot tight on that, please, for the house has to know he is in there. Hits at `fuse` and `bang`; at `bang` a white flash at the muzzle (`muzzleOf()` gives it), smoke, and everything up on the target at (4.75, 1.2, 8.3) 0.3 s after. Nothing may light the gap between the cannon and the target from `wave` + 1.3 to `bang`.
- **fa-10:** the talk is before the eye cloth now. As it was from `behind` on, at the new seconds.
- **fa-11:** the house lights a third up on the front rows from `ask` to `show` (three guests, all on the wagon's aisle: v13, v8, v12) and again from `give` to `button`. The machine's own lamps from `cloth`. At `flash` a white flash, and the sparks C1 to C4. From `film` the stage is dark but for the screen. At `back`, which is the film's last frame, a follow spot on the last house-right door, portal 13, contract (-25.7, 5.4, -28.8), and then on the four all the way down the aisle to the stage: they start 0.9 s apart. From `lower` the chest, at (2.4, y, 1.32).
- **fa-12:** a second silk goes up at `again` and falls at `snap`. Until `snap` NO light on it from behind or inside. Nobody comes from behind the black any more.

**Sparks:** `bang` of fa-09 and `flash` of fa-11, as the JSON has them.

**The film in fa-11, `film` to `filmEnd`, 115.2 s now (it was 96):** `company.film(t)`, t 0 to 115.2; `company.filmShow(true)` before the picture is drawn and `filmShow(false)` after it; `company.filmCamera(t)`; `sets.setScene('fa-film', t)` for the set, and its own scene back afterwards. Work light only, every seat empty. The shots change at 21.6 (the three things, close), 52.8 (the lid and the lock), 64.8 (the haul), 79.2 (the haul, from below), 93.6 (the rope made fast), 100.8 (into the lens, and off they run). **It ends at 211.2, and in the same moment the light finds the first of them at the last door:** no gap, and no dark between the two.

**After it, in Jack's order:** they come down the aisle and are all on the stage by 237; at `table` somebody brings the table on, in full light; at `lower` the chest comes down on to it; at `open` it is opened.

**The dock's door** (`vwStore.api.setDoor`, and the house's own black out): in the interval from 13 s to 265 s, and in fa-11 from 0 to 56 s and from 100 to 160 s. The eye cloth is in each time.

**The bows:** the white frame now stays at the middle through the bows and goes off in fa-after, 300 to 322 s.

## The seats over the pit

Nothing to build: the hall keeps a wagon of 85 of its own stalls seats, four rows, under the stalls (`midtown.html`, THE SEATING WAGON). For this show they stand on the orchestra lift at the seating level all evening.
- **On:** `MIDTOWN.vanWezel.lift.run('BOTTOM')`, then `.lift.wagon.run(true)`, then `.lift.run('SEATING')`; or the same by `go()` and `wagon.slide(true)`, which take their time. Off, the same way back.
- **Stop holding the lift at the stage's height** (`wksLift`, for this show): with the wagon on and the show in, the lift was put back up to y 2.557 each time.
- **Where the seats are:** `PIT_SEATS` in `pit.js`, world metres, `{ row, j, x, y, z, th, yaw }`, y the top of a cushion; by rows in `PIT.rows`. The aisle is house right's, clear from x 66.99 to 70.75 (contract -10.0 to -6.25); nothing stands within 0.87 m of the stage.

## The end of the evening (fa-bows, 118 s): what the engine must do

The cues: `off` 66, `front` 71, `bow` 76, `say` 82, `night` 86, `sparks` 88, `black` 92.4, `up` 102.9, `house` 104.4. The JSON already has the two lines, the music's last chord, the sparks' sound and the applause.
- **`CUES['fa-bows']`** in light.js still sends the house up at `c.off`: that has to go, or the lights rise before the good night. Instead: `bows` at 0; the four alone at `front`, 3 s; `dark` at `black`, .05 s; the stage (what stands at the middle of the front lit a little brighter: x 0, z .92) at `up`, 3 s; the house (`after`) at `house`, 6 s.
- **Sparks:** in `sparksAt`, for fa-bows: towers and header (`L1` to `L7`, `R1` to `R7`, `header`) from `sparks` for 4.2 s. A spark burns on for about a second: nothing may be left burning at `black`.
- **The blackout is whole and 10.5 s long:** stage, house, screen, ribbon, emblem, lanterns, the sets' `blackout`, no work light, no follow spot. Not shorter: what is done in it is over 0.2 s before `up`.
- **Speech:** Cass, "This is Now You See Me Live."; Augustin (who is `bell2` by then), "Good night." His own words for this one line: they are not to be changed, and are nowhere else in the show.
- **Then fa-after as it is.** Its chase and its loop start there. The car is driven off from its 14 s, and whoever is still in the wing goes at 48 s.

## For the company

- **Who looks after the card tables** stands at each one's `stand` (the table above), at its lamp end, looking to the auditorium. The first table's is still `FOYER.stand`: world (79.53, 0.875, -42.86), contract frame (2.53, -1.68, -42.86).
- **The card store** (`FOYER.store`, id `foyer card store`): a cupboard against the back of the box office, house right. Middle world (43.49, 0.875, -25.17), 1.30 × 0.46 m, 2.05 high, yaw -2.582. Stand at (42.86, -26.18) looking (0.531, 0.847), clear of its doors. `WW.house.foyer.store.setOpen(x)`, 0 to 1. The open box of packs is on the shelf at 0.98 m.
- **The box they carry:** `WW.house.foyer.box()` gives a new one, `{ group, grips, size, setLevel }`: put `group` in the hands. Its middle is at the bottom, 0.34 × 0.17 × 0.25 m; `grips` are its two hand holes, at each end, 0.10 up. `setLevel(x)` takes the twelve packs out. It goes with the show; take your group out of its parent when you go.

- `plan.js` is pure: `pieceAt`, `VOLUMES`, `ROUTES`, `MARKS`, `SEATS`, `occluders`. Yaw in degrees, 0 faces the house, 90 faces stage left.
- **Where things wait.** From the end seats a bay hides only a wedge just upstage of its leg: at depth d behind the leg, only what is further out than about 7.4 + 3.2 d (first bay), 8.0 + 2 (d - 0.2) (second), or 7.4 + 1.5 d (behind the third or fourth). Everything of ours is parked by that rule, and the check fails if it is not. The frame is the one exception: it is deeper than any bay can hide, and the house has seen it since the first minute.
- Now: the table and the case stage left in the second bay (x -11.3, z 5.0); the cabinet stage left in the first bay until fa-10 and in the third after fa-11; the car and its pallet stage right upstage of the last leg (x 11.7, z 10.72). In fa-12 the car drives round from there, 12.5 s. In fa-11 the Black goes out at 10 s and is in again at 41 s, behind the screen's black, to let the cabinet by.
- The hand props wait on two tables, (12.05, z 0.95) and (-12.05, z 0.95), behind the proscenium wall; the mark `prompt desk` moved there with them (x 11.0). The white things wait in the third bay either side.
- The company's own pad, big door card, paper roll and blue silk replace the set's: taking those four out of the scene breaks nothing (checked).
- Props: `sets.propSet.by[id]` → `{ object, … }`; `sets.setHand([ids])` takes them from the set, then `propSet.at(id, x, y, z, yaw)` or the object itself. What some of them can do: `deck.card(i, x, y, z, rx, ry, rz)` and `.square()`; `orange.state(0 | 1 | 2, gap)`; `blue silk.drape(0..1, level, t)`; `sheet n.fill(0..1, t)`; `tube n.hang(height)`; `teacup.threads(height)`; `paper roll.write([lines])`, `.unroll(0..1)`; `pad.canvas`, `.changed()`; `clipboard n.lift(0..1)`; `lunchbox.lid(0..1)`.
- The table's lower volume is 1.62 × 0.60 × 0.34 (y 0.24 to 0.58), checked against the mesh. The table is 0.88 deep, 8 cm more than designed, to keep the 0.12 m set-back.

## Not built

The clock by the front door, the small door in the skirting (it would stand over an aisle), the big sandwich board outside. No shadows are cast by the rig: its lamps are not lights.

## THE LOAD-OUT AND THE LOAD-IN: the set's half (loadout.js, strike.js; the engine's plan: docs/magic-show-loadout.md)

**Without the set** (`import('./assets/magic-show/loadout.js')`; plan.js's `retime()` first if the set was never built):

- `LOADS`, `LOAD[id]`: the 112 things that roll or are carried: `{ id, name, size: [across, through, high], kg, class, form, to: 'store' | 'under' | 'dock', crew, travel, stack, house, stays }`.
- `loadList()`: the 82 handles: `{ id, where, line, travel, crew, size, weight, class, secret, cloak, into, seconds, says, step, after, sections }`. `line`: the hall's line set, counted from 1. `sections`: boxes in the piece's own frame, for the trusses and the eye.
- `steps()`: the strike in 31 steps: `{ n, id, name, lane, kind, gone, makes: { load: [x, z, yaw] }, seconds, hands, after, level }`, contract places. `FLOOR`: the openings and the platform under the stage, step by step.
- `HOUSE`: the house's decorations, part by part, as boxes in the world's metres (they are painted as one thing: cut by these), and the foyer's tables and cupboard by their ids.
- `pack()`: `{ homes: { id: { level, x, y, z, yaw, rect, on } }, over, rects }`, the world's metres, y the floor it stands on, `on` what it is stacked on. Row by row, each load its own place (`STORE.rows`): **a load may not be given another's place any more** (`SLOTS` in loadorder.js has to be empty). `FILL.deck`, `FILL.under`: the order it is worked out for, bracket by bracket.
- `buildLoads(THREE)`: `group`, `loads[id].group` (its middle on the floor, +z its front), `place(id, home)`, `rest(homes)` all at home in one draw, `move()` one draw each again, `cover(id, u)` a cover going on, `cloak(w, d, h)` a cover of any size for what is taken apart under it, `panels` the hall's floor for the five leaves of the openings, `dispose()`. Unlit, 66,000 triangles all told.

**With the set:** `sets.setLoadout(on)`, `sets.strike(n, u)` (pure: steps before n done, step n at u; `{ step, ready, gone }`), `sets.loadoutT()`, `sets.loadoutParts(id)` the objects of a handle, `sets.loadList()`, `sets.loadoutSteps`, `sets.loads`, and its rows in the set's check.

**Covers, clean through (strike.js):** `strike(n, u)` gives, beside `ready` and `gone`: `covers` `[{ load, k }]` a load's own cover going on (`B.place` it at its step's spot, then `B.cover(load, k)`); `cloaks` `[{ id, size, x, z, yaw, k }]` a cloth over a change (`B.cloak(...size)`, `.set(k)`, contract place); `rolling` `[{ id, x, z, by }]` a piece being pushed; `carried` `[{ id, at, by, grips }]` a thing in hands. Draw all four and nothing of a piece comes or goes in sight; the check's row says so for every step of the pieces. In the step `props` the company's things go first (`company.pack(u)`, called after `strike`; they are all in by 0.67), then the set's own small ones, 0.69 to 0.97 (`CARRY`), on to two carts that are open until then (`camera cart`, `tables`).
**Not covered by that, and the engine's:** what hangs, the lamps, the black floor, the lids and the platform below. `strike` lets them down and then leaves them out; whoever drives it takes them apart by hand from their own objects.
**The great piece goes up first** (step 1): by night its underside is 2.11 over the dock's floor, and carts are up to 2.95; after it there is 4.26.

**Not one object each:** the first truss, the overhead and what stands on the stage's floor are one mesh (`rig`), the legs and blacks another (`black`), all lamps five meshes. `strike` takes them down by themselves; who wants them in lengths cuts by `sections`. In the set's own steps a piece goes and its cart is there: put a cloak over the two of them for that moment.

**FROM THE COMPANY, for its half of the load-out** (company-loads.js; docs/magic-show-company.md, `The load-out`; `company.loadAsks()` gives these):

| load | size | where it is filled (contract) | to | what |
|---|---|---|---|---|
| `card cart` | 1.50 × 1.20 × 2.62 | -8.6, 6.0 | store | eight tall flat things up to 1.31 by 2.29, and four folding stands: too tall for `small stands` and for the door under the stage |
| `board` | 1.42 × 1.00 × 2.30 | -12.9, 5.93 | store | one thing on its own wheels, under a cover |
| `rail 1`, `rail 2`, `rail 3` | 1.50 × 0.60 × 1.90 | -11.0, -9.2, -7.4; y -5.335, z 14.42 (the corridor below) | under | all the clothes: three rails are enough |

**In:** all five are loads now, with 4 cm added for their covers. `chairs` and `small stands` (0.96 deep) do not go through the door below (0.90): they go to the store too. The set's `chair`, its tables and flight case go on `tables`, the camera and the little stand on `camera cart`. `strike` no longer takes any hand prop out of sight while the step runs: they are the company's until it is done.
The threads of number 7 stay on their pipe and go with it in the step `silks`.

**Measured (2027-01-01):** the door under the stage is 0.90 wide and 2.04 high (`DOOR`), and a post of the hall's stands 1.29 inside it, half across: what is longer than 1.25 has to be 0.74 wide at most.
**In and out again:** `FILL` is the order the strike sends them in; `OUT.deck` and `OUT.under` are the same from the end. Row "filled in the strike's order …" of the check (loadfill.js) rolls every load from the door to its place past all that stand there by then: the hall's walls and posts, all The Understudy has there, and below this show's own platform. In a bracket the order is free, if two in one row keep theirs, and a stack is filled from below. What decides most: the time machine's right half leaves the dock first, then the left, and the booths last of the five; `card cart` before `small stands` and `chairs`; the lifter after the box cart (it is the last but the truss carts to come), and the tables last of the first trip down. That is the order of `makes` in `steps()` now.
**The six made below last** (`lids`, `lift one`, `lift three`, `decks 1`, `decks 2`, `stair`): their spot in the step `under` IS their place. Do not move them: a way from a place to itself goes out of the row and back.
**The lane below** (x 71.8 to 73.8, from the door to z 11) is open to the end, all of it.
**The cage** comes down in a closed bag of its own (strike.js, `BAG`), on it from `setLoadout(true)` on, and goes out of sight with it under its standing cloth: nothing for the engine to do.
**Where it all goes:** above, in bay 2, bay 3 to z 7.8, the nook behind bay 2, the spine between them to z 8, and at the apron's far end two long carts with a third in the strip behind them; below, all west of x 71.8 and a wedge in the middle, x 76 to 84, where the platform stood; the great piece where it always hangs, 2.15 higher. The card tables and the arch's cart (.72 wide) go below; the glass cart is .72 wide now, the frame cart .68.
**Nothing of ours stands where The Understudy's own carts go** when it is loaded in or out with this show in the store: the row "nothing of ours stands where …" (loadfill.js, `clash`) has every square they sweep in its three plans, as the engine gave them. If its plans change, that map has to be taken again. Her crew, on foot: the row "nor where its crew walks …" (`walked`) fails for anything of ours on such a square that could stand in a free place and still come in and out in the order, and names what has none. Measured on its people in its three plans: the overhead cart, 0.31 m at one corner, has no better place; two things below are brushed by under 10 cm.
**Covers** are drawn round the whole of the box they are for, never inside it (folds 3 cm outwards at most), and the row "nothing shows through or past the cover it is under" puts every point of the pieces against the cloth over it. A piece that stands from the first as its load will (`still` in `UNITS`) has its own cover on all along.
**It is full.** Above there is room for nothing more, below for two or three cases at most.
