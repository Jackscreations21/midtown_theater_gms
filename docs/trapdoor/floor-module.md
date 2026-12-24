# The Trapdoor: what an attraction module must be

For whoever builds bowling, the arcade, laser tag and glow mini golf (and, at the end, the staff). **The contract is fixed: things may be added to it, nothing will be renamed or taken away.** The venue (the
building, lifts, stairs, doors, staff areas, hours, tickets, the people's bodies and where they walk between floors) is *not* yours. You build what stands on your floor, say how a visitor plays it at any moment of the clock,
and let him play it himself.

| File | What it is |
|---|---|
| `assets/trapdoor/<name>/index.js` | **your module**; `<name>` is `bowling`, `arcade`, `lasertag` or `minigolf`. More files beside it if you like |
| `assets/trapdoor/venue.json` | the building as data: floor heights, your outline, doors, core, staff rectangles, booking rule. Do not edit; if it is wrong for you, say so |
| `assets/trapdoor/hours.json`, `hours.js` | opening hours, holiday weeks, the crowd's curve |
| `assets/trapdoor/floor.js` | the host that runs a module, the same in the game and in the preview. Do not edit |
| `assets/trapdoor/folk.js` | the people's bodies. Do not edit |
| `assets/escape-rooms/kit.js` | materials, shapes, prints, lamps, screens (reused; section 3) |
| `trapdoor-floor.html?floor=bowling` | the test page: your module on its bare floor, walkable, with visitors |
| `assets/trapdoor/<name>/CREDITS.md` | only if you add files that are not made in code |

Do not edit `midtown.html`. If you need a helper the kit lacks, write it in your module.

---

## 1. The shape of it

```js
export const meta = { name: 'bowling', version: 1 };

export async function build(ctx) {
  const { THREE, kit, zone } = ctx;
  // … make everything …
  await ctx.ready();                         // every kit's textures and prints are in
  return { group, update, setOpen, visitors, stations, staffPosts, controls, play, solids, walk, hit, counters, check, dispose };
}
```

`build` makes everything it will ever need: a mesh, material or texture made later freezes a frame. It must not touch the page (no DOM but `ctx.ui.hud`), read the clock itself (`Date`, `performance.now` for game time), use `setTimeout`,
`Math.random` or `THREE.Light`, or load anything but its own files. **All motion comes off `update(dt)` and the seconds handed to you.** Repeatable choices use `ctx.rng(seed)`.

**The frame.** Metres. x east, y up, z AWAY from the street; axes are the world's. `y = 0` is your floor's finished level. `group` is placed by the venue: put things at the numbers in `venue.json`. A person facing yaw 0 looks to +z; `yaw = atan2(dx, dz)`.
Your floor finish may be up to 12 mm above 0. Under the slab over you there are `zone.clear` metres (3.9 on floors 3 and 4, 4.6 underground); bring your own dropped ceiling or leave the painted slab showing.

**What the venue builds on your floor:** the slab and ceiling slab (concrete, dark paint), the outside walls' inner faces and windows, the core (`venue.core`: lifts, stair, toilets), the staff area with its walls, doors and furniture, underground also the concourse and the walls round your
outline, all doors named in `venue.json`. **What you build:** everything else inside `zone.outline`: floor finish, wall dressing, partitions, ceilings, furniture, machines. Leave `venue.landing.keepClear` empty of anything standing, and 1.5 m clear before every door.

---

## 2. `ctx`

| | |
|---|---|
| `THREE`, `renderer` | three 0.160 |
| `name`, `floor`, `zone`, `venue` | your floor's and your attraction's entries in `venue.json` (`zone.outline`, `zone.zones`, `zone.entry`, `zone.exit`, `zone.doors`, `zone.book`, `zone.clear`), and all of it |
| `detail` | `1` full, `0` the cheap one seen through a doorway or from far off (its own build; `controls`, `play` may be empty; `visitors.pose` must answer the same) |
| `kit` | your first kit (`makeKit` of the escape rooms' kit) |
| `makeKit(name, { box })` | another kit. **A kit has eight lamps**, so give each part of the floor (lanes, machines, bar) its own kit, or use `fixtures` |
| `fixtures(kit, [{ at, c, k, range, cone, to }])` | as many lamps as you like: the eight nearest him are lit. Never put `kit.light` and `fixtures` on one kit |
| `ready()` | waits for all your kits |
| `rng(seed)`, `hash(string)` | a repeatable random function; a number from a word |
| `clock` | `clock.secs()` seconds after midnight, `clock.date()` `'YYYY-MM-DD'`, `clock.open`, `clock.close` (seconds), `clock.isOpen()`, `clock.words(secs)` `'7:05 pm'` |
| `sfx(name, { gain, at: [x, y, z] })`, `sfx.loop(name, { gain })`, `sfx.tone(hz, s, { gain, at, type })` | the escape rooms' sounds (`sfx.names`), quieter with distance when `at` is given (your floor's metres), silent when he is not on this floor |
| `audio()` | the page's `AudioContext` or `null` (before his first click, or muted): for sounds of your own. Peaks under 0.25; go through `sfx` where you can |
| `player` | him: section 6 |
| `ui` | `say(text, seconds)`, `toast(text)`, `read({ title, w, h, draw })`, `clock(seconds or null)`, `hud(html or null)` → an element at the top of the screen that is yours (scores), or removed. Inside `#esc-ui` rules: no pointer events |
| `hold(unit, minutes)` | he takes a lane, a match, a tee time from now: → `{ from, to }`, and visitors whose time would cross it are not sent; `null` if somebody is on it (`play.free`); somebody whose hour is up and who is only packing up does not count when a unit is given |
| `unhold(unit)` | he has finished |
| `booking(unit, before)` | his own booking from the website that is on now or starts within `before` minutes (15), on that unit when one is given: `{ unit, start, end, players, team }` (seconds), or `null`. No visitor is ever sent on it: start his game on it, with `players - 1` friends |
| `bookings()` | all of his here today |
| `night()` | 0 day to 1 night, as the street is lit: for what stands outdoors. `null` where there is no street |

Before the building's opening date (`venue.json`, `opens`) `ctx.clock` says open all day and no visits come: he is trying the place, alone or with whoever your module brings him. Your `setOpen(true)` comes when he walks in and `setOpen(false)` when he leaves.
| `visits()` | the visits in your zone now (section 4) |
| `people.near(visit, i)` | → `true` when that visitor is drawn at full detail (for props in the hand) |
| `people.light(up, down, key)`, `people.light(null)` | the light on everybody's body while he is in your zone, `[r, g, b]` each, for a dark room; `people.base` → the three as the building has them (`null` before the people are in). Yours is used only while he stands in your zone |
| `people.scale(visit, i)` | how big the body is that they were given (1: a grown body of 1.79 m), or `null` when not drawn: for vests and hats |
| `quality` | `'high' | 'low'`: how the page is doing. At `low` skip what is only pretty |

---

## 3. The kit

`assets/escape-rooms/kit.js`, described in `docs/escape-rooms/room-module.md` section 3: **that section holds for you**: `kit.builder()` (bevelled boxes, lathes, tubes, extrusions, mouldings, cloth, prints), the materials by name, `kit.print`, `kit.screen`, `kit.lamps`,
`kit.pool`, `kit.beam`, `kit.smoke`, `kit.contact`, `kit.hit`, `kit.pivot`, `kit.mat`, `kit.material`, `kit.ambient`, `kit.light`. Its light is in your floor's frame. Differences:

- There is no room shell, station, nine pieces or puzzle engine: `kit.item`, `kit.piece`, `kit.station`, `kit.check` are not for you. Make your own `THREE.Group`, call `b.into(group, 'name')`, return it.
- Things that repeat (pins, balls, stools, cabinets, putters): `THREE.InstancedMesh` with a kit material and the geometry of a built part. That is what keeps you in budget.
- Screens (`kit.screen`): redraw only on change, never more than four redraws a second in all, 256 × 256 or less where many. Share one screen's picture among machines.
- A kit's look does not depend on the page's lights. Do not use `MeshStandardMaterial`; `MeshBasicMaterial` is allowed for glowing things.
- UV glow (laser tag, golf): `kit.material('glow', { c })`, and colours over a very dark `kit.ambient`.

---

## 4. Visitors: they play too

The venue makes the day's visitors from the date and the clock, sells them the ticket, walks them to `zone.entry` and takes them back from `zone.exit`. **It draws their bodies; you never do.** You say where each is and what they are doing.

A **visit** is one party's go at your attraction:

```js
{ id: '2026-12-23|p41|bowling', seed: 1234567, name: 'The Hendersons', size: 4,
  kids: [false, false, true, true], tall: [1.71, 1.8, 1.3, 1.22],
  from: 68400, to: 72300,        // seconds after midnight: the first is at zone.entry at `from`, the last is back at zone.exit by `to`
  start: 68880, end: 72000,      // the booked time itself (lane from … to; the match; the tee-off to the last putt)
  unit: 3,                       // lane 0 … 11; 0 for laser tag and golf; null for the arcade
  slot: 'lasertag|68880' }       // the same for every visit in one match
```

Return `visitors`:

| | |
|---|---|
| `visitors.accept(visits, t)` | the list of visits in your zone changed (also at once after `build`, and after he skips the clock). Prepare what you need (scores, who aims at whom) from their seeds. Visits with the same `slot` are in it together |
| `visitors.pose(visit, i, t, out)` | person `i` (0 … size − 1) at second `t`. Fill `out` and return `true`; `false` if not in your zone yet or any more |

`out`: `x`, `z`, `y` (0; a step or a seat's height: see below), `yaw`, `pose`, `d` (metres walked so far: it times the feet; needed for `walk`, `jog`, `run`, `carry`, `push`), `since` (seconds in this pose, for things done once), `prop` (`null | 'phone' | 'cup' | 'box'`).

**`pose` must be a function of the clock:** the same visit, person and `t` give the same answer whatever was asked before (he skips the clock, reloads, watches from a monitor). Work the whole visit out from the seed the first time it is asked, as a list of walks and stands, and look `t` up
(`assets/escape-rooms/visits.js` does exactly this: `person()` and `at()`; copy the idea). Continuous: no jumps over 0.4 m, feet never through a wall or a machine, each with their own spot. The scoreboards, pins, balls and lamps of a visit follow the same seed and `t`, in `update`.

| `pose` | | |
|---|---|---|
| `stand`, `talk`, `fold`, `phone`, `think` | standing | |
| `walk` (1.2 to 1.4 m/s), `jog` (2.6), `run` (4.5), `carry`, `push` | moving | give `d` |
| `sit`, `sit-talk`, `sit-lean`, `sit-cross` | on a seat | `x`, `z` the seat's middle, `y` the seat's top (0.45 for a chair) |
| `reach` (working a machine), `point`, `crouch`, `cheer` (clapping), `dance`, `drink`, `yes`, `no`, `rail` (leaning on a rail), `drive` (seated at a wheel) | doing | |
| `bowl` | a bowler's swing and slide, once, 2.2 s from `since`; the ball leaves the hand at 1.15 s | the right hand is about 0.25 m right, 0.35 m forward, 0.35 m up at the release |
| `putt` | a putting stroke, once, 1.6 s; the ball is hit at 0.8 s | feet either side of the line, facing the ball |
| `aim` | a phaser held up in both hands | the muzzle about 0.45 m forward, 1.35 m up (× height / 1.75) |
| `aim-walk` | the same, moving | give `d` |

(`bowl`, `putt` and `aim` are real clips since 2026-12-23, in `assets/city/people.js`: a putt goes to the body's LEFT, so stand side on with the hole at the left hand.) An unknown word stands. You draw what they hold (the ball, the putter, the phaser) as instances of yours at those points, only for those within 25 m; the venue draws the bodies and `prop`.

**`setOpen(open)`**: the building has opened or shut: machines wake or sleep, house lights. Called once after `build`.

**`stations`** (a list, for the check, the staff and the venue's own use): `{ id, kind, at: [x, z], yaw, pose, minutes: [least, most], seats }`: every place a visitor stands, sits or plays.

**A board outside your door** (added 2026-12-23): return `boards: { concourse: a THREE.Group facing +z, at: [x, y, z], yaw }` and the building hangs it out there. It is seen with your doors shut, so keep drawing it in `update` when `seen` is false and `near` is under 24.

**The booking rule** is `zone.book`; the venue does the booking, so you only need to fit what you do inside `from … start … end … to`:

- **bowling**: 12 lanes (`unit` 0 to 11), an hour each, lanes start on the hour or the half; one party a lane, 1 to 6. `from` is 8 minutes before (shoes), `to` 5 after.
- **arcade**: no unit; a party stays 25 to 75 minutes, at most 80 people. Free wandering between machines. `start = from`, `end = to`.
- **lasertag**: a match every 30 minutes (`everyMinutes`), several parties (one `slot`), up to 16 people in two teams. `from` is 4 minutes before: briefing and vests; fifteen minutes of play (`playMinutes`) from `start + 60`; vests off, scores on the wall.
- **`ready`** in `venue.json` is `false` until your module is merged and wired in; the preview page does not mind.
- **minigolf**: a party of 1 to 4 tees off every 10 minutes; a round is 42 minutes, so up to five parties are out on different holes at once.

If a match has fewer than `minPlayers`, the module's own staff make it up (draw nobody: they simply play fewer), or he may be the one who makes it up.

---

## 5. Staff

`staffPosts`: where your floor needs people, so the staff helper can man them. You draw nobody.

```js
{ id: 'shoes-1', role: 'attendant',          // attendant | host | mechanic | marshal | cleaner | bar | tech
  at: [39.2, 18.4], yaw: 3.14, pose: 'reach', y: 0,
  task: 'hands out shoes', when: 'open',     // open | always | closing | busy (only at peak)
  route: null }                              // or [[x, z], …]: a round walked, stopping `stop` seconds at each
```

**Added 2026-12-23** (what the building does with them now: `Venue.postAt` in `venue.js`; anything may be added, nothing taken away):

- `pose` may be a function `pose(t, out)` → bool, the same shape as `visitors.pose`: somebody whose day is a function of the clock (bowling's pinsetter technician). If the post has `self: true` the module was drawing them itself; the building sets it to `false` and draws them as staff.
- `route` with `stop: seconds`: walked at 0.9 m/s, round and round, the post's `pose` at each stop.
- `bench: { at, yaw, pose }`: a place of theirs in the staff area, outside the outline, for the staff side to send them to (the arcade's technician).

Two to five a floor, one of them a cleaner's `route`. Your corner of the staff area is `venue.staffAreas[floor.id].yours[name]`: dress it (spare pins, a bench with opened machines, vests on charge).

---

## 6. He plays

`controls`: a list, exactly as the escape rooms' (`room-module.md` section 5, "controls"): `{ id, object, label, hint, press(), hold(dt, s), release(s), drag(dx, dy), wheel(n), when(), reach }`. `object` is a mesh, a group or `kit.hit(…)`, at least 6 cm across. E or the mouse button works what he looks at.
`label` names the thing, `hint` the plain verb ("Lane 4", "take this lane").

`ctx.player`:

| | |
|---|---|
| `inside` | he is on your floor |
| `at()` | `{ x, y, z, eye: [x, y, z], dir: [x, y, z], yaw }` in your frame (y his feet) |
| `hold(on)` | stop his walking (the look stays free) |
| `sit([x, y, z], [tx, ty, tz])`, `stand([x, z])` | sit him (eye there, looking there); up again |
| `view({ eye, to, fov } or null)` | your camera for a moment (the ball rolling away); `null` gives it back |
| `move([x, z])` | put him there |
| `capture({ down(), up(), drag(dx, dy), wheel(n), key(code, isDown) })` → `release()` | he is playing: the mouse button and keys come to you first (`key` returns `true` if it was used). Walking keys still walk unless `hold`. Esc always calls `release` and then `play.stop()` |

`play`: `{ free(unit) → bool, units() → [{ unit, label, free, next }], start({ unit, party }) → true or a reason in words, stop(), get on() }`. `party` is how many companions come with him (0 to 5): they are yours to simulate (add them to `visitors` as a visit whose `id` starts with `'him'`; the venue asks `pose` for
those too: return them from `visitors.his()` → a visit or `null`). He can always play alone, free, any time the building is open and a unit is free, and is always let go by Esc or walking off. His scores: `ctx.best(key, value, better)` keeps the best in this browser and returns it. Anything else worth telling the lobby's photo wall: `ctx.feat(name, value, more)`; a photograph of what is on the screen: `ctx.photo(words)` ([`extras.md`](extras.md)).

What it must be: **bowling**: pick a ball, stand, aim (mouse), power and spin (hold and let go), real ball and pin physics off `dt`, ten frames scored right, the pinsetter. **arcade**: at least eight machines he can really play. **lasertag**: vest and phaser, shoot and be shot, visitors play against him. **minigolf**: eighteen holes, putt with
aim and power, real roll and bounce.

---

## 7. Solid things

| | |
|---|---|
| `solids` | boxes `[x0, x1, y0, y1, z0, z1]` in your frame, fixed: walls, counters, machines. He walks round them, on to them if the top is within 0.35 m of his feet |
| `walk` | raised floors and ramps: `{ rect: [x0, x1, z0, z1], y }` or `{ rect, y0, y1, axis: 'x' | 'z' }` (height y0 at the low end of the axis to y1 at the high) |
| `hit(ox, oy, oz, dx, dy, dz, far)` | optional: a level ray (your frame) against things that move; → distance or `Infinity` |

---

## 8. Numbers for the money

`counters()` → **today so far, from the clock, not from what has been drawn** (so a reload agrees): `{ visitors, sessions, playing, his: { sessions } }`, plus your own: bowling `{ games, frames, strikes }`, arcade `{ plays, tickets }`, laser tag `{ matches, players }`, mini golf `{ rounds, holes }`. The venue gives you the day's visits so far:
`ctx.dayVisits()` → every visit of today that has begun (skipped ones left out), cheap to ask once a minute. A money panel will read `MIDTOWN.trapdoor.headcount(date)` (tickets sold per attraction) and these; you set no prices.

---

## 9. Update and budgets

`update(dt, { t, seen, near })`: `t` the clock's seconds after midnight, `seen` your floor is being drawn, `near` metres from him to your entry. When `seen` is false do nothing but what `counters` needs. It may be handed a `t` hours from the last.

| | full (`detail` 1) | low (`detail` 0) |
|---|---|---|
| Triangles, all in view | 200,000 | 30,000 |
| Draw calls | 120 | 25 |
| `build` on Jack's laptop | 2.5 s, no single step over 50 ms (`await ctx.breathe()` between parts) | 0.5 s |
| `update` and all `pose` calls | 0.6 ms a frame | |
| Textures of your own | 32 MB on the card | 4 MB |

`check()` → `{ pass, rows: [{ name, pass, detail }] }`: at least: in budget; every station and staff post on open floor inside the outline; ten visits spread over a day walked at 1-second steps with no jump over 0.6 m and never inside a solid; `pose` asked twice and out of order gives the same; he can play a whole game by your own calls (a scripted game with a known
score); `counters` never go down through the day. `ctx.baseChecks(result)` → rows for the first four, done for you: put them first. (An attraction may have its own `budget` in `venue.json` over the shared one.)
`dispose()`: `ctx.dispose()` frees every kit; free what else you made.

---

## 10. The look

Jack finds blocky, plain 3D disappointing. Bevels, real turned and bent shapes, more than one colour in every object, texture, wear, light that pools, neon with halos, signs, the small clutter. No real brands, logos, titles, songs or people; the names in `venue.json` (`sign`) are ours. Times on anything are 12-hour ("7:30 pm"). No flashing faster than 3 a second.
CC0 files only, from Kenney, Quaternius, Poly Haven or ambientCG, and only if the repository has nothing that does; list each in your `CREDITS.md`.

## 10a. A floor of the tower

The floors above the 5th are not in `floors`. A module for one that he has bought needs a slot of its own: `tower.md`, "Building something on a floor he owns".

## 11. Testing

```
python -m http.server 8080        # in the repository's root
http://localhost:8080/trapdoor-floor.html?floor=bowling
```

W A S D and drag to look, E or click to use, Esc to let go. `&clock=19:20` (default 18:30), `&date=2026-12-26`, `&detail=0`, `&crowd=0` (nobody) to `&crowd=1` (full: the default is the hour's), `&ui=0` hides the panel. Without your module the page shows the bare floor with your outline, zones, doors and entry drawn on it.
From the console or a script: `TD.ready` (a Promise), `TD.module`, `TD.ctx`, `TD.check()`, `TD.setClock('20:15')`, `TD.rate(10)` (the clock's speed), `TD.look([x, y, z], [tx, ty, tz])` (walk from there), `TD.cam([x, y, z], [tx, ty, tz], fov)` (a fixed camera; `null` lets go), `TD.settle()` (a Promise: loaded and drawn), `TD.stats` (ms, draws, triangles), `TD.errors`.

**Done** means: `TD.check()` passes at both details; the console clean; looked at from the landing, the middle and close up at full size, by day's crowd and empty; a whole game played by a script through your `controls` and `play`.

## The extras: axe, climb, vr

[`extras.md`](extras.md) has their outlines. `climb` is an `annex` (it stands outside the building's own walls, on the 3rd floor's level) and `vr` a `room` of the 1st floor: both load like a floor, with a budget of their own. `axe` has a whole plate. Where an attraction's `book` has `adultsOnly: [a, b]`, no visit with a child in it is ever given units a to b.

## A place outdoors: the go-karts' courtyard

`venue.json`'s `outdoor` lists places that are not one of the five floors (the lifts, stairs and slabs are made from `floors`). There `loc.level` is `null`, so the street and its sky stay drawn, and `loc.zone` is the attraction; `Venue.here` says `'yard'`, and that is what the page asks before it hands keys over. The building loads the track twice: whole (`detail: 1`) from the end of the café on, and plain (`detail: 0`) for the lane and from above until the whole one is there. A module may give `ground(x, z, y)`: a height other than its floor (below it too), or `null`; `loc.deep` says he is down in the hall, where only what its windows look into is drawn. `trapdoor-floor.html?floor=karts` opens the track's own page.
