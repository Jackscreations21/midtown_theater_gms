# The escape rooms: what a room module must be

For whoever builds rooms 1 to 8 and 10. The contract is fixed: things may be **added** to it, nothing will be renamed or taken away. The reference
room is `assets/escape-rooms/rooms/09-the-half.js`. The framework (the shell, the clock, the hints, the hand and the look line, the inventory, visitors, reset,
take-out and put-in, the monitors) is **not** yours to write: you make the set, say how each mechanism moves, and say what can be touched.

| File | What it is |
|---|---|
| `assets/escape-rooms/rooms/NN-name.js` | **your module**, named by the room's `id` in `rooms.json` (`01-the-leading-lady.js`, …) |
| `assets/escape-rooms/rooms.json`, `complex.json` | the data. Do not edit; if a room's data is wrong, say so in your report |
| `assets/escape-rooms/kit.js` | materials, shaped geometry, prints, lamps, screens, the shell. Import nothing else but this (three comes in `ctx.THREE`) |
| `assets/escape-rooms/engine.js` | the puzzle machine, the reset, the take-out and put-in (you never import it: it is `ctx.game`) |
| `escape-room.html?room=NN` | the test page: your room in its shell, playable, with buttons for every animation |

Do not edit `midtown.html`, `kit.js`, `engine.js`, `play.js` or `escape-room.html`. If you need a helper the kit lacks, write it in your module.

---

## 1. The shape of it

```js
export const meta = { number: 9, id: '09-the-half', version: 1 };

export async function build(ctx) {
  const { THREE, kit, game, data } = ctx;
  // … make the items …
  await kit.ready();                         // textures in
  return { group, pieces, items, mechanisms, inputs, controls, props, finale, update, check, dispose };
}
```

`build` makes everything it will ever need (no meshes, materials or textures made later: a new material in play freezes a frame). It must not touch the page
(`document` only for canvases), must not use `setTimeout`, `setInterval`, `requestAnimationFrame`, `Date` or `Math.random` (use `ctx.rnd()`), and must not add THREE lights
(see 4).

### `ctx`

| | |
|---|---|
| `THREE` | three 0.160 |
| `kit` | this room's own kit (section 3) |
| `data` | the room's entry of `rooms.json` (`data.items`, `data.puzzles`, `data.props`, `data.pieces`, …) |
| `shell` | `rooms.json`'s `shell` |
| `game` | the puzzle machine (section 5) |
| `detail` | `1` the full room, `0` the cut-down one for the monitors. The kit already makes everything coarser at 0; skip your small clutter with `if (ctx.detail)`. **All mechanisms, inputs and pieces must exist at both** |
| `rnd()` | seeded random numbers 0…1, the same every load |
| `sfx(name, { gain = 1, rate = 1, at: [x,y,z] })` | a made sound: `click thunk clunk chime ding bell buzz whirr ratchet creak slide drop splash hiss steam wind rain thunder motor door paper coin beep blip fanfare applause knock glass spark heartbeat`. Silent if unknown. `const h = ctx.sfx.loop(name, { gain })`; `h.set(gain)`; `h.stop()` |
| `tone(freq, seconds, { type = 'sine', gain, at })` | one note |
| `say(text, seconds)` | a caption at the foot of the player's screen (a voice, a radio) |
| `read({ title, w, h, draw(g, w, h) })` | opens a page, card or plate large on the player's screen, drawn on a 2D canvas `w × h` px, closed with E or a click. Use it for **every** clue that has to be read |
| `toast(text)` | one short line by the look point ("It is stiff.") |

---

## 2. The frame, the stations, the items

**The room's frame** (metres): x = 0 is the wall on your **right** as you walk in, x = 6 the left; y is up from the floor; z = 0 the hallway wall, z = 7 the service wall with the
hatch. Pipe grid at y 3.20. The framework places and turns the whole group; you always work in this frame.

**The 19 stations.** `kit.station(id)` gives `{ id, type, x, y, z, ry, max, … }`. An item is built in its **station's own frame**, which is always the same way round:

> origin at the middle of the item's foot (for a wall item: **on the wall**), **+z out toward the person facing it, +x to that person's right, +y up.**

So everything is modelled as you would look at it, whichever wall it ends on. `kit.item(id)` returns an empty `Group` for the item with that id in `data.items`, already placed and turned.

| Station | Kind | origin (x, y, z) | turned (ry) | Largest w × h × d | Built toward |
|---|---|---|---|---|---|
| R1 | wall panel | 0, 0, 1.7 | +90° | 1.2 × 2.1 × 0.45 | +z, from the wall |
| R2 | window | 0, 0, 3.5 | +90° | 1.2 × 2.1 × 0.45 | (may also go 0.45 behind the wall, z −0.45 … 0) |
| R3 | wall panel | 0, 0, 5.3 | +90° | 1.2 × 2.1 × 0.45 | |
| L1 | wall panel | 6, 0, 1.7 | −90° | 1.2 × 2.1 × 0.45 | |
| L2 | window | 6, 0, 3.5 | −90° | 1.2 × 2.1 × 0.45 | (as R2) |
| L3 | wall panel | 6, 0, 5.3 | −90° | 1.2 × 2.1 × 0.45 | |
| B1 | wall panel | 0.95, 0, 7 | 180° | 1.2 × 2.1 × 0.45 | |
| B2 | wall panel | 5.05, 0, 7 | 180° | 1.2 × 2.1 × 0.45 | |
| H | hatch face | 3, 0, 7 | 180° | 2.4 × 2.4 × 0.15 | light dressing only |
| F | wall panel | 3, 0, 0 | 0° | 2.0 × 2.1 × 0.35 | |
| U1 | floor unit | 1.9, 0, 1.7 | 180° | 1.2 × 2.1 × 0.8 | centred: z ±0.4. Its front faces the hallway |
| U2 | floor unit | 4.1, 0, 1.7 | 180° | 1.2 × 2.1 × 0.8 | |
| U3 | floor unit | 1.9, 0, 5.3 | 180° | 1.2 × 2.1 × 0.8 | |
| U4 | floor unit | 4.1, 0, 5.3 | 180° | 1.2 × 2.1 × 0.8 | |
| T | table | 3, 0, 3.5 | 180° | 1.8 × 1.2 × 0.9 | centred |
| C1 | ceiling | 3, 3.2, 3.5 | 180° | 1.0 × 1.7 × 1.0 | **downward**: y from 0 to −1.7 |
| C2 | ceiling | 3, 3.2, 5.3 | 180° | 1.0 × 1.7 × 1.0 | |
| C3 | ceiling | 3, 3.2, 1.7 | 180° | 1.0 × 1.7 × 1.0 | |
| P | floor hatch | 3, 0, 1.7 | 180° | 0.8 × 0.4 deep × 0.8 | **downward**: y from 0 to −0.4; what rises out of it may stand up to 1.2 m |

A floor unit that should face the other way: `kit.item(id, { face: 'back' })` (turned 0°, its front toward the service wall). An item's `size` in the data (and `base`, its foot off the floor) is the
most it may fill at rest, moving parts may swing 0.35 m further, but not into a neighbour. Anything a person must touch is 0.5 to 1.9 m off the floor (floor hatches excepted).

**The nine pieces.** `data.pieces` lists what rolls away together. `kit.pieces()` returns `{ [pieceId]: Group }`, all at the room's origin, and `kit.item(id)` puts each item into its piece by itself.
The framework takes a piece apart: it lifts each **item group** off its station on to the wagon (which it draws) and rolls the wagon off. So:

- everything belonging to an item is a child of that item's group. Nothing of yours hangs directly on the room but what `kit.piece('…')` or `kit.loose` holds;
- the walls: `kit.skins({ … })` makes the sixteen wall skins and files them in the two `skins-…` pieces;
- the floor cloth, ceiling and door dressings: `kit.softGoods({ … })` files them in the `soft-goods` piece (a room whose data names that piece otherwise: the kit finds it);
- hand props lie in `kit.loose` or inside an item. They go into the crates at a take-out: the framework hides `kit.loose`.
- a pose of your own on the wagon, if the automatic one looks silly: `itemGroup.userData.packed = { pos: [x,y,z], rot: [rx,ry,rz] }`, on the deck's frame (its middle, deck top y 0, long side along x).

```js
kit.skins({
  // one painter a wall, or one for all: a material key and colour, and what is painted on it. u runs 0…W along the wall to the viewer's right, metres; y up
  all:   { mat: 'brick', c: '#7d4336', dado: { h: 1.0, mat: 'wood', c: '#3a2a20', cap: '#5a4030' } },
  right: { mat: 'plaster', c: '#c8b79a', add(b, W, H) { b.box('wood', [W, 0.08, 0.03], [W / 2, 2.6, 0.015], { c: '#40301f' }); } },
  // left, back, front likewise. The door and hatch openings are left out by the kit
});
kit.softGoods({ floor: { mat: 'planks', c: '#6b5238' }, ceiling: { mat: 'plaster', c: '#d8d0c0', y: 3.12, beams: true }, entry: { c: '#4a3626' }, exit: { c: '#4a3626' } });
```

`entry` and `exit` also take **`leaf(b, w, h)`**: what hangs on the door itself (a vault wheel, a round lock), built like an item: x 0 in the middle of the leaf, y up, +z into the room. It swings with the door and comes off with
the dressings. `ceiling: { open: true, add(b, W, D, y) }` hangs things from the bare grid with no ceiling.

`ceiling` may be left out (the black pipe grid shows). Leave holes for `C` items with `ceiling.holes: ['C1']`.

---

## 3. The kit

**Everything is drawn with the kit's own shader**: one program for all rooms, lit by the room's own lamps (section 4), so the look is the same in the test page and in the game. Do not make
`MeshStandardMaterial`s: in the game they would be lit by the theatre's rig.

### Materials: `kit.mat[key]`

`wood planks walnut oak ply painted plaster brick concrete stone steel iron corrugated brass copper gold chrome rust metal fabric velvet leather carpet rubber plastic gloss enamel paper card glass water skin glow print`.
A builder colours each part by vertex (`{ c: '#hex' }`) over light grey scans. **All of a builder's solid materials merge into one mesh** (glass, water, glow and prints are one each), so use as many as you like: what costs a draw is a separate moving part. `kit.material(key, { c, rough, metal, glow, map, side, opacity })` clones one
when a part has to change by itself (a lamp, a tinted glass): `m.set({ glow: 0.8, c: '#ffcc66', opacity: 1 })` at any time, free.

### Geometry: `const b = kit.builder()`

Sizes and places in metres; a place is the part's **middle**; `opts = { c: colour, r: bevel radius, rot: [rx, ry, rz] (radians), seg, uv: scale }`. Every box is bevelled by default (6 mm).

| Call | |
|---|---|
| `b.box(mat, [w,h,d], [x,y,z], opts)` | a bevelled box |
| `b.cyl(mat, [rTop, rBottom, h], [x,y,z], opts)` | upright cylinder or cone; `open: true` no ends |
| `b.lathe(mat, [[r,y], …], [x,y,z], opts)` | turned work: legs, knobs, vases, bells, lamps |
| `b.tube(mat, [[x,y,z], …], radius, opts)` | pipe, rope, cable along a smooth curve (`closed`, `straight: true`) |
| `b.torus(mat, [R, r], [x,y,z], opts)` | rings, rims, wheels (`arc`) |
| `b.sphere(mat, r, [x,y,z], opts)` | `scale: [sx,sy,sz]` |
| `b.extrude(mat, [[x,y], …] or THREE.Shape, depth, [x,y,z], opts)` | a cut-out with bevelled edges (`holes: [[…]]`), its back at the given z |
| `b.moulding(mat, [[d,h], …], [[x,y,z], …], opts)` | a profile run along a path: frames, cornices, skirtings |
| `b.frame(mat, [w,h], [x,y,z], { c, bar, depth })` | a picture or door frame, mitred |
| `b.cloth(mat, [w,h], [x,y,z], { c, folds, depth })` | hanging folds, top at the given y |
| `b.wheel(mat, R, [x,y,z], { c, spokes })` | a spoked handwheel facing +z |
| `b.screws(mat, [[x,y,z], …], r)` | screw heads and rivets facing +z |
| `b.book([w,h,d], [x,y,z], { c })`, `b.books(width, [x,y,z], { h, d })` | one, a row |
| `b.print(name, [w,h], [x,y,z], opts)` | a printed thing from the print page, facing +z |
| `b.geo(mat, geometry, [x,y,z], opts)` | any geometry of yours |
| `b.at(x, y, z, ry = 0, fn)` | runs `fn()` with everything moved and turned |
| `b.into(group, name)` | merges to one mesh a material, adds it to `group`, returns the small group (→ `kit.mesh` count) |

A part that moves gets its own builder and its own small `Group` (a **pivot**): make the group, `position` it at the hinge, build round its origin. `kit.pivot(parent, [x,y,z], b => { … })` does it.

### Prints, screens, lamps

- `kit.print(name, wpx, hpx, (g, w, h) => { … })`: draws once on the room's print page (1024², or `kit.printPage(2048)` first). Used by `b.print(name, …)`. `kit.font.serif | sans | mono | hand | deco | stencil`.
- `kit.screen(wpx, hpx, [w, h])` → `{ mesh, draw(fn) }`: a small canvas that changes in play (a dial's figure, an arcade screen). Redraw only when it changes, at most 512 × 512; at most three a room.
- `kit.lamps(parent, [{ p: [x,y,z], r, c }], opts)` → `{ set(i, k, c) }`: any number of little bulbs in two draws, each with its halo, 0…1.
- `kit.pool(parent, { p, r, c, normal: 'up'|'z' })` → `{ set(k, c) }`: a soft pool of light on a floor or wall. `kit.beam(parent, { p, to, r0, r1, c })` → `{ set(k, c), aim(p, to) }`: light in the air.
- `kit.smoke(parent, { p, size: [w,h,d], n, c })` → `{ set(k), tick(dt) }`: soft mist.
- `kit.contact(parent, [w, d], [x, z])`: the shadow under a standing thing. **Every** item on the floor gets one (`kit.item` adds it for `U`, `T` and wall items with foot at 0; `{ contact: false }` to refuse).
- `kit.hit(parent, [w,h,d], [x,y,z])`: an invisible box to look at, for a control.

### Textures

Those of the kit are shared by every room and cost you nothing. No downloads of your own: if a room cannot do without one, ask first.

---

## 4. Light

No `THREE.Light`. A room has **eight** lamps of its own, in the room's frame, shaded per pixel for diffuse and shine:

```js
kit.ambient('#39424f', '#1a1512', 0.5);                     // sky, ground, level: the light everywhere
const lamp = kit.light({ at: [3, 2.4, 3.5], c: '#ffcf8f', k: 1.2, range: 5 });                    // a bulb. k = brightness at 1 m
const spot = kit.light({ at: [0.2, 3, 3.5], to: [4, 0, 3.5], c: '#ffffff', k: 2, range: 8, cone: 28, soft: 0.4 });   // a spot (cone: half angle, degrees)
lamp.set({ k: 0.4, c: '#ff0000', at: […], to: […] });       // any time, free
```

With no light on, a wall at ambient 0.5 reads as a dim room. Aim for a room you can always walk about in: nothing a player must find may sit in black. No flashing faster than 3 a second. The framework
adds the working light (full, white, during reset, take-out and put-in, and when the exit button is pressed) by itself.

---

## 5. The game: puzzles, inputs, props

`ctx.game` is made from `rooms.json`. A puzzle goes `waiting → ready → solving → done`: it is **ready** when all its `needs` are met (puzzles done, props available), **solving** while its effects play, then **done**, which
makes what it `unlocks` ready. You never track this yourself.

| Call | |
|---|---|
| `game.state(id)` | `'waiting' | 'ready' | 'solving' | 'done'` |
| `game.value(id)` | the input's present value |
| `game.set(id, value)` | the player has set it so. Judged at once; a right answer solves |
| `game.push(id, x)` | add to a sequence. A wrong beginning is a mistake: the value empties, `wrong` runs |
| `game.toggle(id, x)` | in or out of a set (`switches`, `subset`, `place`, `presses`) |
| `game.clear(id)` | back to `initial` |
| `game.submit(id)` | judge now, for inputs with `judge: 'submit'` |
| `game.hold(id, part, on)` | for `hold` puzzles: a player's hand is on (or off) one of the parts. The framework adds companions, and the sprung wedge when he is alone, so all parts can be on. Runs its seconds, then solves |
| `game.can(id)` | ready (or, for scenery, always) |
| `game.has(prop)`, `game.take(prop)`, `game.use(prop, puzzleId?)`, `game.drop(prop)` | the player's pockets. `prop` is an id in `data.props`, or `'id.part'` for one of several (`'sixprops.teapot'`) |
| `game.selected(prefix)` | what is in his hand: the last thing taken, or the one whose number he pressed (`'jars'` → `'jars.falcon'`), or `null` |
| `game.teamName` | the team's name in capitals, when there is a team |
| `game.propState(prop)` | `'hidden'` (its puzzle not done), `'home'`, `'held'`, `'used'` |
| `game.on('solve' | 'done' | 'wrong' | 'ready' | 'input' | 'prop' | 'reset' | 'state', fn)` | to listen |

An input on a `waiting` puzzle is refused (the framework says so); solved ones ignore input.

**`inputs`**, one entry for every puzzle:

```js
inputs: {
  patching: {
    initial: [0, 0, 0, 0, 0, 0],          // what an untouched one is (default: per type, below)
    show(value, { solved, instant }) { … },   // pose the thing to match the value. Called on every change, on reset, and with the answer when a visitor or the game master solves it
    judge: null,                          // or (value) => true/false when the data's own answer is not a plain match; or 'submit'
    wrong() { … },                        // a mistake (a buzz, a rattle). optional
    work(k, t) { … },                     // optional: visitors are at it, k 0…1 through; fiddle with it
  },
}
```

| Type in the data | Value | Default judge |
|---|---|---|
| `code`, `letters`, `count`, `turns`, `dial`, `choose`, `clock`, `key`, `read` | the value itself (a string or number) | equal (as strings) |
| `order`, `grid`, `match`, `words`, `align` | the array or object, whole | deep equal |
| `sequence`, `rhythm`, `path`, `jugs` | an array that grows with `push` | equal; wrong at the first wrong step |
| `switches`, `subset`, `presses` | an array of what is on, any order | same set |
| `place` | an array of the props or parts placed, any order | all there (parts: give `parts: ['teapot', …]` in the input's entry) |
| `hold` | an array of the parts held | by the framework |
| `play` | `null` | you call `game.set(id, true)` when it is won |

**`mechanisms`**, one entry for every `solve.effects[].mechanism` of the room, **a pure pose**:

```js
mechanisms: { propsDrawer(k, { dir, t }) { drawer.position.z = 0.32 * kit.ease(k); } }   // k 0…1: from its `from` to its `to`
```

It is called with any `k` in any order (played, wound back by the reset, or jumped to when he skips the clock): it may not depend on the call before, and `k = 0` must be exactly the reset room. Sounds go in
`cues: { propsDrawer: [[0, 'slide'], [0.95, 'thunk']] }` (fraction, sound), which only sound when it really plays.

A cue is only heard, never needed. Something that turns by itself or keeps a small state the reset must not compare (a crank's angle, a swung mirror): `group.userData.free = true`; put it back yourself in
`inputs.<id>.show` when it is called with the initial value and `instant`.

**`props`**, one entry for every `data.props`:

```js
props: {
  sixprops: { parts: { teapot: { object, label: 'teapot' }, … } },
  plan: { object, label: 'the rig plan', icon(g, w, h) { … }, read: { title, w, h, draw } },
}
```

The framework shows and hides `object` by its state (`hidden` and `held`: not drawn; `home`: at its starting place). When `used` it is hidden too unless you give `used: object2` (the thing in its new place) or draw it in `inputs.show`.
`icon` draws it 96 × 96 for the pocket at the foot of the screen (else its label is written). A held prop with `read` can be opened from the pocket (keys 1 to 9).

**`controls`**, everything that can be touched:

```js
controls: [
  { id: 'lead-1', puzzle: 'patching', object: mesh, label: 'Lead 1', hint: 'plug it in',     // object: a mesh, a group, or kit.hit(…)
    press() { … } },                                       // E or click
  { id: 'crank', puzzle: 'storm', object: hit, label: 'Wind machine', hint: 'hold to crank',
    hold(dt, seconds) { … }, release(seconds) { … } },     // while E or the button is down
  { id: 'dial', puzzle: 'sonar', object: hit, label: 'Bearing', drag(dx, dy) { … }, wheel(n) { … } },   // held and moved (pixels), or the mouse wheel
  { id: 'teapot', prop: 'sixprops.teapot', object: potHit },                                           // a prop to pick up: nothing else needed
  { id: 'card', object: cardMesh, label: 'A card', read: { title, w, h, draw } },                      // something to read
]
```

`label` may be a function. `when: () => bool` hides a control. `reach` (metres, 1.8 by default). Name what a thing **is**, never what to do with it ("Six small switches", not "Switches for 37"); `hint` only the plain verb.
Every puzzle must be solvable with the mouse and E alone, by one person. **Give every control a solid target at least 6 cm across.**

**`finale(t)`**: a pure pose, `t` seconds from 0 to `data.finale.seconds`; `finale(0)` is "not begun", and stays at the last value until the reset. `finaleCues: [[1.0, 'creak'], …]` in seconds.

**`update(dt, { time, state, seen })`**: idle life only (a flame, a tick), a few dozen operations. Nothing in it may be needed for the pose.

**`work`** (optional): where visitors stand for each puzzle, else the framework stands them before the item:
`work: { storm: [{ at: [x, z], face: [x, z], pose: 'crank' }, …] }`, poses `stand point reach crouch crank read hold think cheer`.

---

## 6. What `build` returns

| | |
|---|---|
| `group` | `kit.group` (holds the pieces and `kit.loose`) |
| `pieces` | `kit.pieces()`: the nine set pieces by id |
| `items` | `kit.items`: the item groups by id |
| `mechanisms`, `cues`, `inputs`, `controls`, `props`, `finale`, `finaleCues`, `work`, `update` | as above |
| `reset(t)`, `takeOut(t)`, `putIn(t)` | **optional** hooks, `t` 0…1, called beside the framework's own animation, for something it cannot know (a flag comes down) |
| `onDoor(which, open)` | **optional**: `'entry'` or `'exit'` has begun to open, or is shut (the green button opens both at any time; whatever hides a way out must clear it) |
| `check()` | `() => kit.check(ctx, room, extraRows)`: the kit's own checks and any `{ name, pass, detail }` rows of yours |
| `dispose()` | `() => kit.dispose()` |

The framework adds to what you return: `room.solve(puzzleId)`, `room.setState(state)`, `room.game`, `room.transport`. You write none of these.

## 7. Budgets

| | Full (`detail` 1) | Monitor (`detail` 0) |
|---|---|---|
| Triangles | 110,000 | 40,000 |
| Draw calls (all of the set in view, at rest) | 180 | 180 |
| Textures of its own | one 2048² or two 1024² pages, and three small screens: 24 MB on the card | the kit halves them |
| Lamps | 8 | 8 |
| `build` | under 1.5 s on Jack's laptop | under 0.5 s |
| `update` + mechanisms | under 0.3 ms a frame | |

## 8. The look

Jack finds blocky, plain 3D disappointing. Bevels (they are on by default), real turned and bent shapes, more than one colour in every object, wear, dust, handwriting, screws, cables, the small clutter in the room's `look.detail`.
No real brands, logos, titles or people. Times on anything are 12-hour ("7:30 pm"). Text on clues must be right: it is the puzzle.

## 9. Testing

```
python -m http.server 8080        # in the repository's root
http://localhost:8080/escape-room.html?room=9
```

Walk with W A S D and the mouse (drag, or click to lock), E or click to use, Esc to let go. The panel: solve any puzzle, solve all, the finale, reset, take out, put in (with a speed slider and a scrub bar), hint, both cameras, the eight lamps, triangles and
draws, and **Check**. From the console or a script: `ESC.room`, `ESC.game`, `ESC.check()`, `ESC.solve('id')`, `ESC.solveAll()`, `ESC.finale(t)`, `ESC.reset(k)`, `ESC.transport('out', k)`, `ESC.cam(1 | 2 | [x,y,z], [x,y,z])`, `ESC.play('controlId')`
(works a control as a player would), `ESC.ready` (a Promise). `?room=9&detail=0` is the monitors' version, `&shell=0` leaves the shell out, `&ui=0` hides the panel for pictures.

**Done** means: `ESC.check().pass` is true at both details; every puzzle solved by its controls (a list of `ESC.play` calls that wins the room, exported as `export const walkthrough = [ 'teapot', 'umbrella', ['crank', 5] /* held 5 s */, … ]`, which
the check replays); solved, reset and solved again the same; looked at from the door, the middle and both cameras at full size; no errors in the console.
