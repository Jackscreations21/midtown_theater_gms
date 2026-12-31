/* THE MAGIC SHOW: THE NEW PIECES, WHERE THEY ARE  (assets/magic-show/apparatus-plan.js)  BUILDERS ONLY. Pure data, in plan.js's contract frame; plan.js takes it in.
   A piece is in the evening only when its name is in IN: until then it is built, stands nowhere, and costs nothing. To bring one in: add its name to IN and write its moves in TRACKS, as plan.js writes
   its own ([first value, [scene, from, to, value, ease, corners between]…]; scenes without their `fa-`). home: where it waits. Every other track is 0 to 1, for you to time. */
export const IN = new Set([]);
export const NEW = {
  /* the front of a roundabout. up: the canopy, 2.40 high at 0, 3.90 at 1 (0.8 s). cover: the black over it, on at 0, gone to the loft at 1 (0.6 s). turn: times round the ring its horses have gone (a
     number that goes on growing: 1 in about 9 s). lamps: its bulbs */
  carousel: { home: [-9.7, 8.62], foot: [4.05, 1.86, 2.42, 4], vmax: 1.35, tall: 2.42, parts: ['up', 'cover', 'turn', 'lamps'] },
  /* two halves of a house of cards, stage left's and stage right's, each open on its inner side. They meet at x -0.675 and 0.675. seat: let down off their castors on to the deck. fall: every wall at once,
     outward and flat (0.7 s, `fall`) */
  houseL: { home: [8.42, 8.62], meet: [-.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] }, houseR: { home: [9.88, 8.62], meet: [.675, 6.4], foot: [1.37, 1.62, 2.1, 1], vmax: 1.4, tall: 2.1, parts: ['seat', 'fall'] },
  /* two cabinets, 1.05 square on a step 1.66 square, open to the deck inside. seat, as above. open: the curtain in front (0.4 s). lamps: the bulbs on its crown */
  boothA: { home: [11.50, 8.62], meet: [-4.5, 6.4], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps'] }, boothB: { home: [13.25, 8.62], meet: [4.75, 8.85], foot: [1.66, 1.66, 2.2, 2], vmax: 1.4, tall: 2.2, parts: ['seat', 'open', 'lamps'] },
};
export const TRACKS = {};
for (const [id, p] of Object.entries(NEW)) { TRACKS[id] = [p.home]; for (const k of p.parts) TRACKS[id + '.' + k] = [0]; }
export const NEW_PIECE = Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, g => { const q = g(id); return { x: q[0], y: 0, z: q[1], yaw: q[2] || 0, parts: Object.fromEntries(p.parts.map(k => [k, g(id + '.' + k)])) }; }]));
const pick = k => Object.fromEntries(Object.entries(NEW).filter(([id]) => IN.has(id)).map(([id, p]) => [id, p[k]]));
export const NEW_VMAX = pick('vmax'), NEW_FOOT = pick('foot'), NEW_TALL = pick('tall');
/* where somebody can be inside one: boxes in its own frame, as VOLUMES */
export const NEW_VOLUMES = { 'house, left half': { piece: 'houseL', box: [-.62, 0, -.74, .66, 2.05, .74] }, 'house, right half': { piece: 'houseR', box: [-.66, 0, -.74, .62, 2.05, .74] }, 'booth A inside': { piece: 'boothA', box: [-.47, 0, -.44, .47, 1.98, .47] }, 'booth B inside': { piece: 'boothB', box: [-.47, 0, -.44, .47, 1.98, .47] } };
