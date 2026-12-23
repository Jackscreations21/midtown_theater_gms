/* WRONG WAY, ACT ONE: THE GROUND PLAN  (assets/wrong-way/act1-plan.js)
   Pure data and a little arithmetic, no three.js: where every wagon, flat, flown piece and crew-carried piece plays and
   stores, how each travels in every change, and where people stand, sit, enter and leave.  scenery-act1.js builds from it;
   assets/wrong-way/marks-act1.json is MARKS written out (node tools/wrong-way-marks-act1.mjs).

   TWO FRAMES.
   THE CONTRACT FRAME (all that leaves the module: marks, props, flown): The Understudy scenery's api-local frame. Origin the
   middle of the proscenium line on the deck, +x = STAGE RIGHT = house left, +z = UPSTAGE, +y up, metres.
   THE DESIGN FRAME (everything in this file): the same turned half round about y, so it reads as the house sees it:
   X = picture right = STAGE LEFT +, Z = toward the house + (so the whole stage is Z < 0), y up. contract = (-X, y, -Z).
   Angles are degrees about y: 0 faces the house, 90 stage left, -90 stage right, 180 upstage. */

export const D2R = Math.PI / 180;

/* The Van Wezel's stage house, contract metres (VWS and VWH in midtown.html, minus 77, 2.557, 0). */
export const STAGE = {
  opening: { x0: -8.42, x1: 8.42, top: 7.74 }, wall: 0.52,             // the proscenium; its stage face
  legs: { x: 9.37, z: [1.38, 4.14, 6.90, 9.66] }, borderY: 9.69,        // the masking (legs on lines 2, 14, 26, 38)
  house: { x0: -16.76, x1: 19.76, z0: 0.46, z1: 14.02, roof: 25.75, grid: 23.84 },
  holes: [[-15.50, -13.70, 2.50, 9.20], [13.70, 15.50, 2.50, 9.20]],    // the stair holes and the ways out of them
  sets: { n: 54, z0: 1.15, dz: 0.23, x0: -12.4, x1: 12.4 }, eye: { x: 0, y: 1.0, z: -15 },
};
export const setZ = n => STAGE.sets.z0 + STAGE.sets.dz * (n - 1);       // a line set's z, contract; n counts from 1 as the fly panel does

/* The nine scenes and the eight changes: [item id, its recording's seconds, the scenery's own moving time after it]. A change is
   longer than its moves: LEAD s for the actors to leave and the crew to walk on and take hold, TAIL s for the crew to walk off
   (assets/wrong-way/crew.js). `change` is the whole of it (show.js TIMES.change, the choreography's `changes`), `work` the moves'. */
export const LEAD = 6, TAIL = 7;
export const SCENES = [
  ['ww-spoken-act1-scene1', 347.3, 40], ['ww-spoken-act1-scene2', 289.4, 60], ['ww-spoken-act1-scene3', 386.3, 45],
  ['ww-spoken-act1-scene4', 326.0, 60], ['ww-spoken-act1-scene5', 376.9, 50], ['ww-spoken-act1-scene6', 304.5, 40],
  ['ww-spoken-act1-scene7', 315.6, 50], ['ww-spoken-act1-scene8', 338.8, 50], ['ww-spoken-act1-scene9', 390.9, 0],
].map(([id, seconds, work], i) => ({ id, n: i + 1, seconds, work, change: work ? work + LEAD + TAIL : 0, changeId: work ? `ww-act1-change${i + 1}` : null }));

/* The wagons' and set pieces' playing places: [X, Z, angle], and their floors' height over the deck. */
export const POSE = {
  house: [-0.30, -2.95, 0], porch: [4.30, -1.95, 0],
  shelter: [-0.60, -2.76, 0], busBench: [-0.60, -2.62, 0], busPole: [1.45, -2.30, 0], busBin: [-2.55, -2.30, 0], streetlamp: [2.70, -3.22, 0], liquor: [6.30, -3.30, -14],
  garage: [0, -3.65, 0], couch: [-0.35, -3.35, 0], ampBottle: [1.15, -3.45, -8], ampTwo: [0.70, -4.85, 0], ampBass: [-1.30, -4.83, 0], dogBed: [0.95, -2.50, 0],
  crate: [-1.90, -2.85, 0], drums: [2.15, -4.30, -20], rollDoor: [0, -1.84, 0], bulb: [0.95, -2.53, 0],
  bar: [-1.70, -3.20, 10], corridor: [-5.05, -3.70, 24], jukebox: [2.05, -3.95, -14], barDoor: [5.25, -2.05, -32], neon: [-1.60, -3.68, 10], phoneCorner: [4.35, -5.00, -10],
  court: [0.42, -3.72, 0], tablePros: [3.55, -1.75, -14], tableDef: [-3.25, -1.75, 14], gallery: [-6.30, -2.00, 90], seal: [0, -5.52, 0],
  shop: [2.20, -3.00, 0], street: [-4.60, -4.30, 6], streetBench: [-5.15, -2.55, 6], newsBox: [-3.45, -2.15, 10], lamppost: [-2.45, -2.75, 0], sky: [0, -5.75, 0],
  aptLeft: [2.10, -3.75, 0], aptRight: [-2.10, -3.75, 0], aptTable: [-0.55, -1.75, 0], aptFan: [0.98, -2.10, 62], blind: [0.75, -4.83, 0],
  pier: [0.30, -3.40, 11], pierLamp: [1.75, -4.37, 0], harbour: [0, -11.96, 0],
};
export const FLOOR = { house: 0.16, garage: 0.14, bar: 0.12, court: 0.14, shop: 0.12, aptLeft: 0.06, aptRight: 0.06, pier: 0.16 };

/* THE MARKS. A place on a piece is given in the piece's own frame and rides on it: m(piece, X, Z, angle, kind, y, extra).
   y is over the piece's floor (sit: the seat's top; prop: the surface it rests on); 'deck' is the bare stage. */
const M = {};
let cur = null;
function scene(n) { cur = M[SCENES[n - 1].id] = {}; }
function m(name, on, X, Z, a, kind, y = 0, extra) {
  const p = on === 'deck' ? [0, 0, 0] : POSE[on], f = on === 'deck' ? 0 : FLOOR[on] || 0, r = p[2] * D2R;
  const wx = p[0] + X * Math.cos(r) + Z * Math.sin(r), wz = p[1] - X * Math.sin(r) + Z * Math.cos(r);
  let ry = (a + p[2]) * D2R + Math.PI; ry = Math.atan2(Math.sin(ry), Math.cos(ry));
  const k = v => Math.round(v * 1000) / 1000 + 0;
  cur[name] = { x: k(-wx), y: k(f + y), z: k(-wz), ry: k(ry), kind, floor: k(f), on, ...(extra || {}) };
}
const wings = () => {
  m('enter-left', 'deck', 9.90, -0.95, -90, 'enter'); m('exit-left', 'deck', 9.90, -0.95, 90, 'exit');
  m('enter-right', 'deck', -9.90, -0.95, 90, 'enter'); m('exit-right', 'deck', -9.90, -0.95, -90, 'exit');
};

/* 1 THE HOUSE. The kitchen stage right and centre (counter, sink and window on its back wall), the front room upstage left
   through a wide arch, the screen door in the raked left wall, the porch outside it. */
scene(1); wings();
m('table-chair-walt', 'house', -1.72, 0.92, 90, 'sit', 0.45, { note: 'the bills in front of him, stage-right end of the table' });
m('table-chair-upstage', 'house', -0.72, 0.36, 0, 'sit', 0.45); m('table-chair-left', 'house', 0.16, 0.95, -90, 'sit', 0.45);
m('table-side', 'house', -0.72, 1.55, 180, 'stand', 0, { note: 'downstage of the table: keep it brief, it masks' });
m('slap-the-table', 'house', -1.60, 0.42, 60, 'stand');
m('sink', 'house', -2.10, 0.18, 180, 'stand'); m('sink-half-turned', 'house', -2.10, 0.22, 70, 'stand');
m('counter-lean', 'house', -1.30, 0.18, 0, 'lean', 0, { note: 'Kenny: back against the counter, cereal box' });
m('counter-sit', 'house', -1.25, -0.14, 0, 'sit', 0.91, { note: 'Lyle on the counter in the dark' });
m('fridge', 'house', 0.45, 0.35, 180, 'stand', 0, { note: 'the crayon sun at y 1.45 on its door' });
m('shoes-floor', 'house', 1.05, 0.85, 20, 'sit', 0.0, { note: 'sits on the lino to tie her shoes' });
m('kitchen-middle', 'house', 1.15, 0.45, -60, 'stand'); m('lyle-bills', 'house', 1.35, 1.15, -80, 'stand');
m('arch', 'house', 1.60, -0.45, 0, 'stand');
m('recliner', 'house', 2.45, -1.12, -8, 'sit', 0.43, { note: 'reclined: the back leans 35 degrees' });
m('screen-door-inside', 'house', 2.95, 0.66, 97, 'stand'); m('screen-door', 'house', 3.42, 0.62, 97, 'stand', 0, { note: 'in the doorway' });
m('porch', 'porch', 0.0, 0.05, -100, 'stand', 0.16); m('porch-step', 'porch', 0.25, 0.62, 20, 'sit', 0.16);
m('porch-off', 'deck', 5.60, -1.45, -100, 'stand');
m('back-of-house', 'house', 1.38, -1.62, 0, 'exit', 0, { note: 'the dark doorway in the front room\'s back wall: Annie and Lyle go to bed through it' });
m('back-of-house-off', 'deck', 1.08, -5.45, 180, 'exit'); m('back-of-house-enter', 'deck', 1.08, -5.45, 0, 'enter');
m('prop-bills', 'house', -1.10, 0.95, 0, 'prop', 0.76); m('prop-calculator', 'house', -1.22, 1.08, 90, 'prop', 0.76);
m('prop-slip', 'house', -0.72, 0.92, 0, 'prop', 0.76, { note: 'the permission slip, flat beside the bills' });
m('prop-pot', 'house', -2.10, -0.30, 0, 'prop', 0.80, { note: 'in the sink' }); m('prop-cereal', 'house', -0.60, -0.25, 0, 'prop', 0.91);
m('prop-skateboard', 'house', 2.72, 1.28, 0, 'prop', 0.0, { note: 'leant by the screen door' }); m('prop-drawing', 'house', 0.45, 0.08, 0, 'prop', 1.45);
m('prop-backpack', 'house', 1.35, 0.85, 0, 'prop');

/* 2 THE BUS STOP. */
scene(2); wings();
m('bench-right-end', 'busBench', -0.72, 0.02, 0, 'sit', 0.45, { note: 'Annie, THE POSE: knees up, trainers on the seat' });
m('bench-middle', 'busBench', 0.0, 0.02, 0, 'sit', 0.45); m('bench-left-end', 'busBench', 0.72, 0.02, 0, 'sit', 0.45, { note: 'Gil' });
m('bench-very-end', 'busBench', -0.84, 0.02, -12, 'sit', 0.45); m('gil-stands', 'busBench', 0.80, 0.62, -30, 'stand');
m('annie-stands', 'busBench', -0.90, 0.68, -80, 'stand'); m('trash-can', 'busBin', 0.42, 0.10, -90, 'stand'); m('kerb', 'deck', -3.4, -1.0, -90, 'stand');
m('under-the-lamp', 'deck', 1.95, -2.60, 0, 'stand'); m('bus-door', 'deck', -9.20, -0.95, -90, 'exit', 0, { note: 'the bus is off right' });
m('liquor-wall', 'liquor', -1.10, 0.55, 20, 'lean');
m('prop-money', 'busBench', 0.02, 0.05, 0, 'prop', 0.45); m('prop-card', 'busBench', 0.14, 0.05, 0, 'prop', 0.45);
m('prop-card-in-can', 'busBin', 0, 0, 0, 'prop', 0.30); m('prop-backpack', 'busBench', -0.72, 0.10, 0, 'prop', 0.62);

/* 3 and 7 THE GARAGE. The side door is up right; the roll-up door is the audience's side. */
const garage = () => {
  wings();
  m('couch-arm-right', 'couch', -0.95, 0.05, 20, 'sit', 0.90, { floor: 0.14 }); m('couch-right', 'couch', -0.52, 0.06, 0, 'sit', 0.58, { floor: 0.14 });
  m('couch-middle', 'couch', 0.0, 0.06, 0, 'sit', 0.58, { floor: 0.14 }); m('couch-left', 'couch', 0.52, 0.06, 0, 'sit', 0.58, { floor: 0.14 });
  m('couch-lie', 'couch', 0.0, 0.05, 90, 'lie', 0.58, { floor: 0.14, note: 'head on the stage-left arm, feet to stage right' });
  m('couch-front', 'couch', 0.0, 0.85, 0, 'stand', 0.14, { floor: 0.14 });
  m('side-door', 'garage', -2.55, -0.62, 80, 'stand'); m('side-door-off', 'deck', -4.30, -4.30, 90, 'enter'); m('side-door-exit', 'deck', -4.30, -4.30, -90, 'exit');
  m('yard-right', 'deck', -9.90, -4.145, 90, 'enter'); m('garage-middle', 'garage', -1.35, 0.95, 40, 'stand'); m('garage-down-left', 'garage', 1.75, 1.35, -40, 'stand');
  m('shelf', 'garage', -1.95, -1.05, 180, 'stand'); m('crate', 'garage', -1.90, 0.35, 0, 'stand'); m('bottle-amp', 'garage', 1.75, 0.45, -70, 'stand');
  m('dog-bed', 'dogBed', 0, 0, -25, 'lie', 0.22, { floor: 0.14 }); m('dog-couch', 'couch', 0.05, 0.10, 60, 'lie', 0.58, { floor: 0.14 });
  m('dog-feet', 'garage', -0.10, 1.05, 170, 'sit'); m('dog-crate', 'garage', -1.40, 0.55, -90, 'stand');
  m('prop-shelf-shoebox', 'garage', -2.15, -1.44, 0, 'prop', 1.36); m('prop-shelf-coffee-can', 'garage', -1.68, -1.44, 0, 'prop', 1.36);
  m('prop-bottle', 'ampBottle', 0.0, 0.0, 0, 'prop', 0.75); m('prop-guitar-couch', 'couch', 0.45, 0.08, 80, 'prop', 0.58);
  m('prop-guitar-stand', 'garage', -1.05, -0.62, 15, 'prop');
};
scene(3); garage();
m('prop-sack', 'crate', -0.14, 0.02, 0, 'prop', 0.66); m('prop-tacos', 'crate', -0.14, 0.12, 0, 'prop', 0.66); m('prop-notice', 'garage', -2.86, -0.62, 80, 'prop', 1.45);
m('prop-bass-case', 'garage', -2.40, 0.10, 60, 'prop');
scene(7); garage();
m('roll-door', 'garage', -0.45, 1.20, 0, 'stand', 0, { note: 'Cal turns to the roll-up door with the box' }); m('between-him-and-the-door', 'garage', -0.05, 1.45, 180, 'stand');
m('prop-bag', 'garage', -2.15, 0.45, 0, 'prop');

/* 4 THE BAR. Five stools, stool-1 at the stage-right end (the corridor and the phones), stool-5 toward the door. */
scene(4); wings();
[1, 2, 3, 4, 5].forEach(i => m('stool-' + i, 'bar', -1.56 + (i - 1) * 0.78, 0.82, 180, 'sit', 0.76, { note: ['', 'the far end: Brett first', '', 'Brett when he comes down, next to Annie', 'Annie', 'Lupe'][i] }));
[1, 2, 3, 4, 5].forEach(i => m('beside-stool-' + i, 'bar', -1.17 + (i - 1) * 0.78, 1.02, 180, 'stand', 0));
m('behind-bar-middle', 'bar', 0.35, -0.42, 0, 'stand'); m('behind-bar-register', 'bar', -1.35, -0.42, 180, 'stand', 0, { note: 'at the register, back to the room' });
m('behind-bar-left', 'bar', 1.35, -0.42, 0, 'stand'); m('behind-bar-far-end', 'bar', -1.70, -0.42, -20, 'stand'); m('dee-in', 'bar', 1.95, -0.42, -90, 'stand');
m('bar-phone', 'bar', 1.95, 0.55, 200, 'stand', 0, { note: 'Lupe takes the bar phone at this end' });
m('payphone', 'corridor', 0.38, 0.55, 180, 'stand'); m('back-corridor', 'corridor', -0.62, -0.10, 180, 'exit'); m('back-corridor-off', 'deck', -6.10, -5.30, 180, 'exit');
m('jukebox', 'jukebox', 0, 0.85, 180, 'stand'); m('floor-middle', 'deck', 2.35, -1.85, 60, 'stand'); m('floor-near-door', 'deck', 4.10, -1.60, 60, 'stand');
m('bar-door', 'barDoor', 0.0, 0.55, 180, 'stand'); m('bar-door-off', 'barDoor', 0.15, -0.95, 180, 'exit'); m('bar-door-enter', 'barDoor', 0.15, -0.95, 0, 'enter');
m('wing-from-door', 'deck', 9.90, -4.24, 90, 'exit');
m('prop-popcorn', 'bar', 0.98, 0.32, 0, 'prop', 1.09); m('prop-glass-annie', 'bar', 0.72, 0.36, 0, 'prop', 1.09); m('prop-glass-lupe', 'bar', 1.52, 0.36, 0, 'prop', 1.09);
m('prop-glass-brett', 'bar', -1.50, 0.36, 0, 'prop', 1.09); m('prop-register', 'bar', -1.35, -0.93, 0, 'prop', 1.02); m('prop-bar-phone', 'bar', 1.72, 0.10, 0, 'prop', 1.09);
m('prop-coat', 'bar', 1.56, 0.82, 0, 'prop', 0.76);

/* 5 THE COURTROOM. */
scene(5); wings();
m('judge', 'court', -0.55, -0.50, 0, 'sit', 1.10, { floor: 0.79 }); m('judge-steps', 'court', -1.90, 0.40, 160, 'stand', 0);
m('witness-stand', 'court', 1.42, -0.15, -8, 'sit', 0.83, { floor: 0.49, note: 'hands flat on the rail at y 1.27' }); m('witness-stand-standing', 'court', 1.42, -0.10, -8, 'stand', 0.35);
m('witness-steps', 'deck', 2.95, -3.55, -90, 'stand'); m('examining', 'deck', 1.55, -1.85, 180, 'stand'); m('examining-right', 'deck', -0.95, -1.85, 150, 'stand');
m('to-the-jury', 'deck', 0.35, -0.95, 0, 'stand', 0, { note: 'turns out front: the jury is the house' });
m('prosecution-chair', 'tablePros', 0.10, 0.62, 180, 'sit', 0.46); m('prosecution-stand', 'tablePros', -0.95, 0.45, 180, 'stand');
m('defence-chair-haskell', 'tableDef', 0.42, 0.62, 180, 'sit', 0.46); m('defence-chair-brett', 'tableDef', -0.42, 0.62, 180, 'sit', 0.46);
m('defence-stand-haskell', 'tableDef', 0.98, 0.45, 160, 'stand'); m('defence-stand-brett', 'tableDef', -0.98, 0.50, 180, 'stand');
[['annie', 0.62], ['lupe', 0.0], ['cal', -0.62]].forEach(([n, x]) => m('gallery-' + n, 'gallery', -x, 0.0, 0, 'sit', 0.46));
m('gallery-front', 'gallery', 0.0, 0.85, 0, 'stand'); m('gallery-beside', 'gallery', -1.35, 0.35, 60, 'stand');
m('house-stair-top', 'deck', 7.50, -0.90, -90, 'enter', 0, { note: 'Dee comes up the aisle and the stair from the house here' });
m('aisle-foreperson', 'deck', 8.90, 3.40, -130, 'stand', -1.07, { floor: -1.07, note: 'in the house: the end of the front aisle, below the stage stair, turned to the bench' }); m('aisle-door', 'deck', 12.20, 4.60, -110, 'enter', -0.84, { floor: -0.84, note: 'in the house: the side door the jury come back through' });
m('judge-off', 'deck', -4.90, -5.35, -90, 'exit'); m('bailiff-right', 'deck', -9.40, -4.60, 90, 'enter');
m('prop-gavel', 'court', -0.20, -0.16, 0, 'prop', 1.24); m('prop-files-prosecution', 'tablePros', -0.25, 0.05, 0, 'prop', 0.76);
m('prop-briefcase', 'tablePros', 0.52, 0.0, 0, 'prop', 0.76); m('prop-files-defence', 'tableDef', 0.25, 0.05, 0, 'prop', 0.76);

/* 6 APRIL 29, 1992. The window's halves: left = stage left (boarded first), right = stage right (the brick). */
scene(6); wings();
m('window-left', 'shop', 0.45, 1.55, 180, 'stand', -0.12, { floor: 0 }); m('window-right', 'shop', -1.15, 1.55, 180, 'stand', -0.12, { floor: 0 });
m('window-watch-annie', 'deck', 2.75, -1.10, 160, 'stand'); m('window-watch-cal', 'deck', 1.85, -1.05, 170, 'stand');
m('board-hold', 'shop', 0.05, 1.42, 165, 'stand', -0.12, { floor: 0 }); m('board-nail', 'shop', 1.25, 1.42, 200, 'stand', -0.12, { floor: 0 });
m('hole-in-the-glass', 'shop', -1.05, 1.42, 180, 'stand', -0.12, { floor: 0, note: 'the small TV within reach on the bottom shelf' });
m('shop-door', 'shop', 1.68, 1.15, 0, 'stand', -0.12, { floor: 0 }); m('shop-door-inside', 'shop', 1.68, 0.10, 180, 'exit'); m('shop-back-enter', 'shop', 1.68, 0.10, 0, 'enter');
m('sidewalk-middle', 'deck', -0.60, -1.35, -40, 'stand'); m('annie-meets-kenny', 'deck', -0.55, -1.75, -80, 'stand'); m('lupe-beside', 'deck', 0.20, -1.35, -70, 'stand');
m('under-the-lamppost', 'deck', -2.05, -2.05, 80, 'stand'); m('bus-bench-right', 'streetBench', -0.55, 0.02, 0, 'sit', 0.45); m('bus-bench-left', 'streetBench', 0.55, 0.02, 0, 'sit', 0.45);
m('run-past', 'deck', -4.60, -0.95, -90, 'stand'); m('street-up-right', 'deck', -9.90, -4.145, -90, 'exit', 0, { note: 'toward the glow' });
m('prop-stereo-box', 'deck', -2.75, -1.75, 0, 'prop'); m('prop-plywood-leaning', 'shop', -2.30, 1.18, 0, 'prop', -0.12); m('prop-small-tv', 'shop', -1.05, 0.50, 0, 'prop', 0.30);
m('prop-brick', 'shop', -1.0, 0.75, 20, 'prop', 0.02);

/* 8 THE APARTMENT. The door is down right in the raked wall, the kitchenette right, the window up centre, the bed up left. */
scene(8); wings();
m('table-chair-annie', 'aptTable', 0.72, 0.0, -90, 'sit', 0.45); m('table-chair-ray', 'aptTable', -0.72, 0.0, 90, 'sit', 0.45, { note: 'his work jacket hangs on this one' });
m('beside-her-chair', 'aptTable', 0.95, 0.42, -130, 'stand', 0, { note: 'Ray crouches here' }); m('behind-her-chair', 'aptTable', 0.85, -0.42, -60, 'stand');
m('jacket-chair', 'aptTable', -0.98, 0.35, 90, 'stand'); m('kitchenette', 'aptRight', -0.95, -0.12, 180, 'stand'); m('kitchenette-out', 'aptRight', -0.95, -0.05, 20, 'stand');
m('phone', 'aptRight', 0.72, -0.52, 180, 'stand', 0, { note: 'the wall phone at y 1.42; its dial has the padlock' }); m('phone-turned', 'aptRight', 0.80, -0.45, 40, 'stand');
m('door', 'aptRight', -1.45, 0.35, -97, 'stand'); m('door-off', 'deck', -4.75, -3.05, 90, 'enter', 0, { note: 'Lupe in the corridor' }); m('door-exit', 'deck', -4.75, -3.05, -90, 'exit');
m('corridor-right', 'deck', -9.90, -4.145, -90, 'exit'); m('key-hook', 'aptRight', -1.40, -0.20, -100, 'stand');
m('window', 'aptLeft', -1.35, -0.55, 180, 'stand'); m('fan', 'aptFan', 0.0, 0.80, 180, 'stand');
m('bed-end', 'aptLeft', 0.24, -0.35, -50, 'sit', 0.52, { note: 'THE POSE: bare feet on the bedspread, facing the fan' }); m('bed-side', 'aptLeft', 0.85, 0.00, 0, 'sit', 0.52);
m('prop-list', 'aptTable', 0.22, 0.0, 0, 'prop', 0.75); m('prop-list-counter', 'aptRight', -0.45, -0.72, 0, 'prop', 0.91); m('prop-oranges', 'aptRight', -0.78, -0.72, 0, 'prop', 0.91);
m('prop-change', 'aptRight', -1.10, -0.68, 0, 'prop', 0.91); m('prop-jacket', 'aptTable', -0.93, 0.0, 90, 'prop', 0.80); m('prop-padlock', 'aptRight', 0.72, -1.02, 0, 'prop', 1.36);
m('prop-keys', 'aptRight', -1.62, -0.35, -78, 'prop', 1.45);

/* 9 THE PIER. The shore is off left. */
scene(9); wings();
m('bench-annie', 'pier', 0.42, 0.18, 0, 'sit', 0.45, { note: 'THE POSE, with the guitar inside it' }); m('bench-cal', 'pier', 1.22, 0.18, 0, 'sit', 0.45); m('bench-between', 'pier', 0.82, 0.18, 0, 'sit', 0.45);
m('bench-front', 'pier', 0.95, 0.72, 180, 'stand'); m('bench-left-side', 'pier', 1.88, 0.40, -90, 'stand');
m('fisherman', 'pier', -0.62, -0.50, 180, 'stand'); m('fisherman-turned', 'pier', -0.60, -0.46, 60, 'stand'); m('bait-table', 'pier', -1.50, 0.62, 180, 'stand');
m('rail-left', 'pier', 1.55, -0.45, 180, 'lean'); m('pier-off-left', 'deck', 9.90, -5.30, -90, 'enter', 0, { note: 'the long way back to the shore' });
m('pier-exit-left', 'deck', 9.90, -5.30, 90, 'exit'); m('pier-walk-1', 'deck', 6.60, -4.95, -80, 'stand'); m('pier-walk-2', 'deck', 3.60, -4.35, -80, 'stand');
m('pier-watch', 'pier', 1.88, 0.25, 90, 'stand');
m('prop-bucket', 'pier', -0.22, -0.48, 0, 'prop'); m('prop-rod', 'pier', -1.35, -0.72, 0, 'prop', 1.05); m('prop-guitar', 'pier', 0.42, 0.25, 90, 'prop', 0.68); m('prop-hose', 'pier', -1.75, 0.0, 0, 'prop');

// props that hang, lean, sit in a lap or are themselves part of the set: nothing under them is measured
for (const n of ['prop-drawing', 'prop-notice', 'prop-shelf-shoebox', 'prop-shelf-coffee-can', 'prop-register', 'prop-briefcase', 'prop-jacket', 'prop-padlock', 'prop-keys', 'prop-rod', 'prop-guitar', 'prop-backpack', 'prop-card-in-can', 'prop-pot', 'prop-skateboard', 'prop-bar-phone']) for (const s of Object.values(M)) if (s[n]) s[n].held = true;

export const MARKS = Object.fromEntries(SCENES.map(s => [s.id, M[s.id]]));
export const MARKS_NOTE = 'Contract frame (The Understudy scenery\'s api-local): origin the middle of the proscenium line on the deck, +x stage right (house left), +z upstage, +y up, metres. ' +
  'ry: radians about +y for a body modelled facing +z, so ry = PI faces the house, 0 upstage, -PI/2 stage left, PI/2 stage right. y: stand / enter / exit / lean = the floor under the feet; ' +
  'sit / lie = the seat\'s or bed\'s top; prop = the surface it rests on. floor: the floor under the feet at that mark. on: the piece it rides on.';

/* THE STORES. Where every piece waits in the wings: [X, Z, angle]. SR: three bays between the legs (bar, then the apartment's two
   halves), the house's dock up right, the crew's store beyond the stair hole; SL: the shop and the liquor wall, the pier, the
   court, and up left the garage. Flown pieces store OUT m over their playing height. */
export const OUT = 10.6, HIGH = { shelter: 14.6, busPole: 14.8, streetlamp: 17, blind: 15, neon: 14.5, pierLamp: 15 };
const P = (piece, X, Z) => { const [x, z, a] = POSE[piece], r = a * D2R; return [x + X * Math.cos(r) + Z * Math.sin(r), z - X * Math.sin(r) + Z * Math.cos(r), a]; };
POSE.railRight = P('pier', -3.72, -.88); POSE.railLeft = P('pier', 3.92, -.88); POSE.aptRug = [-.55, -1.78, 0]; POSE.travRight = [-9.7, -5.98, 0]; POSE.travLeft = [9.7, -5.98, 0]; POSE.travTrack = [0, -5.98, 0]; POSE.floor = [0, 0, 0];
POSE.plyA = P('shop', .36, .83); POSE.plyLean = P('shop', -2.30, 1.18); POSE.plyB = P('shop', 1.0, -.66);
export const STORE = {
  house: [-14.65, -11.85, 0], porch: [14.75, -1.62, 0], garage: [12.85, -11.70, 0], garageUp: [0, -11.05, 0], bar: [-11.52, -2.75, 0], aptLeft: [-11.58, -5.52, 0], aptRight: [-11.44, -8.28, 0],
  court: [11.55, -8.10, 0], courtUp: [.42, -7.50, 0], shop: [11.52, -2.78, 0], liquor: [11.50, -3.86, 0], pier: [11.55, -5.42, 0], railRight: [11.35, -6.56, 0], railLeft: [11.50, -6.80, 0], barDoor: [12.35, -1.12, 0], street: [-13.60, -.76, 0], plyA: [11.52, -1.62, 0], plyB: [12.52, -3.44, 0],
  couch: [-16.75, -3.10, 0], drums: [-18.30, -3.15, 0], drumsUp: [-6.8, -13.25, 0], ampBass: [-16.0, -4.15, 0], ampTwo: [-16.75, -4.15, 0], ampBottle: [-17.45, -4.15, 0], crate: [-18.15, -4.15, 0], dogBed: [-16.4, -9.05, 0],
  tablePros: [-16.55, -5.40, 0], tableDef: [-18.40, -5.40, 0], gallery: [-16.75, -6.65, 0], streetBench: [-18.10, -7.35, 0], busBench: [-16.55, -7.35, 0], jukebox: [-18.75, -6.6, 0], newsBox: [-15.95, -8.15, 0], lamppost: [-16.6, -8.15, 0], busBin: [-17.2, -8.15, 0],
  corridor: [-18.35, -8.05, 0], phoneCorner: [-18.35, -9.30, 0], aptTable: [-12.35, -1.38, 0], aptFan: [-17.75, -9.2, 0], aptRug: [-16.3, -2.52, 90],
};
