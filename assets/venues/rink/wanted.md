# The ice rink and the game

Wired in on 24 December 2026: nine places in `midtown.html` (look for `RINK`), the books (`rink` in `assets/money/own.js` and `venue.js`, `ice-rink` in `catalogue.json`).

What it uses of the page: the street as built (its frame, `regions`, the pavement's height), `ESC.held` (the walk held while he skates, drives or has the league's page open), `escCtx` (the sound), `placeCamera`, the camera, `BOOT.on` (nothing is built behind the loading screen) and the books' `own.rink()`. It adds no lamps and
no shadows. It takes the keys and the mouse only while he skates or drives, before the page's own listeners. `RINK.tick` comes after the walk's step in the frame. If anything in it fails it stops itself with one console error and puts him back on the pavement. Nothing of it is built on the Van Wezel side.

The pure functions, for anybody else (`books.js`): `makeBooks(data).takings('YYYY-MM-DD', since, { t, team })` → `{ open, sold, income, cost, net, lines }`; `since` is `false`, `true` or the date it was bought; `t` the second of the day, for a day not over. `lines` are
`[[name, why, [[what, dollars in (or out, below nought)] …]] …]`. `groups(since, date, t, team)` is the same as the ledger wants it. In the page: `MIDTOWN.venues.rink.takings(date)`. The rent and the plant go by the hour, day and night; a session's money is counted when it starts; wages through the open hours.

## 3. The hook for owning it

`MIDTOWN.venues.rink.setOwned(true, '2027-01-09')`, or `(false)`. It may be called at any time and as often as you like. Before the date given it is still shut. The page's own way is `owner`: the books are asked once a second and only a change is told, so what is set by hand stays until then.

## 4. The street towers

Nothing. The front stands on the face of the block called `the west end`, under Westgate One (`w1`), from the pavement to 14.5 m, over the old blank yellow billboard; the towers begin at 48 m. If that block is renamed or moved, change `front` in `data.json` and `U0`, `W0` in `plan.js`.

## 5. assets/city/people.js

**One mistake in it, worth putting right for the whole city.** In `cpPaintFar` (the paint of everybody further off than the middle distance) the line for hands comes before the line for legs and catches both, so **everybody far away has bare legs whatever trousers they have on**. Find:

```glsl
  if (zone > 2.5) return A0.rgb;
```

put in its place:

```glsl
  if (zone > 2.5 && zone < 3.5) return A0.rgb;
```

The rink does this for its own people already (in `folk.js`, on its own copy of the shader), so it does not wait for it. I have not touched the file, nor looked at the other crowds with the change in.

**The movements on skates** are in `moves.js` and are made into clips by `folk.js`, in a view of the library of its own; nobody has to add them. If they are ever wanted in the shared library, these are the fifteen: `stride`, `cross` (crossing over in a bend), `glide`, `wobble` (a beginner), `wall` (a hand on the boards),
`aid` (pushing a penguin), `spin`, `spiral` (one leg behind), `fall` (down, sat, a knee, up: 6.4 s), `h-stride`, `h-glide`, `h-ready` (with a hockey stick), `h-shot`, `g-ready`, `g-drop` (a goalkeeper). `AS` in the same file gives the nearest ordinary words.

If `Crowd` were exported, `folk.js` would not have to make a crowd of one to find it.
