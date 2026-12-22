// THE MIDTOWN LOBBY, DRESSED (2026-12-22; the owner: "make the theaters more detailed", the lobbies and front of house).
// The lobby (midtown.html, HOUSE WORKS: THE LOBBY) runs behind both houses, x −9.80…30.00, its house-side wall's face at
// z −15.12, the entrance wall's at −22.12, floor 0.875, ceiling 4.90; house 1's half to the west of x 10.1, Theatre 2's east.
// This adds what a working Broadway lobby has, on its walls, its ceiling and its fixed counters — never on the audience's
// ways (THE MIDTOWN AUDIENCES: from the street doors at x 0 and 20 to the four house doors, and their waiting spots): the
// pieces that stand on the floor are listed in `footprints`, and THE FRONT OF HOUSE's check (midtown.html) samples every
// planned body of a performance coming in, at the interval and going home against them.
// Nothing here is in the walk's grid: the doors, the ways, the queue and the walls are as they were.
import { chandelier, stanchion, floorPool, wallPool, drawPoster, drawBoard, drawSign, drawList, drawPlan, drawMerch, showInfo } from './kit.js';

export const SPEC = { F: 0.875, C: 4.90, zH: -15.12, zF: -22.12, x0: -9.80, x1: 30.00, xm: 10.10, DX: 20, zE: -17.97 };

export function build(kit, ctx = {}) {
  const { THREE } = kit, S = SPEC, F = S.F, C = S.C, zH = S.zH, zF = S.zF, xm = S.xm, DX = S.DX, PI = Math.PI;
  const B = kit.builder(), A = kit.atlas(2048, 2048, true), foot = [];
  const stand = (name, x0, x1, z0, z1) => foot.push({ name, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
  const atl = [];                                          // atlas planes: [w, h, x, y, z, ry, rect]
  const aplane = (rect, w, h, x, y, z, ry) => atl.push([w, h, x, y, z, ry, rect]);

  // ---- 1. POSTER CASES over the plain coloured panels (house-side wall facing −z, entrance wall facing +z): a bronze case with
  // a brass bead, a lit print of the show, glass over it. House 1's half shows Hamilton, Theatre 2's The Heist; each half also
  // what plays across the street (The Understudy) and Carol Morsani's Beetlejuice.
  const PW = 300, PH = 440;
  const poster = (key, venue) => A.alloc(PW, PH, (g, x, y, w, h) => drawPoster(g, x, y, w, h, key, venue));
  const P = { h1: poster('h1', 'The Midtown · House 1'), t2: poster('t2', 'The Midtown · Theatre 2'), vw: poster('vw', 'Van Wezel Hall · across the street'), cm: poster('cm', 'Carol Morsani Hall') };
  const caseAt = (x, wall, key) => {
    const s = wall === 'H' ? -1 : 1, z = wall === 'H' ? zH : zF, ry = wall === 'H' ? PI : 0, y = F + 1.75, w = 0.98, h = 1.40;
    B.box('bronze', x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + s * 0.075, 0.012);               // the case (covers the old panel)
    B.box('brass', x - w / 2 - 0.012, x + w / 2 + 0.012, y + h / 2 - 0.02, y + h / 2 + 0.012, z, z + s * 0.085, 0.006);   // a bead along its head
    B.box('brass', x - 0.12, x + 0.12, y - h / 2 - 0.05, y - h / 2 - 0.005, z, z + s * 0.03, 0.004);    // the case's plate
    aplane(P[key], 0.86, 1.26, x, y, z + s * 0.077, ry);
    B.plane('glass', 0.88, 1.28, x, y, z + s * 0.082, ry);
    B.plane('poolWall', 1.5, 2.3, x, y + 0.25, z + s * 0.004, ry);                                        // its picture light's wash
    B.box('brass', x - 0.22, x + 0.22, y + h / 2 + 0.06, y + h / 2 + 0.1, z + s * 0.12, z + s * 0.2, 0.01);   // the picture light
    B.rod('brass', [x - 0.15, y + h / 2 + 0.06, z], [x - 0.15, y + h / 2 + 0.08, z + s * 0.16], 0.008);
    B.rod('brass', [x + 0.15, y + h / 2 + 0.06, z], [x + 0.15, y + h / 2 + 0.08, z + s * 0.16], 0.008);
    B.box('bulb', x - 0.2, x + 0.2, y + h / 2 + 0.055, y + h / 2 + 0.062, z + s * 0.13, z + s * 0.19, 0);
  };
  [[-8.3, 'h1'], [-6.4, 'vw'], [6.6, 'h1'], [8.5, 'cm'], [DX - 8.3, 't2'], [DX - 6.4, 'vw'], [DX + 6.6, 't2'], [DX + 8.5, 'cm']].forEach(([x, k]) => caseAt(x, 'H', k));
  [[-5.2, 'h1'], [5.2, 'vw'], [2 * xm - 5.2, 'cm'], [2 * xm + 5.2, 't2']].forEach(([x, k]) => caseAt(x, 'F', k));

  // ---- 2. TODAY'S BOARDS: on each projection room's front, over its bench (the room's front face z −17.97, facing −z)
  const BW = 640, BH = 420;
  const board = A.alloc(BW, BH, (g, x, y, w, h) => drawBoard(g, x, y, w, h, 'TODAY AT THE MIDTOWN', ['h1', 't2']));
  for (const o of [0, DX]) {
    const x = o + 2.0, y = F + 1.75, z = S.zE;
    B.box('walnut', x - 0.78, x + 0.78, y - 0.55, y + 0.55, z, z - 0.06, 0.015);
    B.box('brass', x - 0.8, x + 0.8, y + 0.55, y + 0.58, z, z - 0.075, 0.008);
    aplane(board, 1.44, 0.95, x, y, z - 0.062, PI);
    B.plane('poolWall', 2.0, 2.6, x, y + 0.2, z - 0.004, PI);
  }

  // ---- 3. THE BOX OFFICE (house right: a room x −9.80…−8.10, z −16.90…−20.70, its counter facing +x): two numbered windows
  // with brass speaking grilles and deal trays, WILL CALL over the south one, a seating plan on its north wall
  { const bx = -8.1;
    const sign = (t, kind, sub) => A.alloc(512, 128, (g, x, y, w, h) => drawSign(g, x, y, w, h, t, kind, sub));
    const w1 = sign('WINDOW 1', 'gold', 'Tickets for today'), w2 = sign('WILL CALL', 'red', 'Collect pre-paid tickets here');
    for (const [zc, r] of [[-17.8, w1], [-19.8, w2]]) {
      aplane(r, 0.9, 0.225, bx + 0.115, F + 2.25, zc, PI / 2);
      B.lathe('brass', [[0.001, 0], [0.07, 0.002], [0.075, 0.008], [0.001, 0.01]], 0, 0, 0, 20, new THREE.Matrix4().makeRotationZ(-PI / 2).setPosition(bx - 0.115, F + 1.48, zc));   // the speaking grille
      B.box('brass', bx - 0.2, bx + 0.22, F + 1.05, F + 1.07, zc - 0.22, zc + 0.22, 0.008);      // the deal tray
      B.box('black', bx + 0.08, bx + 0.12, F + 1.07, F + 1.09, zc - 0.17, zc + 0.17, 0.004);
    }
    B.box('brass', bx + 0.24, bx + 0.27, F + 1.0, F + 1.055, -16.9, -20.7, 0.006);                   // a brass nosing on the counter
    const plan = A.alloc(400, 400, (g, x, y, w, h) => drawPlan(g, x, y, w, h, 'HOUSE 1 · SEATING', 16));
    B.box('walnut', -9.45, -8.35, F + 1.2, F + 2.3, -16.9 + 0.12, -16.9 + 0.16, 0.01);
    aplane(plan, 1.0, 1.0, -8.9, F + 1.75, -16.9 + 0.165, 0);
    B.plane('poolWall', 1.6, 2.4, -8.9, F + 1.9, -16.9 + 0.124, 0);
    // a stand-up queue sign at the window's end, against the room's north wall
    const q = sign('QUEUE HERE', 'cream'); aplane(q, 0.5, 0.125, bx + 0.6, F + 2.75, -16.9 + 0.125, 0);
  }

  // ---- 4. THE BAR (x 27.40…27.95 front counter, the back bar on the end wall x 30.00): beer taps, glasses, a till, a back-bar
  // mirror lit from under the shelves, price boards either side of the BAR sign (invented names only)
  { const fx = 27.4, top = F + 1.08, ex = S.x1;
    for (const zc of [-18.0, -19.6]) {                                    // two tap towers on the front counter
      B.lathe('chrome', [[0.001, 0], [0.06, 0], [0.06, 0.02], [0.035, 0.04], [0.035, 0.34], [0.05, 0.36], [0.001, 0.38]], fx + 0.28, top, zc, 16);
      B.box('chrome', fx + 0.27, fx + 0.29, top + 0.28, top + 0.32, zc - 0.22, zc + 0.22, 0.008);
      for (const dz of [-0.16, 0, 0.16]) {
        B.rod('chrome', [fx + 0.28, top + 0.3, zc + dz], [fx + 0.2, top + 0.3, zc + dz], 0.008);
        B.rod('chrome', [fx + 0.2, top + 0.3, zc + dz], [fx + 0.2, top + 0.24, zc + dz], 0.006);
        B.lathe('walnut', [[0.001, 0], [0.012, 0.01], [0.016, 0.1], [0.012, 0.13], [0.001, 0.135]], fx + 0.28, top + 0.32, zc + dz, 8);   // the handles
      }
      B.box('black', fx + 0.12, fx + 0.42, top, top + 0.012, zc - 0.25, zc + 0.25, 0.004);   // the drip tray
    }
    for (let z = -17.0; z > -20.6; z -= 0.22) {                            // glasses upside down on the back counter
      if (z < -19.9) break;
      B.lathe('glass', [[0.032, 0], [0.034, 0.09], [0.026, 0.1], [0.026, 0.13], [0.001, 0.135]], ex - 0.42, F + 0.96, z, 10);
      B.lathe('glass', [[0.03, 0], [0.036, 0.12], [0.001, 0.125]], ex - 0.25, F + 0.96, z - 0.1, 10);
    }
    B.box('black', ex - 0.5, ex - 0.2, F + 0.96, F + 1.18, -20.0 + 0.05, -19.62, 0.02);   // the till
    B.box('bronze', ex - 0.45, ex - 0.25, F + 1.18, F + 1.3, -19.95, -19.7, 0.01);
    B.plane('glass', 3.9, 0.48, ex - 0.065, F + 1.32, -18.8, -PI / 2);                // the mirror strip between back counter and shelf
    B.box('bulb', ex - 0.29, ex - 0.27, F + 1.505, F + 1.515, -16.8, -20.8, 0);        // light strips under the shelves
    B.box('bulb', ex - 0.29, ex - 0.27, F + 2.035, F + 2.045, -16.8, -20.8, 0);
    B.plane('poolWall', 4.4, 2.2, ex - 0.06, F + 1.75, -18.8, -PI / 2);
    const prices = A.alloc(360, 520, (g, x, y, w, h) => drawList(g, x, y, w, h, 'DRINKS', [['Stage Door Spritz', '$14'], ['Opening Night Fizz', '$16'], ['Curtain Call Old Fashioned', '$17'], ['House red or white', '$12'], ['Midtown Lager, draught', '$9'], ['Fly Floor Pale Ale', '$10'], ['Interval iced tea', '$5'], ['Sparkling water', '$4']]));
    const snacks = A.alloc(360, 520, (g, x, y, w, h) => drawList(g, x, y, w, h, 'SNACKS', [['Popcorn, salted or sweet', '$6'], ['House-made pretzel', '$7'], ['Chocolate truffles (3)', '$8'], ['Licorice twists', '$5'], ['Bottled soda', '$5'], [''], ['Order for the interval'], ['before the show begins']]));
    for (const [zc, r] of [[-16.95, prices], [-20.65, snacks]]) {
      B.box('walnut', ex - 0.05, ex, F + 2.75, F + 3.95, zc - 0.42, zc + 0.42, 0.01);
      aplane(r, 0.72, 1.04, ex - 0.052, F + 3.35, zc, -PI / 2);
    }
  }

  // ---- 5. THE MERCHANDISE STANDS (the entrance wall, beside each street door: house 1's x −4.00…−1.45, Theatre 2's mirrored):
  // a shallow walnut cabinet, three shirts framed, programmes on a ledge, mugs, a lit header with the show's title
  const merch = k => A.alloc(256, 320, (g, x, y, w, h) => drawMerch(g, x, y, w, h, k));
  for (const [k, xa, xb] of [['h1', -4.45, -2.3], ['t2', 2 * xm + 2.3, 2 * xm + 4.45]]) {
    const z = zF, d = 0.27, m = merch(k), hd = A.alloc(760, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, (showInfo(k) || { title: '' }).title.toUpperCase(), 'gold', 'souvenir merchandise · programmes'));
    B.box('walnut', xa, xb, F, F + 0.95, z, z + d, 0.015);                             // the counter
    B.box('marble', xa - 0.02, xb + 0.02, F + 0.95, F + 0.99, z, z + d + 0.03, 0.008);
    B.box('walnut', xa, xb, F + 0.99, F + 2.55, z, z + 0.08, 0.01);                    // the back panel
    B.box('walnut', xa - 0.03, xb + 0.03, F + 2.55, F + 2.85, z, z + 0.14, 0.015);     // the header
    aplane(hd, xb - xa - 0.1, 0.26, (xa + xb) / 2, F + 2.7, z + 0.142, 0);
    for (let i = 0; i < 3; i++) {                                                     // three shirts in frames
      const cx = xa + (xb - xa) * (i + 0.5) / 3;
      B.box('bronze', cx - 0.33, cx + 0.33, F + 1.6, F + 2.4, z + 0.08, z + 0.11, 0.006);
      aplane(m, 0.5, 0.62, cx, F + 2.0, z + 0.112, 0);
    }
    for (const y of [F + 1.25]) B.box('walnut', xa + 0.05, xb - 0.05, y, y + 0.025, z + 0.08, z + 0.24, 0.006);   // a shelf
    for (let x = xa + 0.25; x < xb - 0.15; x += 0.3) {                                  // mugs on the shelf
      B.lathe('paintC', [[0.001, 0], [0.04, 0], [0.042, 0.1], [0.038, 0.1], [0.036, 0.01], [0.001, 0.01]], x, F + 1.275, z + 0.16, 14);
    }
    for (let x = xa + 0.2; x < xb - 0.2; x += 0.36) {                                   // programmes on the counter
      B.box(k === 'h1' ? 'paintR' : 'paintG', x - 0.1, x + 0.1, F + 0.99, F + 1.005, z + 0.06, z + 0.32, 0.002);
    }
    B.plane('poolWall', xb - xa + 0.6, 2.6, (xa + xb) / 2, F + 1.9, z + 0.004, 0);
    stand(`merchandise stand (${k})`, xa - 0.02, xb + 0.02, z, z + d + 0.03);
  }

  // ---- 6. THE COAT CHECK (Theatre 2's half, the house-side wall x 25.35…27.30): a shadow box 0.28 deep — a half door with a
  // walnut shelf, the rail of coats behind it, a numbered-tag board, CLOAKROOM over it
  { const xa = 25.4, xb = 27.3, z = zH, d = -0.28;
    B.box('walnut', xa, xa + 0.08, F, F + 2.45, z, z + d, 0.01); B.box('walnut', xb - 0.08, xb, F, F + 2.45, z, z + d, 0.01);
    B.box('walnut', xa, xb, F + 2.35, F + 2.6, z, z + d, 0.012);
    B.box('walnut', xa + 0.08, xb - 0.08, F, F + 1.0, z + d + 0.04, z + d, 0.008);      // the half door
    B.box('marble', xa + 0.02, xb - 0.02, F + 1.0, F + 1.04, z - 0.02, z + d - 0.02, 0.006);   // its shelf
    B.box('paintD', xa + 0.08, xb - 0.08, F + 1.04, F + 2.35, z, z - 0.01, 0);           // the dark room behind
    B.rod('chrome', [xa + 0.1, F + 2.05, z - 0.12], [xb - 0.1, F + 2.05, z - 0.12], 0.012);
    const coats = ['velvetB', 'paintD', 'velvet', 'paintG', 'mat', 'velvetB', 'paintR', 'mat'];
    for (let i = 0; i < 8; i++) {                                                     // the coats: a hanger, a hanging shape
      const x = xa + 0.25 + i * 0.2;
      B.rod('chrome', [x - 0.08, F + 1.98, z - 0.12], [x + 0.08, F + 1.98, z - 0.12], 0.004);
      B.lathe(coats[i], [[0.06, 0], [0.09, 0.15], [0.1, 0.55], [0.07, 0.86], [0.02, 0.9]], 0, 0, 0, 8, new THREE.Matrix4().makeScale(1, 1, 0.35).setPosition(x, F + 1.06, z - 0.12));
    }
    const cl = A.alloc(512, 112, (g, x, y, w, h) => drawSign(g, x, y, w, h, 'CLOAKROOM', 'gold', 'coats · bags · umbrellas'));
    aplane(cl, 1.6, 0.35, (xa + xb) / 2, F + 2.82, z + d - 0.005, PI);
    B.box('walnut', xa + 0.1, xb - 0.1, F + 2.63, F + 3.0, z, z + d + 0.01, 0.01);
    stand('cloakroom', xa, xb, z + d - 0.02, z);
  }

  // ---- 7. TOILETS (doors only: no room behind) on the entrance wall past the bar, x 27.30…29.80, and EXIT signs over every
  // street door; signs to the cloakroom, toilets and the box office hung from the ceiling, over heads
  { const z = zF, sign = (t, kind, sub) => A.alloc(384, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, t, kind, sub));
    const doorAt = (xc, label) => {
      const w = 0.9, hd = F + 2.15;
      B.box('walnut', xc - w / 2 - 0.1, xc + w / 2 + 0.1, F, hd + 0.1, z, z + 0.05, 0.01);      // the architrave
      B.box('paintR', xc - w / 2, xc + w / 2, F + 0.005, hd, z + 0.05, z + 0.07, 0.006);         // the leaf
      B.box('paintR', xc - w / 2 + 0.08, xc + w / 2 - 0.08, F + 1.15, hd - 0.12, z + 0.07, z + 0.08, 0.004);   // its panels
      B.box('paintR', xc - w / 2 + 0.08, xc + w / 2 - 0.08, F + 0.15, F + 1.0, z + 0.07, z + 0.08, 0.004);
      B.box('brass', xc + w / 2 - 0.2, xc + w / 2 - 0.1, F + 0.95, F + 1.35, z + 0.08, z + 0.085, 0.003);   // the push plate
      B.box('brass', xc - w / 2 + 0.05, xc + w / 2 - 0.05, F + 0.02, F + 0.22, z + 0.07, z + 0.077, 0.002);   // the kick plate
      B.box('bronze', xc - 0.25, xc + 0.15, hd - 0.1, hd - 0.04, z + 0.07, z + 0.12, 0.01);     // the closer
      B.rod('bronze', [xc + 0.12, hd - 0.07, z + 0.12], [xc + 0.3, hd + 0.02, z + 0.06], 0.008);
      aplane(sign(label, 'cream'), 0.6, 0.15, xc, hd + 0.32, z + 0.006, 0);
    };
    doorAt(27.85, 'WOMEN'); doorAt(29.0, 'MEN');
    const exit = A.alloc(288, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, 'EXIT', 'exit'));
    for (const [xc, hy] of [[0, F + 3.05], [20, F + 3.05], [xm, F + 3.35]]) {
      B.box('black', xc - 0.24, xc + 0.24, hy - 0.08, hy + 0.08, z, z + 0.05, 0.01); aplane(exit, 0.42, 0.14, xc, hy, z + 0.052, 0);
    }
    const hang = (xc, zc, ry, text) => {
      const r = sign(text, 'gold'); B.rod('brass', [xc - 0.5, C, zc], [xc - 0.5, F + 2.95, zc], 0.006); B.rod('brass', [xc + 0.5, C, zc], [xc + 0.5, F + 2.95, zc], 0.006);
      B.box('bronze', xc - 0.62, xc + 0.62, F + 2.62, F + 2.95, zc - 0.025, zc + 0.025, 0.008);
      aplane(r, 1.16, 0.29, xc, F + 2.785, zc + 0.027, ry); aplane(r, 1.16, 0.29, xc, F + 2.785, zc - 0.027, ry + PI);
    };
    hang(22.4, -19.4, 0, 'CLOAKROOM · TOILETS'); hang(-2.0, -20.3, 0, 'BOX OFFICE');
  }

  // ---- 8. THE DONOR WALL (house-side wall x 9.00…11.20, between the posters) and the HISTORY PANEL (entrance wall x 1.9…3.4)
  { const dw = A.alloc(560, 400, (g, x, y, w, h) => drawList(g, x, y, w, h, "THE FOUNDERS' CIRCLE", [['Eleanor & Ambrose Whitcombe'], ['The Harlan Pike Foundation'], ['Marguerite Osei-Lindqvist'], ['Theodore & June Calloway'], ['The Brightwater Arts Trust'], ['Rosalind Achterberg'], ['Friends of the Midtown']], 'stone'));
    B.box('stone', 9.05, 11.15, F + 1.05, F + 2.65, zH, zH - 0.06, 0.02);
    aplane(dw, 1.96, 1.4, 10.1, F + 1.85, zH - 0.062, PI);
    B.box('brass', 9.0, 11.2, F + 2.65, F + 2.7, zH, zH - 0.08, 0.01);
    B.plane('poolWall', 2.6, 2.8, 10.1, F + 2.0, zH - 0.004, PI);
    const hp = A.alloc(380, 520, (g, x, y, w, h) => drawList(g, x, y, w, h, 'THE MIDTOWN', [['Built 1926 as a vaudeville house'], ['dark 1971 – 1988'], ['restored and reopened 1989'], ['Theatre 2 opened in the old'], ['scene dock, 2004'], ['two houses, one lobby,'], ['one stage door'], ['"The house is the audience."']], 'cream'));
    for (const xc of [2.6, 2 * xm - 2.6]) {
      B.box('walnut', xc - 0.62, xc + 0.62, F + 1.0, F + 2.7, zF, zF + 0.05, 0.015);
      aplane(hp, 1.1, 1.5, xc, F + 1.85, zF + 0.052, 0);
    }
  }

  // ---- 9. TICKET PODIUMS at the four house doors (on the far side of each door's belt lane from the street doors)
  { const doors = [[-4.769, -3.567, -1], [3.778, 5.079, 1], [-4.769 + DX, -3.567 + DX, -1], [3.778 + DX, 5.079 + DX, 1]];
    for (const [a, b, s] of doors) {          // a ticket scanner on a brass wall bracket just past each casing, at hand height
      const xi = (s < 0 ? a : b) + s * 0.2, xo = xi + s * 0.2, x = (xi + xo) / 2, z = zH;
      B.box('brass', x - 0.06, x + 0.06, F + 0.95, F + 1.25, z, z - 0.015, 0.005);
      B.lbox('black', new THREE.Matrix4().makeRotationX(0.3).setPosition(x, F + 1.12, z - 0.06), -0.08, 0.08, -0.06, 0.06, -0.045, 0.045, 0.012);
      B.lbox('exit', new THREE.Matrix4().makeRotationX(0.3).setPosition(x, F + 1.12, z - 0.06), -0.055, 0.055, -0.035, 0.035, -0.047, -0.046, 0);
      stand('wall scanner', xi, xo, z, z - 0.11);
    }
    // the belt lanes' posts given proper stanchion heads (over the plain posts at x ±0.15 from the doorway, z −16.22 / −17.42)
    for (const [a, b, s] of doors) { const x = (s < 0 ? a : b) + s * 0.15; for (const z of [zH - 1.1, zH - 2.3]) stanchion(B, x, F, z, 1.0, 'brass'); }
  }

  // ---- 10. SEATING: the four backless benches given velvet pads and buttoned backs against their walls
  for (const [x0, x1, zw, zb, s] of [[0.3, 2.7, S.zE, S.zE - 0.33, -1], [-6.6, -4.6, zF, zF + 0.28, 1], [DX + 0.3, DX + 2.7, S.zE, S.zE - 0.33, -1], [2 * xm + 4.6, 2 * xm + 6.6, zF, zF + 0.28, 1]]) {
    B.box('velvet', x0 + 0.02, x1 - 0.02, F + 0.46, F + 0.53, zb, zb + s * 0.42, 0.03);
    B.box('velvet', x0, x1, F + 0.46, F + 1.02, zw, zb, 0.04);
    for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.3) B.sphere('brass', 0.012, x, F + 0.8, zb + s * 0.002, 6, 4);
    B.box('walnut', x0 - 0.03, x1 + 0.03, F + 1.02, F + 1.06, zw, zb + s * 0.02, 0.01);
  }

  // ---- 11. PLANTS: tall planters either side of the glazed centre doors, inside
  for (const x of [6.55, 2 * xm - 6.55]) {
    B.lathe('bronze', [[0.001, 0], [0.2, 0], [0.24, 0.05], [0.26, 0.6], [0.28, 0.62], [0.27, 0.65], [0.001, 0.65]], x, F, zF + 0.4, 20);
    B.cyl('soil', 0.25, 0.25, F + 0.6, F + 0.63, x, zF + 0.4, 16);
    B.cyl('walnut', 0.03, 0.04, F + 0.63, F + 1.35, x, zF + 0.4, 6);
    for (let i = 0; i < 26; i++) {                         // a fiddle-leaf fig: leaves round the stem, rising
      const t = i * 2.4, y = F + 1.0 + i * 0.045, r = 0.12 + 0.18 * Math.sin(Math.min(1, i / 20) * PI);
      const g = leafGeo(THREE, 0.13 + 0.05 * ((i * 7) % 3) / 2, 0.24).rotateX(-0.75 - 0.25 * ((i * 5) % 3) / 2).rotateY(-t + PI / 2);
      B.file(i % 3 ? 'leaf' : 'leafD', g.translate(x + r * Math.cos(t) * 0.5, y, zF + 0.4 + r * Math.sin(t) * 0.5));
    }
    stand('planter', x - 0.29, x + 0.29, zF + 0.11, zF + 0.69);
  }

  // ---- 12. LIGHT: brass trims on the downlights and warm pools under them; three chandeliers (the centre doors, each street
  // door's bay) and their pools; sconces on the walls with their scallops
  const dlx = [-8.4, -6.2, -4.1, 4.3, 6.4, 8.6, -8.4 + DX, -6.2 + DX, -4.1 + DX, 4.3 + DX, S.x1 - 3.6, S.x1 - 1.4];
  for (const x of dlx) for (const z of [-16.2, -18.6, -21.0]) {
    B.file('brass', new THREE.TorusGeometry(0.125, 0.014, 6, 24).rotateX(PI / 2).translate(x, C - 0.01, z));
    floorPool(B, x, F, z, 0.95);
  }
  for (const o of [0, DX]) for (const x of [-1.8, 0, 1.8]) for (const z of [S.zE - 1.4, zF + 0.9]) { B.file('brass', new THREE.TorusGeometry(0.125, 0.014, 6, 24).rotateX(PI / 2).translate(o + x, C - 0.01, z)); floorPool(B, o + x, F, z, 0.85); }
  for (const [x, z, r] of [[xm, -18.9, 0.85], [0, -20.4, 0.6], [DX, -20.4, 0.6]]) {
    chandelier(B, x, C, z, F + 2.55, r, r > 0.7 ? 10 : 8);
    B.file('brass', new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24).translate(x, C - 0.02, z));   // the ceiling rose
    floorPool(B, x, F, z, r * 2.6);
  }
  const sconce = (x, wall) => {
    const s = wall === 'H' ? -1 : 1, z = wall === 'H' ? zH : zF, ry = wall === 'H' ? PI : 0, y = F + 2.45;
    B.box('brass', x - 0.06, x + 0.06, y - 0.16, y + 0.16, z, z + s * 0.02, 0.01);                // the back plate
    B.rod('brass', [x, y - 0.06, z + s * 0.02], [x, y + 0.02, z + s * 0.14], 0.01);                  // the arm
    B.lathe('shade', [[0.09, 0], [0.06, 0.16], [0.001, 0.161]], x, y + 0.02, z + s * 0.16, 16);       // the shade
    B.sphere('bulb', 0.03, x, y + 0.06, z + s * 0.16, 8, 6);
    wallPool(B, x, y + 0.1, z + s * 0.004, ry, 1.3, 2.6);
  };
  [-7.35, -5.35, 5.6, 7.55, 12.65, 14.65, 25.0 - 0.1].forEach(x => sconce(x, 'H'));
  [-7.3, -1.75, 1.5, 3.95, 2 * xm - 3.95, 2 * xm - 1.5, 2 * xm + 1.75, 2 * xm + 7.3].forEach(x => { if (Math.abs(x - 2.6) > 0.8 && Math.abs(x - (2 * xm - 2.6)) > 0.8) sconce(x, 'F'); });

  // ---- 13. THE DOORWAYS' HEADS: a moulded walnut cornice over each house door's casing (under its STALLS / THEATRE 2 sign)
  for (const [a, b] of [[-4.769, -3.567], [3.778, 5.079], [-4.769 + DX, -3.567 + DX], [3.778 + DX, 5.079 + DX]]) {
    const hd = F + 2.14;                                   // the casing's top (the passages' heads 3.01–3.04 + 0.1 over the lobby's 0.875… as built)
    B.box('walnut', a - 0.18, b + 0.18, 3.14, 3.22, zH, zH - 0.09, 0.015);
    B.box('brass', a - 0.18, b + 0.18, 3.135, 3.145, zH, zH - 0.095, 0.004);
  }

  // ---- 14. THE CARPET'S BORDER: a band round the room (0.35 m in from the walls), drawn over the lattice (a 2 mm decal)
  const border = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#3a0e16'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#a8833c'; g.fillRect(0, 4, 256, 5); g.fillRect(0, 55, 256, 5);
    g.fillStyle = '#16244a'; g.fillRect(0, 14, 256, 36);
    g.fillStyle = '#b8923e'; for (let i = 0; i < 4; i++) { const cx = 32 + i * 64; g.beginPath(); g.moveTo(cx, 18); g.lineTo(cx + 14, 32); g.lineTo(cx, 46); g.lineTo(cx - 14, 32); g.closePath(); g.fill(); g.fillRect(cx + 22, 30, 20, 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const bmat = new THREE.MeshStandardMaterial({ map: border, roughness: 0.95, emissive: 0xffffff, emissiveMap: border, emissiveIntensity: 0.18, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  bmat.name = 'foh: carpet border';
  { const pos = [], uv = [], W = 0.42, y = F + 0.002;
    const strip = (xa, za, xb, zb, nx, nz) => {    // a band from a to b, its width toward (nx, nz)
      const L = Math.hypot(xb - xa, zb - za), q = [[xa, za, 0, 0], [xb, zb, L / 1.0, 0], [xb + nx * W, zb + nz * W, L / 1.0, 1], [xa + nx * W, za + nz * W, 0, 1]];
      for (const i of [0, 2, 1, 0, 3, 2]) { pos.push(q[i][0], y, q[i][1]); uv.push(q[i][2], q[i][3]); }
    };
    const i0 = 0.35;
    // the house-side run, broken at each doorway's mouth and each projection room
    const gaps = [[-4.95, -1.6], [3.6, 5.25], [-4.95 + DX, -1.6 + DX], [3.6 + DX, 5.25 + DX]];
    const runs = []; let x = S.x0 + i0; for (const [a, b] of gaps) { runs.push([x, a]); x = b; } runs.push([x, 27.1]);
    for (const [a, b] of runs) if (b - a > 0.3) strip(a, zH - i0, b, zH - i0, 0, -1);
    // the entrance run, broken at the three doorways
    const egaps = [[-1.4, 1.4], [6.8, 13.4], [18.6, 21.4]]; x = S.x0 + i0;
    for (const [a, b] of egaps) { if (a - x > 0.3) strip(x, zF + i0 + W, a, zF + i0 + W, 0, -1); x = b; } strip(x, zF + i0 + W, 27.1, zF + i0 + W, 0, -1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, bmat); m.name = 'foh midtown lobby: carpet border'; B.add(m);
  }

  // ---- the atlas planes
  A.pack();
  const am = A.material();
  { const g0 = []; for (const [w, h, x, y, z, ry, rect] of atl) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, rect[0] + (rect[2] - rect[0]) * uv.getX(i), rect[1] + (rect[3] - rect[1]) * uv.getY(i)); g.rotateY(ry).translate(x, y, z); g0.push(g); }
    const pos = [], uvs = [], nor = []; for (const g of g0) { const ng = g.toNonIndexed(); pos.push(...ng.attributes.position.array); uvs.push(...ng.attributes.uv.array); nor.push(...ng.attributes.normal.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(g, am); m.name = 'foh midtown lobby: prints'; B.add(m); }
  A.redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.redraw());   // (a load wait, not game timing)

  const group = B.build('foh midtown lobby');
  // the carpet: a richer weave on THE LOBBY's own material (the same map slot: no new program)
  if (ctx.carpetMat) richCarpet(THREE, ctx.carpetMat);
  let dateSeen = null, acc = 0;
  return {
    group, footprints: foot, atlas: A,
    tick(dt) { if ((acc += dt) < 5) return false; acc = 0; const d = showInfo('h1'); const k = d && d.today + d.tonight; if (k !== dateSeen) { if (dateSeen !== null) A.redraw(); dateSeen = k; return true; } return false; },
  };
}

// THE LOBBY's carpet redrawn: a deep red field, a gold-and-navy medallion on a lattice, one repeat a metre (the uv is in world
// metres, LOBBY.tile 1.0), a fine weave in the grain
function richCarpet(THREE, m) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#5a1620'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '20,4,8' : '120,40,44'},0.18)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  g.strokeStyle = '#8a6a30'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(0, 256); g.lineTo(256, 0); g.lineTo(512, 256); g.lineTo(256, 512); g.closePath(); g.stroke();
  const med = (x, y, s) => {
    g.fillStyle = '#1c2850'; g.beginPath(); g.arc(x, y, 70 * s, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = '#b8923e'; g.lineWidth = 5 * s; g.beginPath(); g.arc(x, y, 62 * s, 0, 2 * Math.PI); g.stroke();
    g.fillStyle = '#b8923e'; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; g.beginPath(); g.ellipse(x + Math.cos(t) * 36 * s, y + Math.sin(t) * 36 * s, 16 * s, 7 * s, t, 0, 2 * Math.PI); g.fill(); }
    g.fillStyle = '#7a1c26'; g.beginPath(); g.arc(x, y, 14 * s, 0, 2 * Math.PI); g.fill();
  };
  med(256, 256, 1); for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) med(x, y, 0.55);
  g.fillStyle = '#9a7636'; for (const [x, y] of [[256, 0], [0, 256], [512, 256], [256, 512]]) { g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 18, y); g.lineTo(x, y + 18); g.lineTo(x - 18, y); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const old = m.map; m.map = t; m.emissiveMap = t; m.needsUpdate = false; if (old && old !== t) old.dispose();
}

// A leaf: a pointed blade w × h from its stalk at the origin along +y, cupped a little along its midrib
export function leafGeo(THREE, w, h) {
  const sh = new THREE.Shape(); sh.moveTo(0, 0);
  sh.bezierCurveTo(w * 0.55, h * 0.2, w * 0.6, h * 0.7, 0, h); sh.bezierCurveTo(-w * 0.6, h * 0.7, -w * 0.55, h * 0.2, 0, 0);
  const g = new THREE.ShapeGeometry(sh, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * 0.5 + 0.06 * Math.sin(Math.PI * y / h)); }
  g.computeVertexNormals(); return g;
}
