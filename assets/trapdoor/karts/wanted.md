# The Back Lot: how it works, and what it wants from the building

**What the building must do is in `site.json`** (where it sits, the entry for `venue.json`, the gate and the passage, the opening rule, the calls). This page is what a reader of the code wants to know.

## How it runs

- **One clock.** Everything but his own driving is worked out from the day and the second: `rule.js` (is it open, which sessions), `day.js` (where every kart and every one of the crew is), `race.js` (each heat, raced in steps of
  a twentieth of a second from its seed, about 50 ms for a whole heat). Skip the clock and it is all where it should be.
- **He joins, and the heat becomes live**: it is run again as far as now, and from there it goes only as fast as the clock. The others see his kart, go round it, and are held up by it. When he has gone, that heat keeps what happened until the page is loaded again; after that it is the race that would have been without him.
- **Eight karts a heat, seven sold.** The eighth stands in its bay for him or stays there.
- **Units** of `play.start({ unit, party })`: 0 gas heat, 1 electric heat, 2 and 3 time trial (gas, electric), 4 and 5 a short race with the crew. A heat that is running can be joined until about two minutes are left. Trials and crew races only when the track is open (twice in two hours); `party` in 2 and 3 brings friends to race against.
- **Units of a visit** are 0 gas and 1 electric.
- **Keys**: W S A D or the arrows, Space brakes, the mouse steers if dragged, C or the wheel for the view from behind, R his best lap again, P the podium, E or Esc out.

## The three layouts

A **The Back Lot** (163 m, clockwise), B **The Long Way Back** (186 m, anticlockwise, a long back straight and three hairpins), C **The Underground Run** (327 m, 167 of them down in the hall). `tracks.js` has their points.
Which runs when is `rule.js`, in words in `site.json` (`layouts.rule`). Everything that has to move, moves (`rig.js`): some 470 barriers, kerbs, tyre stacks and arrow boards, each the same thing all day, on five trolleys. A changeover is a
function of the clock like the rest. The painted lines of all three stay on the ground: white A, yellow B, blue C.

- Records are kept for each layout and fleet. Those from before there were three count as A's.
- B and C start from a standing grid: their way out of the pits comes on to the straight just before the line.
- C's flag comes 28 seconds sooner, and everybody goes straight in after it.
- What is underground is made with the rest but drawn only when he is down there or near one of its two mouths.

## Differences from the contract, on purpose

1. **The module draws the drivers**, not the building, from the changing cubicle to the kart and back: they are in race suits and helmets, which the building's people do not have. `pose` answers `false` meanwhile.
2. **The layout panel is a real dropdown** on the page (`fly.js`), so it takes the mouse: the contract allows a module only `ctx.ui.hud`.
3. **Its own preview page**, `preview.html`: `trapdoor-floor.html` knows only the four floors indoors. The same `TD` works there, and `TD.step(seconds)`.
4. **Keys**: driving needs key-downs and key-ups passed on while he has a kart (`Venue.key(code, down)`).

## Tests

`node tests/rule.mjs` the opening rule and timetable · `plan.mjs [out.svg]` the circuit · `race.mjs` 16 heats on each layout · `rig.mjs` what stands where, every changeover · `day.mjs` whole days: garage, crew, every driver · `drive.mjs` his kart · `make-line.mjs` finds the racing line again after the circuit is changed ·
`see.mjs his.json --url "assets/trapdoor/karts/preview.html?date=2026-12-26&clock=14:44&ui=0" --ready "!!window.TD"` in a headless Chrome of its own: time trial, crew race, joining late, Esc, bad driving, `check()`.
