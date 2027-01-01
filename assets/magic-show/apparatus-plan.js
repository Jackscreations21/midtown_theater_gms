/* THE MAGIC SHOW: THE NEW PIECES, WHERE THEY ARE  (assets/magic-show/apparatus-plan.js)  BUILDERS ONLY. Pure data, in plan.js's contract frame; plan.js takes it in.
   A piece is in the evening only when its name is in IN: until then it is built, stands nowhere, and costs nothing. To bring one in: add its name to IN and write its moves in TRACKS, as plan.js writes
   its own ([first value, [scene, from, to, value, ease, corners between]…]; scenes without their `fa-`). home: where it waits. Every other track is 0 to 1, for you to time. */
export const IN = new Set(['carousel', 'houseL', 'houseR', 'boothA', 'boothB']);
export const NEW = {
  /* the front of a roundabout, two seats on it at x -0.95 and 0.95, its floor 0.45 up. top: the canopy, 2.22 high at 0, 3.90 at 1 (0.8 s). cover: the black over it, on at 0, gone to the loft at 1 (0.6 s).
     turn: how many times round its horses have gone. lamps: its bulbs; left out, they burn from the moment the cover goes */
  carousel: { home: [-11.6, 10.65], foot: [3.8, 1.6, 2.24, 4], vmax: 1.6, tall: 2.24, parts: ['top', 'cover', 'turn'] },
  /* two halves of a house of cards, stage left's and stage right's, each open on its inner side. They meet at x -0.675 and 0.675. seat: let down off their castors on to the deck. fall: every wall at once,
     outward and flat (0.7 s, `fall`) */
  houseL: { home: [10.50, 8.50], meet: [-.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] }, houseR: { home: [11.88, 8.50], meet: [.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] },
  /* two cabinets, 1.05 square on a step 1.66 square, open to the deck inside. seat, as above. open: the curtain in front (0.4 s). lamps: the bulbs on its crown */
  boothA: { home: [-12.55, 8.62], meet: [-4.5, 6.4], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps'] }, boothB: { home: [-10.86, 8.62], meet: [4.75, 8.85], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps'] },
};
/* (frame.small: the plate in the end of the frame's floor, 1 = open. It lies over the small platform when the frame stands at x 1.85) */
export const TRACKS = { 'frame.small': [0] };
for (const [id, p] of Object.entries(NEW)) { TRACKS[id] = [p.home]; for (const k of p.parts) TRACKS[id + '.' + k] = [0]; }
export const NEW_PIECE = Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, g => { const q = g(id); return { x: q[0], y: 0, z: q[1], yaw: q[2] || 0, parts: Object.fromEntries(p.parts.map(k => [k, g(id + '.' + k)])) }; }]));
const pick = k => Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, p[k]]));
export const NEW_VMAX = pick('vmax'), NEW_FOOT = pick('foot'), NEW_TALL = pick('tall');
/* where somebody can be inside one: boxes in its own frame, as VOLUMES */
export const NEW_VOLUMES = { 'seat, stage left': { piece: 'carousel', box: [-1.20, .90, -.05, -.70, 1.72, .24] }, 'seat, stage right': { piece: 'carousel', box: [.70, .90, -.05, 1.20, 1.72, .24] }, 'house, left half': { piece: 'houseL', box: [-.62, 0, -.74, .66, 2.05, .74] }, 'house, right half': { piece: 'houseR', box: [-.66, 0, -.74, .62, 2.05, .74] }, 'booth A inside': { piece: 'boothA', box: [-.47, 0, -.44, .47, 1.98, .47] }, 'booth B inside': { piece: 'boothB', box: [-.47, 0, -.44, .47, 1.98, .47] } };
