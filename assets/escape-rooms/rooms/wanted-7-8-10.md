# Rooms 7, 8 and 10: what the contract or the data could still give

Nothing here stops the rooms: each has been worked round in its own module.

**From the framework**

1. **Dressing on a door leaf.** The bank's great wheel and the station's round lock should be on the exit door and swing with it. `softGoods` dresses only the
   frame, so the wheel is on the wall beside the door and the round lock is over it. Wanted: `exit: { leaf(b, w, h) { … } }`.
2. **When a door is opened by the green button.** The Vanishing Act hides its way out behind a starred cloth that rises in the finale. Opened early, the door is behind
   the cloth still. Wanted: a call to the module when either door opens.
3. **A hold longer than 12 seconds.** Bring Her In is 20 s in the data; the engine stops at 12 (`holdMax`).
4. **A nudge to the whole room** (the docking bump): the shuttle and its latches bump, the room does not.
5. **The lamp on each fixed camera** is inside its own camera's view: a red ball in the middle of both camera pictures (`ESC.cam(1)`, `(2)`).
6. **A clock or `update` in the check.** `R.play` moves the game's time but not the module's `update`, so the conjuror's shuffle also runs while his lever is held.

**How the three rooms are drawn.** After `kit.ready()` each module joins every item's meshes into one a kind (solid, print, glow, glass) and rewrites a part's vertices only
when it moves (`joiner`, the same in all three): 54 to 66 draws a room instead of about 140. If it is wanted elsewhere it could move into the kit.

**The data**

- Room 7: the rules' item is called `calendar`; the calendar itself is on the teller's grille.
- Room 10: the levitation lines (C2) hang 1.1 m to the side of the couch (U3), so the cords are beside it, not at its two ends.
- Room 10: The Real One's answer differs each game. The input gives it through a `parts` getter; `rooms.json` has only `the magnetic one`.
