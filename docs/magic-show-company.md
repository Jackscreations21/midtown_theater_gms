# Now You See Me Live: the company

Thirty-three people, everything they wear and carry, and where each of them is for every second from the doors opening to the last light out. The entry is `assets/magic-show/company.js`.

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
- `track.js`: a `Line` a person, in the evening's seconds: waits, walks, settlings, rides on a piece (`plan.js` `pieceAt`). A leg begins where the last ended, so nobody can be put anywhere. `way()` finds a path round legs, stair holes, pieces and the rig as it hangs at that second (`rigAt()`: the towers of all three trusses and the eye by their own tracks, the lamps on the deck, the booms); what hangs over 2.05 m is walked under. `off()` is where a wing is out of sight.
- **Room for everybody** (`apart.js`): run once on the finished lines. Whoever would wait where somebody is waits a step away, as hidden; whoever would walk through somebody steps aside. Whoever has hold of something on the stage, or is about to sit, lie or ride, keeps their exact place. It adds about 1.5 s to the build.
- **The forestage** is level with the stage all evening. The hall has no fixed steps beside it, so the show brings its own (`treads.js`): everybody from the house goes along their row, down the house-right aisle, up five risers and over the forestage (`seatWay()`).
- **The card tables** (`foh.js`): three ushers on a clock of their own (`co.setFoh(s)`). Who has which tables, how low each has run and in what order they are done is the night's. It is a simulation in steps of 1/20 s: they walk round whoever is there, wait for a guest who is at the table, and step aside for each other. Their floor is the hall's, measured once (`foyer-map.js`, by `tools/magic-show/foyer-map.mjs`; run it again if the foyer changes). A third usher keeps the first table, not Nell: the show can be started at any moment, and she could not be in the wing seven seconds later.
- `act1.js`, `act2.js`, `seven.js` (fa-07): the blocking, against the engine's cues and the sets' marks. `evening.js` joins them, reads the crew's pushing jobs off the sets' own movements, seats the volunteers, and writes it all in about 0.7 s when built, so new timings move everything.
- `intro.js`, `intro-props.js`: fa-01b, the introductions: the blocking, and what they use (all of it carried on and carried off; no set piece is needed, and none of the four depends on the light). Everything is downstage of z 3.6, so a cloth can hang behind it. `co.strokes()` gives the scene's seconds at which the broom touches the deck: they change with the night, and the sound has to follow them.
- `lives.js`: every object's one life: hand, pocket, a place on a piece, a place on the floor; carried between them. `deck.js`: 51 cards and the one that is chosen; the rope. In fa-07 the blocking itself takes things up and puts them down (`X.take`, `X.put`, … in `evening.js`), so a thing is where its carrier is. P1 alone is not enough: it passed while 39 objects crossed the stage at a walking pace with nobody near them. Garments that come off are one mesh that runs between the body and wherever it is gathered.
- One of each: given `sets`, the pad, the big door card, the paper roll and the blue silk are the sets' own, taken up here; the sets' doubles of the rest are taken out once, at build.
- `augustin` and `bell2` are two people, each with a whole evening. After fa-10 T0 the one in the house is `bell2`: the engine's lines for Augustin go to him from fa-12.
- `v13` comes up in fa-01b and stays for its last trick: second row, audience right (`SEAT` in evening.js); keep that seat free.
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
| R1 | ten times a second: nobody within 12 cm of a tower, a lamp on the deck or the eye while it hangs under their head's height; the step at the back is stepped on to. The crew bent behind the car go under the booms' lamps |
| R3 | nobody goes through a cloth or the screen while it hangs lower than 2 m, but at the black's split and the last 30 cm of a cloth's side edge |
| E1 | the end: the four are at the front at the blackout, everybody in it goes at a real run (3.2 m/s at most), what is done is done 2 s before the light, and from the light until 12 s into fa-after nobody is on the stage or to be seen in a wing |
| F1, F2, F4 | on the bodies: a table fills only while a hand is within 25 cm of where it is put; a box is always within 22 cm of a hand; the cupboard's doors within 25 cm |
| F3 | nobody on a table, in a gate's lane or within 33 cm of anybody: twelve nights before the doors, and a full foyer of 900 on paper |
| F5 | before the doors every table is full, the boxes away, the doors shut and everybody in their places; in the full foyer every later round is finished |
| R4 | nobody stands or walks in anybody else: in view never nearer than 24 cm middle to middle; out of view never for 1.5 s (a brush in passing in a wing is not counted, and there are some) |
| R2 | nobody on the forestage is ever lower than the stage |
| P1 | every object, 30 times a second at every handing over, under 6 m/s |
| P7 | no hand or head goes faster than 9 m/s, seen from the body, at any moment a gesture or a reach begins or ends |
| I1 | the tree is one mesh with the same parts all through, and nothing of it below the rim is ever outside the pot |
| I2 | while the rope changes hands, both pairs of wrists are behind the cloth from every seat; the rope goes no faster than 6 m/s |
| I3 | Silas's way is worked out from the strokes alone: right for all ten hands, and nowhere if the broom is silent |
| I4 | the second card is behind the rail from every seat until the cards hit, and moves only while they are on the glass |
| I5 | each thrown card is held, thrown, falls, lies and is swept, and never moves otherwise |
| P5 | whatever moves has a hand within 0.75 m of its nearest part, or hangs on its threads, or stands on a piece |
| P6 | whatever lies waiting in a wing is hidden from all twelve seats |
| P3 | nothing in the company changes visibility, scale, material or parent after it is built |
| P4 | a seek gives the same poses as playing |

## The end (fa-bows from 66 s)
- The company goes, single file. Pip takes the broom from where she left it and goes back to work. The four come down to the front, bow, say the two lines, and the sparks go up.
- Black at 92.4. The four run off through the first bays, the outer ones first (0.3 s and 0.75 s after), and are off by 99.3. Pip has been in the stage-left first bay since 82.3 with the broom in one hand and the last thing under her other arm. She runs on behind them at 2.8 m/s, on a lane 60 cm upstage of theirs, stands both at the middle of the front between 96.7 and 97.6, and is back in the bay at 101.6. The light comes at 101.8.
- What the house finds: the fifth ace, a metre high, standing alone where the four stood, with her broom beside it. It is what the postscript in fa-11 promised. It is one object (`the last ace` in lives.js) and has stood in that bay since the doors opened, out of sight of all twelve seats.
- The picture on it is the house's own (`icon(…, 'BROOM')`), and it is lit by whatever lights the stage: nothing about it switches on.

## Changed from the design
- The hoop goes over from the head and then from the feet, not twice from the head: with this arm a ring cannot be brought back round.
- In fa-07 the cards hang on the silk line's threads and are taken onto rods for the last chorus, hung again, and flown out on the line; there are two hoops, not three; the four leave with their tall card to the sides, and everything else is walked off in somebody's hands.
- The capes are drawn up between the shoulders, not dropped.

## Not done, or not known
- fa-07's handlers wear the sets' own black. Measured on the tool page (its own bright front lamp, 960 × 540) they are still over the design's 2 % in places, up to about 3,200 pixels from the front row. To be measured again under the show's own light.
- Nell's foyer table before the show is not blocked: she is in the wing.
- The way outside from the stage door to the foyer, and the volunteers' rows, are from the page's numbers, not walked in the hall.
- The door cards in the audience's hands are the engine's.
