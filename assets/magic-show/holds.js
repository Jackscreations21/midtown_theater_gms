/* THE MAGIC SHOW: HOW A THING SITS IN A HAND  (assets/magic-show/holds.js)
   Each is a fixed place in the hand's own grip (figures.js: x across the palm to the thumb, y back along the fingers to the wrist; z here is always out of
   the PALM, on either hand): { p: [x, y, z] metres, r: [x, y, z] turned, XYZ }. A held thing moves as the hand moves and no other way. */
const PI = Math.PI;
export const HOLD = {
  rod:    { p: [0, 0, 0], r: [0, 0, -PI / 2] },                      // a stick through the fist
  rodDown: { p: [0, 0, 0], r: [0, 0, PI / 2] },
  flat:   { p: [0, -0.03, 0.012], r: [PI / 2, 0, 0] },               // lying on an open palm
  pinch:  { p: [0.03, -0.075, 0.03], r: [PI, 0, 0] },                // between finger and thumb, standing out past them
  deal:   { p: [0.012, -0.02, 0.026], r: [PI, 0, 0] },               // a deck along the fingers
  palm:   { p: [-0.006, 0.012, 0.0], r: [PI, 0, 0.12] },                 // flat against the palm, covered
  behind: { p: [0.0, -0.05, -0.036], r: [PI, 0, 0] },                // along the backs of the fingers
  fan:    { p: [0, -0.045, 0.03], r: [0, 0, PI] },
  fanOut: { p: [0, -0.045, 0.03], r: [PI, 0, 0] },                  // the same, its faces out past the palm
  hang:   { p: [0, -0.02, 0.012], r: [0, PI / 2, 0] },               // a handle in hooked fingers, the thing below
  hook:   { p: [0.02, -0.08, 0.02], r: [PI, 0, 0] },
  board:  { p: [-0.02, -0.1, 0.03], r: [PI, 0, 0] },
};
