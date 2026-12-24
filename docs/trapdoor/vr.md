# Elsewhere: six virtual reality bays on the 1st floor

`assets/trapdoor/vr/`. The room behind the cafe. The contract is [`floor-module.md`](floor-module.md), the room is in [`extras.md`](extras.md). To see it: `trapdoor-floor.html?floor=vr`.

## In plain English

- **What is there.** Through the door from the cafe: the check-in pod with its queue, the day's best scores on the wall, the counter where headsets are cleaned under a violet lamp, and four posters. Down the middle a long bench; on each side three bays, each with a padded wall, a soft floor, a rope, a friends' bench, a stand with two headsets, and a big screen showing what the players see. At the far end, a ring of light under the name.
- **The four games** are ours. **Shardline**: cut the glass on the beat. **Ninety Floors Up**: along a plank over a city to fetch a kite, and back. **Lantern Reef**: a slow dive, a lamp, creatures to find. **Hexes at Dawn**: a wizards' duel in a ruin.
- **What people do.** One of a party checks in, the rest sit opposite their bay. At their time a host puts the headsets on them and explains. Two play, the others watch the screen and take turns, wiping the headset between them. What a body does and what its screen shows are the same thing at the same moment. Then headsets off, on the hooks, out; the host cleans what was worn before the next party; they look at the scores and go.
- **Nobody** steps off the soft floor with a headset on, and nobody walks through a bay while it is being played in.
- **Playing it yourself.** Press E at a bay's stand, the pod, or a poster (mouse wheel first: up to three friends). The headset comes down. Look at a door and click, or press 1 to 4. **Q or Esc takes it off.** You have the bay for twenty minutes.
  - Shardline: sweep your look across each shape, the way its arrow points; S ducks under a bar.
  - Ninety Floors Up: W out, S back, A and D lean against the wind, click to take the thing, turn round and bring it home.
  - Lantern Reef: keep the lamp on a creature until the ring closes.
  - Hexes at Dawn: click to cast, a little ahead of where they are walking; A and D step aside, S ducks, Space holds a ward.
  - Your best scores are kept.
- **It is not open yet**, like the rest of the building: you can play at any hour.

## For whoever works on it

| File | |
|---|---|
| `plan.js` | where everything is, a bay's own frame (f out to its screen, l along the room), solid things, ways. Pure |
| `games.js` | the four games as figures: a visitor's whole round from its seed, where their eyes and hands are. Pure |
| `sessions.js` | a party's visit: every person's steps, every headset's (`headset(S, h, t)`). Pure |
| `crew.js` | the three hosts by the clock. Pure |
| `moves.js` | how a body moves with a headset on, as figures (for `people.js`; `wanted.md`); where eyes and hands are. Pure |
| `book.js` | the booking rule read back; a made-up day. Pure |
| `worlds.js` | the four worlds and the lobby: small three.js scenes with one shader of their own, drawn only into pictures |
| `screens.js` | the bays' screens, the posters, the inside of his headset |
| `his.js` | his own go: `LIVE`, a live round of each game (begin, step, view); `scripted()` plays one of each |
| `set.js`, `gear.js`, `look.js` | the furniture; a headset and a controller; what is drawn and printed |
| `index.js` | all of it together |

**One list, two uses.** `makeRun(game, seed)` gives `track` (the body: pose, place, turn) and the events (shapes, gusts, creatures, bolts). `bodyAt` moves the person in the bay, `viewAt` the eyes and hands in the picture. Change a time in one place and both follow.
**The twenty minutes.** A host has two bays, the first served 47 seconds before the second. Fitting from 17 (64) s; the last round over 112 (72) s before the end; cleaning from 82 (40) s before it, 13 s a headset: always inside the party's own time, whoever comes next.
**The screens** are one picture, a part a bay. One view is drawn a frame, whichever has waited longest, and only of screens he could see. **His own view** is drawn to a picture as big as the window and laid over everything, so it does not touch the building's scene; that picture is made when the headset goes on and freed when it comes off.
**Counters:** `visitors`, `sessions`, `playing`, `rounds`, `plays`, `cleanings`, `shard`, `plank`, `reef`, `hex`, `his`.
**Tests:** `node assets/trapdoor/vr/tests/run.mjs`, and `TD.check()` in the page. While `venue.json` on main has no `vr`, the tests read it from `origin/trapdoor-extras`, or from the file named in `VR_VENUE`.
