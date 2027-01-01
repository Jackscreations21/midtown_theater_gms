/* THE MAGIC SHOW: THE NEW PIECES, WHERE THEY ARE  (assets/magic-show/apparatus-plan.js)  BUILDERS ONLY. Pure data, in plan.js's contract frame; plan.js takes it in.
   A piece is in the evening only when its name is in IN: until then it is built, stands nowhere, and costs nothing. To bring one in: add its name to IN and write its moves in TRACKS, as plan.js writes
   its own ([first value, [scene, from, to, value, ease, corners between]…]; scenes without their `fa-`). home: where it waits. Every other track is 0 to 1, for you to time. */
export const IN = new Set(['carousel', 'houseL', 'houseR', 'boothA', 'boothB']);
/* THE SCENE DOCK, behind the back wall: through the roller door (x -3.5 to 3.5, z 13.85 to 15.62), whose floor is 4 cm over the deck. Where each thing stands there, clear of what the hall keeps in it */
export const DOCK = { door: { x: [-3.5, 3.5], z: [13.85, 15.62] }, lip: .043, carousel: [2.60, 20.50], houseL: [-.35, 20.50], houseR: [3.78, 18.55], boothB: [3.62, 16.58], boothA: [-3.60, 16.75], timeL: [1.0, 23.40], timeR: [-1.0, 23.40], halfA: [-2.95, 22.95], halfB: [-4.35, 22.95], cannon: [-7.35, 23.40], target: [-10.60, 23.40] };
const ramp = z => { const u = Math.min(1, Math.max(0, (z - 13.95) / .6)); return DOCK.lip * u * u * (3 - 2 * u); };
export const NEW = {
  /* the front of a roundabout, two seats on it at x -0.95 and 0.95, its floor 0.45 up. top: the canopy, 2.22 high at 0, 3.90 at 1 (0.8 s). cover: the black over it, on at 0, gone to the loft at 1 (0.6 s).
     turn: how many times round its horses have gone. lamps: its bulbs; left out, they burn from the moment the cover goes */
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
  cannon: { home: DOCK.cannon, meet: [0, 6.4], mid: [.77, 0], foot: [3.00, 1.50, 1.58, 3], vmax: 1.3, tall: 1.60, parts: ['tilt', 'run', 'lamps', 'seat'] },
  /* the target: a drum with a paper face to the house, over the third trap. burst: the paper torn from its middle (0.3 s) */
  target: { home: DOCK.target, meet: [4.75, 8.85], foot: [2.14, 1.66, 2.38, 2], vmax: 1.3, tall: 2.38, parts: ['burst', 'lamps', 'seat'] },
  /* the two half-tables, end to end: halfA stage right's, openings for a head and two hands at its outer end; halfB stage left's, for two feet. lid: both leaves open; stock: the upper board of the end lifted 0.17; bare: 1 takes the
     short velvet skirt off, so that only the thin edge shows, and the black well under it */
  halfA: { home: DOCK.halfA, meet: [.575, 5.0], foot: [1.17, .74, 1.46, 1], vmax: 1.4, tall: 1.46, parts: ['lid', 'stock', 'bare'] }, halfB: { home: DOCK.halfB, meet: [-.575, 5.0], foot: [1.17, .74, 1.46, 1], vmax: 1.4, tall: 1.46, parts: ['lid', 'stock', 'bare'] },
};
/* where the cannon's muzzle is, and which way it points: q as pieceAt gives it */
export const muzzleOf = q => { const a = (q.yaw || 0) * Math.PI / 180, T = (q.parts.tilt || 0) * 35 * Math.PI / 180, u = 2.15 - .16 * (q.parts.run || 0), d = [Math.cos(a) * Math.cos(T), Math.sin(T), -Math.sin(a) * Math.cos(T)]; return { at: [q.x + d[0] * u, 1.10 + d[1] * u, q.z + d[2] * u], dir: d }; };
/* (frame.small: the plate in the end of the frame's floor, 1 = open. It lies over the small platform when the frame stands at x 1.85) */
/* chest.floor: the two leaves in its floor, 1 = stood up inside it. chestStand.shelf: the first fifth opens the top under the chest, the rest lifts what lies on the shelf 0.30 (pieces.chestStand.shelfAt(u)
   is its height over the deck): the floor must be 1 before the shelf passes .3 */
export const TRACKS = { 'chest.floor': [0], 'chestStand.shelf': [0] };
for (const [id, p] of Object.entries(NEW)) { TRACKS[id] = [p.home]; for (const k of p.parts) TRACKS[(p.share || id) + '.' + k] = [0]; }
export const NEW_PIECE = Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, g => { const q = g(id); return { x: q[0], y: ramp(q[1]), z: q[1], yaw: q[2] || 0, parts: Object.fromEntries(p.parts.map(k => [k, g((p.share || id) + '.' + k)])) }; }]));
const pick = k => Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, p[k]]));
export const NEW_VMAX = pick('vmax'), NEW_FOOT = pick('foot'), NEW_TALL = pick('tall');
/* where somebody can be inside one: boxes in its own frame, as VOLUMES */
export const NEW_VOLUMES = { 'seat, stage left': { piece: 'carousel', box: [-1.20, .90, -.05, -.70, 1.72, .24] }, 'seat, stage right': { piece: 'carousel', box: [.70, .90, -.05, 1.20, 1.72, .24] }, 'house, left half': { piece: 'houseL', box: [-.62, 0, -.74, .66, 2.05, .74] }, 'house, right half': { piece: 'houseR', box: [-.66, 0, -.74, .62, 2.05, .74] }, 'the machine, left half': { piece: 'timeL', box: [-.52, 0, -.66, .74, 2.02, .66] }, 'the machine, right half': { piece: 'timeR', box: [-.74, 0, -.66, .52, 2.02, .66] }, 'in the barrel': { piece: 'cannon', box: [.56, .86, -.24, 2.10, 1.34, .24] }, 'under the breech': { piece: 'cannon', box: [-.32, 0, -.32, .32, .60, .32] }, 'inside the target': { piece: 'target', box: [-.58, 0, -.45, .58, 1.95, .46] }, 'booth A inside': { piece: 'boothA', box: [-.47, 0, -.44, .47, 1.98, .47] }, 'booth B inside': { piece: 'boothB', box: [-.47, 0, -.44, .47, 1.98, .47] } };

/* THE WAYS TO THE DOCK AND BACK, as segments for TRACKS. All of them behind a front cloth, for the dock's door and what comes through it are behind nothing else.
   `back.slit` parts the full black at x 7.3 (from 6.3 to 8.3, 2 s): through it a thing 1.7 m wide goes between the stage and the dock without crossing to the other side. `back.end` draws in the cloth's stage left
   end 0.6 m, for the one corner the roundabout goes round. `rig.load` lifts the two hung trusses 0.6 more, so that the time machine (2.72) goes under them. hands: how many push */
const SLIT = [[6.5, 8.62], [6.5, 10.65], [7.3, 10.65], [7.3, 12.85], [0, 12.85]], BACK = l => [...l].reverse();
export const STRIKE = {
  carousel: { hands: 4, seg: ['intermission', 16, 44, DOCK.carousel, 'roll', [[-11.75, 10.65], [-11.75, 12.85], [0, 12.85], [0, 18.2]]] },
  houseL: { hands: 2, seg: ['intermission', 58, 82, DOCK.houseL, 'roll', [...SLIT, [-.35, 16]]] }, houseR: { hands: 2, seg: ['intermission', 63, 89, DOCK.houseR, 'roll', [...SLIT, [0, 18.55]]] },
  'back.end': { hands: 1, seg: ['intermission', 14, 17, 1, 'move'], back: ['intermission', 46, 49, 0, 'move'] }, 'back.slit': { hands: 1, seg: ['intermission', 55, 57, 1, 'move'], back: ['intermission', 92, 94, 0, 'move'] },
};
/* the cabinets wait in the dock: [seconds it takes, the corners], to their places and the same way back */
export const BRING = { boothA: { hands: 2, seconds: 30, from: DOCK.boothA, to: [-4.5, 6.4], via: [[-1.2, 15.6], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 7.2], [3.2, 6.4]] }, boothB: { hands: 2, seconds: 24, from: DOCK.boothB, to: [4.75, 8.85], via: [[1.5, 16.2], [0, 14.6], [0, 12.85], ...BACK(SLIT).slice(1)] },
  /* the time machine: out of the dock to the third bay stage right, once the house halves have gone from there (`rig.load` at 1 both times it goes under the trusses: here, and from the bay to its place) */
  timeL: { hands: 2, seconds: 42, from: DOCK.timeL, to: [12.45, 8.62], via: [[.95, 21.3], [0, 19.6], [0, 12.85], ...BACK(SLIT).slice(1)], on: { seconds: 16, to: [-.75, 6.4], via: [[6.5, 8.62], [6.5, 6.4]] } }, timeR: { hands: 2, seconds: 41, from: DOCK.timeR, to: [10.75, 8.62], via: [[-.95, 21.3], [0, 19.6], [0, 12.85], ...BACK(SLIT).slice(1)], on: { seconds: 13, to: [.75, 6.4], via: [[6.5, 8.62], [6.5, 6.4]] } },
  /* the two half-tables, then the cannon, then the target: they stand one behind another in the lane, so in that order, each after the last has gone. The cannon goes the roundabout's way (`back.end` at 1); the
     target is the widest thing that goes through the slit: `back.slit` at 1.15 for it, and it is as high as the time machine is (`rig.load`) */
  halfA: { hands: 1, seconds: 30, from: DOCK.halfA, to: [.575, 5.0], via: [[-2.4, 21.9], [-2.4, 18.6], [0, 18.2], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 6.4], [3.2, 5.0]] }, halfB: { hands: 1, seconds: 33, from: DOCK.halfB, to: [-.575, 5.0], via: [[-4.1, 21.9], [-2.4, 20.9], [-2.4, 18.6], [0, 18.2], [0, 12.85], ...BACK(SLIT).slice(1), [6.5, 6.4], [3.2, 5.0]] },
  cannon: { hands: 3, seconds: 45, from: DOCK.cannon, to: [0, 6.4], via: [[-4.07, 23.4], [-4.07, 18.6], [-.77, 18.6], [-.77, 12.85], [-12.67, 12.85], [-12.67, 10.65], [-6.2, 10.65], [-5.1, 8.62]] },
  target: { hands: 2, seconds: 33, slit: 1.15, load: 1, from: DOCK.target, to: [4.75, 8.85], via: [[-3.6, 23.4], [-3.6, 18.5], [0, 18.5], [0, 12.85], [7.3, 12.85], [7.3, 10.68], [6.2, 10.68]] } };
for (const k of ['back.end', 'back.slit', 'rig.load']) TRACKS[k] = [0];
