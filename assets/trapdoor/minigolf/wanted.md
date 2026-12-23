# What the mini golf would like from the building

1. **The name and the number.** It is **eighteen holes, par 44**, and the signs inside say **THE GLOW EIGHTEEN**. Still "The Glow Nine" / "nine holes": `venue.json` (`sign`, `suggest`), `shell.js`
   (the concourse sign, twice), `venue.js` (the lobby board), `docs/trapdoor/README.md`, `floor-module.md` ("nine holes").
2. **A tee time every 8 minutes** (the owner's plan) in place of 10: set `book.everyMinutes` and `slotMinutes` to 8. The module reads the visits, so nothing here changes; `tests/rounds.mjs 8` plays a
   whole day of it. The 42-minute round fits eighteen holes: most parties are done about two minutes early.
3. **`ctx.hold` for a sheet with one unit.** Every party out on the course has unit 0, so `hold(0, …)` is always refused while anybody plays. He is given the next clear tee instead: two minutes from any
   party's start that is known (four minutes ahead). It would be better to know the whole day's sheet, and to put him on it.
4. **Heights.** `visit.tall` does not reach the bodies (each has a size of its own), so putters are drawn for a middling hand height, one for grown people and one for children: a few centimetres out on some.
5. **While he plays**, parties behind him are kept at the tee of the hole he is on, two and a half minutes at most, then play through. That waiting is live and is forgotten on a reload.
6. **Staff area corner:** a bench, spare balls and putters are drawn in `yours.minigolf`.
7. **Keys during a game do not arrive in the building** (seen 2026-12-23 in `trapdoor.html` with golf opened): `Venue` has a method `key(code, down)` (venue.js) but also sets `this.key = key`, the day's
   key, a string, which hides the method: `C.key is not a function`. So Space, A/D, R, N and Esc never reach any attraction's game, bowling's and the arcade's too. The mouse does. Renaming the
   string (`this.dayKey`) mends it. Golf can be played with the mouse alone meanwhile, but Esc cannot leave the round.
