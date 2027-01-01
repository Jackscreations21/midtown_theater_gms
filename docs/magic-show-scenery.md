# Now You See Me Live (the magic show): the rig and the set

The magic show on the Van Wezel's stage. Look at it with `tools/magic-show-see.html` (a plain box of the stage) or `tools/magic-show-house.html` (the hall itself, dressed), or headless with
`node tools/magic-show-see.mjs steps.json` (port 9397, server 8397; `--page tools/magic-show-house.html` for the hall).

**The look.** Totally black behind, haze only near the lamps. Three matching trusses hang one behind the other, each a little off the deck with a moving head under each foot; at the very back an eye of truss with the ring and the spade in it.

## Jack's round (2026-12-31)

| He said | Now |
|---|---|
| "there should be 3 main truss that are like the one on the stage right now ... slightly lifted up on a fly and have a moving head on the bottom ... each have lights like the one there has now" | Three alike, 13.8, 11.2 and 9.8 m wide: seven lamps up each tower, the header full of them, two pairs of blinders a tower. The feet hang 85 cm up on wires and shackles, a moving head under each |
| "all the way at the back there should be one in the shape of an eye" | An almond of truss, 8.4 m wide, sixteen lamps along it. Our own drawing. The ring with its ten lamps is the iris, the spade the pupil |
| "a slow chase at intermission and preshow and after show" | One soft crest up one tower, over the header and down the other, eleven seconds a round, a little later on each truss behind. It runs off the frame's own time and never puts a lamp right out |
| "dont make it have a white background make it be totally black" | The back is a black cloth with folds that takes no light. Four backlights had added up to a pale wash in front of it; that is gone, and most of the haze that lay over the whole picture |
| "work mode ... turns off all the stage lights and just turns on the work light" | The set's half: `sets.setWork(true)` |
| "a black curtain with an eye shaped truss and lights on it" | The front cloth, between the first and second truss, is black velour now and carries a smaller eye with 22 lamps. Three numbers already play in front of it while the next is set behind |
| "the set kinda looks fake" | The steel takes two colours, the blue inside it and what the lamps beside it are doing, and it wears clamps, safety wires, taped cable looms, foot plates and shackles. The lamps have faces: a rim, a ring of LEDs, a cream heart, never a flat white disc. Beams have a bright core and a soft skirt, and the smoke breaks them. The floor has strips, tape, scuffs and dust. The folds are not all alike |

The smoky sheer cloth of his photographs is still there (`gauze`), but no picture uses it now that the back is to be black.

## Measured from the owner's photographs

The lamps' spacing, the pairs of blinders on their arms, the overhead truss (five movers and four washes by turns, two pairs of blinders, a projector in a pale box), nine lamps along the front edge, the low beams either side, and the pixel battens are his photographs', scaled to this wider opening.
The screen is 7.0 × 4.1 m, the photographs' proportion from the stalls.

## The house

Truss columns with warm bulbs either side of the arch; six brass lanterns up each side wall with the posters of a magicians' society between them; blue drapes and drifting smoke in light; playing cards pinned out of reach;
over the arch four aces round an empty card, the title in lamps, and the founders' portraits. While the show plays it all sinks to a glimmer. `check()` proves from 403 seats that nothing crosses the stage picture or covers a door or an exit light.

**The rest of the house** (`house-through.js`): from the last of the lanterns by the arch to the back wall, a bay at a time: banners, bills, a medallion of the emblem, hands and flights of cards, swags with lamps along them, a lantern on every pier. On the back wall the name in lamps over the control room, curtains, bills and lanterns; on the follow-spots' box, front and back, lamps, swags and cards; on the low ceiling, strings of small lamps and cards. Lanterns, strings and the light on the walls breathe slowly, and suits of cards drift over the walls. All of it burns before the show, in the interval and after it. While the show plays it goes by the house lights and is never above them: in the dark none of it is drawn. In the first number of the second half it only goes out. 47,000 triangles and 18 draws for the whole house at once.

**In the foyer**, six tables where everybody takes a card, each with its back to the street's wall: two between the street doors' gates, one each side on the way round, one each side where the way turns to the auditorium's doors. Velour to the carpet, black or blue, brass bowls of cards, stacks, a lamp and the sign; three lengths, no two laid alike. Each table's bowls and stacks show how full it is. The spare boxes are in a cupboard on the back of the box office. All of it is there only while this show is on, and is drawn only outside the auditorium. 10,000 to 24,000 triangles a table, six draws each.

The foyer's poster frames, both displays of merchandise, the cabinets by the bars and the price boards are this show's while it is on: six posters of our own, four shirts, programmes, packs of cards, posters in tubes. The Understudy's come back when the show is taken off.

## Numbers

186 lamps, 717 pixels and 31 spark units, each with an address. 109,000 to 129,000 triangles; draws 37 to 78 for the rig and the pieces, up to 96 in one number with its hand props (both limits in the check were raised for this round, from 120,000 and 72). In the page, from the stalls, 1280 × 720: 19 to 20 ms a frame, the same as before within the noise. The house: 11,000 triangles, 4 draws.

# BUILDERS ONLY BELOW. JACK: PLEASE STOP READING HERE.

- `plan.js` holds everything that is where and when, pure; `pieceAt()` is one line through the whole evening. `check.js`: speeds, meetings on the floor four times a second, lids and lifts, columns, straight lines from S1 to S12, budgets, marks, waiting volumes triangle by triangle, the blackout, seek = play.
- Every part that is not glass or cloth is one material (`solid`): how metallic and how rough come from the vertices, so a piece is one draw. Every lamp of the rig is in six instanced bodies and four instanced light meshes (lens, glow, beam, reflection on the deck); every pixel is in one.
- The understage: a platform, three lids, two lifts with a smaller one inside the first, a ladder, a stair. What the hall must open is in `assets/magic-show/wanted.md`.
- The lower panels of the glass cabinet are real planar reflections (`mirrors.js`), cropped to the glass, 256 px. Measured with them and without them from the twelve seats, in the `glass` look: mean difference 1.5 to 3.1 % where there is any. The largest single difference (up to 16 %, on no more than 135 pixels) is at the lit columns.
- The arm and the wire form, measured the same way: at most one step in 255 from every seat, in the `curtain` look. The table's lower volume disappears from the front row once the haze low behind it is gone.
- **The eye cloth** is the design's Front Cloth (piece `FC`, track `FC.y`: out 10.8, in 0, 9 s, 2.25 m/s at most), black now. In for every card number, with the next number set behind it: from the end of fa-01b through fa-02 and fa-03; from the end of fa-04 through fa-05 and fa-splice; the first five minutes of the interval; fa-08; and fa-11.
  **The LED screen** hangs downstage of it, on set 11 (z 3.68), and is flown in and out as each number wants it; while it is in, the eye rises over its top edge. It clears the house's pars on 10 by 9 cm, its border on 12 by 3, marks and the live camera by 0.35 m. `SCREEN BLACK` (`MB`) is only used from the end of fa-10 to 54 s of fa-11: the chest's stand comes on from the second bay across the eye cloth's line, so the plain black covers first and the eye cloth comes in at 21 to 30 s.
- **The second and third trusses and the eye fly.** Their feet stand where people, the car and the lifter work, so they go up (2.05, 1.85 and 2.3 m) as soon as the Black is in in fa-02 and come down in fa-after; the eye comes down again before the Black goes out in fa-12. The second goes 1.75 m higher still for the cabinet in fa-11. Nobody can see any of that but the last. Tracks `rig.up`, `rig.more`, `eye.up`.
- In the interval the Black goes out and all three are down from 5:30 to 11:36 (`RIGIN`), when nobody is behind it: the last of the crew has gone at 5:25 and the first is back at 11:44.
- Nobody passes within half a metre of the second or third truss or the eye while it is in reach of them (every person, ten times a second). The company's `way()` now knows all three, the eye and the lamps on the deck (its rows R1 and R3).
- The full black at the back has `lxSelf`: the page's light adds nothing to it. The eye on the front cloth follows the first truss' lamps unless `sets.eyeCloth(true)` says somebody drives it (`practicals['eye cloth']`, `['front cloth']` the card in its middle).
- Changes from the design, each with its reason: the lift stays as the frame's floor until it can go unseen; the screen's size; a plain black that comes in with the screen (set 17), because the screen alone does not cover a change; the inner portal upstage at z 8.51 with its feet 2.1 m up; side blacks across the wings' ends; a table 8 cm deeper; the car waits upstage of the last leg, stage right, all evening but for its number, and drives round for the finale; what is parked is parked where the end seats cannot see it; the mat stands on edge until it is wanted; one wall of the cage falls inward, or it would reach the frame.
- Stills only: nobody has watched any of it move. The pieces were looked at under the preview's stand-in lamps, the whole set under the show's own light in the page.
