# Working the stage: the fly rails and the props

Jack (2026-12-22): "i want you to make it so i can actually operate the flys and move around props" — all the theatres.

Code: `assets/stagecraft/stagecraft.js` (the kit: the rail's hardware, the fly engine, the props engine, the panels) and
`midtown.html`, banner **WORKING THE STAGE** (each house wired to it, the keys, the hint, the checks). Smaller hooks:
`VWS_FLY` beside `VWS` (the Van Wezel's linesets made movable), `opts.railKit` in `assets/carol-morsani/backstage.js`, and
`api.setHand(ids)` in `assets/understudy/scenery.js`.

## Which houses fly

| House | Fly system | Lines |
|---|---|---|
| The Van Wezel | single-purchase counterweight, locking rail on the stage-left wall **at stage level** (walk to it from the stage-left wing) | 54 linesets; 13 of them carry The Understudy's flown pieces (the concert deck's three sections, the amps, the banner, the dock wall, the LED towers and wall, both trusses, the disco ball, the LED header), the rest the house hang (borders, legs, electrics, shell ceilings, the cyc) or bare battens |
| Carol Morsani Hall | double-purchase, locking rail on the **fly gallery** 8.3 m up stage left (Van Wezel side only) | 53 line sets; with Beetlejuice loaded its flown pieces run as single or married sets (`6+14` the roof, `25+33` the exterior, `17+23` the Netherworld, the sign, show curtain, sky, backdrop, upstage black) |
| House 1 | none: Hamilton flies nothing | — |
| Theatre 2 | none: the Heist flies nothing | — |

Nothing was invented for house 1 or Theatre 2.

## The controls (Walk mode)

| Key | What |
|---|---|
| **F** | at a rope lock: unlock it (the line is then *in hand*) / lock it (once it has stopped). At a prop: pick it up (small) or take hold (heavy: pushed). Holding: set it down / let go. At the foot (or top) of Carol Morsani's caged ladder: climb up to (down from) the fly gallery |
| hold **Q** / **Z** | fly the unlocked line **out** (up) / **in** (down) |
| **R** / Shift+R | turn the held prop 45° |
| **T** | a spike mark under the held prop (the Spikes panel lists them; Remove, Clear all) |
| **Y** | the Flys panel |
| **?** | the help panel ("Stage ?" in the header) |

The bottom hint says what each of these will do for what you stand at or look at; the thing you look at is outlined and named
under the crosshair (no tags over anything).

## The fly engine (`FlyEngine`)

Each line: its number, what hangs on it, its pipe height, its limits (`lo`: the load's bottom on the deck — nothing passes the
deck; `hi`: the high trim), its marks (house trim, working height, low and high trims, the show's own positions), how far out of
balance it is (kg), the depth of its load fore and aft. By hand it runs at a hand speed (a balanced set ~1 m/s; out of balance
quicker the heavy way, dragging the other), easing up and down at 0.9 m/s², and stops softly on the next mark (press again to go
past it). A line will not fly into a neighbour whose load stands in its path fore and aft (`fouls`: it stops and the row says so);
anyone under a moving load is called **HEADS!** on screen and on its row (the player, the actors, the companies and crews, four
times a second). The loads sway a little as they start and stop (a pendulum of the load's length, settling in ~10 s): the Van
Wezel's house hang in its shader, Carol Morsani's goods by their group.

The Van Wezel's linesets are one merged mesh still (one draw): each vertex carries its lineset and how much of the travel it
takes (`fly` attribute; the lift lines stretch to their loft blocks), moved by `uFly[i]` in `vwStageMat.vc`. `?flys=0` builds the
old static loft.

## The fly panel

Every line set of the house you are in: number, what is on it, its height now (feet and inches; a show piece's is its bottom's
height over the deck — its rigging is the show's own), in hand or the show's, In / Out / Stop / to a mark, *Show position for
cue…* where the show gives positions (the Understudy's are Act One, the changeover's times and Act Two; Beetlejuice's in and
parked), *Give back*; a speed slider for runs; tick rows and run them together (In, Out, Stop, to a trim); *Give all back to the
show*.

## Props (`PropEngine`)

Tagged from each show's own data, flown pieces never:

- **The Understudy** (Van Wezel): its scenery's tracked pieces that are plainly props or rolling pieces — carried: the truss
  posts, the cone, the guitars and bass, the wedges, pyro pots, the mic stand, the gong, the house's coils, sign, trunks, mixer,
  confetti cannons, the ladder, road case 5b; pushed: road cases 1–6, the costume rack, the prop table, the clutter, the tool cart,
  the hand truck, the pallet, the work lights, the drum kit, both keyboards, the three wagons, the house's flight cases, racks,
  work lights and the FOH desk — and its blocking's own props.
- **Hamilton** (house 1): its blocking's props (chairs, stools, boxes, crates, lanterns, buckets and hand props carried; tables,
  desks, benches and the street lamps pushed).
- **The Heist** (Theatre 2): its show file's props (carried).
- **Beetlejuice** (Carol Morsani): its rolling pieces (the closet, the bedroom, the graveyard pieces, the hills) pushed, once the
  show is loaded (the house wagon and the attic are room-size tracked scenery and are not movable).

Carried things ride in front of you at hand height (a tall one held low) and come off walls rather than through them; pushed ones
stand on the floor under their whole footprint, slow you to ~1.2 m/s and turn with you; an edge, a step or a drop stops you. Set
down: on the highest surface under its footprint, upright; refused if nothing is under it, if it would hang off an edge, if it is
more than 0.6 m below your feet (off the stage into the house: carry it down the steps), or if something is standing in its
footprint. One set on the Van Wezel's pit lift rides it.

Moved props are solid to the walk (their turned boxes join BUILD MODE's `builtHit`); their old place in the collision grid is
passed through (its triangles ghosted) until the grid is built again.

## Manual against the show

A line or a prop taken by hand is **in hand**: every frame, after every show's own tick, it is put back where the hands left it,
and if the show wrote a new place for it that is noted as where the show wants it now. The Understudy's pieces in hand are left out
of the act's merge (`api.setHand`, one re-merge when the set in hand changes). *Give back* flies a line to the show's position at
fly speed; *Put everything back* glides the props home (1.2 s).

- **The load-out** (the Van Wezel's Set row): as it starts, every line and prop in hand is given back to the show first (a line
  at fly speed, a prop gliding), and the hint says how many.
- **The night reset**: the night crew put the Van Wezel's props and lines in hand back (and say so).
- **The interval changeover**: works round what is in hand (pieces in hand stay where you left them; the hint says so); give them
  back and the crew's track has them again.
- **Across the portal's reload nothing is kept**: walking over and back finds the show's own stage (cheap to keep would have
  been the heights only; the props' places depend on whole merges, so it was left out).

## Checks

`MIDTOWN.flys.check()` and `MIDTOWN.props.check()`, rows `flys` and `props` of `checkAll()`.

- flys: every line set of each house with a fly system listed (54, 53; none in house 1 or Theatre 2); every line run alone by its
  own steps from its low trim to its high trim and back (or stopped short where a neighbour's load is in the way — counted, never
  through); no load through the deck; a line in hand left alone while the show writes its own place (noted), then given back at
  fly speed; the load-out's call gives a line in hand back.
- props: tagged props of this side (the check visits house 1, Theatre 2, the Van Wezel's stage and Carol Morsani's to build
  them, then puts the camera back); every one picked up and carried, set down on the floor under it (its place or within 3 m),
  nothing floating, put back home; one in hand left alone while the show moves it; the load-out's call puts it back.

## Round two (2026-12-22, `backstage-detail`): what round one left

- **The outline is the thing's own silhouette** (an inverted hull: each of its meshes drawn again, back faces only, pushed out
  1.1 cm along their normals, with one shared material; the geometry is shared, its world matrix taken at draw time so a carried
  thing's outline never trails it). Over 400 meshes keeps the box. Its shader is warmed by an empty triangle from the first frame.
- **The hand's work light**: one warm `PointLight` (`stagecraft: the work light on what you handle`) over your shoulder, dark until
  you hold something, eased in on the frame's dt to 10 cd carried, 24 cd pushed (`MIDTOWN.props.fill`). It is in the scene from
  the first frame (a light added later recompiles every lit material). A wagon pushed into the dark wing reads; nothing goes white.
- **Carried things are centred on their bulk**: the centre of their vertices over a quarter of their height (a guitar's case and
  lead lying beside its stand no longer pull it off centre). Pushed things keep the box's centre.
- **A prop in a performer's hands is not yours**: a blocking prop with a carrier (hand, pair, side, front) or a Heist prop with a
  holder says so on the look line and the hint ("… is in her hands — it is in the scene: not yours to take"); F and
  `MIDTOWN.props.take` refuse it. `MIDTOWN.props.inUse(key)`.
- **No hitch on taking an Understudy piece**: the set used to merge its look again round what is in hand (~150 ms every new hand
  set, measured; not only the first). Now each merged mesh records its pieces' vertex ranges, and a piece in hand is cut out of the
  look by a second geometry that shares the merged buffers (nothing uploaded) and whose groups skip its ranges. Taking one costs
  ~1–8 ms.
- **Show pieces on sane battens**: a show piece's box runs up its own rigging past the grid (to 37 m), so its pipe is now the
  lineset's batten `off` over the piece's bottom, chosen so the highest the show flies it puts the batten at the house's high trim
  (grid − 1.25 m): nothing above the grid. The lineset's own house batten (it was parked at its old trim forever) now rides as that
  pipe. The trims set (over the deck): concrete deck sections 29′ 10″…74′ 1″ (batten 9.09 m over the piece); the console logs
  every line's (`the Understudy's flown pieces on lines — …`).
- **Fouls named before you run**: each Flys row says where the line would stop each way and on what — "▲ out fouled by THE DOCK
  WALL at …" — and a line stopped by one says "stopped: fouled by <piece> (line n)"; the toast says the height it stopped at.
- A pushed prop is never stepped back across a jump (a view or the ladder moved you): the push's "back to last frame" only applies
  within a metre.

## Not done / weak

- Nobody has worked it by hand at real speed; the motion (the ease, the sway, the soft stops) was judged from numbers.
- The Understudy's pieces' own rigging lines still run up out of sight past the grid (the scenery's, as built); their battens
  are the linesets' own now (round two).
- The Van Wezel's dock wall stands across many lines' paths in Act One, so most battens at stage right stop on it (realistic; the
  panel names it, round two).
- BACKSTAGE DETAIL (round two's Part B: the fly floor's surroundings, the wings' dressing, the stage manager's desk, house by
  house) was not built in this round: the before pictures of the Van Wezel's wings are in `.claude/progress-shots/today/
  backstage-before-vw-*.png`.
- Carol Morsani's caged ladder is climbed by F (a short climb), not walked.
