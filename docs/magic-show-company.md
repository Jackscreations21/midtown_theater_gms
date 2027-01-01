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
- **The orchestra lift** is down at the seating level all evening, the hall's wagon of chairs on it (`pit.js`). Everybody from the house goes along their row, down the house-right aisle, over the lift and up the hall's own stair at x -7.75 (`seatWay()`, `STAIR`, `pitY()` in `track.js`). Four of the company's guests sit on the wagon, on its aisle (`wagonSeat()`). Row R2 holds them to the floor, the stair and the gaps between the chairs.
- **The card tables** (`foh.js`): three ushers on a clock of their own (`co.setFoh(s)`). Who has which tables, how low each has run and in what order they are done is the night's. It is a simulation in steps of 1/20 s: they walk round whoever is there, wait for a guest who is at the table, and step aside for each other. Their floor is the hall's, measured once (`foyer-map.js`, by `tools/magic-show/foyer-map.mjs`; run it again if the foyer changes). A third usher keeps the first table, not Nell: the show can be started at any moment, and she could not be in the wing seven seconds later.
- `act1.js`, `act2.js`, `seven.js` (fa-07): the blocking, against the engine's cues and the sets' marks. `evening.js` joins them, reads the crew's pushing jobs off the sets' own movements, seats the volunteers, and writes it all in about 0.7 s when built, so new timings move everything.
- `house.js` (fa-02), `booths.js` (fa-03), `case.js` (fa-05 and fa-09), `lifthome.js` (fa-06, and the interval's strike to the dock): a number each, written on its music's bars. fa-04 is in `act1.js`. Act Two: `seven.js`, `divided.js` (fa-08; how two people lie in the half-tables is in `fold.js`), `cannon.js` (fa-09), `glass.js` (fa-10), `thebox.js` (fa-11), and fa-12 in `act2.js`.
- `film.js`: the film of fa-11, 115.2 s on a clock of its own, with four figures and three things (`things.js`) of its own in `co.filmGroup`.
- Nobody walks through the full black at the back: the route-finder goes round its ends, or through the slit when it is open, and R3 looks for it.
- `intro.js`, `intro-props.js`: fa-01b, the four introductions to a beat, and fa-splice, the tree before number 6. The card he walks through, Ren's board and the tree are built here; the frame, its lift and the aeroplane are the sets'.
- `press.js`: fa-02b, number 2b, Ren, the anvil and the plate. `ace.js`: fa-03b, number 3b, Cass, a guest and the great card; the corner the guest holds is cut in lives.js from the card's own picture along the edge of the hole.
- `gone.js`: fa-08b, number 8b, Augustin, Pip and the aeroplane again. `courts.js`: fa-10b, number 10b, Pip and the three court cards.
- `darkglass.js`: fa-04b, number 4b, Sibyl and what looks back at her, and the light it depends on. A move written `name~` is that move as a glass shows it (company.js); `Line.follow` walks somebody by a rule instead of along corners (track.js).
- `lives.js`: every object's one life: hand, pocket, a place on a piece, a place on the floor; carried between them. `deck.js`: 51 cards and the one that is chosen; the rope. In fa-07 the blocking itself takes things up and puts them down (`X.take`, `X.put`, … in `evening.js`), so a thing is where its carrier is. P1 alone is not enough: it passed while 39 objects crossed the stage at a walking pace with nobody near them. Garments that come off are one mesh that runs between the body and wherever it is gathered.
- One of each: given `sets`, the pad, the big door card, the paper roll and the blue silk are the sets' own, taken up here; the sets' doubles of the rest are taken out once, at build.
- `augustin` and `bell2` are two people, each with a whole evening. After fa-10 T0 the one in the house is `bell2`: the engine's lines for Augustin go to him from fa-12.
- `v7` is the plant. `v12` is the first volunteer of fa-08.

## The rows

The nights to check are 3, 82, 298 and 25141. On 82 and 298 the two who are waited for (v9, v6) drew seats furthest from the stage's stair; their draws now get near seats (`WAITED` in `night.js`), and the row `notes` fails on any night if somebody else is waited for. The hall's real seats lie up to two rows further back than the drawn ones.

| Row | What it means |
|---|---|
| G1 | every person, 30 times a second, all evening, under 3.2 m/s |
| G3 | the pair are two people: never both in view of the seats, never in one place |
| G4, P2 | whoever waits in or on a piece is inside the volume the sets declare (by position; by the posed mesh) |
| 1.1, 6.1, 12.1, 4.1 | straight lines from S1 to S12 to the feet, chest and head of whoever must not be seen then |
| 4.2 | the hoop's rim never comes within 3.5 cm of the arm: it passes once from each end, and stops at the bend |
| A.1 | number 2b: the spikes never come within 34 cm of him while they are out; from the moment the plate is down until he comes out of its top he is inside it, and it is shut before it leaves the anvil |
| A.2 | nobody else is under the plate while he lies there |
| A.3 | number 2b: coming out of the top of the plate he is behind the canvas on its rail, from every one of the twelve seats, until it drops on the hit |
| N.1 | the middle of the house never looks at a stage with nobody on it for more than three seconds, but for the interval, the two ends of number 7, the film in number 11 and the two blackouts |
| C.1 | while a cloth is between in and out, no seat sees anybody upstage of it, crew, doubles or company, who was not already in the picture before it came in or is not in it once it is out |
| E.1 | number 8b: it does not stir before the silk is right down; before the silk falls it, its pilot and everybody who moved it are behind the full black, and that is down |
| D.1 | number 10b: each of the three is inside a card from before the cloth, the card shut, until it opens |
| D.2 | number 10b: from none of the twelve seats is any of Cass seen over, past or between the three cards before they part |
| B.1 | number 4b: never more than one of its two lights before she has gone; in it one person, the right one, where a glass would show her and in step with her to 2 cm, and seen through the frame from every one of the twelve seats |
| 9.2 | number 9: Ren's head, shoulders and waving hand are all clear of the cannon, from every one of the twelve seats, for four seconds at least, and no seat looks at him from behind its mouth |
| 11.1 | the slip is printed after the last choice, and goes through each hand in order |
| W | whoever stands in a wing is hidden from all twelve seats |
| R1 | ten times a second: nobody within 12 cm of a tower, a lamp on the deck or the eye while it hangs under their head's height; the step at the back is stepped on to. The crew bent behind the car go under the booms' lamps |
| R3 | nobody goes through a cloth or the screen while it hangs lower than 2 m, but at the black's split and the last 30 cm of a cloth's side edge |
| E1 | the end: the four are at the front at the blackout, everybody in it goes at a real run (3.2 m/s at most), what is done is done 2 s before the light, and from the light until 12 s into fa-after nobody is on the stage or to be seen in a wing |
| F1, F2, F4 | on the bodies: a table fills only while a hand is within 25 cm of where it is put; a box is always within 22 cm of a hand; the cupboard's doors within 25 cm |
| F3 | nobody on a table, in a gate's lane or within 33 cm of anybody: twelve nights before the doors, and a full foyer of 900 on paper |
| F5 | before the doors every table is full, the boxes away, the doors shut and everybody in their places; in the full foyer every later round is finished |
| R4 | nobody stands or walks in anybody else: in view never nearer than 24 cm middle to middle; out of view never for 1.5 s (a brush in passing in a wing is not counted, and there are some) |
| 2.1, 3.1, 8.1, 9.1, 11.2 | numbers 2, 3, 8, 9 and 11: whoever is not to be seen is not, from the twelve seats |
| 11.1 | the three things are in the table before it is brought on; each of the four is at the last door before the light finds them; the table comes on only when all four are on the stage, and the chest moves only when the table stands |
| 7.1 | number 7 is what Jack saw and liked: everybody a seat can see is within 10 cm of where they were then and doing the same, second by second (`seven-ref.js`, made from 03ea104), and nobody can be seen who could not be then |
| R5 | nobody stands or walks inside a piece of scenery (four seconds of a number at most, passing between small things in a wing); of the aeroplane, its body, its tail and its lower wings each by themselves (`planeBoxes`) |
| R2 | the orchestra lift is at the seating level: whoever is over it walks on it or on the hall's stair, and through nobody's chair |
| P1 | every object, 30 times a second at every handing over, under 6 m/s |
| P7 | no hand or head goes faster than 9 m/s, seen from the body, at any moment a gesture or a reach begins or ends |
| I1 | the tree is one mesh with the same parts all through, and nothing of it below the rim is ever outside the pot |
| I2 | the leaves of the card stand open at least as far as he is wide, at every height, while he is in it, and are shut when he is half a metre off |
| I3 | no steel card comes within 5 cm of Ren, on the posed body |
| I.4 | from the twelve seats none of the four who wait with it can be seen before `appear` |
| I4 | it is there, whole, still and behind its blacks, with its pilot on it and three at its tail, before anybody knows of it |
| Q1 | never more than 6 s of the show in which nobody in view walks, begins something or moves something, and no piece moves; the interval and the two blackouts apart |
| P5 | whatever moves has a hand within 0.75 m of its nearest part, or hangs on its threads, or stands on a piece |
| P6 | whatever lies waiting in a wing is hidden from all twelve seats |
| P3 | nothing in the company changes visibility, scale, material or parent after it is built |
| P8 | none of the sets' own small things comes, goes or moves with the change of a scene: what there is lies where it lies from the doors to the end |
| P4 | a seek gives the same poses as playing |

## The load-out

`company-loads.js` (the loads, every thing's place in them, the trips), `company-plan.js` (who walks where when, on paper), `company-loadout.js` (what is drawn), `Strike` in `foh.js` (the card tables), `company-loadout-check.js`. BUILDERS ONLY.

- `company.setLoadout(on, { loads })`: everybody gone home, everything where it then is; no show need be running; 0.7 s. `loads`: the sets' `buildLoads()`, for its covers. While it is on, `setScene` and `setFoh` move nothing (the scene asked for is gone to when it is off). Anything that builds or removes the foyer ends it.
- `company.pack(u)`: the step `props`, pure, `u` of 780 s. Done at about 520 s; then everything is out of sight in its shut load. `company.packFoyer(u)`: the step `foyer`, `u` of 600 s, done at 222 s. Backwards they are the load-in.
- Both give `{ t, seconds, hands, ready, mine }`. `mine`: the loads drawn here at this moment (an open case, an uncovered cart); `ready`: those the engine draws, **in place of what `sets.strike` says of them**. At 0 the cases and carts stand at their spots empty and shut, and are the engine's; at the end full and shut, and the engine's again, each cart and rail under a cover.
  The three rails and the board are drawn here at 0 as well.
- `hands`: where each of the hall's people stands, `p`, faces, `f`, walks, `v`, what they have, `ids`, and where their two hands are, `L` and `R` (either may be null), `k` how far they have reached. `company.packJobs()`: `[t0, t1, hand, path, ids]` of every walk.
- `company.loadList()`: 93 things. `company.loadAsks()`: the five loads that the sets do not have.

What is where at the end of the evening and is not in the evening itself: five things are in black bags and the board is under its cover, as the crew leave them (so they are not there to be seen going on, and the change from the show to this state and back is made where nobody looks); what was in a pocket or a hand has been handed back on to the props table; the clothes worn on the stage hang in closed bags on two rails in the corridor below; what is worn over them hangs on four folding stands in the wings (the evening's hooks are only places in the air); the late comer's coat is over their seat; three small things and the silk lie on the crash mat and not in it. The watch, the keys and the glasses went home with their owners.

| row | what it means |
|---|---|
| L1 | everything is on the list and ends in its own place, inside a shut load, through nothing else |
| L2 | nothing goes faster than 3 m/s or turns faster than 7 rad/s |
| L3 | whatever moves has the hand of the one whose it is on it, and nobody reaches further than 1.02 m (the white cards come in on their threads, from the rail) |
| L4 | what gives something away is in its bag or under its cover from the first second of the state to the last: from 24 places (the deck, the wings, the seats, the fly rail, the galleries, the grid) every line to it meets that bag or cover first, whatever else may stand between |
| L5 | the four have a way for every walk, never nearer than 0.45 m to one another, never in a piece, done in time |
| L6 | the same second is the same from anywhere |
| L7 | the card tables bare, the boxes in their case, each in somebody's hands |
| L8 | afterwards the company is exactly as it was |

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
