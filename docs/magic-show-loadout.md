# Now You See Me Live: the load-out and the load-in

The plan, 2027-01-01. **The buttons work, and there is a first version to watch** (not yet in it: the crew taking down the house's decorations, the card tables and the seats over the pit, which still change behind the loading card). Jack: "after the show is in make a load in and out animation for it and store all the stuff in the set store".

## What you will see

The same kind of thing as The Understudy's, for this show: the work lights up, the dock door open, and a crew of eighteen taking it apart and wheeling and carrying it to the store, one real piece at a time, by ways people can really walk. Nothing jumps and nothing vanishes.

- **Load out.** The seats over the orchestra pit go back under the stalls. The card tables and the big decorations come in from the foyer and the house. Everything on wheels rolls out through the dock door. What hangs comes down to the floor, is unclipped,
  and its pipe goes up bare. The trusses are unbolted into lengths and their lamps go into cases; the curtains are folded into hampers. The stage is swept, and the pale cloth goes up at mid stage, as it does now.
- **Load in.** The same work the other way round. It ends with the show set for its first number.
- **The secrets stay secret.** As with a real magic show, whatever would give a trick away is packed or covered before it moves. You will see black covers and locked cases go by, with a number and DO NOT OPEN on them.
- **Where it is kept:** bay 2 of the set store, which has been waiting for a second show, with this show's name over it.

**The buttons** are the ones you have, in the Set row: **Load out**, **Load in**, **Pause load**, **Cancel load**, and the speed slider from 1 to 200.

- **Load out** takes out whichever show is on the stage.
- **Load in**, on an empty stage, asks which: The Understudy, or Now You See Me Live.
- The button in the top bar that puts the show on **at once** stays, for when you do not want to watch the work.
- The Understudy works exactly as now. Its set stays on the stage until you press Load out, after its last day too.

## For you to decide

(Both are being built the recommended way, so that either can be changed.)

1. **Bay 2 is half the size this show needs.** Packed tight, its pieces want about 89 square metres of floor; bay 2 has 45. The choices: **(a)** use bay 3 beside it as well, and stack the house's spare decks that are there now (recommended); **(b)** tall steel racks in bay 2, with a
   forklift putting the light things up high: good to watch, and more work to make.
2. **The house's decorations.** The crew take down the big ones, the posters and the card tables (recommended); or everything you see in the house stays up between visits, and only the stage is loaded out, which is shorter.

# BUILDERS ONLY BELOW. JACK: PLEASE STOP READING HERE.

## 1. Two shows and one stage: the states

The Understudy's state is `LO.mode` (null, `out`, `struck`, `in`). A visiting show is on only while it is `struck`. That stays so. The new state is this show's own, `LM`, and lives inside `struck`:

| the stage | `LO.mode` | `LM.mode` | `WW` | Load out | Load in |
|---|---|---|---|---|---|
| The Understudy on | null | null | off | The Understudy's, as now | (says it is in) |
| bare, the cyc hung | `struck` | null | off | (says it is struck) | asks which show |
| this show being built | `struck` | `in` | its sets only | (Pause, Cancel) | (Pause, Cancel) |
| this show on | `struck` | null | on | this show's | (says it is in) |
| this show being struck | `struck` | `out` | its sets only | (Pause, Cancel) | (Pause, Cancel) |

- Because `LO.mode` is `struck` throughout, everything that asks "is the house dark?" (`opDark`, the day, the Skip box) already answers right.
- "At once" (`wwPut`, `wwOffStage`) is untouched: it goes straight to the ends of these plans.
- Load out waits for the show to be stopped and the audience gone, as The Understudy's does.
- Kept for the tab: `{ show, mode, tau }`. A reload in the middle comes back at the same second.
- The set and the company are both made behind the usual card at the start of a load-in, so nothing freezes at its end.

## 2. The engine: The Understudy's, with the show as an argument

`loManifest`, `loHomes`, `loPlanCtx`, `loLanes`, `loLanesMore`, `loPlan`, `loPose` and `loCheck` read `USC.api`, `LO.man`, `LO.plans` and `LOUT.shows.understudy` by name. They get a **source** instead: `{ key, api, pieces(), looks, bays, rest, order }`. The Understudy's is the default. The ways (A*), the reservation in space and time, the crew,
the sections, the battens and the cyc are used as they are.

**The guard, before anything else is written:** `MIDTOWN.vanWezel.loadout.guard()` makes The Understudy's three plans (`out-a1`, `out-a2`, `in`) and compares every number of them, and of what they are made from, with `assets/van-wezel/loadout-guard.json`. The plans are not the same from one page to the next (the lamps on the trusses sway while they are measured, and a centimetre moves a walk by a second), so the swaying pieces are planned from their measures as written down. One different line fails it, by name. It wants the magic show off the stage (its seats hold the lift 15 cm lower).

## 3. The strike, in order

Eighteen people, The Understudy's call: eight on the deck in two gangs, two at the fly rail, four for props, four for the house. Anything in the same row may overlap.

| | what | who |
|---|---|---|
| 1 | work light; dock door up, the house's own black out; lamps and sound off | fly |
| 2 | the lift down, the seat wagon under the stalls, the lift back up, its stair rolled out. First, because the lift is wanted in 7 | props |
| 3 | foyer tables, merchandise, posters and the big house pieces: down the side aisles, up the stage stair, out. The secret pieces cased and covered where they stand, behind the black | house; props |
| 4 | what is parked in the dock and the lane, nearest the bay first; then the wings: each rolled straight to its place in the bay | deck, two gangs |
| 5 | over the clear deck, one line at a time: what hangs, landed, unclipped, folded or split, out; the screen; the front cloths into hampers | fly, deck |
| 6 | the third truss with the eye, the second, the first: down to the deck on their own lines, lamps into cases, unbolted into lengths, out | deck, fly |
| 7 | under the stage: the small lifts, then the platform in sections, through the pit door on to the orchestra lift, up to the stage, out. The floor's openings closed with its own panels from above | props, deck |
| 8 | The Understudy's shelves under the stage filled again with its own things | props |
| 9 | the legs and the full black last, so that nothing of 3 to 7 is seen from the house before it is covered; into hampers | fly, deck |
| 10 | sweep; the house's legs and black back in; the cyc hung; ghost light; crew home; door down | all |

**The build** is that order backwards: the cyc struck; The Understudy's things under the stage moved out of the way; the openings and the platform; **the blacks before anything secret comes through the door**; trusses; what hangs; what rolls; the house; the seats; focus and check.

## 4. What collides, and how each is settled

| clash | settled by |
|---|---|
| **The store under the stage.** This show's platform stands among The Understudy's shelves. Today its things there are simply not drawn while the show is on (the page's `wksUnd`) | The crew move what is in the way to the clear floor of the same room before the platform goes in, and back after it has gone. Where things stand is a pose kept by this show, never written into The Understudy's own list, which is put back exactly |
| **The stage lift.** The Understudy's plan needs it free; this show has it held, with the seat wagon on it (`WW.pit`) | Row 2. While `LM` runs the lift is the plan's alone; `wwPit` takes it again only when the show stands. The Understudy's load-in cannot begin while the wagon is out |
| **Line 29.** The cyc of the empty stage and this show's black (`BD`) hang on the same line | Never both: the cyc is struck before the black is tied on, and the black is in its hamper before the cyc is hung. A check row says so |
| **Openings in the floor** (`wwCuts` cuts the hall's own floor in one go) | The cut stays as it is, and a set of floor panels lies in it. The crew lift the panels out one by one and lay them back. The player's own safety floor (#270) stays over every opening |
| **The store's driving lane.** During the show its pieces park in the dock and across the lane, where The Understudy's crew drive | They all go to the bay in row 4. The Understudy's load-in may start only from an empty lane, which is the end of this show's strike |
| **Bay 2 is The Understudy's overflow** in the packer, though nothing of it is there now | Kept for this show from now on. A check row says so if The Understudy's set ever grows into it |
| **The Understudy's decorations in the house**: 41 pieces stay on the walls after its load-out, and are only left out of the picture while this show is on | The same as now: they go out of the picture, and come back, behind the card at the start and the end, never in front of anybody. Or the crew take them down too, if Jack wants the house done properly (his second answer) |
| **The line sets** the show takes over and the house's own that fly out for it (`wwLines`, `wwFliesOut`) | One at a time in the plan, hands at the rail, instead of all at once |
| **Too long for the door or the bay** (the trusses, the frame, the cards, the great piece) | Split or folded as the sets' list says. The sections are the engine's own cut of the same triangles, so the change is not seen |

**Secrets.** The player can walk anywhere during a strike. So: nothing in the sets' `secrets` list moves uncovered; its cover goes on behind the black with the piece still in its place, two people, cloth first; under the stage the lifts and the platform go in cases. The covers and cases are pieces like any other, and are made by the sets.

## 5. What I need

**From the sets helper: in** (#274; `assets/magic-show/loadout.js`, `strike.js`; written out in `assets/magic-show/wanted.md`). What it is, and what it changes here:

- **The strike is 30 steps**, and `strike(n, u)` is pure: the set at step n, u of the way through. What travels is not the pieces but **106 loads**: carts, cases, hampers and covers, each standing ready at a given spot when its step is done. So the plan is: a step worked where it stands, then its loads taken to the store by the
  engine's own ways, and a step may begin only when the spots it needs are empty.
- **The swap.** In a step a piece goes and its cart is there. Never in the open: a cloak goes over both, two people, and comes off the cart (or stays on it, for a secret one).
- **Packed**: 41 loads in bays 2 and 3; 64 smaller ones in the store under the stage, the platform and the lifts among them, so those do not come up on the orchestra lift; the great piece stays hanging in the dock, 2.15 m higher.
- **One after another the steps take 343 minutes.** With the gangs working side by side it has to come down to something like The Understudy's two and a half hours.
- **To be measured by me**: whether each load can be got out past the others; the door under the stage (taken to pass 0.97 by 1.98 m); the boxes of the house's decorations against the picture.

**From the company helper**: in (`docs/magic-show-company.md`, `The load-out`; the loads it asks the sets for: `assets/magic-show/wanted.md`). What was asked:

1. `company.setLoadout(on)`. On: none of the show's people is there (the ushers too), and every hand prop, costume and card is where it is at the end of the evening, `fa-after` at 599 s, in the wings, the foyer and the dressing rooms. Off: as it was. It has to work with the company just built and no show running.
2. `company.loadList()`: every hand prop, costume and box of cards: `{ id, object, at: [x, y, z], load }`, `load` one of the set's (`props 1`, `props 2`, `tables`, `chairs`, `small stands`, `foyer cases`), nothing left out. What does not fit in those, and how many hanging rails the costumes want (1.5 by 0.6 by 1.9 m each): say so, and the sets add the loads.
3. `company.pack(u)`, pure, 0 to 1: during the set's step `props` (780 s, four hands) each of them in turn goes from where it is into its load, carried there and not flying, and is out of sight only once it is in a shut case. Backwards it is the load-in.
4. For each, who carries it and by what way (`[[t0, t1, hand, path]]`), so that the load-out's own crew can be put at it; the crew are the hall's eighteen, drawn by the engine.
5. No secret thing uncovered: what gives a trick away is in a closed case before it leaves the wing.

## 6. The numbers

Read off the page on 2027-01-01 (main `7d8e847`, this show on).

- **The Understudy**: 239 items, 31 of them split; its load-in is 219 pieces, 245 jobs and 147 minutes at real speed. 110 things in bay 1, 57 in hampers, 5 elsewhere on the store's floor, 36 under the stage. **Nothing of it spills into bay 2.**
- **Under the stage**: 21 of those 36 stand where this show's platform and its stair go: eight truss posts, three monitors, three flash pots, a guitar and a bass, the gong, a ladder, a hand truck, a road case and a cable coil. Two people can move them in a few trips.
- **Still in the house**: 41 pieces of The Understudy's decoration that its load-out leaves on the walls. While this show is on they are only left out of the picture.
- **Floor wanted**: about 89 square metres for this show's pieces with a footprint, the long ones on edge or folded (an estimate from `FOOT` in `plan.js`; trusses, cloths, lamps, platform and covers come on top). Bay 2 is 45, bay 3 is 53 and has the house's stock in it.
- **Time at real speed, with the hall's eighteen**: 4 hours 51 minutes, out or in ( the house and the foyer not in it). At the slider's usual 30 that is about 10 minutes; at 200, about a minute and a half; at 1, the real time.

## 7. The order of building, a pull request each

1. The source argument, and the guard of The Understudy's plans. Nothing to see.
2. The state `LM`, the Set row's buttons for both shows, saving and reloading, with a plan of only the rolling pieces (row 4).
3. What hangs, and the trusses (rows 5, 6 and 9).
4. Under the stage, the floor, the lift and the seats (rows 2, 7 and 8).
5. The house and the foyer (row 3), if Jack says so.
6. The load-in, the whole checked, the docs.

**The checks**, rows of `MIDTOWN.vanWezel.loadout.check()` for this show as for The Understudy: every piece has a place and nothing overlaps; each plan ends where the other begins; nothing faster than the people who move it; nobody through a wall or another piece; nothing comes or goes or jumps, followed every second of the plan; seek gives the
same as play; no secret piece uncovered in any second of it; the lift, line 29 and the lane never used by two at once; and at the end of a load-in, the show's own 16 rows. Then a picture every minute of the plan, looked at.

**What could go wrong:** the plans may find no way for the biggest pieces past the trusses' legs (then they wait for row 6); both shows' sets are in memory at once, and both are drawn when the camera is in the store; and how long it takes at real speed is not known until the first plan is made.

## 8. What is built, and what is not (the first version)

`LM` and the buttons are in `midtown.html` (banner A VISITING SHOW'S LOAD-OUT AND LOAD-IN), the planner in `assets/visiting-show/loadplan.js`, what waits for what in `assets/magic-show/loadorder.js`. On the console: `MIDTOWN.vanWezel.loadout.visit` (`out()`, `in()`, `seek(0…1)`, `state`).

- **The ways.** A cart goes lengthwise, one behind another on the one way, round everything The Understudy has in the store. The dock is emptied first, because everything else has to pass through it. The store is packed in the order the strike fills it (`loadfill.js`, the sets'). Long carts take two places on the orchestra lift.
- **Hands.** `tasks(step)` in `loadorder.js` says what in a step wants somebody at it, when, and where they stand: pushed, carried, or a cloth held. It repeats the seconds and ways of `strike.js`: who changes them there changes them here. The four who pack the small things are the company's own plan (`company.pack`, `HANDS`).
- **The trusses and the eye** (`loadout-lengths.js`) are let down, unbolted from their feet up, and each length is carried by two to its cart, which fills as they come. What stands on the floor with the first truss is carried too. The black floor is rolled up in twelve strips.
- **Covered from the first minute.** Every piece of the list's secret ones that stands on a floor has its cover or a cloth on from the start, a mat lies over each opening, and a black curtain that stops whoever walks hangs round what is below. Measured from the eyes of the crew and from the fly rail, every four minutes of the load-out: no more than slivers, but for `case` once from close by.
- **The check**: `MIDTOWN.vanWezel.loadout.visit.check()`, also rows of `loadout.check()` and a row of checkAll.
- **The store when this show is off.** Its loads stand there covered and labelled, and none of The Understudy's carts goes through them in any of its three plans (`clash()` in `loadfill.js`, from a fixed copy of a map of its ways; measured again in the page). **If The Understudy's plans ever change, that map has to be taken again**, and the packing looked at. Its crew brush past seven of them, by a third of a metre at most.
- **Still open.** The seats over the pit, the house's decorations and the card tables change behind the card. What hangs is let down by nobody in particular. Five pairs of carts meet by more than 0.3 m, four of them on the orchestra lift.
