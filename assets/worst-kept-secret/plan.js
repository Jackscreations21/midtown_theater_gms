/* THE WORST-KEPT SECRET: THE SHARED PLAN  (assets/worst-kept-secret/plan.js)
   Pure data and a little arithmetic, no three.js. Both scenery modules build to it: outdoors-*.js (the village, the green, the bus
   stop, the fete) and indoors-*.js (the tea shop, the hall, Dot's garden, the login). Whoever changes a number here tells the other.

   TWO FRAMES (Wrong Way's: assets/wrong-way/act1-plan.js).
   THE CONTRACT FRAME (all that leaves a module: group, marks, flown): origin the middle of the proscenium line on the deck,
   +x = STAGE RIGHT = the audience's LEFT, +z = UPSTAGE, +y up, metres. The group goes to world (77, 2.557, 0), no turn, no scale.
   THE DESIGN FRAME (everything in this file): the same turned half round about y, as the house sees it: X = picture right = STAGE
   LEFT +, Z = toward the house + (the whole stage is Z < 0). contract = (-X, y, -Z). A module puts its pieces in one child group with
   rotation.y = PI. Angles are degrees about y: 0 faces the house, 90 faces stage left, -90 stage right, 180 upstage. */
export const D2R = Math.PI / 180;

/* The Van Wezel's stage house (VWS, VWH in midtown.html, less 77, 2.557, 0). Contract metres. */
export const STAGE = {
  opening: { x0: -8.42, x1: 8.42, top: 7.74 }, wall: 0.52,
  legs: { x: 9.37, out: 12.4, z: [1.38, 4.14, 6.90, 9.66] }, borderY: 9.69,   // the house's masking, on lines 2, 14, 26, 38; borders on 1, 13, 25, 37
  house: { x0: -16.76, x1: 19.76, z0: 0.46, z1: 14.02, grid: 23.84 },
  holes: [[-15.50, -13.70, 2.50, 9.20], [13.70, 15.50, 2.50, 9.20]],          // the stair holes and the ways out of them: nothing stands or rolls here
  sets: { n: 54, z0: 1.15, dz: 0.23, x0: -12.4, x1: 12.4 },
  curtain: [0.66, 1.05],                                                      // the house curtain hangs here: nothing stands downstage of z 1.10 when it moves
};
export const setZ = n => STAGE.sets.z0 + STAGE.sets.dz * (n - 1);             // a line set's z (contract); n counts from 1 as the fly panel does

/* THE LINE SETS. The house's own hang keeps 1 2 3 5 9 11 13 14 16 19 25 26 28 32 37 38 40 45 49. OURS: */
export const LINES = {
  outdoors: { buntingA: 8, leavesA: 12, buntingB: 17, marqueeFront: 18, marqueeBack: 22, leavesB: 24, hills: 43, moon: 46, sky: 47 },
  indoors: { free: [4, 6, 7, 10, 15, 20, 21], hallWall: 15 },                 // z 1.84 2.30 2.53 3.22 4.37 5.52 5.75. 20 and 21 only while the marquee is out (Act One)
};
export const OUT = 10.6;                                                       // how far up a flown piece goes: over the 7.74 m opening and the borders

/* THE RUNNING ORDER. `seconds` is Jack's recording for that scene plus a guess at the talk: THE TALK IS NOT RECORDED, so every one of
   these will change; the wiring may overwrite SCENES[i].seconds and .cues before build(). `song` is where the recording starts in the
   scene (a guess too), `songSeconds` its length. `work` is how long the scenery moves after the scene, LEAD before it (actors off, crew
   on and holding) and TAIL after (crew off). t in setScene(id, t) runs over the scene and straight on into its change.
   `place` says what the audience is looking at; `sky` the time of day the shared sky and the village windows are set to. */
export const LEAD = 4, TAIL = 4;
export const SCENES = [
  { id: 'wks-prologue',     act: 1, place: 'login',    sky: 'morning', seconds: 49,  song: 0,   songSeconds: 49,  work: 0 },   // the gauze in, the house curtain in behind it; the curtain lifts on scene 1
  { id: 'wks-code',         act: 1, place: 'login',    sky: 'morning', seconds: 18.95, work: 0 },                              // MABEL in the falling code; its cloth flies out over the first 4.2 s of scene 1
  { id: 'wks-a1-s1',        act: 1, place: 'green',    sky: 'morning', seconds: 352, song: 6,   songSeconds: 302, work: 24 },
  { id: 'wks-a1-s2',        act: 1, place: 'shop',     sky: 'day',     seconds: 318, song: 95,  songSeconds: 163, work: 24 },
  { id: 'wks-a1-s3',        act: 1, place: 'split',    sky: 'evening', seconds: 392, song: 90,  songSeconds: 282, work: 30 },  // hall right, shop left; night and the church roof at its end (cue roof)
  { id: 'wks-a1-s4',        act: 1, place: 'busstop',  sky: 'day',     seconds: 312, song: 40,  songSeconds: 193, work: 24, cues: { bus: 16, busGone: 48 } },
  { id: 'wks-a1-s5',        act: 1, place: 'shop',     sky: 'day',     seconds: 372, song: 110, songSeconds: 240, work: 24 },
  { id: 'wks-a1-s6',        act: 1, place: 'hall',     sky: 'evening', seconds: 268, song: 48,  songSeconds: 216, work: 0 },
  { id: 'wks-a1-s7',        act: 1, place: 'hall',     sky: 'night',   seconds: 398, song: 45,  songSeconds: 353, work: 0 },   // the curtain in
  { id: 'wks-intermission', act: 0, place: 'interval', sky: 'day',     seconds: 900, work: 0 },                                // the hall out, the shop off, the fete built, behind the curtain
  { id: 'wks-a2-entracte',  act: 2, place: 'fete',     sky: 'day',     seconds: 45,  song: 0,   songSeconds: 45,  work: 0 },   // the curtain rises on its last beat
  { id: 'wks-a2-s1',        act: 2, place: 'fete',     sky: 'day',     seconds: 356, song: 22,  songSeconds: 278, work: 28 },
  { id: 'wks-a2-s2',        act: 2, place: 'shop',     sky: 'day',     seconds: 388, song: 80,  songSeconds: 290, work: 28 },
  { id: 'wks-a2-s3',        act: 2, place: 'garden',   sky: 'golden',  seconds: 362, song: 60,  songSeconds: 232, work: 28 },
  { id: 'wks-a2-s4',        act: 2, place: 'fetenight', sky: 'dusk',   seconds: 402, song: 92,  songSeconds: 229, work: 54 },
  { id: 'wks-a2-s5',        act: 2, place: 'busstop',  sky: 'early',   seconds: 222, song: 48,  songSeconds: 121, work: 0, cues: { bus: 30 } },
  { id: 'wks-a2-s6',        act: 2, place: 'busstop',  sky: 'morning', seconds: 290, song: 32,  songSeconds: 253, work: 8 },   // blackout; the gauze in
  { id: 'wks-epilogue',     act: 2, place: 'login',    sky: 'night',   seconds: 95,  work: 0 },
  { id: 'wks-bows',         act: 2, place: 'green',    sky: 'morning', seconds: 75,  work: 0 },
];
SCENES.forEach((s, i) => { s.n = i; s.cues = s.cues || {}; });
export const changeOf = s => (s.work ? s.work + LEAD + TAIL : 0);
/* The moves' own clock: x < 0 inside the scene, 0..work in the change after it. Both modules use this, so they agree. */
export const workOf = (s, t) => (t <= s.seconds ? t - s.seconds : Math.min(s.work, Math.max(0, t - s.seconds - LEAD)));
export const sceneOf = id => SCENES.find(s => s.id === id) || null;

/* WHERE THE WAGONS PLAY. [X, Z, angle]. The outdoors' own places are in outdoors-plan.js; these are the ones both of us steer by.
   shop.*  the tea shop wagon: at most 4.00 wide x 2.40 deep x 5.2 high shut (it may unfold wings and carry-on tables once it stands).
           Angle 0 = the INSIDE faces the house; 180 = the OUTSIDE does. It turns ONLY on `shopTurn`, where a 2.35 m circle is kept clear.
   garden  Dot's garden wagon: at most 3.80 wide x 2.00 deep x 4.0 high, travelling at angle 0 along Z -3.08.
   hall    a flown back wall on line 15, X -6.3 to 3.3 (9.6 wide): in scene 3 the shop stands to its left; in scenes 6 and 7 the shop is in
           its store and the hall may add a carried or rolled piece on the stage-left side, up to X 7.8. All of it downstage of z 4.55. */
export const POSE = {
  shopOut: [5.90, -3.15, 165], shopTurn: [4.90, -3.35], shopIn: [0.50, -3.00, 0], shopSplit: [6.00, -3.05, -14],
  garden: [-2.30, -3.08, 0], hall: [-1.50, -4.37, 0],
};
/* WHERE THINGS LIVE WHEN THEY ARE OFF. The bays are between the legs, |X| 9.45 to 13.65: 1 = z 1.42..4.10, 2 = z 4.18..6.86, 3 = z 6.94..9.62. */
export const STORE = {
  shop: [11.55, -2.76, 0],                    // SL bay 1, inside to the house: it rolls straight on for Act Two scene 2, and turns on shopTurn for the outside
  garden: [-11.55, -3.08, 0],                 // SR bay 1, its upstage 2.03 m (the bus shelter's end of that bay stays free)
  bus: [-11.55, -5.15, 90],                   // SR bay 2: OUTDOORS
};
export const FLOORSPACE = {                   // [X0, X1, Z0, Z1]: loose furniture and carts
  indoors: [[-19.6, -15.7, -5.0, -0.7], [15.7, 16.6, -9.0, -0.7], [9.5, 16.5, -13.8, -9.8]],
  outdoors: [[-19.6, -15.7, -13.8, -5.1], [-15.6, -9.5, -13.8, -9.8], [-13.65, -9.45, -9.62, -4.18], [9.45, 13.65, -9.62, -4.18]],
};
/* WHAT NEVER MOVES (all of it OUTDOORS). Nothing of the indoors' stands or passes upstage of z 4.60 while |X| < 9.4, or in the shelter's corner. */
export const KEEP = { village: [-9.3, 9.3, -11.9, -4.62], shelter: [-8.40, -6.30, -2.02, -1.10] };
/* Low things that stay on the green and show behind the indoor scenes: the pond X -2.9..-0.3, z 4.7..6.3; the postbox (0.60, z 4.95);
   the phone box (1.70, z 5.30). Upstage of them the cottages, the church tower with its clock (X 1.3, z 9.2) and the sky. */

/* WHO HAS THE FLOOR IN A CHANGE: seconds of the change's own clock (workOf). Outdoors clears before indoors enters, and the other way
   round; the shop's lane is z 1.4..4.6 from X -2 to the stage-left wing, the garden's z 2.0..4.1 from the stage-right wing to X -0.4. */
export const WINDOWS = {
  'wks-a1-s1': { outdoors: [0, 21, 'the hedges off right, upstage of z 3.4; clear of the shop by 7'], indoors: [7, 24, 'the shop: 7-15 to shopTurn and round, 15-24 to shopIn'] },
  'wks-a1-s2': { outdoors: null, indoors: [0, 24, 'the shop 0-10 to shopSplit; the hall in 9-20, its chairs on'] },
  'wks-a1-s3': { outdoors: [11, 30, 'one hedge on from the right, along z 4.0'], indoors: [0, 24, 'the hall out 0-10 (its chairs first), the shop 10-24 round to shopOut'] },
  'wks-a1-s4': { outdoors: [0, 19, 'the hedge off right'], indoors: [7, 24, 'as after scene 1'] },
  'wks-a1-s5': { outdoors: null, indoors: [0, 24, 'the shop 0-12 to its store; the hall in 10-20, its chairs on'] },
  'wks-intermission': { outdoors: [100, 700, 'the fete built'], indoors: [10, 95, 'the hall out, its chairs off; the shop is in its store already'] },
  'wks-a2-s1': { outdoors: [0, 24, 'the stalls to the wings, clear of the shop by 14; the tea tent to the right'], indoors: [13, 28, 'the shop from its store to shopIn'] },
  'wks-a2-s2': { outdoors: [10, 18, 'the tea tent across to the left, upstage of z 2.2'], indoors: [0, 28, 'the shop off 0-10; the garden on 18-28'] },
  'wks-a2-s3': { outdoors: [3, 28, 'the tent back to the middle, the half-packed stalls on'], indoors: [0, 11, 'the garden off'] },
  'wks-a2-s4': { outdoors: [0, 54, 'the fete struck, the stage-left side clear by 27.5; a hedge on from the right 31-54'], indoors: [26, 46, 'the shop from its store to shopTurn, round, to shopOut'] },
  'wks-a2-s6': { outdoors: null, indoors: [0, 8, 'the gauze in, the desk on, in the blackout'] },
};
/* THE FRONT OF THE STAGE. The storybook portal (OUTDOORS: two oaks and a canopy, always in view, in front of the house curtain): z 0.47..0.55.
   The login gauze (INDOORS): a roll drop at z 0.60, between the portal and the house curtain. The desk: downstage of it. */
export const FRONT = { portal: [0.47, 0.55], gauze: 0.60, picture: { x: [-7.6, 7.6], top: 6.9 } };   // `picture`: what the portal leaves open

/* THE LOOK. Storybook England, built by a scene shop: honey limestone, stone-slate and thatch, sage and duck-egg paint, roses. sRGB hex. */
export const LOOK = {
  stone: 0xd9b777, stoneDark: 0xb08d55, stoneGrey: 0xb9ad94, slate: 0x8d8066, thatch: 0xa88a55, plaster: 0xeee2c8, timber: 0x4b382a, oak: 0x9a7448,
  sage: 0x8fa58a, duckEgg: 0x9fc4c0, cream: 0xf3ead2, rose: 0xd9647e, brick: 0xa4573d, postRed: 0xb5191f, grass: 0x6f9a3e, hedge: 0x3f6b2c, gold: 0xc9a045,
  shopPaint: 0x2f6f73, shopStripe: [0xf3ead2, 0x2f6f73], fete: [0xd8413f, 0xf2c14b, 0x3f86b8, 0x5da05a, 0xf3ead2, 0xe58fa8],
};
/* THE SKIES both modules light their windows by: [top, horizon, brightness 0..1, village windows lit 0..1, moon 0..1]. */
export const SKIES = {
  early:   { top: 0x86b4d8, low: 0xffe0b8, k: 0.86, windows: 0.15, moon: 0 }, morning: { top: 0x5aa2dc, low: 0xe9f3f2, k: 1.0, windows: 0, moon: 0 },
  day:     { top: 0x4d98da, low: 0xdcedf4, k: 1.0,  windows: 0, moon: 0 },    golden:  { top: 0x6f9cc4, low: 0xffc877, k: 0.88, windows: 0.2, moon: 0 },
  evening: { top: 0x55709f, low: 0xf3a56e, k: 0.62, windows: 0.7, moon: 0 },  dusk:    { top: 0x1b2a55, low: 0x6a5a86, k: 0.34, windows: 1, moon: 0.7 },
  night:   { top: 0x0c1433, low: 0x25335e, k: 0.22, windows: 0.8, moon: 1 },
};
/* THE INTERFACE both modules give (one engine drives them): build(ctx) -> { group, scenes, setScene(id, t), update(dt), pieces, practicals
   { name: { level, setLevel(v) } }, flown [{ id, line, z, read(), in, out, moves }], marks { sceneId: { name: { x, y, z, ry, kind, floor, on } } }
   (contract frame), props, events, warm(renderer, camera), stats(), check() -> { pass, rows }, dispose(), warnings }.
   setScene is a pure function of (id, t): BOTH are given every id, and each hides or stores its own pieces in the other's scenes.
   ctx: { THREE, renderer, textureLoader, assetBase, envMap }. No timers, no real lights, nothing fetched before build(). */
