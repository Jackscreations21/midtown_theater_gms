# The Fifth Ace: the rig and the set

The magic show on the Van Wezel's stage. Look at it with `tools/magic-show-see.html` (a plain box of the stage) or `tools/magic-show-house.html` (the hall itself, dressed), or headless with
`node tools/magic-show-see.mjs steps.json` (port 9397, server 8397; `--page tools/magic-show-house.html` for the hall).

**The look.** A black stage in haze: silver box truss with warm round lamps, deep blue light on the steel, a big LED screen, a ring of lights at the back, and smoke in light on a sheer cloth.

## Measured from the owner's photographs

| In the photographs | Here |
|---|---|
| Outer portal: seven lamps up each tower, nine across the header, about 1.1 m apart; two pairs of blinders on arms on the stage's side | the same pitch; the Van Wezel's opening is wider for its height, so the header has eleven |
| Inner portal: two shorter towers hung clear of the floor, five lamps each; its own truss with five movers and four round washes | the same |
| Two short columns upstage with four lamps each and four pairs between them | the same |
| An oval of lights: fourteen outside, ten inside, one in the middle | **ours is a round ring**: sixteen outside, ten inside, a line of 72 pixels and a spade |
| Screen about 0.43 of the portal's width; on the stage before the show, high over the ring at the end | 7.0 × 4.1 m, the same proportion from the stalls |
| Overhead truss: five movers and four washes by turns, two pairs of blinders, a projector in a pale box | the same |
| Nine lamps along the front edge, a four-lamp blinder, four monitors, a low beam each side | the same, with a four at each side |
| At the end: a sheer cloth in panels with smoke projected on it, pixel battens along the top | the same |

**Where it differs:** the portal is wider; the ring is round; the screen shows our own title card; the smoke on the cloth is softer; there are more visible star rays in the full blue look; there is a chest hanging over the stage.

## The house

Truss columns with warm bulbs either side of the arch; six brass lanterns up each side wall with the posters of a magicians' society between them; blue drapes and drifting smoke in light; playing cards pinned out of reach;
over the arch four aces round an empty card, the title in lamps, and the founders' portraits. While the show plays it all sinks to a glimmer. `check()` proves from 403 seats that nothing crosses the stage picture or covers a door or an exit light.

## Numbers

132 lamps, 767 pixels and 31 spark units, each with an address. 79,000 to 99,000 triangles. Draws: 30 to 71 for the rig and the pieces (the aim was 60; three scenes pass it), up to 85 in one number with its hand props. The house: 11,000 triangles, 4 draws.

# BUILDERS ONLY BELOW. JACK: PLEASE STOP READING HERE.

- `plan.js` holds everything that is where and when, pure; `pieceAt()` is one line through the whole evening. `check.js`: speeds, meetings on the floor four times a second, lids and lifts, columns, straight lines from S1 to S12, budgets, marks, waiting volumes triangle by triangle, the blackout, seek = play.
- Every part that is not glass or cloth is one material (`solid`): how metallic and how rough come from the vertices, so a piece is one draw. Every lamp of the rig is in six instanced bodies and four instanced light meshes (lens, glow, beam, reflection on the deck); every pixel is in one.
- The understage: a platform, three lids, two lifts with a smaller one inside the first, a ladder, a stair. What the hall must open is in `assets/magic-show/wanted.md`.
- The lower panels of the glass cabinet are real planar reflections (`mirrors.js`), cropped to the glass, 256 px. Measured with them and without them from the twelve seats, in the `glass` look: mean difference 1.6 to 3.2 % where there is any. The largest single difference (up to 17 %, on no more than 133 pixels) is at the lit columns.
- The arm and the wire form, measured the same way: at most one step in 255 from every seat, in the `curtain` look. The table's lower volume disappears from the front row once the haze low behind it is gone.
- Changes from the design, each with its reason: the lift stays as the frame's floor until it can go unseen; the screen's size; a plain black that comes in with the screen (set 17), because the screen alone does not cover a change; the inner portal upstage at z 8.51 with its feet 2.1 m up; side blacks across the wings' ends; a table 8 cm deeper; the car waits upstage of the last leg, stage right, all evening but for its number, and drives round for the finale; what is parked is parked where the end seats cannot see it; the mat stands on edge until it is wanted; one wall of the cage falls inward, or it would reach the frame.
- Stills only: nobody has watched any of it move. The pieces were lit by the preview's stand-in lamps, not the show's plot.
