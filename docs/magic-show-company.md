# The Fifth Ace: the company

Thirty-two people, everything they wear and carry, and where each of them is for every second from the doors opening to the last light out. The entry is `assets/magic-show/company.js`.

```js
const co = await (await import('./assets/magic-show/company.js')).build({ THREE, show, night, seatOf, sets });   // show: assets/magic-show-show.json
await co.ready; stageGroup.add(co.group);                    // the sets' frame: no turn, no scale
sets.setScene(id, t, S); co.setScene(id, t, S);              // a pure function of the scene and its second
co.where('cass'); co.honest(); await co.check(); co.dispose();
```

**The people** (`cast.js`): Cass Tolliver, Augustin Bell, Ren Kestrel, Silas Wray, Pip Osgood; Nell and Otis; the deck crew, those below, the stage manager; and people from the audience. All are this
show's own characters. The bodies are the Microsoft Rocketbox figures (MIT) already in `assets/worst-kept-secret/people/`; their clothes are painted again (`people/`, 2.9 MB, by `tools/magic-show/repaint.py`) and cut over them in `wardrobe.js`. Nothing was downloaded.

**Looking at it:** `node tools/magic-show/evening-check.mjs [show.json]` (Node, one second); `tools/magic-show/stage.html?show=…` with `AT(scene, t, camera)`; `python tools/magic-show/sheet.py out.jpg "fa-04@135@mid" …`.

**Only ever seen as stills.** Nobody has watched it move.

# BUILDERS ONLY BELOW. JACK: PLEASE STOP READING HERE.

## How it is made
- `track.js`: a `Line` a person, in the evening's seconds: waits, walks, settlings, rides on a piece (`plan.js` `pieceAt`). A leg begins where the last ended, so nobody can be put anywhere. `way()` finds a path round legs, stair holes and pieces. `off()` is where a wing is out of sight.
- `act1.js`, `act2.js`, `seven.js` (fa-07): the blocking, against the engine's cues and the sets' marks. `evening.js` joins them, reads the crew's pushing jobs off the sets' own movements, seats the volunteers, and writes it all in about 0.7 s when built, so new timings move everything.
- `lives.js`: every object's one life: hand, pocket, a place on a piece, a place on the floor; carried between them. `deck.js`: 51 cards and the one that is chosen; the rope. In fa-07 the blocking itself takes things up and puts them down (`X.take`, `X.put`, … in `evening.js`), so a thing is where its carrier is. P1 alone is not enough: it passed while 39 objects crossed the stage at a walking pace with nobody near them. Garments that come off are one mesh that runs between the body and wherever it is gathered.
- One of each: given `sets`, the pad, the big door card, the paper roll and the blue silk are the sets' own, taken up here; the sets' doubles of the rest are taken out once, at build.
- `augustin` and `bell2` are two people, each with a whole evening. After fa-10 T0 the one in the house is `bell2`: the engine's lines for Augustin go to him from fa-12.
- `v7` is the plant. `v12` is the first volunteer of fa-08.

## The rows
| Row | What it means |
|---|---|
| G1 | every person, 30 times a second, all evening, under 3.2 m/s |
| G3 | the pair are two people: never both in view of the seats, never in one place |
| G4, P2 | whoever waits in or on a piece is inside the volume the sets declare (by position; by the posed mesh) |
| 1.1, 6.1, 12.1, 4.1 | straight lines from S1 to S12 to the feet, chest and head of whoever must not be seen then |
| 4.2 | the hoop's rim never comes within 3.5 cm of the arm: it passes once from each end, and stops at the bend |
| 11.1 | the slip is printed after the last choice, and goes through each hand in order |
| W | whoever stands in a wing is hidden from all twelve seats |
| P1 | every object, 30 times a second at every handing over, under 6 m/s |
| P5 | whatever moves has a hand within 0.75 m of its nearest part, or hangs on its threads, or stands on a piece |
| P6 | whatever lies waiting in a wing is hidden from all twelve seats |
| P3 | nothing in the company changes visibility, scale, material or parent after it is built |
| P4 | a seek gives the same poses as playing |

## Changed from the design
- The hoop goes over from the head and then from the feet, not twice from the head: with this arm a ring cannot be brought back round.
- In fa-07 the cards hang on the silk line's threads and are taken onto rods for the last chorus, hung again, and flown out on the line; there are two hoops, not three; the four leave with their tall card to the sides, and everything else is walked off in somebody's hands.
- The capes are drawn up between the shoulders, not dropped.

## Not done, or not known
- fa-07's handlers wear the sets' own black. Measured on the tool page (its own bright front lamp, 960 × 540) they are still over the design's 2 % in places, up to about 3,200 pixels from the front row. To be measured again under the show's own light.
- Nell's foyer table before the show is not blocked: she is in the wing.
- The way outside from the stage door to the foyer, and the volunteers' rows, are from the page's numbers, not walked in the hall.
- The door cards in the audience's hands are the engine's.
