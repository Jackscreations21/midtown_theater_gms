# Double, Double: the sets

The owner's second spy comedy, for the Van Wezel's stage. One module, `assets/double-double/scenery.js`, to one plan (`plan.js`: sizes, line sets, stores, running order, every move and mark). Look at
it with `tools/double-double-see.html` (a plain box of the stage; its light is a stand-in) or `node tools/double-double-see.mjs steps.json` (headless, port 9394, server 8394).

**The look.** Two midnight-blue lacquer frames round the stage with four thin lines of light in them, one for each agency: one lit in that agency's scene, all four when they meet.

| Place | What it is |
|---|---|
| The Bureau | pale oak, curved, reeded; round windows; a sunburst clock over the Chief's door; twelve desks and ROBIN's; lockers, cabinets, the tube post, the tin nobody can reach |
| The Directorate | the same two walls turned round: fluted gold, mirrored columns, a bar and a banquette; ten lit steps; plum velvet; a light-up floor; a mirror ball with a camera in it |
| The Street | two stone and brick fronts, two revolving doors, two lamps, four tall windows with a real room behind each |
| The Network | thirty televisions in black glass, a neon eye, a neon grid |
| The Reading Room | the backs of the televisions: two walls of books that curve over at the top; a rolling ladder; one long table |
| ROBIN's flat | one room on a wagon under its own bit of roof; three telephones, and a fourth in the fridge |
| The Outfit | a log porch whose walls fold out, the lodge behind, hay and fences, painted hills, a neon boot |
| The hotel | a marble wall for the lobby and the ballroom; the Directorate's stair with a carpet; key rack, lift, revolving door |
| The ballroom | four rooms side by side as the house sees them (A, B, C, D); glazed folding walls; a post with four doors and one brass hook |
| The roof | the hotel's letters from behind, tank, skylight, stair house, the city |
| Quill and Marsh | ROBIN's room repainted, in front of the Street with all four windows lit; the sign from behind |

## Where it lives, and how it moves

| Piece | Kept | Moved by |
|---|---|---|
| The two curved walls | bay 3, each side; out by the dock in the intermission | winches |
| The two shelf and television units | bay 2; the same | winches |
| The stair; the two window towers | behind the cloths, middle and either side | winches |
| ROBIN's room | stage-right bay 1, all evening | a winch |
| The porch | stage-left bay 1; two loads of yard in the upstage corners | a winch; two each |
| Twelve desks and ROBIN's | bay 2, in front of the shelves | their own staff |
| Act Two's: front desk, lift, revolving door, folding walls, post, the four rooms' furniture, tank, skylight, stair house | the scene store until the intermission; then bays 1 to 3 and the corners | two to four |
| The Street's front, the Bureau's centre, the lodge, the hotel wall, cloths, neon, letters, sign | the flies | |

Every change is 25 s: 4 for the actors, 17 of moves, 4 for the crew. `ways.js` works out where each piece is; `node tools/double-double-ways.mjs .1` steps every change and the intermission and says what meets what.

## Liberties

- The floor cloths change all at once, 8 s into a change, behind the screen. A real show would project them.
- In the script the ballroom's walls make a plain cross. Here the two back rooms stand further in than the two front ones, so that the house sees all four; the walls are glazed for the same reason.
- The staff do not sit at the desks as they travel, and what stands on the furniture does not slide.
- The front of the hotel's lift goes nowhere: its doors open on a real car, but the car stays.
- Palm leaves may brush other things in the wings: the check leaves them out.

## Check

`sets.check()`: the budget (100,000 triangles and 45 draws a scene, the sets alone); every change stepped on footprints; the real shapes inside those footprints; walls, grid, stair holes, both screens; speeds (2 m/s on
the floor, 2.25 flown); every mark on a real floor or seat and clear of scenery; line sets; seek = play; files and faces. It does not know the crew or the company.
