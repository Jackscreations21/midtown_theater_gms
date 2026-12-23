// The marks the blocking needs (scene → name → [x, z, facing deg, kind, y, what it is for]); y: a seat's top, a prop's resting height, a platform's floor.
// Placeholders until a set helper publishes the same name in marks-act1.json / marks-act2.json. x + stage LEFT, z + the house, facing 0 the house, 90 stage left.
const S = (n) => 'ww-spoken-act1-scene' + n, R = (n) => 'ww-spoken-act2-' + n;
const garage = {
  'couch-arm': [-1.75, 0.9, 25, 'sit', 0.62, 'CAL on the arm of the couch, tuning'], 'couch-r': [-1.15, 0.9, 5, 'sit', 0.43, 'the couch, stage-right seat (CAL)'],
  'couch-l': [-0.35, 0.9, -5, 'sit', 0.43, 'the couch, stage-left seat (ANNIE)'], 'couch-lie': [-0.55, 0.9, -90, 'lie', 0.43, 'ANNIE lying back: her hips here, her head on the stage-left arm, her feet in his lap'],
  'side-door': [-4.3, -1.6, 60, 'enter', 0, 'just inside the side door (up right)'], 'side-door-off': [-7.2, -2.6, 70, 'exit', 0, 'out of sight past the side door'],
  crate: [0.9, 1.6, -40, 'stand', 0, 'standing at the milk crate / hot plate'], 'crate-top': [1.35, 1.35, 0, 'prop', 0.33, 'the sack, the bread, the plate'],
  shelf: [2.6, -1.0, 180, 'stand', 0, 'standing at the shelf (coffee can, shoebox)'], 'shelf-top': [2.6, -1.55, 0, 'prop', 1.35, 'the shoebox'],
  centre: [0.6, 2.4, -20, 'stand', 0, 'RAY holding forth'], 'dog-bed': [1.9, 2.2, -60, 'stand', 0, 'DOMINO asleep'], puppeteer: [2.35, 1.75, -60, 'stand', 0, 'the puppeteer behind the dog bed'],
  'dog-couch': [-0.75, 1.75, 180, 'stand', 0, 'DOMINO sitting at their feet'], 'guitar-rest': [-1.95, 0.55, 20, 'prop', 0.45, 'the guitar leaned on the couch end'],
  'notice-door': [-3.75, -1.35, -120, 'stand', 0, 'at the door, taking the notice'],
};
export const WANTED = {
  [S(1)]: {
    'walt-chair': [0.3, 0.9, 10, 'sit', 0.46, 'WALT at the table with the bills'], 'kenny-counter': [-1.9, -0.7, 25, 'lean', 0, 'KENNY leaning on the counter'], sink: [-0.6, -1.15, 180, 'stand', 0, 'ANNIE washing up, her back to us'],
    'table-slip': [-0.45, 0.75, 60, 'stand', 0, 'ANNIE by the table, putting the slip down'], fridge: [1.5, -1.0, 170, 'stand', 0, 'in front of the fridge and the drawing'], 'floor-shoes': [1.0, -0.2, 20, 'sit', 0.02, 'ANNIE on the floor tying her shoes'],
    'screen-door': [4.2, 1.6, -80, 'enter', 0, 'just inside the screen door (down left)'], 'porch-off': [7.4, 2.3, -90, 'exit', 0, 'off the porch, out of sight'], 'porch-wait': [5.2, 1.9, -70, 'stand', 0, 'LYLE on the porch, unseen'],
    'lyle-in': [2.4, 0.9, -60, 'stand', 0, 'LYLE inside with the skateboard'], 'house-back': [1.2, -3.2, 0, 'exit', 0, 'the dark of the house, upstage'], 'house-back-off': [1.2, -5.2, 0, 'exit', 0, 'out of sight behind the front room'],
    'counter-sit': [-1.15, -1.0, 10, 'sit', 0.9, 'LYLE sitting up on the counter in the dark'], 'lyle-down': [-0.6, 0.05, 60, 'stand', 0, 'LYLE down off the counter'], recliner: [3.3, -2.2, -30, 'sit', 0.42, 'WALT asleep in the front room'],
    'table-top': [0.3, 1.35, 0, 'prop', 0.76, 'the bills, the calculator'], 'sink-top': [-0.6, -1.6, 0, 'prop', 0.9, 'the pot'], 'door-hold': [3.75, 1.45, 80, 'stand', 0, 'LYLE holding the screen door'],
  },
  [S(2)]: {
    'bench-r': [-0.95, 0.9, 0, 'sit', 0.45, 'ANNIE: THE POSE'], 'bench-l': [0.95, 0.9, 0, 'sit', 0.45, 'GIL at the far end'], 'bench-far-r': [-1.15, 0.9, -5, 'sit', 0.45, 'ANNIE on the very end'], 'bench-mid': [0, 0.9, 0, 'prop', 0.46, 'the twenty and the card'],
    'gil-stand': [0.85, 1.5, -40, 'stand', 0, 'GIL up, going to his jacket'], trash: [-2.35, 1.35, -90, 'stand', 0, 'ANNIE at the trash can'], 'trash-can': [-2.85, 1.3, 0, 'prop', 0.75, 'the card'],
    'gil-off': [9.4, 1.6, -90, 'enter', 0, 'GIL from the left, past the liquor store'], 'bus-off': [-9.6, 2.4, -90, 'exit', 0, 'into the bus, off right'], kerb: [-2.6, 2.3, -90, 'stand', 0, 'the kerb, the bus arriving'],
  },
  [S(3)]: { ...garage },
  [S(4)]: {
    'stool-1': [-3.6, 1.0, 175, 'sit', 0.74, 'LUPE'], 'stool-2': [-2.7, 1.0, 175, 'sit', 0.74, 'ANNIE'], 'stool-3': [-1.8, 1.0, 175, 'sit', 0.74, 'BRETT when he moves down (next to ANNIE)'], 'stool-5': [0.2, 1.0, 175, 'sit', 0.74, 'BRETT at the far end'],
    'dee-near': [-2.6, -0.75, 0, 'stand', 0, 'DEE behind the bar, by the girls'], 'dee-far': [0.1, -0.75, 0, 'stand', 0, 'DEE behind the bar, far end'], register: [0.9, -0.95, 180, 'stand', 0, 'DEE at the register, her back to us'], 'bar-phone': [-4.0, -0.75, 0, 'stand', 0, 'DEE at the bar phone'],
    'phone-end': [-4.7, 0.5, 150, 'stand', 0, 'LUPE taking the call at the end of the bar'], payphone: [-5.6, -0.9, -120, 'stand', 0, 'ANNIE at the payphone'], corridor: [-6.4, -2.0, 180, 'exit', 0, 'the back corridor'], 'corridor-off': [-7.6, -4.0, 0, 'exit', 0, 'out of sight down the corridor'],
    'door-in': [4.2, 2.6, 80, 'stand', 0, 'at the bar door, inside'], 'door-out': [5.7, 2.8, 90, 'exit', 0, 'through the door'], 'door-off': [9.4, 3.0, 90, 'exit', 0, 'gone'], 'bar-top-girls': [-2.7, 0.45, 0, 'prop', 1.08, 'the drinks and popcorn'],
    'bar-top-far': [0.2, 0.45, 0, 'prop', 1.08, 'his beer'], 'stand-2': [-2.5, 1.65, 120, 'stand', 0, 'ANNIE on her feet, a hand on the bar'], 'floor-mid': [0.8, 2.2, 80, 'stand', 0, 'half way to the door'],
  },
  [S(5)]: {
    bench: [0, -2.7, 0, 'sit', 1.25, 'JUDGE on the bench (y: the seat over the deck; floorY its platform)'], witness: [2.1, -1.9, -10, 'sit', 0.75, 'the witness stand (to the bench\'s left)'], 'witness-foot': [2.5, -0.9, 0, 'stand', 0, 'the step down from the stand'],
    'okafor-table': [3.2, 0.9, -150, 'sit', 0.46, 'MS. OKAFOR\'s chair, prosecution'], 'okafor-stand': [2.5, 0.4, -170, 'stand', 0, 'MS. OKAFOR on her feet'], 'haskell-table': [-2.6, 0.9, 150, 'sit', 0.46, 'HASKELL\'s chair, defence'], 'haskell-stand': [-1.6, 0.3, 140, 'stand', 0, 'HASKELL on his feet'],
    'brett-table': [-3.6, 0.9, 150, 'sit', 0.46, 'BRETT\'s chair'], 'gallery-1': [-5.7, 3.4, 100, 'sit', 0.45, 'CAL'], 'gallery-2': [-5.7, 2.6, 100, 'sit', 0.45, 'ANNIE\'s place'], 'gallery-3': [-5.7, 1.8, 100, 'sit', 0.45, 'LUPE'], 'okafor-gallery': [-4.6, 2.5, -90, 'stand', 0, 'MS. OKAFOR beside the bench'],
    'aisle-off': [0.4, 11.5, 180, 'enter', -0.9, 'the back of the house aisle'], 'aisle-foot': [0.4, 7.0, 180, 'enter', -0.9, 'the aisle below the stage'], 'aisle-step': [0.4, 5.3, 180, 'enter', 0, 'up onto the stage from the aisle'], foreperson: [0.4, 7.6, 180, 'stand', -0.9, 'the FOREPERSON standing in the aisle'],
    'exit-r': [-7.2, 0.2, -90, 'exit', 0, 'BRETT taken out, right'], 'exit-r-off': [-9.6, 0.2, -90, 'exit', 0, ''], 'exit-l': [7.0, 0.4, 90, 'exit', 0, 'the courtroom door, left'], 'exit-l-off': [9.6, 0.4, 90, 'exit', 0, ''], 'judge-off': [1.6, -5.2, 0, 'exit', 0, 'chambers, behind the bench'],
    'table-l-top': [3.2, 0.3, 0, 'prop', 0.76, 'OKAFOR\'s papers'], 'bench-top': [0.3, -2.1, 0, 'prop', 1.95, 'the gavel'],
  },
  [S(6)]: {
    'window-annie': [1.6, 1.3, 165, 'stand', 0, 'ANNIE at the window'], 'window-cal': [2.5, 1.3, -170, 'stand', 0, 'CAL at the window'], 'park-door': [4.6, 0.2, -20, 'enter', 0, 'the shop door'], 'park-door-off': [5.0, -2.2, 0, 'exit', 0, 'inside the shop, unseen'],
    'park-stand': [3.6, 1.6, -60, 'stand', 0, 'PARK outside'], 'ply-hold': [3.0, 0.75, 180, 'stand', 0, 'CAL holding the plywood'], 'ply-nail': [3.75, 0.8, -160, 'stand', 0, 'PARK nailing'], 'can-hold': [2.2, 1.35, 130, 'stand', 0, 'ANNIE with the can'],
    'street-l': [9.4, 1.8, -90, 'enter', 0, ''], 'street-r': [-9.6, 2.2, 90, 'enter', 0, ''], 'street-r-up': [-9.6, 0.8, 90, 'enter', 0, ''], 'lupe-stand': [0.5, 2.2, 60, 'stand', 0, 'LUPE'], lamppost: [-3.2, 1.9, 70, 'stand', 0, 'KENNY under the lamppost'], 'kenny-box': [-3.9, 1.9, 0, 'prop', 0, 'the stereo box on the ground'],
    'break-half': [1.7, 0.75, 180, 'stand', 0, 'CAL at the broken half'], 'small-tv': [1.7, 0.2, 0, 'prop', 0.6, 'the small TV'], 'annie-kenny': [0.6, 1.5, -80, 'stand', 0, 'ANNIE facing KENNY'], 'ply-lean': [4.1, 0.5, 0, 'prop', 0, 'the plywood leaning'],
    'park-watch': [2.7, 1.7, 175, 'stand', 0, 'PARK in front of the window'],
  },
  [S(7)]: { ...garage, 'rollup': [0.4, 3.3, 0, 'stand', 0, 'CAL a step from the roll-up door (the audience side)'], 'rollup-block': [0.5, 4.05, 180, 'stand', 0, 'ANNIE between him and the door'], 'annie-in': [-2.6, 0.9, 60, 'stand', 0, 'ANNIE just in, the bag'], 'bag-floor': [-2.9, 1.2, 0, 'prop', 0, 'her bag'], 'cal-stand': [-0.8, 1.9, -30, 'stand', 0, 'CAL on his feet'] },
  [S(8)]: {
    'table-chair': [0.6, 1.0, 0, 'sit', 0.46, 'ANNIE at the table'], 'table-top': [0.6, 1.5, 0, 'prop', 0.76, 'the list'], 'counter': [-3.2, 0.2, -120, 'stand', 0, 'RAY at the kitchenette counter'], 'counter-top': [-3.7, -0.1, 0, 'prop', 0.92, 'the receipt, the list, the oranges'], 'by-chair': [-0.1, 1.05, 70, 'stand', 0, 'RAY beside her chair'],
    hook: [-4.3, 1.0, -110, 'stand', 0, 'the key hook'], 'door-in': [-4.9, 2.2, -80, 'stand', 0, 'at the front door (down right)'], 'door-out': [-6.1, 2.4, 80, 'exit', 0, 'LUPE in the corridor'], 'door-off': [-9.6, 2.4, 90, 'exit', 0, 'down the stairs'],
    window: [0.2, -2.3, 180, 'stand', 0, 'at the blind'], 'bed-end': [2.7, -0.7, -40, 'sit', 0.5, 'the end of the bed, facing the fan: THE POSE'], jacket: [-2.6, 0.6, -150, 'stand', 0, 'RAY\'s jacket on the chair by the counter'], phone: [-4.4, -0.6, -90, 'stand', 0, 'the wall phone'], 'phone-top': [-4.8, -0.6, 0, 'prop', 1.3, 'the phone, its padlock'],
  },
  [S(9)]: {
    bench: [0.9, 1.2, 0, 'sit', 0.45, 'ANNIE, waiting'], 'bench-cal': [2.0, 1.2, 0, 'sit', 0.45, 'CAL, not close'], rail: [-2.6, -1.3, 165, 'stand', 0, 'the FISHERMAN, his back to us'], 'pier-off': [9.6, 0.6, -90, 'enter', 0, 'the shore, off left'], 'pier-mid': [5.2, 0.9, -80, 'stand', 0, 'coming up the pier'],
    'cal-stand': [2.1, 1.9, -50, 'stand', 0, 'CAL standing with the guitar'], bucket: [-2.0, -1.0, 0, 'prop', 0, 'the bucket'], 'fisher-pass': [3.4, 0.2, 90, 'stand', 0, 'the FISHERMAN going past her'],
  },
};
// ---- Act Two. The room is stage left (x 0.3 … 8), the box stage right (x -8 … -0.3), the loft over both (y 2.8).
const room = {
  'room-off': [9.8, 0.6, -90, 'enter', 0, 'off left, outside her door'], 'room-door': [7.4, 0.6, -90, 'enter', 0, 'just inside'], lamp: [5.9, -0.3, -120, 'stand', 0, 'at the standard lamp'], 'coat-hook': [6.9, -0.7, 150, 'stand', 0, 'the coat hook'], couch: [3.9, 0.9, -8, 'sit', 0.43, 'OLDER ANNIE on the couch'],
  'couch-front': [3.9, 1.05, -8, 'sit', 0.43, 'the very front of the couch'], 'couch-phone': [5.0, 0.9, -8, 'sit', 0.43, 'the couch, next to the phone'], 'couch-arm': [2.95, 0.9, -30, 'sit', 0.62, 'the arm of the couch'], 'couch-stand': [3.7, 1.75, -30, 'stand', 0, 'standing by the couch'], window: [7.2, 1.7, 95, 'stand', 0, 'her window'],
  middle: [2.4, 2.0, -70, 'stand', 0, 'the middle of the room'], wall: [0.62, 1.3, -90, 'stand', 0, 'at the dividing wall'], 'wall-door': [0.62, 0.4, -90, 'stand', 0, 'the hidden pivot door, room side'], machine: [5.7, 1.45, 170, 'stand', 0, 'the answering machine'], 'bag-floor': [6.6, 0.2, 0, 'prop', 0, 'her bag'],
};
const box = { 'gap-off': [-4.2, -4.6, 0, 'enter', 0, 'the upstage gap, unseen'], gap: [-4.2, -2.9, 0, 'enter', 0, 'through the upstage gap'], 'edge-r': [-7.6, 0.6, -90, 'exit', 0, 'the box\'s right edge'], 'edge-r-off': [-9.8, 0.4, -90, 'exit', 0, ''], 'edge-l': [-0.75, 0.2, -90, 'enter', 0, 'the box\'s left edge'], 'edge-l-off': [-0.9, -4.2, 0, 'enter', 0, 'behind the wall, upstage'] };
const loft = { guitar: [0, -1.5, 0, 'stand', 2.8, 'guitar and voice'], bass: [3.4, -1.7, -12, 'stand', 2.8, 'bass'], drums: [-3.2, -2.6, 10, 'sit', 2.8, 'the drum throne (y: the loft floor or the riser\'s top)'], 'loft-off': [6.8, -4.4, 0, 'enter', 2.8, 'the ladder head, upstage'] };
const boxGarage = { 'couch-arm': [-5.5, 0.4, 25, 'sit', 0.62, 'CAL'], 'couch-r': [-4.95, 0.4, 5, 'sit', 0.43, 'CAL on the couch'], 'couch-l': [-4.2, 0.4, -5, 'sit', 0.43, 'YOUNG ANNIE'], 'couch-lie': [-4.4, 0.4, -90, 'lie', 0.43, 'YOUNG ANNIE lying back'], centre: [-2.9, 1.3, -50, 'stand', 0, ''], 'annie-stand': [-3.4, 0.4, -60, 'stand', 0, ''], dog: [-3.6, 1.6, -80, 'stand', 0, 'DOMINO'], puppeteer: [-3.2, 1.0, -80, 'stand', 0, 'the puppeteer'], 'dog-couch': [-4.5, 1.25, 180, 'stand', 0, 'DOMINO at the couch'], shelf: [-6.6, -0.6, 200, 'stand', 0, 'the shoebox'], 'shelf-top': [-6.7, -1.1, 0, 'prop', 1.2, 'the shoebox'], block: [-3.0, 2.1, 200, 'stand', 0, 'YOUNG ANNIE between him and the light'], 'cal-stand': [-4.0, 1.4, 20, 'stand', 0, ''] };
const boxCourt = { witness: [-1.7, -0.9, -15, 'sit', 0.6, 'YOUNG ANNIE on the stand'], okafor: [-3.0, 0.6, 160, 'stand', 0, ''], haskell: [-4.3, 0.5, 130, 'stand', 0, ''], 'brett-table': [-5.6, 0.0, 120, 'sit', 0.46, ''], 'gallery-1': [-7.2, 1.9, 95, 'sit', 0.45, 'CAL'], 'gallery-2': [-7.2, 1.2, 95, 'sit', 0.45, 'YOUNG ANNIE'], 'gallery-3': [-7.2, 0.5, 95, 'sit', 0.45, 'LUPE'], foreperson: [-1.0, 1.9, -100, 'stand', 0, 'at the box\'s edge'] };
for (const n of ['scene1', 'reset1', 'reset2', 'reset3', 'scene2', 'reset4', 'reset5', 'scene3']) WANTED[R(n)] = { ...room, ...box, ...loft };
Object.assign(WANTED, {
  'ww-01': { ...room, ...box, ...loft, step: [-4.4, 1.1, 10, 'sit', 0.18, 'YOUNG ANNIE on the porch step'], 'step-stand': [-4.4, 1.6, -40, 'stand', 0, ''], 'door-lyle': [-4.4, -0.35, 5, 'stand', 0, 'LYLE holding the screen door'], 'walt-glow': [-3.1, -1.9, 0, 'sit', 0.42, 'WALT\'s silhouette in the recliner'], 'bench-r': [-4.9, 0.7, 0, 'sit', 0.45, 'THE POSE'], 'bench-l': [-3.4, 0.7, 0, 'sit', 0.45, 'GIL'], 'bench-mid': [-4.15, 0.7, 0, 'prop', 0.46, ''], trash: [-5.9, 1.2, -90, 'stand', 0, ''], 'trash-can': [-6.4, 1.2, 0, 'prop', 0.75, ''] },
  'ww-02': { ...room, ...box, ...loft, ...boxGarage },
  'ww-03': { ...room, ...box, ...loft, ...boxCourt, 'stool-1': [-5.6, 0.3, 170, 'sit', 0.74, 'LUPE'], 'stool-2': [-4.7, 0.3, 170, 'sit', 0.74, 'YOUNG ANNIE'], 'stool-3': [-3.8, 0.3, 170, 'sit', 0.74, 'BRETT next to her'], 'stool-5': [-2.7, 0.3, 170, 'sit', 0.74, 'BRETT at the end'], 'dee-bar': [-4.6, -1.3, 0, 'stand', 0, 'DEE'], register: [-3.0, -1.4, 180, 'stand', 0, 'DEE\'s back to us'], payphone: [-6.9, -0.6, -120, 'stand', 0, ''], 'phone-end': [-6.5, 0.6, 150, 'stand', 0, ''], 'stand-2': [-4.5, 1.0, 100, 'stand', 0, ''], 'door-in': [-2.0, 1.4, 90, 'stand', 0, 'at the door in its frame'], 'door-out': [-1.0, 1.4, 90, 'exit', 0, 'through it'] },
  'ww-04': { ...room, ...box, ...loft, 'window-annie': [-4.3, 0.6, 170, 'stand', 0, ''], 'window-cal': [-3.4, 0.6, -170, 'stand', 0, ''], 'ply-hold': [-3.0, 0.2, 180, 'stand', 0, ''], 'ply-nail': [-2.2, 0.25, -160, 'stand', 0, ''], 'can-hold': [-3.9, 0.9, 130, 'stand', 0, ''], 'lupe-stand': [-4.9, 1.6, 40, 'stand', 0, ''], lamppost: [-6.5, 1.2, 80, 'stand', 0, 'KENNY'], 'kenny-box': [-7.1, 1.1, 0, 'prop', 0, ''], 'break-half': [-4.1, 0.15, 180, 'stand', 0, ''], 'small-tv': [-4.1, -0.3, 0, 'prop', 0.6, ''], 'park-watch': [-3.2, 0.9, 175, 'stand', 0, ''], 'cross-r': [-7.7, 2.3, 90, 'enter', 0, ''], 'cross-l': [-0.7, 2.3, 90, 'exit', 0, ''] },
  'ww-05': { ...room, ...box, ...loft, ...boxGarage },
  'ww-06': { ...room, ...box, ...loft, 'table-chair': [-3.6, 1.1, 0, 'sit', 0.46, 'YOUNG ANNIE'], 'by-chair': [-4.3, 1.1, 75, 'stand', 0, 'RAY'], counter: [-5.8, 0.2, -120, 'stand', 0, 'RAY counting change'], 'counter-top': [-6.3, 0, 0, 'prop', 0.92, ''], hook: [-6.8, 0.8, -100, 'stand', 0, ''], 'door-in': [-7.1, 1.7, -80, 'stand', 0, ''], 'door-out': [-8.3, 1.8, 80, 'exit', 0, 'LUPE'], 'bed-end': [-1.9, -0.6, -50, 'sit', 0.5, 'THE POSE'], window: [-3.8, -1.7, 180, 'stand', 0, 'the blind'], jacket: [-5.3, 0.5, -150, 'stand', 0, ''], phone: [-6.7, -0.7, -90, 'stand', 0, ''], 'phone-top': [-7.1, -0.7, 0, 'prop', 1.1, ''] },
  'ww-07': { ...room, ...box, ...loft, bench: [-3.4, 0.7, 0, 'sit', 0.45, 'YOUNG ANNIE'], 'bench-cal': [-2.35, 0.7, 0, 'sit', 0.45, 'CAL'], rail: [-6.3, -1.4, 170, 'stand', 0, 'FISHERMAN'], bucket: [-5.8, -1.2, 0, 'prop', 0, ''], 'cal-stand': [-2.3, 1.4, -50, 'stand', 0, ''] },
  'ww-08': { ...room, ...box, ...loft, bench: [-3.4, 0.7, 0, 'sit', 0.45, ''], rail: [-6.3, -1.4, 170, 'stand', 0, ''], 'cal-alone': [-1.1, 0.9, 180, 'stand', 0, 'CAL alone at the box\'s far left edge, his back to us'] },
  'ww-09': { ...room, ...box, ...loft, 'box-through': [-0.7, 0.4, -90, 'enter', 0, 'just through the wall'], 'guitar-stand': [-4.0, 0.5, 0, 'prop', 0.4, 'CAL\'s guitar on its stand'], 'at-guitar': [-3.95, 1.15, 180, 'stand', 0, 'OLDER ANNIE at the stand'], 'play-spot': [-4.0, 1.6, 15, 'stand', 0, 'where she plays'],
    ...Object.fromEntries(['walt', 'gil', 'dee', 'okafor', 'judge', 'brett', 'kenny', 'lupe', 'ray', 'cal'].map((n, i) => ['call-' + n, [-7.2 + i * 0.68, 0.6 + (i % 2) * 0.75, 0, 'stand', 0, 'the curtain call: ' + n]])), 'call-lyle': [-7.0, 2.3, 0, 'stand', 0, 'the curtain call: actor 7 with DOMINO'], 'call-dog': [-6.4, 2.6, 0, 'stand', 0, ''], 'call-young': [-0.2, 3.1, 0, 'stand', 0, 'the two Annies, last, downstage at the wall\'s end'], 'call-older': [0.55, 3.1, 0, 'stand', 0, ''] },
});
export function wantedJSON() {
  const o = {}; for (const [s, M] of Object.entries(WANTED)) { o[s] = {}; for (const [n, [x, z, d, kind, y, why]] of Object.entries(M)) o[s][n] = { x, y, z, ry: +(d * Math.PI / 180).toFixed(4), kind, ...(why ? { for: why } : {}) }; }
  return o;
}
