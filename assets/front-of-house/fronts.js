// THE FRONTS, DRESSED (2026-12-22; the owner: "make the theaters more detailed" — the outsides on the street). Our four
// theatres' street fronts: house 1 and Theatre 2 on the Midtown block, Van Wezel Hall's glass, Carol Morsani Hall's glass.
// THE STREET (midtown.html) built each a plain marquee in its own unlit shader; this builds a real one round it (the old one
// inside, unseen): a moulded box with a lit soffit of bulbs, a changeable-letter board saying what plays tonight (MIDTOWN.houses:
// the title, tonight's curtain in 12-hour form, or the opening date), the house's name on its band and sides; a blade sign; lit
// poster cases either side of the doors; brass lanterns that come up at dusk with the street's night (ST_U.k: kit.night); coir
// mats at the doors; brass stanchions and a rope along the building side of each queue's first metres, exactly where THE
// MIDTOWN AUDIENCES' queue stands (fillQueues), and a sign at its head. Each house its own character: house 1 red and gold,
// Theatre 2 green and brass deco, the Van Wezel lilac and steel, Carol Morsani black glass and steel with a white light.
// Placed from midtown.html's stFohFronts(): each marquee's frame M (local x along the front, y up, z out to the street).
// Nothing here is in the walk's grid; the only floor-standing pieces are the queue posts (building side of the line).
import { stanchion, rope, floorPool, drawPoster, drawSign, showInfo, H12, LOOKS } from './kit.js';

const STYLE = {
  h1: { body: 'paintR', trim: 'brass', face: '#7a141c', ink: '#f6e6c0', name: 'THE MIDTOWN · HOUSE 1', blade: 'MIDTOWN', crest: true, bulb: 'bulb' },
  t2: { body: 'paintG', trim: 'brass', face: '#163a2e', ink: '#f0d790', name: 'THE MIDTOWN · THEATRE 2', blade: 'THEATRE 2', fins: true, bulb: 'bulb' },
  vw: { body: 'lilac', trim: 'chrome', face: '#4a2a66', ink: '#f2ecff', name: 'VAN WEZEL PERFORMING ARTS HALL', blade: 'VAN WEZEL', thin: true, bulb: 'led' },
  cm: { body: 'black', trim: 'chrome', face: '#101214', ink: '#ffffff', name: 'STRAZ CENTER · CAROL MORSANI HALL', blade: 'MORSANI', thin: true, bulb: 'led' },
};

export function build(kit, ctx = {}) {
  const { THREE, mat } = kit, PI = Math.PI;
  mat.lilac = mat.lilac || (() => { const m = mat.paintC.clone(); m.color.set(0x8a6aa8); m.name = 'foh: lilac'; kit.addDim(m); return m; })();
  if (!mat.led) { mat.led = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xeaf2ff, emissiveIntensity: 0.3, roughness: 0.4 }); mat.led.name = 'foh: led'; kit.addGlow(mat.led, 0.3, 1.8); }
  const B = kit.builder(), A = kit.atlas(2048, 2048, true), foot = [], atl = [];
  const M4 = a => new THREE.Matrix4().fromArray(a);
  const aplane = (M, rect, w, h, x, y, z, ry = 0) => atl.push({ M, rect, w, h, x, y, z, ry });
  const fronts = ctx.fronts || [];
  for (const f of fronts) {
    const St = STYLE[f.key]; if (!St) continue;
    const M = M4(f.M), [x0, x1, y0, y1, d] = f.marq, X0 = x0 - 0.3, X1 = x1 + 0.3, Y0 = y0 - 0.25, Y1 = y1 + 0.45, D = d + 0.3;
    const lb = (k, a, b, c, e, g, h, r = 0.02) => B.lbox(k, M, a, b, c, e, g, h, r);
    // ---- THE MARQUEE: the box, its mouldings, its soffit and its face
    lb(St.body, X0, X1, Y0 + 0.12, Y1 - 0.14, 0, D, 0.05);
    lb(St.trim, X0 - 0.06, X1 + 0.06, Y1 - 0.14, Y1, -0.02, D + 0.06, 0.04);              // the cornice
    lb(St.trim, X0 - 0.03, X1 + 0.03, Y0, Y0 + 0.12, 0, D + 0.03, 0.03);                  // the bottom moulding
    if (!St.thin) for (const yy of [Y0 + 0.3, Y1 - 0.3]) lb(St.trim, X0 + 0.05, X1 - 0.05, yy - 0.02, yy + 0.02, D - 0.01, D + 0.015, 0.01);   // reeding on the face
    if (St.crest) for (let x = X0 + 0.3; x <= X1 - 0.29; x += 0.6) B.lput(St.trim, M, new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16, 1, false, 0, PI).rotateX(PI / 2).rotateZ(PI / 2).translate(x, Y1, D - 0.08));   // a scalloped cresting
    if (St.fins) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) lb(St.trim, s > 0 ? X1 + 0.02 + k * 0.08 : X0 - 0.06 - k * 0.08, s > 0 ? X1 + 0.06 + k * 0.08 : X0 - 0.02 - k * 0.08, Y0 + 0.2 + k * 0.12, Y1 - 0.2 - k * 0.12, 0.3, D - 0.2, 0.01);   // stepped deco fins
    // the soffit: a grid of bulbs under the whole box, and a pool on the pavement at night
    const sb = St.bulb;
    for (let x = X0 + 0.25; x < X1 - 0.2; x += 0.36) for (let z = 0.3; z < D - 0.15; z += 0.36) B.lput(sb, M, new THREE.CircleGeometry(St.thin ? 0.028 : 0.045, 6).rotateX(PI / 2).translate(x, Y0 - 0.006, z));
    B.lput('poolFloor', M, new THREE.PlaneGeometry(X1 - X0 + 1.5, D + 1.6).rotateX(-PI / 2).translate((X0 + X1) / 2, f.G + 0.02, D / 2 + 0.4));
    // the face: the letter board (what plays tonight), the name band over it, bulbs round both
    const S = showInfo(f.key), tw = Math.round((X1 - X0 - 0.7) * 120), th = Math.round((Y1 - Y0) * 0.58 * 120);
    const board = A.alloc(Math.min(1200, tw), Math.min(300, th), (g, x, y, w, h) => drawLetters(g, x, y, w, h, boardLines(f.key, showInfo(f.key))));   /* (asked again at every drawing: what plays can change) */
    const ny0 = Y0 + 0.18 + (Y1 - Y0 - 0.36) * 0.66, by1 = ny0 - 0.06;
    lb(St.trim, X0 + 0.25, X1 - 0.25, Y0 + 0.16, by1 + 0.04, D, D + 0.04, 0.012);
    aplane(M, board, X1 - X0 - 0.62, by1 - Y0 - 0.24, (X0 + X1) / 2, (Y0 + 0.2 + by1) / 2, D + 0.045);
    const nm = A.alloc(1000, 100, (g, x, y, w, h) => drawSign(g, x, y, w, h, St.name, 'gold'));
    lb('black', X0 + 0.5, X1 - 0.5, ny0, Y1 - 0.18, D - 0.01, D + 0.03, 0.01);
    aplane(M, nm, X1 - X0 - 1.1, Y1 - 0.24 - ny0, (X0 + X1) / 2, (ny0 + Y1 - 0.18) / 2, D + 0.032);
    for (let x = X0 + 0.15; x <= X1 - 0.14; x += 0.22) { B.lput(sb, M, new THREE.CircleGeometry(0.04, 6).translate(x, Y0 + 0.07, D + 0.035)); B.lput(sb, M, new THREE.CircleGeometry(0.04, 6).translate(x, Y1 - 0.07, D + 0.065)); }
    // the sides: the house's name read up and down the street
    for (const s of [-1, 1]) {
      const sideM = M.clone().multiply(new THREE.Matrix4().makeTranslation(s > 0 ? X1 + 0.005 : X0 - 0.005, 0, D / 2)).multiply(new THREE.Matrix4().makeRotationY(s * PI / 2));
      const sr = A.alloc(480, 120, (g, x, y, w, h) => drawSign(g, x, y, w, h, St.blade, 'gold'), 'side:' + f.key);
      aplane(sideM, sr, D - 0.5, (Y1 - Y0) * 0.5, 0, (Y0 + Y1) / 2, 0.002);
    }
    // ---- THE BLADE: round the street's own (house 1, Theatre 2) or a new one off the glass (the Van Wezel, Carol Morsani)
    const bl = f.blade || { x: f.key === 'cm' ? 6.4 : 6.2, y0: y1 + 1.4, y1: y1 + 9.4, z0: -0.4, z1: 1.6 };
    { const bx = bl.x, t = 0.3, by0 = bl.y0 - 0.15, by1b = bl.y1 + 0.25, bz0 = bl.z0 - 0.05, bz1 = bl.z1 + 0.15;
      lb(St.body, bx - t, bx + t, by0, by1b, bz0, bz1, 0.06);
      lb(St.trim, bx - t - 0.05, bx + t + 0.05, by1b, by1b + 0.18, bz0, bz1 + 0.05, 0.04); lb(St.trim, bx - t - 0.03, bx + t + 0.03, by0 - 0.12, by0, bz0, bz1 + 0.03, 0.03);
      for (const yb of [by0 + 0.8, by1b - 0.8]) lb(St.trim, bx - 0.05, bx + 0.05, yb - 0.06, yb + 0.06, Math.min(0, bz0) - 0.05, bz0 + 0.02, 0.01);   // brackets
      const word = A.alloc(120, 840, (g, x, y, w, h) => drawBlade(g, x, y, w, h, St.blade, St.face, St.ink), 'blade:' + f.key);
      for (const s of [-1, 1]) {
        const fM = M.clone().multiply(new THREE.Matrix4().makeTranslation(bx + s * (t + 0.003), 0, (bz0 + bz1) / 2)).multiply(new THREE.Matrix4().makeRotationY(s * PI / 2));
        aplane(fM, word, bz1 - bz0 - 0.3, by1b - by0 - 0.4, 0, (by0 + by1b) / 2, 0);
        for (let y = by0 + 0.15; y <= by1b - 0.14; y += 0.24) for (const zz of [bz0 + 0.08, bz1 - 0.08]) B.lput(sb, M, new THREE.CircleGeometry(0.04, 6).rotateY(s * PI / 2).translate(bx + s * (t + 0.004), y, zz));
      }
    }
    // ---- THE DOORS: brass lanterns either side of each pair, a brass threshold, a coir mat; poster cases on the wall
    for (const [dx, dw, top] of f.doors) {
      for (const s of [-1, 1]) {
        const lx = dx + s * (dw / 2 + 0.7), ly = top - 0.15;
        lb('brass', lx - 0.06, lx + 0.06, ly - 0.15, ly + 0.15, 0.1, 0.14, 0.01);
        B.lput('brass', M, new THREE.CylinderGeometry(0.012, 0.012, 0.25, 6).rotateX(PI / 2).translate(lx, ly, 0.27));
        B.lathe('brass', [[0.001, 0], [0.09, 0.02], [0.11, 0.06], [0.001, 0.08]], lx, ly + 0.16, 0.4, 12, M);
        B.lathe('shade', [[0.06, 0], [0.085, 0.14], [0.07, 0.16], [0.001, 0.16]], lx, ly, 0.4, 12, M);
        B.lathe('bronze', [[0.001, 0], [0.07, 0], [0.06, 0.02], [0.001, 0.04]], lx, ly - 0.04, 0.4, 12, M);
        B.lput('poolWall', M, new THREE.PlaneGeometry(1.4, 2.6).translate(lx, ly + 0.2, 0.02));
      }
      lb('brass', dx - dw / 2 - 0.1, dx + dw / 2 + 0.1, f.G - 0.01, f.G + 0.02, 0.0, 0.25, 0.006);
      lb('mat', dx - dw / 2 - 0.15, dx + dw / 2 + 0.15, f.G + 0.0, f.G + 0.014, 0.3, 1.7, 0.006);
      lb('brass', dx - dw / 2 - 0.17, dx + dw / 2 + 0.17, f.G, f.G + 0.016, 0.28, 0.3, 0.004); lb('brass', dx - dw / 2 - 0.17, dx + dw / 2 + 0.17, f.G, f.G + 0.016, 1.7, 1.72, 0.004);
    }
    const pr = { h1: ['h1', 'vw'], t2: ['t2', 'cm'], vw: ['vw', 'h1'], cm: ['cm', 't2'] }[f.key];
    const cases = f.key === 'cm' ? [-3.9, -2.6, 2.6, 3.9] : [-3.9, -2.6, 2.6, 3.9];
    cases.forEach((cx, i) => {
      const k = pr[i % 2], bend = f.glassR ? -(cx * cx) / (2 * f.glassR) : 0, y = f.G + 1.55, z = bend + 0.02;
      const r = A.alloc(200, 293, (g, x, yy, w, h) => drawPoster(g, x, yy, w, h, k), 'poster:' + k);
      lb('bronze', cx - 0.5, cx + 0.5, y - 0.72, y + 0.72, z - 0.04, z + 0.12, 0.015);
      lb(St.trim, cx - 0.52, cx + 0.52, y + 0.7, y + 0.76, z - 0.04, z + 0.15, 0.01);
      aplane(M, r, 0.88, 1.29, cx, y, z + 0.123);
      B.lput('glass', M, new THREE.PlaneGeometry(0.9, 1.31).translate(cx, y, z + 0.128));
    });
    // ---- THE NAME BAND over the Midtown's marquees (the street's own band, given a brass frame and bulbs)
    if (f.band) { const [a, b, c, e] = f.band; lb(St.trim, a - 0.12, b + 0.12, c - 0.1, c, 0, 0.2, 0.02); lb(St.trim, a - 0.12, b + 0.12, e, e + 0.12, 0, 0.22, 0.02); }
  }
  // ---- THE QUEUES: brass posts and a rope on the building side of each line's first 14 m, a sign at its head
  const N = ctx.N || [0, 1];
  for (const q of ctx.queues || []) {
    const P = q.pts; if (!P || P.length < 2) continue;
    let left = 14, i = 0, a = P[0].slice(), posts = [];
    const off = 0.78;          // from the files' middle to the posts (the files 0.325 either side, a body's 0.22, room)
    while (left > 0 && i + 1 < P.length) {
      const b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L < 1e-3) { i++; continue; }
      const step = Math.min(L, left), n = Math.floor(step / 2.4);
      const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      let nx = -tz, nz = tx; if (nx * N[0] + nz * N[1] < 0) { nx = -nx; nz = -nz; }   // toward the buildings
      for (let k = 0; k <= n; k++) posts.push([a[0] + tx * k * 2.4 + nx * off, a[1] + tz * k * 2.4 + nz * off]);
      left -= step; a = [a[0] + tx * step, a[1] + tz * step]; if (step === L) i++;
    }
    const gy = ctx.groundY || 0.86;
    posts.forEach(([x, z], k) => { stanchion(B, x, gy, z, 0.95, 'brass'); foot.push({ name: q.who + ' post', x0: x - 0.17, x1: x + 0.17, z0: z - 0.17, z1: z + 0.17 }); if (k) rope(B, [posts[k - 1][0], gy + 0.95, posts[k - 1][1]], [x, gy + 0.95, z]); });
    if (posts.length) {                                       // the head's sign on its post
      const [x, z] = posts[0], key = /house 1/.test(q.who) ? 'h1' : /Theatre 2/.test(q.who) ? 't2' : /Van Wezel/.test(q.who) ? 'vw' : 'cm', S = showInfo(key);
      const r = A.alloc(240, 176, (g, xx, y, w, h) => drawQueueSign(g, xx, y, w, h, showInfo(key) || S), 'queue:' + key);
      const tx = posts[1] ? posts[1][0] - x : 1, tz = posts[1] ? posts[1][1] - z : 0, ry = Math.atan2(tx, tz) + PI / 2;
      for (const s of [0, PI]) atl.push({ M: new THREE.Matrix4(), rect: r, w: 0.42, h: 0.31, x, y: gy + 1.25, z, ry: ry + s, off: 0.012 });
      B.box('brass', x - 0.23, x + 0.23, gy + 1.08, gy + 1.42, z - 0.01, z + 0.01, 0.004);
      B.cyl('brass', 0.015, 0.015, gy + 0.98, gy + 1.08, x, z, 6);
    }
  }
  A.pack();
  // ---- the atlas planes, one mesh
  { const pos = [], uvs = [], nor = [];
    for (const p of atl) {
      const g = new THREE.PlaneGeometry(p.w, p.h), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, p.rect[0] + (p.rect[2] - p.rect[0]) * uv.getX(i), p.rect[1] + (p.rect[3] - p.rect[1]) * uv.getY(i));
      if (p.off) g.translate(0, 0, p.off);
      g.rotateY(p.ry || 0).translate(p.x, p.y, p.z).applyMatrix4(p.M);
      const ng = g.toNonIndexed(); pos.push(...ng.attributes.position.array); uvs.push(...ng.attributes.uv.array); nor.push(...ng.attributes.normal.array);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(g, A.material(0.5)); m.name = 'foh fronts: prints'; B.add(m); }
  A.redraw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => A.redraw());   // (a load wait, not game timing)
  const group = B.build('foh fronts');
  let seen = null, acc = 0;
  return {
    group, footprints: foot, atlas: A,
    tick(dt) { if ((acc += dt) < 5) return false; acc = 0; const k = ['h1', 't2', 'vw', 'cm'].map(h => { const s = showInfo(h); return s ? s.tonight : ''; }).join('|'); if (k !== seen) { if (seen !== null) A.redraw(); seen = k; return true; } return false; },
  };
}

// What a letter board says: the title, then tonight (or the opening)
function boardLines(key, S) {
  if (!S) return ['', ''];
  const t = S.title.toUpperCase();
  const second = S.guest ? 'ON THE STAGE NOW' : S.dark ? (S.opens ? S.opens.toUpperCase() : 'COMING SOON') : S.matinee && S.tonight.startsWith('Today') ? `TODAY ${S.matinee.toUpperCase()} & ${S.evening.toUpperCase()}` : `TONIGHT ${S.evening.toUpperCase()}`;
  return [t, second];
}
// A changeable-letter board: a milky panel, letter tracks, black letters a tile each (a little out of true, as hung by hand)
function drawLetters(g, x, y, w, h, lines) {
  g.fillStyle = '#f4f0e6'; g.fillRect(x, y, w, h);
  const rows = lines.length, rh = h / rows;
  g.strokeStyle = 'rgba(80,70,60,0.35)'; g.lineWidth = 2;
  for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(x, y + r * rh); g.lineTo(x + w, y + r * rh); g.stroke(); }
  lines.forEach((ln, r) => {
    const size = r === 0 ? rh * 0.74 : rh * 0.5, chars = [...ln];
    g.font = `700 ${Math.round(size)}px "Arial Narrow", "IBM Plex Sans Condensed", Arial, sans-serif`;
    let tw = chars.reduce((s, c) => s + g.measureText(c).width + size * 0.08, 0), k = 1;
    if (tw > w * 0.94) k = w * 0.94 / tw;
    let cx = x + (w - tw * k) / 2; g.textBaseline = 'middle'; g.textAlign = 'left';
    chars.forEach((c, i) => {
      const cw = (g.measureText(c).width + size * 0.08) * k, jy = ((i * 37) % 5 - 2) * 0.6;
      g.save(); g.translate(cx, y + r * rh + rh / 2 + jy); g.scale(k, 1); g.fillStyle = r === 0 ? '#121212' : '#7a141c'; g.fillText(c, 0, 0); g.restore();
      cx += cw;
    });
  });
}
// A blade's word, a letter a cell, down a lit face
function drawBlade(g, x, y, w, h, word, face, ink) {
  g.fillStyle = face; g.fillRect(x, y, w, h); g.strokeStyle = '#d8b86a'; g.lineWidth = 6; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  const L = [...word.replace(/ /g, '')], n = L.length, cell = (h - 40) / Math.max(n, 6);
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(Math.min(w * 0.75, cell * 0.85))}px "IBM Plex Sans", system-ui, sans-serif`;
  L.forEach((c, k) => g.fillText(c, x + w / 2, y + 20 + (h - 40 - n * cell) / 2 + cell * (k + 0.5)));
}
// The queue's head: the show, and when the doors open
function drawQueueSign(g, x, y, w, h, S) {
  g.fillStyle = '#17131a'; g.fillRect(x, y, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 5; g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  g.fillStyle = '#e8c878'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.round(h * 0.13)}px "IBM Plex Sans", sans-serif`;
  g.fillText('QUEUE HERE', x + w / 2, y + h * 0.22);
  if (!S) return;
  g.fillStyle = '#f4ead4'; g.font = `700 ${Math.round(h * 0.12)}px Georgia, serif`; g.fillText(S.title.length > 22 ? S.title.slice(0, 21) + '…' : S.title, x + w / 2, y + h * 0.48);
  g.fillStyle = '#d8c8a0'; g.font = `400 ${Math.round(h * 0.1)}px "IBM Plex Sans", sans-serif`;
  g.fillText(S.guest ? 'On the stage now' : S.dark ? 'Dark tonight' : `Doors open ${S.tonight.split('doors ')[1] || ''}`, x + w / 2, y + h * 0.74);
}
