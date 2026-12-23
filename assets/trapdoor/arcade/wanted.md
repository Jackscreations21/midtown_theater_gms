# What the arcade would like from the contract, and what it does meanwhile

1. **Screens.** Section 3 allows four redraws a second in all. Visitors' screens keep to it (one live screen, about four a second; the rest show moments of the game from one sheet, by moving texture
   coordinates, which costs nothing). **His own game is drawn every frame**: an arcade game at four pictures a second cannot be played. One 448 × 560 canvas, only while he plays.
2. **Staff posts in the staff area.** `baseChecks` wants every post inside the attraction's outline, so the technician's post is on the floor (`route`) and the workbench is a field added to it:
   `bench: { at: [39.0, 30.9], yaw, pose: 'reach' }`, in `venue.staffAreas.f3.yours.arcade`. The staff helper can send the technician there between rounds.
3. **`ctx.hold(null, …)`** cannot work for a place with no units (somebody is always in), so the arcade does not call it. He takes one machine; a visitor whose turn on it comes up while he plays stands a step behind
   and watches.
4. **A sales hook.** Nothing here costs money: machines run on the card's credits and the kiosks fill it for nothing. For a money panel, `counters()` gives `plays`, `tickets` (paid out) and `prizes` (parties' trades at the
   counter), all from the clock; the venue sets what they are worth.
5. **The bodies' hands** do not reach the sticks exactly (one `reach` clip for every height), and a `pinball` pose (both hands at the sides of the table) would look better than `reach` there.
