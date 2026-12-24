# What the Bullseye would like from the building

1. **Tickets.** `crowd.js` sells none for this floor yet, so no visitor comes. `book.js` has the rule as a function in the shape of `crowd.js`'s own `book()`:

   ```js
   import { bookAxe } from './axe/book.js';
   // in make(): const axes = {};      in book(k, p, t):
   if (k === 'axe') return bookAxe(B, p, t, { q, taken: axes, r });     // → { do: 'axe', unit, from, start, end, to, slot } or null
   ```

   It keeps children off units 0 to 5, fills whichever half has room, and refuses parties of 1 or more than 6. `hours.json`'s `crowd.share` needs an `axe` figure; `LEVELS` in `crowd.js` needs `axe: 'f5'`.
2. **Two poses.** Nobody's body knows how to throw. The figures are in `moves.js`; until these lines are in, a thrower stands in the `aim` pose while the axe flies, and nothing else changes. The module
   looks at `folk.js`'s `POSES` and uses the real throws as soon as they are there. Tried in a copy: the hatchet and the dart sit in the hand all the way to the release.
   - `assets/trapdoor/folk.js`: add `'axe-throw': 'TD_AxeThrow', 'dart-throw': 'TD_DartThrow'` to `CLIP`; `TD_AxeThrow: 'Interact', TD_DartThrow: 'Interact'` to `SPARE`; `'axe-throw', 'dart-throw'` to `ONCE`.
   - `assets/city/people.js`: `import { AXE_DUR, AXE_KEYS, DART_DUR, DART_KEYS } from '../trapdoor/axe/moves.js';` and, in `trapdoorPoses` after `make('TD_Aim', …)`:

   ```js
   for (const [name, dur, K] of [['TD_AxeThrow', AXE_DUR, AXE_KEYS], ['TD_DartThrow', DART_DUR, DART_KEYS]]) make(name, dur, false, t => { const q = key(K, t); feet(q[0], [0.02, 0, q[2]], [q[3] < -0.02 ? -0.02 : 0, 0, q[3]]); lean(q[1]); armIK(S, pose, W, 'r', V(q[4] * k, q[5] * k, q[6] * k), V(-0.7, -0.5, -0.5), V(0, 0.75, 0.6), V(0.9, 0, 0.2)); armIK(S, pose, W, 'l', V(q[7] * k, q[8] * k, q[9] * k), V(0.7, -0.6, -0.4), V(0, -0.1, 1), V(0, -1, 0)); });
   ```
3. **Two posts that move by the clock**, `axe-boards` (a tech) and `axe-safety` (a marshal), have `pose(t, out)` and `self: true`, like the pinsetter technician. The board man carries a new block at 1.08 m:
   the module draws the block wherever `crew.js` puts him, so whoever draws him must use `post.pose`.
4. **The staff's floors.** `staff/floors.json` wants this floor's solids and posts (`tests/bake.mjs`), and a level 5 in its `LEVEL` and grids.
