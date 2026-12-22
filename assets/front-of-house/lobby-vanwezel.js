// THE VAN WEZEL'S FOYER, DRESSED (2026-12-22; the owner: "make the theaters more detailed", the lobbies and front of house).
// The foyer (midtown.html, THE THIRD HOUSE: THE FOYER) is a glazed fan round the auditorium; its pieces are placed in each
// side's frame (vwfFrame: a along the side wall toward the stage, d out from it), the galleries' band (VWF.band) and the route
// kept clear. This adds to its walls (the glass walls' inner faces, the stage house's front), its ceiling and its existing
// pieces only — no new footprint on its floor: the merchandise cabinets stand exactly on the poster stands by the bars (in the
// walk's grid already, so the audience walks round them), so nobody's way changes.
//  - the carpet: a fan-and-shell weave of its own on the foyer's own material (the same map slot: no new program)
//  - along both straight glass walls: lit poster cases of the four shows, sconces with their wash, walnut pilasters
//  - under the galleries: warm pools on the floor and scallops on the auditorium wall between the portals (it read black)
//  - the box office: numbered windows, WILL CALL, speaking grilles, today's board and a seating plan
//  - the merchandise cabinets (The Understudy's) on the bar-side poster stands
//  - the stage house's front: a donor wall house right, toilet doors house left; EXIT over the three street doors
import { chandelier, floorPool, wallPool, drawPoster, drawBoard, drawSign, drawList, drawPlan, drawMerch, showInfo } from './kit.js';

export function build(kit, ctx) {
  const { THREE } = kit, PI = Math.PI, V = ctx.VWF, F = V.floor, cx = ctx.cx;
  const B = kit.builder(), A = kit.atlas(2048, 2048, true), atl = [];
  const aplaneW = (rect, w, h, p, nrm) => atl.push({ rect, w, h, p, ry: Math.atan2(nrm.x, nrm.z) });
  const sides = [ctx.frame(-1), ctx.frame(1)];
  const poster = k => A.alloc(240, 352, (g, x, y, w, h) => drawPoster(g, x, y, w, h, k), 'poster:' + k);
  const PK = ['vw', 'cm', 'h1', 't2'];
  // a world box along a direction: centre p (Vector3), facing nrm (unit, horizontal), w across, h tall, t deep (out along nrm)
  const wbox = (key, p, nrm, w, h, t, r = 0.01) => { const M = new THREE.Matrix4().makeRotationY(Math.atan2(nrm.x, nrm.z)).setPosition(p.x, p.y, p.z); return B.lbox(key, M, -w / 2, w / 2, -h / 2, h / 2, 0, t, r); };
  const wsph = (key, p, r) => B.sphere(key, r, p.x, p.y, p.z, 8, 6);
  let nCase = 0;
  for (const f of sides) {
    const gd = a => ctx.glassD(f, a);
    const onGlass = (a, y, off = 0) => f.toW(a, y, gd(a) - 0.03 - off);
    const inward = a => { const p = f.toW(a, 0, gd(a)), q = f.toW(a, 0, gd(a) - 1); return q.sub(p).normalize(); };
    // ---- 1. THE GLASS WALLS: poster cases between the planters and benches (their spans along a), pilasters, sconces
    const spans = [[-25.3, -15.7], [-14.4, -13.3], [-10.6, -10.4], [-6.2, -1.5]];
    for (const [a0, a1] of spans) {
      const n = Math.max(1, Math.floor((a1 - a0) / 2.4));
      for (let i = 0; i <= n; i++) {
        const a = n ? a0 + (a1 - a0) * i / n : (a0 + a1) / 2, nrm = inward(a);
        if (gd(a) < V.band + 1.2) continue;                                       // the glass this near the band: the galleries' clearance
        if (i % 2 === 0) {                                                        // a pilaster with a sconce on it
          wbox('paintC', onGlass(a, F + 2.6), nrm, 0.42, 3.45, 0.08, 0.02);
          for (const y of [F + 4.35, F + 4.22]) wbox('brass', onGlass(a, y), nrm, y > F + 4.3 ? 0.52 : 0.46, 0.06, y > F + 4.3 ? 0.12 : 0.1, 0.01);
          wbox('paintC', onGlass(a, F + 0.9 + 0.0), nrm, 0.5, 0.18, 0.1, 0.02);
          const s = onGlass(a, F + 2.55, 0.1);
          wbox('brass', s, nrm, 0.12, 0.3, 0.03, 0.01);
          const sh = s.clone().addScaledVector(nrm, 0.16);
          B.lathe('shade', [[0.09, 0], [0.06, 0.16], [0.001, 0.161]], sh.x, sh.y + 0.02, sh.z, 16); wsph('bulb', sh.clone().setY(sh.y + 0.06), 0.03);
          B.rod('brass', [s.x, s.y - 0.05, s.z], [sh.x, sh.y + 0.02, sh.z], 0.01);
          const wp = onGlass(a, F + 2.65, 0.105); B.lput('poolWall', new THREE.Matrix4().makeRotationY(Math.atan2(nrm.x, nrm.z)).setPosition(wp.x, wp.y, wp.z), new THREE.PlaneGeometry(1.3, 2.6));
        } else {                                                                  // a lit poster case
          const p = onGlass(a, F + 1.75), k = PK[nCase++ % 4];
          wbox('bronze', p, nrm, 0.98, 1.4, 0.075, 0.012);
          wbox('brass', p.clone().setY(F + 2.46), nrm, 1.0, 0.03, 0.085, 0.006);
          aplaneW(poster(k), 0.86, 1.26, p.clone().addScaledVector(nrm, 0.077), nrm);
          const gp = p.clone().addScaledVector(nrm, 0.082); B.lput('glass', new THREE.Matrix4().makeRotationY(Math.atan2(nrm.x, nrm.z)).setPosition(gp.x, gp.y, gp.z), new THREE.PlaneGeometry(0.88, 1.28));
          const wp = onGlass(a, F + 2.0, -0.025); B.lput('poolWall', new THREE.Matrix4().makeRotationY(Math.atan2(nrm.x, nrm.z)).setPosition(wp.x, wp.y, wp.z), new THREE.PlaneGeometry(1.5, 2.3));
        }
      }
    }
    // ---- 2. UNDER THE GALLERIES: pools on the floor along the band, scallops on the auditorium wall between the portals
    const PO = V.portals;
    for (let a = PO.a0 - 1.2; a < -0.8; a += PO.step) {
      const p = f.toW(a, F, 1.9); floorPool(B, p.x, F, p.z, 1.15);
      const w = f.toW(a, F + 1.9, 0.07), nrm = f.out.clone().normalize();
      B.lput('poolWall', new THREE.Matrix4().makeRotationY(Math.atan2(nrm.x, nrm.z)).setPosition(w.x, w.y, w.z), new THREE.PlaneGeometry(1.2, 2.2));
      const fx = f.toW(a, F + 2.2, 0.08); wbox('brass', fx, nrm, 0.16, 0.08, 0.06, 0.02); wbox('bulb', fx.clone().setY(F + 2.255), nrm, 0.12, 0.01, 0.05, 0);
    }
    for (let a = -27; a < -2; a += 3.0) for (let d = V.band + 1.5; d < gd(a) - 0.6; d += 3.0) { const p = f.toW(a, F, d); floorPool(B, p.x, F, p.z, 1.0); }
    // ---- 3. THE MERCHANDISE CABINET on the bar's poster stand (a −20.4, d band + 0.5, facing +d): inside its footprint
    { const a = -20.4, d = V.band + 0.5, M = new THREE.Matrix4().copy(f.M), lb = (k, a0, a1, y0, y1, d0, d1, r = 0.012) => { const g = B.lbox(k, M, a0, a1, y0, y1, d0, d1, r); if (f.flip) flip(g); return g; };
      lb('walnut', a - 0.5, a + 0.5, F, F + 0.9, d - 0.16, d + 0.16, 0.015);
      lb('walnut', a - 0.5, a + 0.5, F + 0.9, F + 2.3, d - 0.16, d - 0.1, 0.01);
      lb('walnut', a - 0.52, a + 0.52, F + 2.3, F + 2.62, d - 0.16, d + 0.18, 0.02);
      for (const s of [-1, 1]) lb('walnut', a + s * 0.48 - 0.02, a + s * 0.48 + 0.02, F + 0.9, F + 2.3, d - 0.16, d + 0.16, 0.006);
      lb('marble', a - 0.5, a + 0.5, F + 0.9, F + 0.93, d - 0.16, d + 0.17, 0.006);
      for (const y of [F + 1.42]) lb('walnut', a - 0.46, a + 0.46, y, y + 0.02, d - 0.1, d + 0.12, 0.004);
      for (let x = a - 0.35; x < a + 0.4; x += 0.23) { const p = new THREE.Vector3(x, 0, 0).applyMatrix4(f.M); B.lathe('paintC', [[0.001, 0], [0.04, 0], [0.042, 0.1], [0.001, 0.1]], 0, 0, 0, 12, new THREE.Matrix4().setPosition(...f.toW(x, F + 1.44, d + 0.02).toArray())); }
      for (let x = a - 0.3; x < a + 0.35; x += 0.3) { const p = f.toW(x, F + 0.93, d + 0.05); B.box('paintD', p.x - 0.1, p.x + 0.1, F + 0.93, F + 0.945, p.z - 0.1, p.z + 0.1, 0.002); }
      const face = f.out.clone().multiplyScalar(1);                            // +d in the world (the frame's out)
      const m = A.alloc(256, 320, (g, x, y, w, h) => drawMerch(g, x, y, w, h, 'vw'), 'merch:vw');
      for (const x of [a - 0.22, a + 0.22]) aplaneW(m, 0.36, 0.45, f.toW(x, F + 1.9, d - 0.095), face);
      const hd = A.alloc(560, 120, (g, x, y, w, h) => drawSign(g, x, y, w, h, ((showInfo('vw') || {}).title || '').toUpperCase(), 'plum', 'merchandise · programmes'), 'merchhd:vw');
      aplaneW(hd, 0.96, 0.21, f.toW(a, F + 2.46, d + 0.185), face);
      const gl = f.toW(a, F + 1.6, d + 0.162); B.lput('glass', new THREE.Matrix4().makeRotationY(Math.atan2(face.x, face.z)).setPosition(gl.x, gl.y, gl.z), new THREE.PlaneGeometry(0.94, 1.38));
    }
  }
  function flip(g) { const p = g.attributes.position; for (let t = 0; t < p.count; t += 3) { for (const k of ['position', 'normal', 'uv']) { const A_ = g.attributes[k]; if (!A_) continue; const s = A_.itemSize; for (let c = 0; c < s; c++) { const i = (t + 1) * s + c, j = (t + 2) * s + c, v = A_.array[i]; A_.array[i] = A_.array[j]; A_.array[j] = v; } } } return g; }
  // ---- 4. THE BOX OFFICE (house right): windows, will call, grilles, today's board, a seating plan
  { const f = sides[0], ac = -30.2, r0 = 6.0, r1 = 9.8, back = ac - 1.7, toward = f.al.clone().multiplyScalar(-1);   // the counter faces +a (frame) — in the world f.al (house right: no mirror)
    const fa = f.al.clone().normalize();
    const sign = (t, k, sub) => A.alloc(512, 128, (g, x, y, w, h) => drawSign(g, x, y, w, h, t, k, sub), 'bo:' + t);
    [[r0 + 1.1, sign('WINDOW 1', 'gold', 'Tickets for today')], [r1 - 1.1, sign('WILL CALL', 'red', 'Collect pre-paid tickets here')]].forEach(([d, r]) => {
      aplaneW(r, 0.9, 0.225, f.toW(ac + 0.115, F + 2.3, d), fa);
      const gp = f.toW(ac - 0.11, F + 1.48, d); B.lathe('brass', [[0.001, 0], [0.07, 0.002], [0.075, 0.008], [0.001, 0.01]], 0, 0, 0, 20, new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fa)).setPosition(gp.x, gp.y, gp.z));
    });
    const board = A.alloc(640, 420, (g, x, y, w, h) => drawBoard(g, x, y, w, h, 'TODAY AT THE VAN WEZEL', ['vw']), 'board:vw');
    const outR = f.out.clone().multiplyScalar(-1).normalize();               // the box office's r0 side faces −d
    aplaneW(board, 1.3, 0.85, f.toW((back + ac) / 2, F + 2.85, r0 - 0.07), outR);
    B.lput('walnut', new THREE.Matrix4().makeRotationY(Math.atan2(outR.x, outR.z)).setPosition(...f.toW((back + ac) / 2, F + 2.85, r0 - 0.065).toArray()), new THREE.BoxGeometry(1.4, 0.95, 0.04));
    const plan = A.alloc(400, 400, (g, x, y, w, h) => drawPlan(g, x, y, w, h, 'VAN WEZEL HALL · SEATING', 18, true), 'plan:vw');
    const outL = f.out.clone().normalize();
    aplaneW(plan, 0.9, 0.9, f.toW((back + ac) / 2, F + 2.85, r1 + 0.07), outL);
    B.lput('walnut', new THREE.Matrix4().makeRotationY(Math.atan2(outL.x, outL.z)).setPosition(...f.toW((back + ac) / 2, F + 2.85, r1 + 0.065).toArray()), new THREE.BoxGeometry(1.0, 1.0, 0.04));
  }
  // ---- 5. THE STAGE HOUSE'S FRONT (z VWF.front, facing −z): the donor wall house right, toilet doors house left
  { const z = V.front - 0.035, nrm = new THREE.Vector3(0, 0, -1), gx = ctx.onGlassFront, wx = ctx.onWallFront;   // house right's x span
    const xm = (gx + wx) / 2;
    const dw = A.alloc(640, 440, (g, x, y, w, h) => drawList(g, x, y, w, h, 'FRIENDS OF THE HALL', [['The Pellegrino-Hart Family'], ['Coastline Arts Fund'], ['Dorothea & Samuel Reyes-Whitlock'], ['The Bayfront Music Society'], ['Ingrid Halvorsen-Mbeki'], ['The Gulfside Players Guild'], ['and four hundred members']], 'stone'), 'donor:vw');
    B.box('stone', xm - 1.25, xm + 1.25, F + 1.1, F + 2.85, z - 0.06, z, 0.02);
    atl.push({ rect: dw, w: 2.3, h: 1.58, p: new THREE.Vector3(xm, F + 1.975, z - 0.062), ry: PI });
    B.plane('poolWall', 3.0, 3.0, xm, F + 2.1, z - 0.004, PI);
    const xl = 2 * cx - xm, sign = t => A.alloc(384, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, t, 'cream'), 'wc:' + t);
    for (const [x, t] of [[xl - 0.65, 'WOMEN'], [xl + 0.65, 'MEN']]) {
      const w = 0.9, hd = F + 2.15;
      B.box('walnut', x - w / 2 - 0.1, x + w / 2 + 0.1, F, hd + 0.1, z - 0.05, z, 0.01);
      B.box('paintD', x - w / 2, x + w / 2, F + 0.005, hd, z - 0.07, z - 0.05, 0.006);
      B.box('paintD', x - w / 2 + 0.08, x + w / 2 - 0.08, F + 1.15, hd - 0.12, z - 0.08, z - 0.07, 0.004);
      B.box('chrome', x + w / 2 - 0.2, x + w / 2 - 0.1, F + 0.95, F + 1.35, z - 0.085, z - 0.08, 0.003);
      B.box('chrome', x - w / 2 + 0.05, x + w / 2 - 0.05, F + 0.02, F + 0.22, z - 0.077, z - 0.07, 0.002);
      B.box('bronze', x - 0.25, x + 0.15, hd - 0.1, hd - 0.04, z - 0.12, z - 0.07, 0.01);
      atl.push({ rect: sign(t), w: 0.6, h: 0.15, p: new THREE.Vector3(x, hd + 0.32, z - 0.006), ry: PI });
    }
  }
  // ---- 6. EXIT over the three street doors (inside, facing the foyer), on the glass's circle
  { const ex = A.alloc(288, 96, (g, x, y, w, h) => drawSign(g, x, y, w, h, 'EXIT', 'exit'), 'exit');
    for (const phi of [-9, 0, 9]) {
      const t = -PI / 2 + phi * PI / 180, R = ctx.glassR - 0.25, p = new THREE.Vector3(V.c[0] + R * Math.cos(t), F + 3.05, V.c[1] + R * Math.sin(t)), nrm = new THREE.Vector3(-Math.cos(t), 0, -Math.sin(t));
      wbox('black', p, nrm, 0.48, 0.16, 0.05, 0.01); aplaneW(ex, 0.42, 0.14, p.clone().addScaledVector(nrm, 0.052), nrm);
    }
  }
  // ---- the atlas planes
  A.pack();
  { const pos = [], uvs = [], nor = [];
    for (const q of atl) { const g = new THREE.PlaneGeometry(q.w, q.h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.rect[0] + (q.rect[2] - q.rect[0]) * uv.getX(i), q.rect[1] + (q.rect[3] - q.rect[1]) * uv.getY(i)); g.rotateY(q.ry).translate(q.p.x, q.p.y, q.p.z); const ng = g.toNonIndexed(); pos.push(...ng.attributes.position.array); uvs.push(...ng.attributes.uv.array); nor.push(...ng.attributes.normal.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(g, A.material(0.55)); m.name = 'foh van wezel foyer: prints'; B.add(m); }
  A.redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.redraw());   // (a load wait, not game timing)
  if (ctx.carpetMat) fanCarpet(THREE, ctx.carpetMat);
  const group = B.build('foh van wezel foyer');
  let seen = null, acc = 0;
  return { group, footprints: [], atlas: A, tick(dt) { if ((acc += dt) < 5) return false; acc = 0; const s = showInfo('vw'), k = s && s.tonight; if (k !== seen) { if (seen !== null) A.redraw(); seen = k; return true; } return false; } };
}

// The Van Wezel's carpet: plum, a fan of shells (its roof's scallops) in gold and teal, a metre a repeat (the foyer's uv is in
// world metres, as THE LOBBY's)
function fanCarpet(THREE, m) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#3a1838'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '10,0,12' : '90,40,86'},0.2)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
  const PI = Math.PI;
  const shell = (x, y) => { for (let k = 4; k >= 1; k--) { g.beginPath(); g.arc(x, y, k * 13, PI, 2 * PI); g.closePath(); g.fillStyle = k % 2 ? '#7a6030' : '#1e3e40'; g.fill(); } };
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 4; i++) shell(i * 128 + (r % 2) * 64, 100 + r * 128);
  g.strokeStyle = '#8a6a30'; g.lineWidth = 3; for (const y of [8, 264]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  m.map = t; if (m.emissiveMap) m.emissiveMap = t;
}
