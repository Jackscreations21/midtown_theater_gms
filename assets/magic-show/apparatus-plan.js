/* THE MAGIC SHOW: THE NEW PIECES, WHERE THEY ARE  (assets/magic-show/apparatus-plan.js)  BUILDERS ONLY. Pure data, in plan.js's contract frame; plan.js takes it in.
   A piece is in the evening only when its name is in IN: until then it is built, stands nowhere, and costs nothing. To bring one in: add its name to IN and write its moves in TRACKS, as plan.js writes
   its own ([first value, [scene, from, to, value, ease, corners between]…]; scenes without their `fa-`). home: where it waits. Every other track is 0 to 1, for you to time. */
export const IN = new Set(['houseL', 'houseR', 'boothA', 'boothB', 'halfA', 'halfB', 'cannon', 'target', 'timeL', 'timeR', 'plane', 'glass']);
/* struck from the show: it still has its tracks, so that nothing that asks for it falls over, but it is not built, drawn, checked or kept in the dock. Take it out of IN when nobody asks any more */
export const GONE = new Set(['carousel']);
/* THE SCENE DOCK, behind the back wall: through the roller door (x -3.5 to 3.5, z 13.85 to 15.62), whose floor is 4 cm over the deck. Where each thing stands there, clear of what the hall keeps in it */
export const DOCK = { door: { x: [-3.5, 3.5], z: [13.85, 15.62] }, lip: .043, /* what the other production keeps there, as measured */ kept: [-4.45, -2.35, 18.05, 21.05], houseL: [3.60, 20.50], houseR: [3.78, 18.55], boothB: [3.62, 16.58], boothA: [-3.60, 16.75], timeL: [2.60, 23.60], timeR: [4.30, 23.60], cannon: [-1.37, 23.60], target: [-3.30, 23.60], halfA: [-5.05, 23.60], halfB: [-6.35, 23.60], court1: [-7.75, 23.60], court2: [-9.15, 23.60], court3: [-10.55, 23.60], anvil: [-12.50, 23.60], pressL: [-14.85, 23.05, 90], pressR: [-14.85, 24.05, 90] };
const ramp = z => { const u = Math.min(1, Math.max(0, (z - 13.95) / .6)); return DOCK.lip * u * u * (3 - 2 * u); };
export const NEW = {
  /* the front of a roundabout, two seats on it at x -0.95 and 0.95, its floor 0.45 up. top: the canopy, 2.22 high at 0, 3.90 at 1 (0.8 s). cover: the black over it, on at 0, gone to the loft at 1 (0.6 s).
     turn: how many times round its horses have gone. lamps: its bulbs; left out, they burn from the moment the cover goes */
/* PROVISIONAL until the sets' is here: a biplane, 8.9 across and 6.6 long, nose to the house at yaw 0, its own middle the middle of its length: waiting, its propeller at z 12.0; taxied, at z 6.5 */
  plane: { home: DOCK.plane, meet: [0, 9.80], foot: [8.9, 6.6, 2.75, 1], vmax: 1.6, tall: 2.75, parts: ['prop', 'lamps', 'fold', 'smoke'] },
  carousel: { home: [-11.6, 10.65], foot: [3.8, 1.6, 2.24, 4], vmax: 1.6, tall: 2.24, parts: ['top', 'cover', 'turn'] },
  /* two halves of a house of cards, stage left's and stage right's, each open on its inner side. They meet at x -0.675 and 0.675. seat: let down off their castors on to the deck. fall: every wall at once,
     outward and flat (0.7 s, `fall`) */
  houseL: { home: [10.50, 8.50], meet: [-.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] }, houseR: { home: [11.88, 8.50], meet: [.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] },
  /* two cabinets, 1.05 square on a step 1.66 square, open to the deck inside. seat, as above. open: the curtain in front (0.4 s). lamps: the bulbs on its crown */
  boothA: { home: [-12.55, 8.62], /* (ledge: the plate on its back wall, 0.90 by 0.22, 0.12 up, level at 1) */ meet: [-4.5, 6.4], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps', 'ledge'] }, boothB: { home: [-10.86, 8.62], meet: [4.75, 8.85], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps'] },
  /* the time machine, two halves 1.5 by 1.7 and 2.7 high that meet over the first trap: round an open floor 2.6 by 1.4 a step 0.12 high. Both read the same four tracks, `time.…`: shut, the shutters in front and at
     the sides (0.5 s); ring, how many times round the outer ring has gone (the inner goes the other way, a third as fast again); lamps; seat, as above */
  timeL: { home: DOCK.timeL, meet: [-.75, 6.4], foot: [1.58, 1.80, 2.72, 2], vmax: 1.3, tall: 2.72, share: 'time', parts: ['shut', 'ring', 'lamps', 'seat'] }, timeR: { home: DOCK.timeR, meet: [.75, 6.4], foot: [1.58, 1.80, 2.72, 2], vmax: 1.3, tall: 2.72, share: 'time', parts: ['shut', 'ring', 'lamps', 'seat'] },
  /* the cannon. Its own middle is under the breech, over the small lift; mid: the middle of its footprint from there. tilt: 0 level to 1, 35 degrees; run: the barrel springs back 0.16; its muzzle is to +x at yaw 0
     (muzzleOf, below). The barrel's under side and the carriage are one open way down to the deck */
  cannon: { home: DOCK.cannon, meet: [0, 6.4], mid: [.77, 0], foot: [3.00, 1.50, 1.75, 3], vmax: 1.3, tall: 1.75, parts: ['tilt', 'run', 'lamps', 'seat'] },
  /* the target: a drum with a paper face to the house, over the third trap. burst: the paper torn from its middle (0.3 s) */
  target: { home: DOCK.target, meet: [4.75, 8.85], foot: [2.14, 1.66, 2.38, 2], vmax: 1.3, tall: 2.38, parts: ['burst', 'lamps', 'seat'] },
  /* the two half-tables, end to end: halfA stage right's, openings for a head and two hands at its outer end; halfB stage left's, for two feet. lid: both leaves open; stock: the upper board of the end lifted 0.17; bare: 1 takes the
     short velvet skirt off, so that only the thin edge shows, and the black well under it */
  halfA: { home: DOCK.halfA, meet: [.575, 5.0], foot: [1.17, .74, 1.46, 1], vmax: 1.4, tall: 1.46, parts: ['lid', 'stock', 'bare'] }, halfB: { home: DOCK.halfB, meet: [-.575, 5.0], foot: [1.17, .74, 1.46, 1], vmax: 1.4, tall: 1.46, parts: ['lid', 'stock', 'bare'] },
  /* the great piece of the introductions (plane.js). Its own middle is under the front of its propeller, and the rest of it is upstage of that: mid. prop: turns; lamps; fold: 1, the wings back along the body, 4.0 wide;
     smoke: 0 to 1 once through, 3 s; up: 1, hung 3.05 m over the dock's floor. foldFoot: its footprint folded */
  plane: { home: [0, 12.0], meet: [0, 6.5], mid: [0, 3.3], foot: [8.96, 6.62, 2.75, 3], foldFoot: [4.05, 6.62], vmax: 1.6, tall: 2.75, parts: ['prop', 'lamps', 'fold', 'smoke', 'up'] },
  /* THE FIVE GREAT NUMBERS (greats.js). line: the thing hangs, from that set of the house's, and its own height is a track, `<id>.y`, metres; out: where it is when it is not wanted.
     press: y is the plate's rim; belly 1, its spiked floor shut (0.4 s); hatch, the lid in its top. pressL, pressR: its posts, two on a truck each side, up to 5.70 at 1 (2.60 at 0), the same track for both. anvil: 0.90 high */
  press: { home: [0, 6.4], line: 22, out: 12.5, foot: [3.05, 1.96, 1.6, 1], vmax: 9, tall: 1.95, parts: ['belly', 'hatch'] }, pressL: { home: DOCK.pressL, meet: [-1.42, 6.4], foot: [.40, 2.12, 2.6, 2], vmax: 1.2, tall: 2.60, share: 'press', parts: ['posts'] }, pressR: { home: DOCK.pressR, meet: [1.42, 6.4], foot: [.40, 2.12, 2.6, 2], vmax: 1.2, tall: 2.60, share: 'press', parts: ['posts'] },
  anvil: { home: DOCK.anvil, meet: [0, 6.4], foot: [2.44, 1.24, .90, 3], vmax: 1.2, tall: .90, parts: [] },
  /* the empty frame: 4.40 wide, 2.80 high, its post 0.50 wide and 0.34 through. It waits behind the full black, stage right */
  glass: { home: [11.05, 13.30], meet: [0, 5.6], foot: [4.42, .80, 2.8, 2], vmax: 1.2, tall: 2.80, parts: [] },
  /* the great card, 4.60 by 6.40; torn: eight strips from the top down. whole: the second, let down out of its roll (0.8 s), a corner of it gone */
  ace: { home: [0, 4.83], line: 16, out: 12.5, foot: [4.84, .5, 6.4, 1], vmax: 2.6, tall: 6.5, parts: ['torn'] }, whole: { home: [0, 5.75], line: 20, out: 12.5, foot: [4.84, .2, 6.4, 1], vmax: 2.6, tall: 6.5, parts: ['whole'] },
  /* three court cards, each with room for one behind it: 1.17 wide, 0.47 deep, 2.06 high inside, its floor 0.19 up. open: both halves of the front, 0.3 s */
  ...Object.fromEntries([1, 2, 3].map(i => ['court' + i, { home: DOCK['court' + i], meet: [(i - 2) * 2.2, 6.4], foot: [1.25, .80, 2.36, 1], vmax: 1.2, tall: 2.36, parts: ['open'] }])),
  /* a silk across the stage, 9.50 by 3.40; its height is its foot; fall: let go (0.7 s) */
  wideSilk: { home: [0, 5.98], line: 21, out: 12.5, foot: [9.7, .1, 3.5, 1], vmax: 2.6, tall: 3.5, parts: ['fall'] },
};
/* where the cannon's muzzle is, and which way it points: q as pieceAt gives it */
export const muzzleOf = q => { const a = (q.yaw || 0) * Math.PI / 180, T = (q.parts.tilt || 0) * 35 * Math.PI / 180, u = 2.15 - .16 * (q.parts.run || 0), d = [Math.cos(a) * Math.cos(T), Math.sin(T), -Math.sin(a) * Math.cos(T)]; return { at: [q.x + d[0] * u, 1.25 + d[1] * u, q.z + d[2] * u], dir: d }; };
/* (frame.small: the plate in the end of the frame's floor, 1 = open. It lies over the small platform when the frame stands at x 1.85) */
/* chest.floor: the two leaves in its floor, 1 = stood up inside it. chestStand.shelf: the first fifth opens the top under the chest, the rest lifts what lies on the shelf 0.30 (pieces.chestStand.shelfAt(u)
   is its height over the deck): the floor must be 1 before the shelf passes .3 */
export const TRACKS = { 'chest.floor': [0], 'chestStand.shelf': [0] };
for (const [id, p] of Object.entries(NEW)) { TRACKS[id] = [p.home]; for (const k of p.parts) TRACKS[(p.share || id) + '.' + k] = [0]; if (p.line) TRACKS[id + '.y'] = [p.out]; } TRACKS['press.belly'] = [1];
export const NEW_PIECE = Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, g => { const q = g(id); return { x: q[0], y: p.line ? g(id + '.y') : ramp(q[1]), z: q[1], yaw: q[2] || 0, parts: Object.fromEntries(p.parts.map(k => [k, g((p.share || id) + '.' + k)])) }; }]));
export const NEW_MID = { cannon: NEW.cannon.mid, plane: NEW.plane.mid };
const pick = k => Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, p[k]]));
export const NEW_VMAX = pick('vmax'), NEW_FOOT = pick('foot'), NEW_TALL = pick('tall');
/* where somebody can be inside one: boxes in its own frame, as VOLUMES */
export const NEW_VOLUMES = { 'seat, stage left': { piece: 'carousel', box: [-1.20, .90, -.05, -.70, 1.72, .24] }, 'seat, stage right': { piece: 'carousel', box: [.70, .90, -.05, 1.20, 1.72, .24] }, 'house, left half': { piece: 'houseL', box: [-.62, 0, -.74, .66, 2.05, .74] }, 'house, right half': { piece: 'houseR', box: [-.66, 0, -.74, .62, 2.05, .74] }, 'the machine, left half': { piece: 'timeL', box: [-.52, 0, -.66, .74, 2.02, .66] }, 'the machine, right half': { piece: 'timeR', box: [-.74, 0, -.66, .52, 2.02, .66] }, 'in the barrel': { piece: 'cannon', box: [.56, 1.01, -.24, 2.10, 1.49, .24] }, 'under the breech': { piece: 'cannon', box: [-.33, 0, -.33, .33, .76, .33] }, 'inside the target': { piece: 'target', box: [-.58, 0, -.45, .58, 1.95, .46] }, 'the press inside': { piece: 'press', box: [-1.18, .165, .14, 1.18, .55, .69] }, ...Object.fromEntries([1, 2, 3].map(i => ['behind court ' + i, { piece: 'court' + i, box: [-.56, .19, .0, .56, 2.22, .45] }])), 'booth A inside': { piece: 'boothA', box: [-.47, 0, -.44, .47, 1.98, .47] }, 'booth B inside': { piece: 'boothB', box: [-.47, 0, -.44, .47, 1.98, .47] } };

/* THE WAYS TO THE DOCK AND BACK, as segments for TRACKS. All of them behind a front cloth, for the dock's door and what comes through it are behind nothing else.
   `back.slit` parts the full black at x 7.3 (from 6.3 to 8.3, 2 s): through it a thing 1.7 m wide goes between the stage and the dock without crossing to the other side. `back.end` draws in the cloth's stage left
   end 0.6 m, for the one corner the roundabout goes round. `rig.load` lifts the two hung trusses 0.6 more, so that the time machine (2.72) goes under them. hands: how many push */
const SLIT = [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85]], BACK = l => [...l].reverse();
export const STRIKE = {
  carousel: { hands: 4, seg: ['intermission', 16, 44, [2.60, 20.50], 'roll', [[-11.75, 10.65], [-11.75, 12.85], [0, 12.85], [0, 18.2]]] },
  /* (the house halves and the cabinets go in the evening's own tracks, plan.js) */
  'back.end': { hands: 1, seg: ['intermission', 14, 17, 1, 'move'], back: ['intermission', 46, 49, 0, 'move'] }, 'back.slit': { hands: 1, seg: ['intermission', 55, 57, 1, 'move'], back: ['intermission', 92, 94, 0, 'move'] },
};
/* the cabinets wait in the dock: [seconds it takes, the corners], to their places and the same way back */
export const BRING = { boothA: { hands: 2, seconds: 30, from: DOCK.boothA, to: [-4.5, 6.4], via: [[-1.2, 15.6], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 7.2], [3.2, 6.4]] }, boothB: { hands: 2, seconds: 24, from: DOCK.boothB, to: [4.75, 8.85], via: [[1.5, 16.2], [0, 14.6], [0, 12.85], ...BACK(SLIT).slice(1)] },
  /* the time machine: out of the dock to the third bay stage right, once the house halves have gone from there (`rig.load` at 1 both times it goes under the trusses: here, and from the bay to its place) */
  timeL: { hands: 2, seconds: 42, from: DOCK.timeL, to: [12.45, 8.62], via: [[-.6, 23.6], [-.6, 18.0], [0, 17.0], [0, 12.85], ...BACK(SLIT).slice(1)], on: { seconds: 16, to: [-.75, 6.4], via: [[6.5, 8.62], [6.5, 6.4]] } }, timeR: { hands: 2, seconds: 41, from: DOCK.timeR, to: [10.75, 8.62], via: [[-.6, 23.6], [-.6, 18.0], [0, 17.0], [0, 12.85], ...BACK(SLIT).slice(1)], on: { seconds: 13, to: [.75, 6.4], via: [[6.5, 8.62], [6.5, 6.4]] } },
  /* THE THREE FOR THE SECOND ACT, in the interval once the strike is over, one behind another as they stand in the lane, so in this order. at: the second of the interval each starts. to: where it waits; on: from there to
     its place, before the house or behind a cloth. The cannon and the tables go the roundabout's way, with `back.end` at 1 from 205 to 286; the target, 2.14 wide, goes through the slit with `back.slit` at 1.15 and
     `rig.load` at 1, both from 230 to 260, for it is as high as the time machine is. (The cannon cannot go through the slit: end on, it would stand across the line of the legs. It stands in the lane
     as it is used, yaw 0.) */
  cannon: { hands: 3, at: 200, seconds: 42, from: DOCK.cannon, to: [-11.85, 8.62], via: [[-.57, 23.6], [-.57, 15.2], [-.57, 12.85], [-12.67, 12.85], [-12.67, 10.65], [-6.5, 10.65], [-6.5, 8.62]], on: { seconds: 13, to: [0, 6.4], via: [[-6.5, 8.62], [-3.2, 7.2]] } },
  target: { hands: 2, at: 220, seconds: 38, slit: 1.15, load: 1, from: DOCK.target, to: [12.55, 8.62], via: [[-.85, 23.6], [-.85, 18.4], [0, 17.2], [0, 12.85], [7.3, 12.85], [7.3, 10.68], [6.2, 10.68], [6.2, 8.62]], on: { seconds: 9, to: [4.75, 8.85], via: [[6.2, 8.62]] } },
  halfA: { hands: 1, at: 246, seconds: 30, from: DOCK.halfA, to: [-10.60, 10.65], via: [[-.85, 23.6], [-.85, 18.4], [0, 17.2], [0, 12.85], [-10.6, 12.85]], on: { seconds: 15, to: [.575, 5.0], via: [[-6.4, 10.65], [-6.4, 8.0]] } },
  halfB: { hands: 1, at: 249, seconds: 33, from: DOCK.halfB, to: [-12.00, 10.65], via: [[-.85, 23.6], [-.85, 18.4], [0, 17.2], [0, 12.85], [-12.0, 12.85]], on: { seconds: 15, to: [-.575, 5.0], via: [[-6.4, 10.65], [-6.4, 8.0]] } },
  /* the time machine straight from the dock to its place, while the eye cloth is in: stage left's half first, the other 8 s behind it; `back.slit` and `rig.load` at 1. Back the same way. For these two alone the dock's
     door is open during a number */
  greats: Object.fromEntries([['court1', 27], ['court2', 28.5], ['court3', 30], ['anvil', 32], ['pressL', 36], ['pressR', 36]].map(([k, seconds]) => [k, { hands: NEW[k].foot[3], seconds, from: DOCK[k], to: NEW[k].meet, via: k[0] === 'p' ? [[-1.0, DOCK[k][1], 90], [-.57, 21.0, 0], [-.57, 15.2], [NEW[k].meet[0], 12.0]] : [[-.57, 23.6], [-.57, 15.2], [NEW[k].meet[0], 11.5]] }]).concat([['glass', { hands: 2, seconds: 19, from: NEW.glass.home, to: NEW.glass.meet, via: [[0, 13.30]] }]])),
  straight: { timeL: { hands: 2, after: 0, seconds: 46, from: DOCK.timeL, to: [-.75, 6.4], via: [[-.6, 23.6], [-.6, 18.0], [0, 17.0], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 6.4]] }, timeR: { hands: 2, after: 8, seconds: 45, from: DOCK.timeR, to: [.75, 6.4], via: [[-.6, 23.6], [-.6, 18.0], [0, 17.0], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 6.4]] } } };
for (const k of ['back.end', 'back.slit', 'rig.load', 'back.low']) TRACKS[k] = [0];
/* back.low: the lower part of the full black, x -4.9 to 4.9 and 3.4 high, a cloth of its own: 1, whipped up behind the rest (0.6 s). dock.mask: the black tunnel inside the dock's door and the black across the door,
   1 down. It has to be down whenever back.low is not at 0, and up before anything else goes through the door */
TRACKS['dock.mask'] = [1, ['01b', 136, 140, 0, 'move']];
/* THE GREAT PIECE: seconds of fa-01b (and of fa-02, which follows it with no gap). `back.low` up from 100.0 to 100.6; out from 100.7 to 105.7. It is folded where it stands, behind the eye cloth, from 132 to 142: with its
   nose any further upstage than 8.8 a wing tip on its way round would go through the back wall, for the dock's door is 7 m wide and the tips 8.9 apart. Then in one go back under the black, through the door and on to its
   hoists; `back.low` down in the first 0.6 s of fa-02, and up it goes, over the middle of the dock, under which everything else goes its ways.
   down: the same backwards, when it is wanted between numbers 8 and 9 (the eye cloth in, `back.low` 1, `dock.mask` 0, spread at z 6.5, then 1 once the tail is through) */
export const PLANE = { hang: [0, 15.95], out: { from: [0, 12.0], to: [0, 6.5], seconds: 5, hands: 3 }, home: { from: [0, 6.5], to: [0, 15.95], seconds: 7.2, hands: 3 }, stow: { hands: 5, fold: ['01b', 132, 142], roll: ['01b', 142.2, 149.4], hoist: ['02', 3, 14.5], door: 32 }, down: { hands: 4, hoist: 11.5, roll: 7.2, spread: 10, seconds: 30 } };
