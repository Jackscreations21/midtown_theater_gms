/* WRONG WAY, ACT TWO: the ground plan as data (every place a person or a hand prop goes), one source for scenery-act2.js
   (its `marks`) and marks-act2.json (written from this by tools/wrong-way-marks.mjs; the company reads that).
   THE FRAME is assets/understudy/scenery.js's api-local: origin = the middle of the proscenium line on the deck, metres,
   +x = STAGE RIGHT = the audience's LEFT, +z = UPSTAGE (the house is −z), y up from the deck.
   So the room (the audience's lower left) is x 0…7.9 and the memory box (lower right) is x −7.9…0; the wall between them is x 0.
   ry = the turn about y of a body whose front is +z at ry 0: PI faces the house, 0 faces upstage, PI/2 faces +x (the
   audience's left), −PI/2 faces −x (the audience's right). */
const P = Math.PI, H = P, U = 0, TOL = P / 2, TOR = -P / 2;          // faces: the House, Upstage, TO the audience's Left, TO its Right
const m = (kind, x, y, z, ry = 0) => ({ x, y, z, ry: +ry.toFixed(3), kind });
const st = (x, z, ry, y = 0) => m('stand', x, y, z, ry), si = (x, y, z, ry) => m('sit', x, y, z, ry), pr = (x, y, z, ry = 0) => m('prop', x, y, z, ry);
const L = 2.8;                                                        // the loft's deck

export const PLAN = {
  frame: { x: 8.2, z0: 2.05, z1: 5.3, deck: L, under: 2.5 },
  wall: { x: 0, z0: 2.1, z1: 5.1, h: 2.5, door: { z0: 2.3, z1: 3.2, h: 2.05 } },
  room: { x0: 0.08, x1: 7.9, z0: 2.1, z1: 5.1 },
  box: { x0: -7.9, x1: -0.08, z0: 2.4, z1: 5.1, legsZ: 4.2, legsW: 1.0 },
  couch: { x: 3.4, z: 3.95, ry: 2.805, seat: 0.44 }, tv: { x: 5.95, z: 2.75, ry: -1.147 },
  sideTable: { x: 1.95, z: 4.05, top: 0.55 }, lamp: { x: 4.75, z: 4.5 }, window: { x: 5.75, z: 5.1 },
  sun: { x: 0, y: 5.05, z: 5.25, r: 1.55 },
};

/* the room: the same places in every item */
const ROOM = {
  'room-door-outside': m('enter', 8.75, 0, 3.5, TOR), 'room-door-inside': st(7.1, 3.5, TOR),
  'lamp-switch': st(4.95, 4.0, U), 'coat-hook': st(6.85, 4.6, U), 'window': st(5.75, 4.5, U), 'window-turned-to-box': st(5.7, 4.45, -2.2),
  'couch': si(3.45, 0.44, 3.85, 2.805), 'couch-front-edge': si(3.53, 0.44, 3.62, 2.805), 'couch-turned-to-box': si(3.3, 0.44, 3.85, -2.2),
  'couch-phone-end': si(2.85, 0.44, 3.98, 2.805), 'couch-knees-up': si(3.45, 0.44, 3.92, 2.805), 'couch-feet-up': m('lie', 3.4, 0.44, 3.9, 2.805),
  'couch-arm': si(4.1, 0.62, 3.65, -2.6), 'by-couch': st(4.55, 3.35, H), 'front-of-couch': st(3.7, 3.2, 2.0), 'room-middle': st(4.6, 3.0, -1.7),
  'tv-knob': st(5.25, 3.35, 2.4), 'phone': st(2.05, 3.45, 0.1), 'answering-machine': st(1.9, 3.45, 0),
  'dividing-wall-touch': st(0.52, 2.75, TOR), 'dividing-wall-forehead': m('lean', 0.36, 0, 2.75, TOR), 'light-switch': st(0.5, 3.55, TOR),
  'prop-remote-cushion': pr(3.95, 0.46, 3.62, 2.8), 'prop-remote-table': pr(2.12, 0.55, 3.88, 0.4), 'prop-bag': pr(4.62, 0, 3.72, 0.3),
  'prop-fleece-hook': pr(6.85, 1.62, 5.0, H), 'prop-phone': pr(1.82, 0.55, 4.08, H), 'prop-answering-machine': pr(2.12, 0.55, 4.12, H), 'prop-cardigan': pr(4.12, 0.62, 3.72, 2.8),
};
/* the loft: the same in every item */
const LOFT = {
  'drums': si(0, L + 0.3 + 0.5, 4.72, H), 'bass': st(-2.6, 3.05, H, L), 'guitar-vocal': st(2.4, 3.05, H, L), 'bass-mic': pr(-2.6, L, 2.62, H), 'guitar-vocal-mic': pr(2.4, L, 2.62, H),
  'guitar-vocal-turned-to-annie': st(2.3, 2.95, -2.5, L), 'bass-turned-to-annie': st(-2.7, 2.95, 2.9, L),
  'loft-stair-top': st(7.85, 4.8, TOR, L), 'loft-stair-foot': m('enter', 12.1, 0, 4.8, TOR), 'loft-stair-top-right': st(-7.85, 4.8, TOL, L), 'loft-stair-foot-right': m('enter', -12.1, 0, 4.8, TOL),
};
/* the box's ways in and out: gaps upstage of its two black legs, the split in its back black, and where the company waits */
const WAYS = {
  'box-left-gap': m('enter', -0.65, 0, 4.65, TOR), 'box-right-gap': m('exit', -7.35, 0, 4.65, TOR), 'box-back-split': m('enter', -4.0, 0, 5.2, H),
  'box-left-wait': st(-0.7, 6.0, TOR), 'box-right-wait': st(-7.35, 6.0, TOL), 'box-back-wait': st(-4.0, 6.3, H),
  'box-left-edge': st(-1.35, 3.4, TOR), 'box-right-edge': st(-6.7, 3.4, TOR), 'box-crew-left': st(-1.2, 5.9, H), 'box-crew-right': st(-6.8, 5.9, H),
};
const GARAGE = {
  'box-couch-left': si(-3.45, 0.44, 3.85, H), 'box-couch-right': si(-4.35, 0.44, 3.85, H), 'box-couch-arm': si(-4.78, 0.62, 3.8, 2.7), 'box-couch-lie': m('lie', -3.75, 0.44, 3.85, TOR),
  'box-garage-door': st(-1.45, 4.1, TOR), 'box-garage-middle': st(-3.2, 2.95, H), 'box-by-couch': st(-5.35, 3.1, 2.6), 'box-dog-bed': m('lie', -5.75, 0.08, 3.2, 2.4), 'box-dog-at-couch': m('sit', -4.3, 0, 3.1, 0.2),
  'box-dog-on-couch': m('lie', -4.1, 0.46, 3.8, H), 'prop-paper-sack': pr(-5.62, 0.3, 3.95), 'prop-guitar': pr(-4.35, 0.62, 3.6, H),
};
const PIER = {
  'box-pier-bench-left': si(-2.35, 0.45, 3.35, 3.0), 'box-pier-bench-right': si(-3.35, 0.45, 3.35, -3.0), 'box-rail': st(-6.0, 3.95, U), 'box-rail-turned': st(-5.9, 3.85, 2.3),
  'box-pier-shore-end': m('enter', -0.65, 0, 4.65, -2.4), 'box-cal-standing': st(-2.1, 2.95, -2.4), 'prop-bucket': pr(-6.55, 0, 3.9), 'prop-rod': pr(-5.65, 0, 4.2), 'prop-guitar-case': pr(-1.75, 0, 3.5, 0.2),
};
const CALL = {}; for (let i = 0; i < 7; i++) CALL['call-box-' + (i + 1)] = st(+(-1.2 - i * 0.92).toFixed(2), 2.85, H); for (let i = 0; i < 4; i++) CALL['call-room-' + (i + 1)] = st(+(1.2 + i * 0.95).toFixed(2), 2.75, H);

const S = {
  'ww-01': {
    'box-porch-step': si(-4.45, 0.34, 3.5, H), 'box-porch-door': st(-3.2, 3.8, TOR, 0.34), 'box-porch-top': st(-4.1, 3.75, H, 0.34), 'box-porch-below': st(-4.4, 2.85, 0.2), 'box-inside-door': st(-3.25, 4.62, H, 0.34),
    'box-bench': si(-3.45, 0.45, 3.65, H), 'box-bench-far-end': si(-4.8, 0.45, 3.65, H), 'box-trash-can': st(-5.45, 3.15, -0.8), 'box-bus-door': m('exit', -6.9, 0, 3.2, TOR), 'box-gil-watching': st(-5.1, 3.0, TOR),
    'prop-backpack': pr(-4.95, 0.34, 3.6), 'prop-twenty-and-card': pr(-4.12, 0.46, 3.6), 'prop-card-in-can': pr(-5.95, 0.5, 3.75),
  },
  'ww-02': { ...GARAGE, 'box-ray': st(-2.3, 3.1, -2.4), 'box-ray-story': st(-2.6, 2.8, H), 'box-cal-quixote': st(-4.6, 2.85, 2.2), 'prop-bottle': pr(-2.2, 0.62, 4.0), 'prop-taco-bag': pr(-5.62, 0.3, 3.95), 'prop-notice': pr(-1.5, 1.45, 4.15) },
  'ww-03': {
    'box-stool-lupe': si(-3.05, 0.75, 3.35, -0.9), 'box-stool-annie': si(-3.8, 0.75, 3.25, -0.7), 'box-stool-brett': si(-4.55, 0.75, 3.15, 0.9), 'box-stool-far-end': si(-5.7, 0.75, 3.0, 0.9),
    'box-behind-bar': st(-4.0, 4.24, H), 'box-register': st(-5.1, 4.1, 0), 'box-payphone': st(-6.35, 3.65, -0.4), 'box-bar-phone': st(-2.95, 4.36, H), 'box-bar-door': st(-2.0, 2.95, TOL), 'box-bar-door-through': m('exit', -0.95, 0, 3.55, TOL),
    'prop-glass-annie': pr(-3.95, 1.08, 3.62), 'prop-glass-brett': pr(-4.65, 1.08, 3.52), 'prop-popcorn': pr(-3.4, 1.08, 3.72), 'prop-paper-crown': pr(-3.0, 1.08, 3.78),
    'box-witness-stand': si(-2.35, 0.7, 4.0, -2.7), 'box-witness-stand-up': st(-2.35, 3.95, -2.7, 0.25), 'box-witness-step': st(-3.25, 3.75, 1.2), 'box-prosecutor': st(-3.75, 2.95, 1.0), 'box-prosecutor-stops-by-bench': st(-5.05, 2.95, -1.2),
    'box-cross-examining': st(-4.0, 3.35, 1.1), 'box-defence-table-brett': si(-4.93, 0.45, 4.62, H), 'box-defence-table-haskell': si(-4.17, 0.45, 4.62, H), 'box-defence-brett-stands': st(-4.93, 4.52, H), 'box-defence-haskell-stands': st(-4.17, 4.52, H),
    'box-gallery-annie': si(-6.55, 0.45, 2.9, 2.4), 'box-gallery-lupe': si(-6.15, 0.45, 3.27, 2.4), 'box-gallery-cal': si(-5.75, 0.45, 3.64, 2.4), 'box-foreperson': st(-1.35, 2.85, -2.3), 'box-taken-out': m('exit', -7.35, 0, 4.65, TOR),
  },
  'ww-04': {
    'box-window-annie': st(-3.35, 3.2, 0.1), 'box-window-cal': st(-4.15, 3.15, -0.1), 'box-shop-door': st(-2.05, 3.55, H), 'box-park-nailing': st(-3.0, 3.55, U), 'box-cal-plywood': st(-4.6, 3.6, U), 'box-lupe': st(-1.9, 2.95, -1.9),
    'box-lamppost': st(-5.95, 3.1, 1.3), 'box-kenny-exit': m('exit', -7.35, 0, 4.65, TOR), 'box-looters-in': m('enter', -7.35, 0, 4.65, 2.2), 'box-looters-cross': st(-4.0, 2.65, TOL), 'box-looters-out': m('exit', -0.65, 0, 4.65, 0.6), 'box-broken-window': st(-4.3, 3.6, U),
    'prop-plywood': pr(-1.75, 0, 4.0, 0.2), 'prop-nails': pr(-2.55, 0, 3.55), 'prop-small-tv': pr(-4.45, 0.55, 4.5, H), 'prop-stereo-box': pr(-6.3, 0, 3.0),
  },
  'ww-05': { ...GARAGE, 'box-shelf': st(-5.95, 3.85, -0.2), 'box-cal-with-shoebox': st(-4.7, 2.95, 2.2), 'box-annie-between': st(-3.4, 2.75, -1.7), 'prop-shoebox-shelf': pr(-5.95, 1.32, 4.32), 'prop-annie-bag': pr(-2.6, 0, 3.5), 'prop-bottle': pr(-2.2, 0.62, 4.0) },
  'ww-06': {
    'box-table-annie': si(-4.65, 0.45, 3.75, -2.6), 'box-table-ray': si(-5.95, 0.45, 3.7, 2.2), 'box-crouch-by-chair': st(-5.0, 3.05, 0.6), 'box-apartment-door': st(-6.55, 3.05, -1.2), 'box-apartment-door-outside': m('enter', -7.3, 0, 3.75, 1.9), 'box-key-hook': st(-6.35, 3.6, -0.5),
    'box-bed-end': si(-2.35, 0.5, 3.35, -2.5), 'box-blind': st(-4.0, 4.4, U), 'box-jacket-chair': st(-5.7, 3.1, -0.3), 'box-phone': st(-1.45, 3.05, 0.9),
    'prop-list': pr(-5.2, 0.74, 3.75), 'prop-oranges': pr(-5.45, 0.74, 3.9), 'prop-padlock': pr(-1.15, 0.78, 3.4), 'prop-ray-jacket': pr(-6.02, 0.85, 3.95), 'prop-fan': pr(-3.35, 0.45, 2.75, 0.75),
  },
  'ww-07': { ...PIER },
  'ww-08': { ...PIER, 'box-cal-alone': st(-1.45, 3.35, U), 'box-crew-guitar': st(-4.0, 4.5, H) },
  'ww-spoken-act2-scene3': { 'box-guitar': pr(-4.0, 0, 3.45, H) },
  'ww-09': { 'wall-doorway': st(0, 2.75, TOR), 'box-first-step': st(-0.95, 2.8, TOR), 'box-by-guitar': st(-3.4, 3.05, -1.2), 'box-guitar': pr(-4.0, 0, 3.45, H), 'box-annie-plays': st(-4.0, 2.8, H), 'box-annie-looks-up': st(-2.4, 2.9, -2.6) },
  'curtain-call': { ...CALL, 'call-young-annie': st(-0.95, 2.6, H), 'call-older-annie': st(0.75, 2.6, H), 'wall-doorway': st(0, 2.75, H), 'call-guitar-vocal': st(2.4, 2.95, H, L), 'call-bass': st(-2.6, 2.95, H, L), 'call-drums': st(1.25, 3.3, H, L) },
};
/* the bar, the courtroom and the apartment are turned round left for right to stand as Act One's do (the bar's door at the
   audience's right, the apartment's at its left): the numbers above are written the other way, mirrored here about the box's middle */
export const mirror = k => ({ ...k, x: +(-8 - k.x).toFixed(3), ry: +(-k.ry).toFixed(3) });
for (const id of ['ww-03', 'ww-06']) for (const n in S[id]) S[id][n] = mirror(S[id][n]);
export const SCENES = ['intermission', 'ww-spoken-act2-scene1', 'ww-01', 'ww-spoken-act2-reset1', 'ww-02', 'ww-spoken-act2-reset2', 'ww-03', 'ww-spoken-act2-reset3', 'ww-04', 'ww-spoken-act2-scene2', 'ww-05',
  'ww-spoken-act2-reset4', 'ww-06', 'ww-spoken-act2-reset5', 'ww-07', 'ww-08', 'ww-spoken-act2-scene3', 'ww-09', 'curtain-call'];
const boxed = id => /^ww-0|scene3|curtain/.test(id);
export const MARKS = {};
for (const id of SCENES) MARKS[id] = { ...LOFT, ...(id === 'intermission' ? {} : ROOM), ...(id === 'intermission' || boxed(id) ? WAYS : {}), ...(S[id] || {}) };
/* the intermission: the crew's places by the job (the script's order) */
Object.assign(MARKS.intermission, {
  'crew-wall-upstage': st(0.6, 5.6, H), 'crew-wall-downstage': st(0.6, 1.7, U), 'crew-wall-brace-left': st(1.1, 4.2, TOR), 'crew-wall-brace-right': st(-1.1, 4.2, TOL), 'crew-leg-pin-left': st(7.6, 2.4, TOL), 'crew-leg-pin-right': st(-7.6, 2.4, TOR), 'crew-leg-pin-centre': st(0.7, 2.3, TOR),
  'crew-room-couch-left': st(4.6, 4.0, TOR), 'crew-room-couch-right': st(2.2, 4.0, TOL), 'crew-room-tv': st(5.4, 3.2, 2.2), 'crew-room-window': st(5.75, 4.4, U), 'crew-slider': st(-8.4, 2.7, TOR), 'crew-box-back': st(-4.0, 5.8, H), 'crew-fly-rail': st(-15.6, 3.0, TOR),
});
