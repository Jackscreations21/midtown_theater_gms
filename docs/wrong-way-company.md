# Wrong Way: the company (`assets/wrong-way/company.js`, `assets/wrong-way-choreo.json`)

Who is on, in what, where, doing what, at every second of every item of `assets/wrong-way-show.json`, the scene changes and the
curtain call. The script is `docs/shows/wrong-way-script.md`. Watch it without the game: `wrong-way-blocking.html` (a ground plan
with names over the same moment in three dimensions; `?scene=ww-03&t=86&sets=1`). Check it: `node tools/wrong-way-choreo-check.mjs`.

It has its own player. The page's choreography player was not used: it wants coordinates and the Understudy's clock, and this
show places people by the sets' marks and runs on its own clock.

## Wiring

```js
const co = await (await import('./assets/wrong-way/company.js')).build({ THREE, marks: { act1, act2 }, sets: { act1, act2 }, people });
stageGroup.add(co.group);                 // the same frame as the sets' groups: no turn, no scale
co.setScene(id, t);                       // after the sets' setScene; t runs on past an Act One item's end through the change; 'intermission' is nobody; 'curtain-call' 0…40
co.holds  // [{ prop, who, hand }] in somebody's hands now: the player must not take these;  co.rests  // [{ prop, mark }] put down now
co.costumes                               // the costume file, ids prefixed 'ww-', in the page's own format
```

`marks` and `sets` are optional (the marks files are fetched if missing). `update(dt)` does nothing: every pose is a function of
`(id, t)`. `check({ index, show })` returns `{ pass, rows }`.

### `people`: the page's bodies

Without it, plain figures in the costumes' colours are made here. To use the page's own (this is what Theatre 2 and Beetlejuice do):

```js
Object.assign(COS.d.costumes, co_costumes.costumes);            // import { costumesJSON } from company.js, before build
Object.assign(COS.d.bodies, Object.fromEntries(Object.entries(co_costumes.bodies).map(([k, v]) => ['ww-' + k, v])));
const people = { make(id, { name, color, body }) {
  const P = { id: 'ww-' + id, name, color }, group = new THREE.Group(), B = rigBody(P); B.name = 'body'; group.add(B); group.userData.body = B; P.obj = group;
  B.scale.set(body.build[0], body.build[1], body.build[0]);
  return { group, parts: B.userData.parts, dress(k) {            // k: 'ww-annie-82' …
    const L = cosLook(k); for (const d of RIG.parts) B.userData.parts[d.name].geometry = L.geo[d.name];
    for (const s of COS_SLOTS) { const m = B.userData.pieces[s], g = L.pieces[s]; m.geometry = g || cosEmpty(); m.visible = false; }
    cosSkin(P, B, B.userData.parts, L, undDayMat()); } };
} };
```

`after(state, t)`, if the returned body has it, is called once it is posed (faces, fingers). This snippet has not been run in the page.
The 44 looks should be skinned before the show is seen, one a frame (THE WARM-UP in the Beetlejuice company).

## The file

`scenes[id]`: `seconds`; `cast[who] = { path, track }`; `lines` (`[start, end, who, to whom]`, one a line of the spoken index);
`holds` (`[prop, who, from, to, hand]`); `rests` (`[prop, mark, from, to]`); `dog = { path, track }`.

- **path** `[leave, arrive, place, { v: [places on the way], f: facing, off: 1 }]`. A place is a mark's name or `[name, dx, dz]`
  (metres from it); `item/name` is another item's mark. A moved mark moves people with it; walk times were set at the last build.
- **track** `[from, move, look, speed]`: what the body does until the next row, and whom or what the head turns to.
- **moves** are keyed poses in the page's channels (`docs/understudy-choreo-format.md`). `seat` is the seat height it was made at;
  the player fits it to the mark's. `~s` is the pose speaking with the head, `~t` with a hand. The band's playing is worked out from
  `beats[id]`.

It is generated: edit `tools/wrong-way/act1.mjs`, `act2.mjs`, `moves.mjs`, then run `node tools/wrong-way-choreo.mjs`.
Do the same after a set helper moves marks.

## Rules this file keeps

- Both Annies are adult bodies. Young Annie at twelve is a big sweatshirt, small poses and nothing else. Whoever sits in a skirt has
  its cloth laid over both legs (`drape`), THE POSE included; the legs under her dresses are covered.
- Scene 4 and its song: his arm behind her shoulders, she on the house's side of him, to the door and through it. No other contact.
  His hand passes over the glass with his back to us.
- The script's pauses are kept still. In the box nobody mouths anything: a hand and a nod stand for talk.
- The band looks at nobody until 12 s into the finale.

## Quick changes

Young Annie, bar to court dress inside Date Rape (11 s), and garage to bar before it (12 s); Brett, shirt to suit (12 s): only with
one worn under the other and two dressers. Young Annie into the polo (15 s) and into the pier jacket (16 s): a dresser standing by.

## The crew

No crew bodies are made here. The sets move by themselves; the jobs, with times and crew marks, are `changeover` in
`scenery-act2.js` (the intermission and the box) and the script's THE CHANGE paragraphs (Act One). In each Act One change the last
scene's people leave from 1.2 s, the next scene's arrive by 1.6 s before it starts; nothing checks them against moving wagons.
