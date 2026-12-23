# What the laser tag would like from the contract, and what it does meanwhile

1. **Dark people in a dark room.** The venue lights its people for bright floors (`folk.level`), so in the arena they would shine. Until `ctx.people` has a level a module may set, `index.js` (`people()`) finds the
   crowd's shared light in the scene and turns it down to violet while he is in the arena (half at the window), and puts it back when he leaves. If `ctx.people.light(up, down, key)` appears, use that and delete `people()`.
   One light serves every floor, so somebody seen from the concourse through the door is lit for wherever he stands.
2. **How big a visitor's body is.** The bodies' sizes come from the cupboard, not from the visit's `tall`, so a vest cut to `tall` can be a fifth out. `size()` reads the scale off the crowd's table. `ctx.people.scale(visit, i)` would be better.
3. **Fifteen-minute matches.** Jack's brief says 15 minutes of play, `venue.json` and `crowd.js` say a match every 20 minutes with 10 of play (`end = start + 11 min`, `to = end + 5`), and the module keeps to that. Play runs from
   `start + 60 s` to the visit's own `end`, so for 15 minutes only the venue changes: `everyMinutes` 30 and `end = start + 16 min` in `crowd.js`. Nothing here has to.
4. **A score board in the concourse.** Our outline ends at the door, so the big board hangs inside, facing it, and is read from the concourse through the doorway. `module.boards` has a second one ready to hang over the door:
   `{ concourse: a THREE.Group facing +z, at: [24.26, 3.35, 17.8], yaw, size }`. It shares the live picture; add it to a group of the venue's at `at`, turned by `yaw`.
5. **He joins visitors, he does not push them out.** `ctx.hold` sends visitors away, which is wrong for a game played together. When visitors are in, he joins their match as one more player and `hold` is not called; only a match of his
   own in an empty arena holds the unit. From the moment he joins, that match is played live, so a reload shows it as it would have gone without him.
6. **The regulars.** Alone in an empty arena he plays seven "house regulars". They are people like his friends, so they come through `visitors.his()` (seven, not five). His `party` are among them, on his side as far as three.
   When he joins a full crew, his friends do not play.
7. **Staff.** The desk, two marshals, the referee and a cleaner are in `staffPosts`. The referee's round is a short one along the arena's north lane, clear of every bulkhead.
