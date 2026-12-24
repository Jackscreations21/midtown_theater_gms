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

- Faces: the page's faces have eyes, lids, brows and a mouth. `MOODS` in company.js sets the expression at the key beats; the head turns to
  whoever it looks at.
- A skirt sits: whoever is seated in one wears it cut for sitting (`seatSkirt`), skinned to both thighs and shins, in every seated pose.

## Quick changes

None is under 12 s now (Young Annie into the court dress 14 s, into the bar clothes 13 s; Brett into the suit 13 s): a dresser standing by.

## The crew (`assets/wrong-way/crew.js`, `assets/wrong-way-crew.json`)

`crew.setScene(id, t)` on the sets' clock. The plan is worked out, not written: **open `tools/wrong-way/crew-plan.html` from a local server and
press the button** (two or three minutes; leave the page alone meanwhile), and put the two files it saves at `assets/wrong-way-dock.json` and `assets/wrong-way-crew.json`. Do that after changing a track in
`scenery-act1.js`, the changeover in `scenery-act2.js`, or where anybody stands at the end or start of an Act One scene.

- It reads what moves off the set modules themselves, gives each piece its hands (`HANDS`), and finds where to hold it: pushing from behind,
  else beside it, else leading it backwards. What flies wants nobody on the stage; what rides on a wagon goes with it.
- Every way, the crew's and the actors' off and on in the changes, is found in space and time (0.22 m, 0.18 s) round the sets as they
  move and round each other. On the stage nobody goes through anything; in the wings, out of the house's sight, a way through a stored
  piece is allowed at a price, because the stores there overlap.
- The page prints what it came to: steps in scenery, people within 0.36 m, seconds idle on the stage. Read it before saving.
- In the memory box the pieces go on resetting by themselves; the slider has its motor.
