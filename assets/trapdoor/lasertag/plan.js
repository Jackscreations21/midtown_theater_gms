// BLACKOUT: where everything stands (docs/trapdoor/floor-module.md, the underground's west half). Numbers only, no three.js. Metres in the floor's frame: x east, y up, z away from the street.
// A SOLID is [x0, x1, y0, y1, z0, z1]. The arena is a derelict space station: a reactor tower in the middle with a deck on it, a bridge each way, a ramp up to each, a maze of bulkheads round it.
export const DECK = 2.35, SOFFIT = 2.13, WALL = 2.3, LOW = 1.12, CLEAR = 4.6;
export const TEAMS = [{ id: 'comets', name: 'COMETS', c: '#ff5a1c', soft: '#ff8a4a', dark: '#5a1c08' }, { id: 'krakens', name: 'KRAKENS', c: '#18b4ff', soft: '#62cbff', dark: '#06405e' }];
export const streetZ = x => 14.997 - 0.29131 * x;
// ---- the rooms in front: foyer, briefing, vests
export const FRONT = {
  foyer: [17.6, 24.0, 15.4, 20.0], briefing: [17.6, 24.0, 8.0, 15.2], vests: [11.0, 17.4, 9.9, 20.0],
  desk: { x: 19.2, z: 16.55, w: 2.5, d: 0.62, h: 1.06, staff: [19.2, 15.85] },
  window: { x0: 18.2, x1: 23.2, y0: 0.95, y1: 2.45, z: 20.1 },
  benches: [{ x: 20.9, z0: 10.0, z1: 14.2 }, { x: 19.5, z0: 10.0, z1: 14.2 }], seat: 0.46,
  rack: { x: 14.0, z0: 12.5, z1: 17.3, half: 0.3, pegs: 8 },
  screen: { x: 23.94, z: 12.0, y: 1.75, w: 3.7, h: 2.08 }, board: { x: 17.62, z: 17.7, y: 3.35, w: 3.9, h: 1.9 },
};
export const pegZ = k => FRONT.rack.z0 + 0.3 + 0.6 * k;                  // the peg's middle, and where its player stands
export const pegAt = (team, k) => [FRONT.rack.x + (team ? 1 : -1) * 0.86, pegZ(k)];
export const seatAt = i => { const b = FRONT.benches[i >> 3 & 1]; return [b.x, b.z0 + 0.26 + 0.525 * (i & 7)]; };
// openings in the walls between: { x or z of the wall, from, to, height }
export const DOORS = { brief: { axis: 'x', at: 15.3, a: 21.6, b: 23.0, h: 2.2 }, toVests: { axis: 'z', at: 17.5, a: 13.2, b: 14.8, h: 2.2 }, home: { axis: 'z', at: 17.5, a: 17.3, b: 18.9, h: 2.2 }, gate0: { axis: 'z', at: 10.9, a: 14.2, b: 15.8, h: 2.3, team: 0 }, gate1: { axis: 'x', at: 20.1, a: 14.6, b: 16.2, h: 2.3, team: 1 } };
export const GATES = [DOORS.gate0, DOORS.gate1];
export const PARTITIONS = [                                            // full height, 0.2 thick: [x0, x1, y0, y1, z0, z1]
  [10.8, 11.0, 0, CLEAR, 11.7, 14.2], [10.8, 11.0, 0, CLEAR, 15.8, 20.2], [10.8, 11.0, 2.3, CLEAR, 14.2, 15.8],
  [17.4, 17.6, 0, CLEAR, 9.75, 13.2], [17.4, 17.6, 0, CLEAR, 14.8, 17.3], [17.4, 17.6, 0, CLEAR, 18.9, 20.0], [17.4, 17.6, 2.2, CLEAR, 13.2, 14.8], [17.4, 17.6, 2.2, CLEAR, 17.3, 18.9],
  [17.6, 21.6, 0, CLEAR, 15.2, 15.4], [23.0, 24.0, 0, CLEAR, 15.2, 15.4], [21.6, 23.0, 2.2, CLEAR, 15.2, 15.4],
  [11.0, 14.6, 0, CLEAR, 20.0, 20.2], [16.2, 18.2, 0, CLEAR, 20.0, 20.2], [23.2, 24.0, 0, CLEAR, 20.0, 20.2], [14.6, 16.2, 2.3, CLEAR, 20.0, 20.2], [18.2, 23.2, 0, 0.95, 20.0, 20.2], [18.2, 23.2, 2.45, CLEAR, 20.0, 20.2],
];
export const PANE = [18.2, 23.2, 0.95, 2.45, 20.06, 20.14];            // the viewing window's glass: a wall to walkers and to beams
// ---- the arena: tall bulkheads and low barriers, each [x0, x1, z0, z1]
export const TALL = [
  [5.4, 5.65, 14.0, 16.6], [5.4, 7.9, 20.1, 20.35], [7.4, 7.65, 16.4, 18.4],                              // round the comets' bay
  [5.9, 6.15, 22.2, 25.2], [6.15, 8.0, 24.95, 25.2], [8.7, 8.95, 21.9, 23.5], [10.7, 12.7, 22.3, 22.55], [12.7, 12.95, 22.3, 24.5],
  [16.6, 16.85, 21.9, 24.3], [16.85, 19.0, 24.05, 24.3], [19.7, 22.3, 21.9, 22.15], [22.55, 24.0, 26.9, 27.15],
  [6.3, 6.55, 26.7, 28.3], [4.7, 7.3, 32.3, 32.55], [17.4, 17.65, 25.9, 28.2], [15.9, 18.2, 32.4, 32.65],
  [2.9, 3.15, 33.6, 36.2], [0.4, 1.7, 31.7, 31.95], [5.3, 7.6, 35.0, 35.25], [7.6, 7.85, 35.0, 37.4],
  [9.9, 11.5, 34.0, 34.25], [15.5, 17.3, 34.0, 34.25], [9.9, 10.15, 34.25, 36.2], [17.3, 17.55, 35.5, 37.3],   // round the krakens' bay
];
export const BARS = [                                                  // low, to duck behind: [x0, x1, z0, z1]
  [5.4, 5.7, 18.1, 19.4], [8.9, 10.3, 18.0, 18.3], [1.7, 3.1, 20.6, 20.9], [10.1, 11.5, 24.8, 25.1], [14.2, 14.5, 21.9, 23.3], [20.6, 21.9, 25.2, 25.5], [10.0, 10.3, 31.0, 32.2], [13.7, 14.0, 27.2, 28.4],
  [16.2, 16.5, 29.0, 30.4], [12.6, 14.4, 33.7, 34.0], [1.2, 1.5, 28.3, 29.6], [22.5, 22.8, 31.4, 32.8], [4.4, 5.8, 37.2, 37.5],
];
export const DRUMS = [[7.4, 23.4, 0.42], [15.3, 25.7, 0.42], [8.2, 31.6, 0.42], [18.9, 34.1, 0.42], [2.2, 38.0, 0.42], [21.9, 23.8, 0.42], [11.2, 37.9, 0.38]];     // fuel drums: x, z, radius (1.15 high)
export const BASES = [{ team: 0, at: [2.6, 17.6], target: [0.62, 1.45, 17.6], face: [1, 0], rect: [0.4, 5.4, 14.9, 20.1], out: [6.4, 17.5] }, { team: 1, at: [13.4, 36.3], target: [13.4, 1.45, 38.78], face: [0, -1], rect: [9.9, 17.3, 34.2, 39.0], out: [13.4, 32.9] }];
// raised floors: the tower's deck, the two bridges, the two ramps
export const DECKS = [[9.0, 15.0, 26.6, 32.8], [2.6, 9.0, 28.8, 30.6], [15.0, 21.6, 28.8, 30.6]];
export const RAMPS = [{ rect: [2.6, 4.4, 22.2, 28.8], y0: 0, y1: DECK, axis: 'z' }, { rect: [19.8, 21.6, 30.6, 37.2], y0: DECK, y1: 0, axis: 'z' }];
export const walk = [...DECKS.map(rect => ({ rect, y: DECK })), ...RAMPS];
const T = 0.09, P = DECK + 1.02;
export const PARAPETS = [                                              // round the deck: [x0, x1, z0, z1], from under the deck to P
  [9.0, 15.0, 26.6, 26.6 + T], [9.0, 15.0, 32.8 - T, 32.8], [9.0, 9.0 + T, 26.6, 28.8], [9.0, 9.0 + T, 30.6, 32.8], [15.0 - T, 15.0, 26.6, 28.8], [15.0 - T, 15.0, 30.6, 32.8],
  [4.4, 9.0, 28.8, 28.8 + T], [2.6, 9.0, 30.6 - T, 30.6], [2.6, 2.6 + T, 28.8, 30.6], [15.0, 21.6, 28.8, 28.8 + T], [15.0, 19.8, 30.6 - T, 30.6], [21.6 - T, 21.6, 28.8, 30.6],
];
export const REACTOR = [11.2, 12.8, 0, CLEAR, 28.9, 30.5], LEGS = [[9.3, 26.9], [14.7, 26.9], [9.3, 32.5], [14.7, 32.5], [6.2, 29.7], [17.8, 29.7]].map(([x, z]) => [x - 0.16, x + 0.16, 0, SOFFIT, z - 0.16, z + 0.16]);
export const DECKWALLS = [[9.9, 10.9, 27.7, 27.9], [13.1, 14.1, 31.5, 31.7]].map(([a, b, c, d]) => [a, b, DECK, DECK + 1.12, c, d]);      // low cover on the deck itself
export const rampY = (r, z) => r.y0 + (r.y1 - r.y0) * (z - r.rect[2]) / (r.rect[3] - r.rect[2]);
const RS = 11, ramp = []; for (const r of RAMPS) for (let i = 0; i < RS; i++) { const L = (r.rect[3] - r.rect[2]) / RS, a = r.rect[2] + i * L, y = rampY(r, a + L / 2), lo = Math.min(rampY(r, a), rampY(r, a + L)); ramp.push([r.rect[0], r.rect[1], 0, Math.max(0.02, lo - 0.03), a, a + L]); for (const x of [r.rect[0], r.rect[1] - T]) ramp.push([x, x + T, 0, y + 1.0, a, a + L]); }
export const RAMPSOLIDS = ramp;
const flat = (L, h) => L.map(([a, b, c, d]) => [a, b, 0, h, c, d]);
export const STAFF = { shelf: [34.42, 30.62], bench: [37.95, 29.42] };        // our corner of the staff area (venue.json, `yours`), either side of its door to the public
export const FURNITURE = [
  [34.4, 34.88, 0, 1.9, 29.62, 31.62], [37.3, 38.58, 0, 0.92, 29.4, 30.08],
  [17.95, 20.45, 0, FRONT.desk.h, 16.25, 16.86], [FRONT.rack.x - FRONT.rack.half, FRONT.rack.x + FRONT.rack.half, 0, 2.0, FRONT.rack.z0, FRONT.rack.z1], ...FRONT.benches.map(b => [b.x - 0.2, b.x + 0.2, 0, 0.42, b.z0, b.z1]),
  [23.7, 24.0, 0, 1.0, 10.3, 13.7], [11.0, 11.45, 0, 0.95, 17.4, 19.6],                                  // the plinth under the rules screen; the wipe-down counter
];
// everything that stops a beam or a body. `arena` first (what the match needs), then the front rooms
export const ARENA = [...flat(TALL, WALL), ...flat(BARS, LOW), ...DRUMS.map(([x, z, r]) => [x - r * 0.88, x + r * 0.88, 0, 1.12, z - r * 0.88, z + r * 0.88]), REACTOR, ...LEGS, ...DECKWALLS,
  ...DECKS.map(([a, b, c, d]) => [a, b, SOFFIT, DECK, c, d]), ...PARAPETS.map(([a, b, c, d]) => [a, b, SOFFIT, P, c, d]), ...RAMPSOLIDS, [2.6, 4.4, 0, SOFFIT, 28.72, 28.8], [19.8, 21.6, 0, SOFFIT, 30.6, 30.68]];
export const solids = [...ARENA, ...PARTITIONS, PANE, ...FURNITURE];
export const inArena = (x, z) => z > 20.2 || (x < 10.8 && z < 20.21);
export const OUTER = { x0: 0.4, x1: 24.0, z1: 39.0 };
// is a point on open floor (a body of radius m at height y)?
export const inside = (x, z, m = 0) => x > OUTER.x0 + m && x < OUTER.x1 - m && z < OUTER.z1 - m && z > streetZ(x) + m;
