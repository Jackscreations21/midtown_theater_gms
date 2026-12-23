/* WRONG WAY: the band's lights, song by song (assets/wrong-way/concert-songs.js). Plain data for concert.js; change a look here.

   pal    the song's colours: A, B, C, and S the painted sun's own light
   on     the second the rig comes in (dark before it); off: the last bump, then out over `out` seconds (small = a snap to black)
   looks  name: { back, front, floor        the three rows of moving lights, 0…1 (behind the band, over their heads, on the deck)
                  bm, fm, om                how each row moves: fan wide wave sweep cross circle snap up pin wall
                  r, a                      bars a movement takes, and how big it is
                  cb, co, cf                each row's two colours, light by light ('AB' = alternating)
                  dim, dp                   the level on the beat: hold pulse chase alt spark, and how deep (0…1)
                  wash, cw                  the wall's ten uplights; tube, ct: the light tubes and the drum riser's edge
                  led, lm, cl               the six LED banners: level, picture, colours. Pictures: bars waves rings scan embers water motes rays
                  sun, blind, haze }        the painted sun's glow, the blinders at rest, the smoke in the air
   cues   [second, look, fade seconds, hit 0…1 (the blinders kick), strobe flashes (0…3)]: the seconds are the places where the
          recording itself steps up or drops (measured, not heard); each is moved to the nearest beat */
export const BASE = { back: 0.6, front: 0.35, floor: 0.4, bm: 'fan', fm: 'pin', om: 'fan', r: 4, a: 1, cb: 'AA', cf: 'AA', co: 'BB', dim: 'pulse', dp: 0.25, wash: 0.5, cw: 'AB', tube: 0.5, ct: 'AB', led: 0.5, lm: 'waves', cl: 'AB', sun: 0.5, blind: 0, haze: 0.5 };

export const SONGS = {
  // fast and hard: amber and red with a stab of teal; the lights jump on the beat
  'ww-01': { pal: { A: '#ff9420', B: '#ff3418', C: '#12c4bc', S: '#ffb52e' }, on: 26, off: 141.4, out: 0.16, looks: {
      reveal: { back: 0.75, floor: 0.2, bm: 'wide', om: 'up', dim: 'hold', wash: 0.35, led: 0.3, lm: 'rays', sun: 0.75, blind: 0.1 },
      verse: { back: 0.6, floor: 0.45, bm: 'snap', om: 'fan', r: 1, dim: 'alt', dp: 0.6, cb: 'AB', co: 'BB', wash: 0.5, led: 0.5, lm: 'bars' },
      lift: { back: 0.85, floor: 0.75, front: 0.45, bm: 'cross', om: 'snap', r: 1, dim: 'chase', dp: 0.6, cb: 'AC', co: 'CA', wash: 0.7, cw: 'BA', tube: 0.8, ct: 'AC', led: 0.65, lm: 'scan', cl: 'AC', sun: 0.7 },
      tight: { back: 0.45, floor: 0.3, bm: 'wave', om: 'up', r: 2, cb: 'BB', co: 'AA', dim: 'alt', dp: 0.7, wash: 0.55, cw: 'BB', led: 0.4, lm: 'bars', cl: 'BA', sun: 0.4 },
      all: { back: 0.95, floor: 0.9, front: 0.5, bm: 'sweep', om: 'cross', r: 2, dim: 'chase', dp: 0.45, cb: 'AB', co: 'AC', wash: 0.85, tube: 0.9, led: 0.75, lm: 'rays', cl: 'AB', sun: 0.9, blind: 0.12 } },
    cues: [[26, 'reveal', 2.5], [29.25, 'verse', 0.2, 0.9], [51.6, 'lift', 0.15, 0.6], [64.3, 'tight', 0.3], [77.1, 'lift', 0.15, 0.6], [89.9, 'verse', 0.2], [103, 'all', 0.15, 0.9, 2], [119, 'tight', 0.3], [128.7, 'all', 0.15, 1, 3]] },
  // easy and sunny: gold and coral, long lazy waves, the sun's rings on the banners
  'ww-02': { pal: { A: '#ffae2c', B: '#ff6238', C: '#4fc87a', S: '#ffc238' }, on: 0.3, off: 164.8, out: 1.2, looks: {
      in: { back: 0.3, floor: 0, front: 0.3, bm: 'wide', dim: 'hold', wash: 0.3, led: 0.2, lm: 'motes', sun: 0.6 },
      easy: { back: 0.5, floor: 0.3, bm: 'wave', om: 'wave', r: 8, a: 0.9, dim: 'pulse', dp: 0.18, cb: 'AB', wash: 0.5, led: 0.42, lm: 'rings', sun: 0.75 },
      bright: { back: 0.72, floor: 0.5, bm: 'circle', om: 'wave', r: 8, dim: 'pulse', dp: 0.2, cb: 'AB', co: 'AC', wash: 0.68, cw: 'AC', tube: 0.7, led: 0.55, lm: 'rays', cl: 'AB', sun: 0.95, blind: 0.06 },
      drop: { back: 0.22, floor: 0.35, om: 'up', bm: 'wide', dim: 'hold', wash: 0.3, cw: 'BB', led: 0.25, lm: 'motes', sun: 0.6 } },
    cues: [[0.5, 'in', 0.8, 0.25], [6.2, 'easy', 0.8, 0.45], [45.7, 'bright', 1.2, 0.3], [60.8, 'easy', 1.6], [76, 'bright', 1.2, 0.35], [101, 'drop', 0.6], [106, 'easy', 0.8, 0.3], [116, 'drop', 0.5], [121, 'bright', 0.8, 0.4], [161.2, 'easy', 2]] },
  // red, and nothing kind in it: hard crosses, a chase that will not let go; a sick green comes in with the courtroom
  'ww-03': { pal: { A: '#ff1c12', B: '#d01450', C: '#a8d890', S: '#ff9436' }, on: 0.2, off: 178, out: 0.7, looks: {
      in: { back: 0.5, floor: 0.2, bm: 'cross', a: 0.2, dim: 'alt', dp: 0.8, r: 4, wash: 0.35, cw: 'AA', led: 0.3, lm: 'scan', sun: 0.3 },
      drive: { back: 0.65, floor: 0.5, bm: 'cross', om: 'cross', r: 2, dim: 'chase', dp: 0.6, cb: 'AA', co: 'BB', wash: 0.55, cw: 'AB', led: 0.5, lm: 'bars', sun: 0.4 },
      hard: { back: 0.9, floor: 0.8, front: 0.45, bm: 'snap', om: 'snap', r: 1, dim: 'alt', dp: 0.65, cb: 'AB', co: 'AA', wash: 0.75, cw: 'AA', tube: 0.9, ct: 'AA', led: 0.65, lm: 'scan', cl: 'AB', sun: 0.55 },
      stop: { back: 0.12, floor: 0.45, front: 0.2, bm: 'wide', om: 'up', dim: 'hold', wash: 0.25, cw: 'AA', led: 0.1, lm: 'motes', sun: 0.2 },
      court: { back: 0.6, floor: 0.45, bm: 'wide', om: 'wave', r: 4, cb: 'CC', co: 'AA', dim: 'pulse', dp: 0.3, wash: 0.5, cw: 'AC', tube: 0.6, ct: 'CC', led: 0.42, lm: 'scan', cl: 'CA', sun: 0.35 },
      verdict: { back: 0.95, floor: 0.85, front: 0.5, bm: 'cross', om: 'snap', r: 1, cb: 'AC', co: 'AA', dim: 'chase', dp: 0.6, wash: 0.8, cw: 'AA', tube: 0.9, ct: 'AC', led: 0.7, lm: 'bars', cl: 'AC', sun: 0.6, blind: 0.08 } },
    cues: [[0.4, 'in', 0.15, 0.5], [5.1, 'drive', 0.2, 0.7], [57.2, 'hard', 0.15, 0.7, 2], [71.4, 'drive', 0.3], [85.4, 'stop', 0.12], [89.9, 'hard', 0.12, 1, 3], [104.2, 'court', 1.2], [118.4, 'drive', 0.2, 0.6], [137.2, 'court', 0.6], [155.9, 'verdict', 0.15, 0.9, 2]] },
  // the city burning: orange from the floor up, embers on the banners, slow heavy sweeps through thick smoke
  'ww-04': { pal: { A: '#ff6210', B: '#d81a08', C: '#ffac2a', S: '#ffbc4c' }, on: 0.3, off: 226.2, out: 2.2, looks: {
      smoke: { back: 0.15, floor: 0.4, front: 0.15, om: 'up', r: 8, a: 0.5, dim: 'hold', wash: 0.45, cw: 'BA', tube: 0.25, ct: 'BB', led: 0.45, lm: 'embers', cl: 'AB', sun: 0.3, haze: 0.8 },
      burn: { back: 0.5, floor: 0.6, bm: 'sweep', om: 'wave', r: 8, a: 0.8, dim: 'pulse', dp: 0.25, cb: 'AB', co: 'BA', wash: 0.7, cw: 'BA', led: 0.6, lm: 'embers', cl: 'AB', sun: 0.5, haze: 0.8 },
      blaze: { back: 0.85, floor: 0.9, front: 0.45, bm: 'cross', om: 'sweep', r: 4, dim: 'chase', dp: 0.45, cb: 'AC', co: 'AB', wash: 0.95, cw: 'AC', tube: 0.8, ct: 'AB', led: 0.8, lm: 'embers', cl: 'CA', sun: 0.7, blind: 0.1, haze: 0.9 },
      ash: { back: 0.3, floor: 0.12, bm: 'wide', dim: 'hold', cb: 'BB', wash: 0.32, cw: 'BB', led: 0.25, lm: 'motes', cl: 'AB', sun: 0.25, haze: 0.9 } },
    cues: [[0.7, 'smoke', 2.5], [18.9, 'burn', 0.4, 0.7], [37.2, 'blaze', 0.5, 0.5], [49.4, 'burn', 1], [67.6, 'blaze', 0.5, 0.5], [92, 'burn', 1], [122.3, 'ash', 0.8], [140.5, 'burn', 0.8, 0.5], [159, 'blaze', 0.5, 0.6], [177, 'burn', 1.2], [207.4, 'blaze', 0.3, 0.9, 2], [213.6, 'burn', 1.2]] },
  // purple night and candle gold: everything circles, slowly
  'ww-05': { pal: { A: '#7a34f0', B: '#ffae52', C: '#e2388c', S: '#ffb04a' }, on: 0.3, off: 177.4, out: 2, looks: {
      candle: { back: 0.22, floor: 0.15, front: 0.4, bm: 'wide', om: 'up', dim: 'hold', wash: 0.35, cw: 'AA', tube: 0.3, ct: 'BB', led: 0.22, lm: 'motes', cl: 'BA', sun: 0.45, co: 'AA' },
      night: { back: 0.5, floor: 0.35, bm: 'circle', om: 'wave', r: 8, a: 0.8, dim: 'pulse', dp: 0.15, cb: 'AB', co: 'AA', cf: 'BB', wash: 0.55, cw: 'AC', led: 0.42, lm: 'waves', cl: 'AC', sun: 0.6 },
      heart: { back: 0.78, floor: 0.65, front: 0.45, bm: 'circle', om: 'fan', r: 8, dim: 'pulse', dp: 0.2, cb: 'AC', co: 'BA', cf: 'BB', wash: 0.75, cw: 'AC', tube: 0.7, ct: 'CB', led: 0.58, lm: 'rings', cl: 'CA', sun: 0.8, blind: 0.06 },
      solo: { back: 0.62, floor: 0.5, front: 0.7, bm: 'wave', om: 'cross', r: 4, dim: 'pulse', dp: 0.2, cb: 'BB', co: 'AA', cf: 'BB', wash: 0.6, cw: 'AA', tube: 0.6, ct: 'BA', led: 0.5, lm: 'rays', cl: 'BA', sun: 0.9 } },
    cues: [[0.6, 'candle', 1.5], [11.9, 'night', 0.6, 0.4], [33, 'heart', 1, 0.35], [49, 'night', 1.5], [70, 'heart', 1, 0.35], [96.5, 'solo', 0.8, 0.3], [112, 'night', 1.2], [133.5, 'heart', 1, 0.35], [170, 'heart', 0.5, 0.4]] },
  // a hot white haze: the slowest light of the night, pale straw, almost still; it turns to gold in the last third
  'ww-06': { pal: { A: '#ffd694', B: '#ffa638', C: '#86c4ea', S: '#ffcc66' }, on: 0.3, off: 238, out: 2.6, looks: {
      heat: { back: 0.32, floor: 0, front: 0.35, bm: 'wide', r: 16, a: 0.4, dim: 'hold', cb: 'AA', wash: 0.42, cw: 'AA', tube: 0.25, ct: 'AA', led: 0.3, lm: 'waves', cl: 'AB', sun: 0.5, haze: 1 },
      noon: { back: 0.5, floor: 0.22, front: 0.4, bm: 'fan', om: 'up', r: 16, a: 0.7, dim: 'pulse', dp: 0.12, cb: 'AB', co: 'AA', wash: 0.55, cw: 'AC', tube: 0.4, ct: 'AC', led: 0.4, lm: 'waves', cl: 'AC', sun: 0.65, haze: 1 },
      shade: { back: 0.18, floor: 0.25, front: 0.3, om: 'fan', r: 16, dim: 'hold', cb: 'CC', co: 'CC', wash: 0.38, cw: 'CC', tube: 0.3, ct: 'CC', led: 0.28, lm: 'water', cl: 'CA', sun: 0.4, haze: 0.9 },
      gold: { back: 0.66, floor: 0.45, front: 0.45, bm: 'wave', om: 'wave', r: 16, dim: 'pulse', dp: 0.14, cb: 'BA', co: 'BB', wash: 0.72, cw: 'BA', tube: 0.6, ct: 'BB', led: 0.5, lm: 'rays', cl: 'BA', sun: 0.95, haze: 1 } },
    cues: [[0.7, 'heat', 3], [12.6, 'noon', 3, 0.15], [36.4, 'noon', 1], [95.8, 'shade', 1.2], [107.6, 'noon', 1.5, 0.2], [149, 'gold', 8], [167, 'shade', 1.5], [179, 'gold', 1.5, 0.3]] },
  // under the water: aqua and deep blue, the light coming down in slow waves
  'ww-07': { pal: { A: '#16bcc0', B: '#1458dc', C: '#4fe09a', S: '#f0d070' }, on: 0.2, off: 181.6, out: 2.4, looks: {
      deep: { back: 0.3, floor: 0.1, front: 0.3, bm: 'wave', r: 8, a: 0.7, dim: 'hold', cb: 'AB', wash: 0.4, cw: 'BA', tube: 0.3, led: 0.4, lm: 'water', cl: 'AB', sun: 0.3, co: 'BB', haze: 0.7 },
      swim: { back: 0.55, floor: 0.35, bm: 'wave', om: 'wave', r: 8, dim: 'pulse', dp: 0.15, cb: 'AB', co: 'BA', wash: 0.6, cw: 'AB', led: 0.52, lm: 'water', cl: 'AB', sun: 0.45, haze: 0.7 },
      reef: { back: 0.8, floor: 0.65, front: 0.42, bm: 'circle', om: 'fan', r: 8, dim: 'pulse', dp: 0.2, cb: 'AC', co: 'AB', wash: 0.78, cw: 'AC', tube: 0.7, ct: 'AC', led: 0.62, lm: 'water', cl: 'CB', sun: 0.6, blind: 0.05, haze: 0.8 } },
    cues: [[0.5, 'deep', 2, 0.15], [26.3, 'swim', 1], [52, 'reef', 1.2, 0.3], [78, 'swim', 1.5], [104, 'reef', 1.2, 0.3], [125, 'deep', 1.5], [140, 'reef', 0.8, 0.4], [161, 'swim', 1.5], [171, 'reef', 1, 0.25]] },
  // one guitar: the rig is asleep; a single warm light on the guitarist, the wall barely blue
  'ww-08': { pal: { A: '#ffcf90', B: '#2c4c86', C: '#ffcf90', S: '#ffb850' }, on: 0.4, off: 79, out: 2.5, looks: {
      three: { back: 0.1, floor: 0, front: 0.42, bm: 'wide', fm: 'pin', dim: 'hold', cb: 'BB', cf: 'AA', wash: 0.2, cw: 'BB', tube: 0.1, ct: 'BB', led: 0.05, lm: 'motes', cl: 'BB', sun: 0.18 },
      one: { back: 0, floor: 0, front: 0.6, fm: 'solo', dim: 'hold', cf: 'AA', wash: 0.1, cw: 'BB', tube: 0.05, ct: 'BB', led: 0, lm: 'motes', cl: 'BB', sun: 0.12 } },
    cues: [[0.6, 'three', 1.5], [14, 'one', 9]] },
  // the last one, played to her: sunrise, building until every light in the house is on; then it goes out with hers
  'ww-09': { pal: { A: '#ffb030', B: '#ff4c62', C: '#5a62ff', S: '#ffc440' }, on: 0.3, off: 178, out: 1.6, looks: {
      first: { back: 0.3, floor: 0.1, front: 0.4, bm: 'wide', dim: 'hold', wash: 0.4, cw: 'AA', tube: 0.3, led: 0.22, lm: 'motes', sun: 0.8 },
      dawn: { back: 0.55, floor: 0.35, bm: 'fan', om: 'wave', r: 8, dim: 'pulse', dp: 0.15, cb: 'AB', co: 'BA', wash: 0.6, cw: 'AB', led: 0.45, lm: 'rings', cl: 'AB', sun: 0.95 },
      day: { back: 0.78, floor: 0.6, front: 0.45, bm: 'circle', om: 'fan', r: 8, dim: 'pulse', dp: 0.2, cb: 'AB', co: 'CA', wash: 0.75, cw: 'AC', tube: 0.75, ct: 'AB', led: 0.58, lm: 'rays', cl: 'AB', sun: 1, blind: 0.06 },
      hush: { back: 0.15, floor: 0.3, front: 0.45, bm: 'wide', om: 'up', dim: 'hold', co: 'CC', wash: 0.35, cw: 'CC', tube: 0.3, ct: 'CC', led: 0.22, lm: 'motes', cl: 'AC', sun: 0.8 },
      everyone: { back: 0.95, floor: 0.9, front: 0.5, bm: 'sweep', om: 'cross', r: 4, dim: 'chase', dp: 0.4, cb: 'AB', co: 'AC', wash: 0.9, cw: 'AB', tube: 1, ct: 'BC', led: 0.75, lm: 'rays', cl: 'AB', sun: 1.1, blind: 0.14, haze: 0.7 },
      last: { back: 0.4, floor: 0.15, front: 0.4, bm: 'wide', om: 'up', dim: 'hold', wash: 0.45, cw: 'AA', tube: 0.4, ct: 'AA', led: 0.25, lm: 'motes', sun: 1 } },
    cues: [[0.6, 'first', 1.5], [11.1, 'dawn', 0.8, 0.4], [47.9, 'day', 1.2, 0.35], [84, 'dawn', 1.2], [94.6, 'day', 1, 0.3], [110, 'hush', 0.8], [120.8, 'day', 0.6, 0.5], [131.3, 'hush', 0.4], [141.8, 'everyone', 0.3, 1, 3], [168, 'last', 3]] },
};
// between the songs: the rig asleep, a breath of blue on the wall so the band are still there; and the bows
export const REST = { pal: { A: '#2450c8', B: '#16307c', C: '#2450c8', S: '#c89038' }, look: { back: 0, front: 0, floor: 0, wash: 0.16, cw: 'AB', tube: 0.1, ct: 'AB', led: 0.05, lm: 'motes', cl: 'AB', sun: 0.13, dim: 'hold', haze: 0.25 } };
export const BOWS = { pal: { A: '#ffb84a', B: '#ff7a4a', C: '#6a78ff', S: '#ffc440' }, look: { back: 0.55, floor: 0.4, front: 0.4, bm: 'fan', om: 'fan', r: 8, dim: 'hold', cb: 'AB', co: 'BA', wash: 0.6, cw: 'AB', tube: 0.6, led: 0.45, lm: 'rays', cl: 'AB', sun: 0.95, blind: 0.1 } };
