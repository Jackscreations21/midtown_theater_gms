// CAROL MORSANI HALL'S LOBBY, DRESSED (2026-12-22; the owner: "make the theaters more detailed", the lobbies and front of house).
// The lobby is the model's own (assets/carol-morsani-hall.glb, THE FOURTH HOUSE): a glass front 22 m before the auditorium's
// round wall, its floor at the file's y 3.2, Maestro's Cafe's counter in the middle (x −4.5…4.5, z −64.6…−63.4, measured by
// midtown.html's fohCtx), the spiral stairs. Its audience (THE FOURTH HOUSE: THE AUDIENCE) crosses the whole floor, so this adds
// nothing that stands on it: the café's counter top and back, the auditorium's wall, the glass's head and the ceiling only.
//  - the café: beer taps and an espresso machine on the counter, glasses, a cake stand, a menu board and a price board hung over it
//  - the auditorium's round wall: lit poster cases high between its doors, today's board, a donor ring
//  - warm pools on the floor under the pendants' grid; EXIT over the three street doors inside
// Everything is placed in the file's frame (x across, y up, z toward the stage) and carried to the world by the root's matrix.
import { drawPoster, drawBoard, drawSign, drawList, showInfo } from './kit.js';

export function build(kit, ctx) {
  const { THREE } = kit, PI = Math.PI, W = new THREE.Matrix4().fromArray(ctx.M), F = ctx.floor;
  const B = kit.builder(), A = kit.atlas(2048, 1024, true), atl = [];
  // a piece in the file's frame: a local matrix (rotation about y by ry, at x, y, z) carried by W
  const at = (x, y, z, ry = 0) => W.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  const lb = (k, M, a, b, c, d, e, f, r = 0.01) => B.lbox(k, M, a, b, c, d, e, f, r);
  const ap = (rect, w, h, M) => atl.push({ rect, w, h, M });
  // ---- 1. THE CAFÉ (its counter's customer face looks −z, to the street)
  { const [x0, x1, z0, z1, top] = ctx.counter, zc = (z0 + z1) / 2, I = at(0, 0, 0);
    for (const x of [-2.6, 2.6]) {                                   // two tap towers
      B.lathe('chrome', [[0.001, 0], [0.06, 0], [0.06, 0.02], [0.035, 0.04], [0.035, 0.34], [0.05, 0.36], [0.001, 0.38]], x, top, zc, 16, I);
      lb('chrome', I, x - 0.22, x + 0.22, top + 0.28, top + 0.32, zc - 0.01, zc + 0.01, 0.006);
      for (const dx of [-0.16, 0, 0.16]) B.lathe('walnut', [[0.001, 0], [0.012, 0.01], [0.016, 0.1], [0.012, 0.13], [0.001, 0.135]], x + dx, top + 0.32, zc, 8, I);
      lb('black', I, x - 0.25, x + 0.25, top, top + 0.012, zc - 0.2, zc + 0.05, 0.004);
    }
    // the espresso machine
    lb('chrome', I, -0.45, 0.45, top, top + 0.42, zc - 0.05, zc + 0.3, 0.04); lb('black', I, -0.42, 0.42, top + 0.42, top + 0.46, zc - 0.03, zc + 0.28, 0.01);
    for (const x of [-0.25, 0.25]) { lb('black', I, x - 0.05, x + 0.05, top + 0.18, top + 0.24, zc - 0.12, zc - 0.05, 0.01); B.lathe('paintC', [[0.001, 0], [0.03, 0], [0.034, 0.07], [0.001, 0.07]], x, top + 0.01, zc - 0.1, 10, I); }
    for (let x = -2.0; x <= 2.0; x += 0.18) if (Math.abs(x) > 0.6) B.lathe('glass', [[0.032, 0], [0.034, 0.12], [0.001, 0.12]], x, top + 0.46, zc + 0.2, 10, I);   // glasses on the machine's warmer and the back
    B.lathe('marble', [[0.001, 0], [0.12, 0], [0.12, 0.02], [0.03, 0.04], [0.025, 0.2], [0.17, 0.21], [0.17, 0.23], [0.001, 0.23]], 3.7, top, zc, 20, I);   // a cake stand
    B.lathe('glass', [[0.16, 0], [0.16, 0.18], [0.12, 0.26], [0.001, 0.28]], 3.7, top + 0.23, zc, 20, I);
    B.lathe('paintC', [[0.001, 0], [0.12, 0], [0.12, 0.08], [0.001, 0.08]], 3.7, top + 0.23, zc, 16, I);
    // the menu board and the price board, hung from the ceiling over the counter (over heads: 2.6 m up)
    const menu = A.alloc(720, 300, (g, x, y, w, h) => drawSign(g, x, y, w, h, "MAESTRO'S CAFE", 'gold', 'coffee · wine · beer · something sweet'), 'menu');
    const prices = A.alloc(480, 360, (g, x, y, w, h) => drawList(g, x, y, w, h, 'TONIGHT', [['Espresso or cortado', '$4'], ['Flat white', '$5'], ['Glass of wine', '$13'], ['Draught pilsner', '$9'], ['Overture Old Fashioned', '$16'], ['Slice of cake', '$7']]), 'prices');
    for (const [x, r, w, h] of [[-2.4, menu, 2.4, 1.0], [2.4, prices, 1.6, 1.2]]) {
      const y = F + 2.6 + h / 2, M = at(x, y, z0 - 0.1);
      lb('bronze', M, -w / 2 - 0.05, w / 2 + 0.05, -h / 2 - 0.05, h / 2 + 0.05, -0.03, 0.03, 0.01);
      ap(r, w, h, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.032).multiply(new THREE.Matrix4().makeRotationY(PI))));
      for (const s of [-1, 1]) { const p = new THREE.Vector3(x + s * w * 0.4, y + h / 2, z0 - 0.1).applyMatrix4(W), q = new THREE.Vector3(x + s * w * 0.4, ctx.ceil, z0 - 0.1).applyMatrix4(W); B.rod('brass', p.toArray(), q.toArray(), 0.006); }
    }
  }
  // ---- 2. BANNERS: four tall double-faced show banners hung inside the glass, over heads (bottoms 3 m up), read from the lobby
  // and through the glass from Broadway; today's board on the café counter's front
  { const poster = k => A.alloc(240, 352, (g, x, y, w, h) => drawPoster(g, x, y, w, h, k), 'poster:' + k);
    const z = ctx.glassZ + 1.6;
    [[-22, 'cm'], [-10, 'vw'], [10, 'cm'], [22, 'h1']].forEach(([x, k]) => {
      const w = 2.2, h = 3.23, y0 = F + 3.0, M = at(x, y0 + h / 2, z, 0);
      for (const ry of [0, PI]) ap(poster(k), w, h, M.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(0, 0, 0.004)));
      lb('bronze', M, -w / 2 - 0.05, w / 2 + 0.05, h / 2, h / 2 + 0.06, -0.03, 0.03, 0.01); lb('bronze', M, -w / 2 - 0.05, w / 2 + 0.05, -h / 2 - 0.06, -h / 2, -0.03, 0.03, 0.01);
      for (const s of [-1, 1]) { const p = new THREE.Vector3(x + s * w * 0.42, y0 + h + 0.06, z).applyMatrix4(W), q = new THREE.Vector3(x + s * w * 0.42, ctx.ceil, z).applyMatrix4(W); B.rod('chrome', p.toArray(), q.toArray(), 0.006); }
    });
    const [x0, x1, z0, z1, top] = ctx.counter, board = A.alloc(640, 300, (g, x, y, w, h) => drawBoard(g, x, y, w, h, 'TODAY AT CAROL MORSANI HALL', ['cm']), 'board');
    const M = at(0, F + (top - F) * 0.55, z0 - 0.02, PI); lb('bronze', M, -0.85, 0.85, -0.42, 0.42, -0.02, 0.02, 0.01);
    ap(board, 1.6, 0.75, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.022)));
  }
  // ---- 3. LIGHT ON THE FLOOR: warm pools on a grid (the pendants'), and EXIT over the street doors inside
  for (let x = -24; x <= 24; x += 4) for (let z = -69; z <= -52; z += 4) { if (Math.abs(x) < 5.5 && z > -66 && z < -57) continue; const p = new THREE.Vector3(x, F, z).applyMatrix4(W); B.plane('poolFloorDim', 3.0, 3.0, p.x, p.y + 0.004, p.z, 0, null, -PI / 2); }
  { const ex = A.alloc(288, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, 'EXIT', 'exit'), 'exit');
    for (const dx of ctx.doors) { const M = at(dx, F + ctx.doorHead + 0.35, ctx.glassZ + 0.35, 0); lb('black', M, -0.24, 0.24, -0.08, 0.08, 0, 0.05, 0.01); ap(ex, 0.42, 0.14, M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.052))); }
  }
  A.pack();
  { const pos = [], uvs = [], nor = [];
    for (const q of atl) { const g = new THREE.PlaneGeometry(q.w, q.h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.rect[0] + (q.rect[2] - q.rect[0]) * uv.getX(i), q.rect[1] + (q.rect[3] - q.rect[1]) * uv.getY(i)); g.applyMatrix4(q.M); const ng = g.toNonIndexed(); pos.push(...ng.attributes.position.array); uvs.push(...ng.attributes.uv.array); nor.push(...ng.attributes.normal.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(g, A.material(0.55)); m.name = 'foh carol morsani lobby: prints'; B.add(m); }
  A.redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.redraw());   // (a load wait, not game timing)
  const group = B.build('foh carol morsani lobby');
  let seen = null, acc = 0;
  return { group, footprints: [], atlas: A, tick(dt) { if ((acc += dt) < 5) return false; acc = 0; const s = showInfo('cm'), k = s && s.tonight; if (k !== seen) { if (seen !== null) A.redraw(); seen = k; return true; } return false; } };
}
