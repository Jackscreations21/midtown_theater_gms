/* THE STAGECRAFT KIT (2026-12-22; Jack: "i want you to make it so i can actually operate the flys and move around props").
   The hardware of a counterweight fly rail, built for any house (`railKit`), the engine that runs line sets by hand or from a
   panel (`FlyEngine`), the engine that carries and pushes props (`PropEngine`), and the panels (`flyPanel`, `spikePanel`,
   `helpPanel`). midtown.html (banner WORKING THE STAGE) wires each house to it: what its lines are, how a line's height is put
   on the scene, where its props are, what the show wants. Nothing here keeps its own time: every motion comes off the dt it is
   handed by the page's frame. Heights are shown in feet and inches. docs/working-the-stage.md. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ftIn = m => { if (!isFinite(m)) return '—'; const neg = m < 0, i = Math.round(Math.abs(m) / 0.0254); const f = Math.floor(i / 12); return `${neg ? '−' : ''}${f}′ ${i - f * 12}″`; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------------------------------------------------------- THE HARDWARE
   Built in the rail's own frame: x from the rail toward the operator (dir +1) or away (dir −1), y up from the floor the
   operator stands on, z along the rail (the lines' own z). Unlit, the light baked into vertex colours (the stage houses' look:
   0.5 + 0.3 |n·L| + 0.2 up), so it sits with the baked rooms round it and nothing can blow out. Every repeated part is one
   InstancedMesh: the rope locks' bodies, their levers (turned as they open), the safety rings, the hand lines, the arbors'
   frames and their bricks (each line its own count, its own shade), the purchase lines to the arbor (stretched as it runs),
   the tension blocks, the trim tapes on the hand line (moving with the line). */
const LIGHT = new THREE.Vector3(0.45, 0.75, 0.48).normalize();
function bake(g, hex, k0 = 1) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  const N = g.attributes.normal, n = N.count, c = new Float32Array(n * 3), col = new THREE.Color(hex);
  for (let i = 0; i < n; i++) {
    const k = k0 * (0.5 + 0.3 * Math.abs(N.getX(i) * LIGHT.x + N.getY(i) * LIGHT.y + N.getZ(i) * LIGHT.z) + 0.2 * Math.max(0, N.getY(i)));
    c[i * 3] = col.r * k; c[i * 3 + 1] = col.g * k; c[i * 3 + 2] = col.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
const rbox = (w, h, d, r, hex, x = 0, y = 0, z = 0, k0) => bake(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)).translate(x, y, z), hex, k0);
const cyl = (r, len, hex, seg = 10, k0) => bake(new THREE.CylinderGeometry(r, r, len, seg, 1), hex, k0);   // along y, centred
function rodG(a, b, r, hex, seg = 8) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg, 1);
  g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return bake(g, hex);
}
const merge = list => { const m = mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g), false); list.forEach(g => g.dispose()); return m; };
const MAT = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });

/* spec: { n, z(i), dir, floor, rail: { x, top }, lock: { y }, head (the hand line's top: the head block's sheave), purchase:
   'single' | 'double', arbor: { x, len, y(i): its bottom now }, bricks(i): count, labels: [{ n, text, tape }], tapeCols,
   guard: { x, h } (an arbor pit guard of wire mesh) | null, railBar: true (build the rail itself) } */
export function railKit(spec) {
  const S = spec, n = S.n, D = S.dir, X = v => S.rail.x + D * v, F = S.floor, group = new THREE.Group(); group.name = 'stagecraft: fly rail';
  const mats = [], disp = [];
  const inst = (geo, count, name, mat) => { const m = new THREE.InstancedMesh(geo, mat || MAT(), count); m.name = 'stagecraft: ' + name; m.frustumCulled = false; m.userData.noCollide = true; group.add(m); mats.push(m.material); disp.push(geo); return m; };
  const z0 = Math.min(S.z(0), S.z(n - 1)) - 0.35, z1 = Math.max(S.z(0), S.z(n - 1)) + 0.35, zc = (z0 + z1) / 2, L = z1 - z0;
  const yL = F + S.lock.y;                                           // the locks' centre
  // THE RAIL: a heavy steel channel on round posts, a kick plate, the index strip on its sloped top (one texture)
  const statics = [];
  if (S.railBar !== false) {
    statics.push(rbox(0.16, 0.10, L, 0.012, 0x3a3c40, X(0.0), yL - 0.13, zc));            // the rail (lock bodies bolt to its face)
    statics.push(rbox(0.12, 0.05, L, 0.01, 0x2e3034, X(-0.02), F + 0.34, zc));             // the tension-block beam
    for (let k = 0, m = Math.max(2, Math.round(L / 2.2)); k <= m; k++) { const z = z0 + 0.08 + (L - 0.16) * k / m; const p = cyl(0.03, yL - 0.08 - F, 0x34363a, 12); p.translate(X(-0.03), F + (yL - 0.08 - F) / 2, z); statics.push(p); statics.push(rbox(0.12, 0.012, 0.12, 0.004, 0x2a2c30, X(-0.03), F + 0.006, z)); }
  }
  // the index strip: a card on a sloped face over the locks, a cell a line: its number in its tape colour, what hangs on it
  const cw = 64, cvs = document.createElement('canvas'); cvs.width = Math.min(4096, cw * n); cvs.height = 96;
  { const g = cvs.getContext('2d'), w = cvs.width / n; g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, cvs.width, 96);
    for (let i = 0; i < n; i++) { const lb = S.labels[i] || { n: i + 1, text: '' }, x = i * w;
      g.fillStyle = lb.tape || '#888'; g.fillRect(x + 2, 0, w - 4, 10);
      g.fillStyle = '#16171a'; g.font = `700 ${Math.round(w * 0.42)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(lb.n), x + w / 2, 34);
      g.font = `600 ${Math.round(w * 0.17)}px system-ui, sans-serif`; const words = String(lb.text || '').toUpperCase().split(/\s+/).filter(Boolean); let line = '', yy = 62;
      for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > w - 6 && line) { g.fillText(line, x + w / 2, yy); yy += Math.round(w * 0.19); line = wd; } else line = t; } if (line) g.fillText(line, x + w / 2, yy);
      g.fillStyle = '#5a5a58'; g.fillRect(x, 0, 1, 96); } }
  const tex = new THREE.CanvasTexture(cvs); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; disp.push(tex);
  { const pg = new THREE.PlaneGeometry(L - 0.06, 0.085);           // u runs along +z when its face looks at the operator
    // the cells run with the line numbers: cell i over line i's z (cells are evenly spaced, as the lines are)
    const p = pg.attributes.position, uv = pg.attributes.uv, za = S.z(0), zb = S.z(n - 1);
    pg.rotateY(D > 0 ? Math.PI / 2 : -Math.PI / 2); pg.rotateZ(D * -0.55);
    pg.translate(X(0.06), yL - 0.065, zc);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), u = ((z - za) / (zb - za) * (n - 1) + 0.5) / n; uv.setX(i, u); }
    const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide, color: 0xb4b2aa })); m.name = 'stagecraft: index strip'; m.userData.noCollide = true; group.add(m); mats.push(m.material); disp.push(pg); }
  // the arbor pit's guard: steel posts and a wire-mesh face (a drawn mesh, cut out by alpha)
  if (S.guard) {
    const gc = document.createElement('canvas'); gc.width = gc.height = 64; const g = gc.getContext('2d'); g.strokeStyle = '#9a9ea3'; g.lineWidth = 3;
    for (let k = -64; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); g.beginPath(); g.moveTo(k + 64, 0); g.lineTo(k, 64); g.stroke(); }
    const mt = new THREE.CanvasTexture(gc); mt.wrapS = mt.wrapT = THREE.RepeatWrapping; mt.repeat.set(L / 0.05, S.guard.h / 0.05); disp.push(mt);
    const pg = new THREE.PlaneGeometry(L, S.guard.h); pg.rotateY(Math.PI / 2); pg.translate(S.guard.x, F + S.guard.h / 2 + 0.1, zc);
    const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: mt, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide, color: 0x6c7075, toneMapped: false })); m.name = 'stagecraft: arbor guard'; m.userData.noCollide = true; group.add(m); mats.push(m.material); disp.push(pg);
    for (let z = z0; z <= z1 + 1e-6; z += L / Math.max(1, Math.round(L / 1.5))) statics.push(rbox(0.05, S.guard.h + 0.1, 0.05, 0.008, 0x2b2d31, S.guard.x, F + (S.guard.h + 0.1) / 2, z));
    statics.push(rbox(0.05, 0.05, L, 0.008, 0x2b2d31, S.guard.x, F + S.guard.h + 0.12, zc));
    statics.push(rbox(0.04, 0.16, L, 0.006, 0xc9a227, S.guard.x + 0.02 * D, F + 0.08, zc));   // the kick plate, yellow
  }
  let staticMesh = null;
  if (statics.length) { staticMesh = new THREE.Mesh(merge(statics), MAT()); staticMesh.name = 'stagecraft: rail'; staticMesh.userData.noCollide = true; group.add(staticMesh); mats.push(staticMesh.material); disp.push(staticMesh.geometry); }
  // THE ROPE LOCK: a cast body bolted to the rail's face, its cam lever (a bent bar and a rubber grip, on a boss), a safety ring
  const body = merge([
    rbox(0.075, 0.15, 0.065, 0.012, 0x7a2a1e, D * 0.0375, 0, 0),           // the casting (oxide red)
    rbox(0.012, 0.17, 0.075, 0.004, 0x5b2016, D * 0.006, 0, 0),             // its back plate on the rail
    cyl(0.016, 0.085, 0x8b8f94, 12).rotateX(Math.PI / 2).translate(D * 0.05, 0.055, 0),   // the lever's boss
    ...[-0.05, 0.05].map(y => cyl(0.006, 0.02, 0xb0b4b8, 8).rotateZ(Math.PI / 2).translate(D * 0.003, y, 0.025)),   // bolt heads
  ]);
  const locks = inst(body, n, 'rope locks');
  const lev = merge([
    rodG(new THREE.Vector3(0, 0, 0), new THREE.Vector3(D * 0.16, 0, 0), 0.0095, 0x1c1d20, 10),
    rodG(new THREE.Vector3(D * 0.16, 0, 0), new THREE.Vector3(D * 0.25, 0.035, 0), 0.0095, 0x1c1d20, 10),
    rodG(new THREE.Vector3(D * 0.2, 0.017, 0), new THREE.Vector3(D * 0.27, 0.044, 0), 0.016, 0xb23a26, 12),   // the grip
  ]);
  const levers = inst(lev, n, 'lock levers');
  const ring = bake(new THREE.TorusGeometry(0.03, 0.0055, 6, 18).rotateY(Math.PI / 2), 0xaeb2b7);
  const rings = inst(ring, n, 'safety rings');
  // THE LINES: the hand line (round rope, from the tension block through the lock to the head block), the purchase lines from
  // the arbor's top up to the head block and from the arbor's foot down to the tension block (stretched as the arbor runs)
  const rope = cyl(0.0095, 1, 0xb3ad9c, 8); rope.translate(0, 0.5, 0);
  const handLines = inst(rope, n, 'hand lines');
  const pTop = inst(rope.clone(), n, 'purchase lines (arbor to head block)');
  const pBot = inst(rope.clone(), n, 'purchase lines (tension block to arbor)');
  const tb = merge([rbox(0.08, 0.16, 0.07, 0.012, 0x3b3d41, 0, 0.08, 0), cyl(0.05, 0.03, 0x55585d, 16).rotateX(Math.PI / 2).translate(0, 0.09, 0)]);
  const blocks = inst(tb, n, 'tension blocks');
  const tape = cyl(0.0108, 0.04, 0xffffff, 10);
  const tapes = inst(tape, n * 3, 'trim tapes');
  // THE ARBOR: top and bottom plates, two rods, spreader plates; the bricks stacked on the bottom plate
  const AL = S.arbor.len;
  const arb = merge([
    rbox(0.17, 0.03, 0.13, 0.008, 0x4c4f54, 0, AL - 0.015, 0), rbox(0.17, 0.04, 0.13, 0.008, 0x4c4f54, 0, 0.02, 0),
    ...[-0.075, 0.075].map(x => { const g = cyl(0.009, AL, 0x6a6e73, 8); g.translate(x, AL / 2, 0); return g; }),
    ...[0.42, 0.84, 1.26].filter(y => y < AL - 0.1).map(y => rbox(0.16, 0.012, 0.11, 0.004, 0x5a5e63, 0, y, 0)),
    rbox(0.05, 0.06, 0.03, 0.006, 0x3b3d41, 0, AL + 0.03, 0), rbox(0.05, 0.06, 0.03, 0.006, 0x3b3d41, 0, -0.03, 0),   // the rope clevises
    ...[-0.07, 0.07].map(z => rbox(0.04, 0.05, 0.02, 0.005, 0x3b3d41, -D * 0.09, AL - 0.1, z)), ...[-0.07, 0.07].map(z => rbox(0.04, 0.05, 0.02, 0.005, 0x3b3d41, -D * 0.09, 0.1, z)),   // the guide shoes
  ]);
  const arbors = inst(arb, n, 'arbors');
  const brickH = 0.048, brickMax = Math.floor((AL - 0.1) / (brickH + 0.002));
  const brick = rbox(0.138, brickH, 0.105, 0.006, 0x5a5d62, 0, brickH / 2, 0);
  const bricks = inst(brick, n * brickMax, 'counterweight bricks');
  const counts = []; for (let i = 0; i < n; i++) counts.push(clamp(Math.round(S.bricks(i)), 2, brickMax));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
  const handX = X(0.07), lockFaceX = X(0.0);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const z = S.z(i);
    locks.setMatrixAt(i, m4.makeTranslation(lockFaceX + D * 0.08, yL, z));
    blocks.setMatrixAt(i, m4.makeTranslation(handX - D * 0.03, F + 0.30, z));
    handLines.setMatrixAt(i, m4.compose(v.set(handX, F + 0.42, z), q.identity(), s.set(1, S.head - F - 0.42, 1)));
    for (let k = 0; k < brickMax; k++) { bricks.setColorAt(i * brickMax + k, c.setScalar(0.78 + 0.3 * rnd()).multiply(new THREE.Color(k % 9 === 4 ? 0xb08a3a : 0xffffff))); }
    for (let k = 0; k < 3; k++) tapes.setColorAt(i * 3 + k, c.set((S.tapeCols || ['#e9e6dc', '#d23b2a', '#e0b520'])[k]));
  }
  for (const m of [locks, blocks, handLines]) m.instanceMatrix.needsUpdate = true;
  if (bricks.instanceColor) bricks.instanceColor.needsUpdate = true; if (tapes.instanceColor) tapes.instanceColor.needsUpdate = true;
  const state = [];                                                   // per line: what was last drawn
  // update line i: arborY its bottom, open (0 locked … 1 open), tapes: [y or null] ×3 (world y on the hand line)
  function setLine(i, arborY, open, tapeYs) {
    const st = state[i] || (state[i] = {}), z = S.z(i);
    if (st.a !== arborY) {
      st.a = arborY; const ax = S.arbor.x;
      arbors.setMatrixAt(i, m4.makeTranslation(ax, arborY, z));
      for (let k = 0; k < brickMax; k++) { if (k < counts[i]) m4.makeTranslation(ax, arborY + 0.04 + k * (brickH + 0.002), z); else m4.makeScale(0, 0, 0); bricks.setMatrixAt(i * brickMax + k, m4); }
      const top = arborY + AL + 0.06, hx = S.arbor.x + D * 0.0;
      pTop.setMatrixAt(i, m4.compose(v.set(hx, top, z), q.identity(), s.set(1, Math.max(0.02, S.head - top), 1)));
      pBot.setMatrixAt(i, m4.compose(v.set(hx, F + 0.36, z), q.identity(), s.set(1, Math.max(0.02, arborY - 0.06 - F - 0.36), 1)));
      arbors.instanceMatrix.needsUpdate = bricks.instanceMatrix.needsUpdate = pTop.instanceMatrix.needsUpdate = pBot.instanceMatrix.needsUpdate = true;
    }
    if (st.o !== open) {
      st.o = open; const a = (-0.42 + 1.55 * open) * D;   // the lever: down toward the operator locked, up open
      levers.setMatrixAt(i, m4.compose(v.set(lockFaceX + D * 0.08 + D * 0.05, yL + 0.055, z), q.setFromEuler(e.set(0, 0, a)), s.set(1, 1, 1)));
      const ringOn = open < 0.05;                                  // the ring over the lever's end when it is locked
      const rx = lockFaceX + D * 0.08 + D * 0.05 + D * 0.2 * Math.cos(-0.42), ry = yL + 0.055 + 0.2 * Math.sin(-0.42);
      rings.setMatrixAt(i, ringOn ? m4.makeTranslation(rx, ry, z) : m4.compose(v.set(X(0.09), yL - 0.12, z), q.identity(), s.set(1, 1, 1)));
      levers.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = true;
    }
    const tk = (tapeYs || []).join(',');
    if (st.t !== tk) {
      st.t = tk;
      for (let k = 0; k < 3; k++) { const y = tapeYs && tapeYs[k]; if (y == null || y < F + 0.45 || y > S.head - 0.1) m4.makeScale(0, 0, 0); else m4.makeTranslation(handX, y, z); tapes.setMatrixAt(i * 3 + k, m4); }
      tapes.instanceMatrix.needsUpdate = true;
    }
  }
  return {
    group, setLine, counts, brickMax, lockY: yL, handX, z0, z1,
    lockAt: (i, out) => (out || new THREE.Vector3()).set(lockFaceX + D * 0.14, yL + 0.04, S.z(i)),
    dispose() { group.removeFromParent(); disp.forEach(d => d.dispose()); mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); },
  };
}

/* ---------------------------------------------------------------- THE FLY ENGINE
   A line: { key, house, n, label, z, x0, x1, zs: [z0, z1] (its load fore and aft), drop (its load's bottom under the pipe), lo,
   hi (the pipe's limits: lo never lets the load through the deck), marks: [{ y, name, kind: 'low'|'high'|'spike'|'show' }],
   kg (out of balance: + pipe heavy), base (its hand speed, m/s), read() → the pipe's height in the scene now, apply(y, sway),
   wants: [{ name, y }] (show positions for cues), release() (the show has it back) }.
   State it keeps: y, v, hand (in hand: the show does not fight it), locked, drive (hold / to / give), sway, foul, heads. */
export class FlyEngine {
  constructor(o = {}) { this.lines = []; this.acc = o.acc || 0.9; this.speed = 1; this.log = []; this.heads = []; this.headsT = 0; this.people = o.people || (() => []); this.say = o.say || (() => {}); }
  add(L) {
    Object.assign(L, { y: L.read(), v: 0, hand: false, locked: true, drive: null, sway: 0, swayV: 0, foul: null, written: null, want: null, aLast: 0, heads: false, open: 0, wasMoving: false });
    L.want = L.y; this.lines.push(L); return L;
  }
  byKey(k) { return this.lines.find(l => l.key === k); }
  // the hand speed: a balanced set runs free at its base speed; out of balance it runs fast the heavy way and drags the other
  handSpeed(L, dir) { const kg = L.kg || 0, heavyDown = kg > 0; const easy = (dir < 0) === heavyDown; const f = 1 / (1 + Math.abs(kg) / 30); return (L.base || 1.0) * (easy ? 0.6 + 0.5 * (1 - f) + 0.4 * f : 0.25 + 0.75 * f); }
  take(L, why) { if (!L.hand) { L.hand = true; L.written = null; L.y = L.read(); L.v = 0; this.note(L, why || 'taken in hand'); } }
  note(L, s) { this.log.unshift(`${L.n} ${L.label}: ${s}`); if (this.log.length > 30) this.log.length = 30; }
  unlock(L) { this.take(L, 'unlocked at the rail'); L.locked = false; }
  lock(L) { L.locked = true; L.drive = null; this.note(L, 'locked'); }
  hold(L, dir, fresh) { if (L.locked) return false; L.drive = { mode: 'hold', dir, pass: fresh ? L.y : null }; return true; }
  release(L) { if (L.drive && L.drive.mode === 'hold') L.drive = null; }
  run(L, y, speed) { this.take(L, 'run from the panel'); L.locked = false; L.drive = { mode: 'to', y: clamp(y, L.lo, L.hi), speed: speed || this.speed * (L.base || 1) }; }
  stop(L) { if (L.drive) L.drive = { mode: 'to', y: L.y + Math.sign(L.v) * L.v * L.v / (2 * this.acc), speed: Math.abs(L.v) + 0.01, stop: true }; }
  giveBack(L, speed) { if (!L.hand) return; L.locked = false; L.drive = { mode: 'give', speed: speed || 1.0 }; this.note(L, 'given back to the show'); }
  giveBackAll(speed) { let n = 0; for (const L of this.lines) if (L.hand) { this.giveBack(L, speed); n++; } return n; }
  inHand() { return this.lines.filter(l => l.hand); }
  marksOf(L) { const m = [{ y: L.lo, name: 'low limit', kind: 'low' }, { y: L.hi, name: 'high limit', kind: 'high' }, ...(L.marks || [])]; return m.filter(k => k.y >= L.lo - 1e-6 && k.y <= L.hi + 1e-6).sort((a, b) => a.y - b.y); }
  // the next mark the line would come to going dir, past `pass` (the mark it set off from on a fresh pull)
  nextMark(L, dir, pass) { let best = null; for (const k of this.marksOf(L)) { const d = (k.y - L.y) * dir; if (d < -1e-4) continue; if (pass != null && Math.abs(k.y - pass) < 0.004) continue; if (d < 0.0015 && L.v * dir <= 1e-3 && pass == null) continue; if (!best || d < (best.y - L.y) * dir) best = k; } return best; }
  // what this line's load would foul at height y: a neighbour whose load stands in its path fore and aft and in its height
  fouls(L, y) {
    const a0 = y - L.drop, a1 = y + 0.05;
    for (const M of this.lines) {
      if (M === L || M.house !== L.house || M.zs[1] < L.zs[0] + 0.005 || M.zs[0] > L.zs[1] - 0.005) continue;
      if (M.x1 < L.x0 || M.x0 > L.x1) continue;
      const b0 = M.y - M.drop, b1 = M.y + 0.05;
      if (a0 < b1 && a1 > b0) return M;
    }
    return null;
  }
  // where this line would stop for a neighbour's load, each way from where it is: { up: { M, y } | null, down: … } (the pipe's
  // height it would stop at; y between lo and hi). The panel shows it before anyone runs the line: "fouled by … at …"
  path(L) {
    let up = null, down = null;
    for (const M of this.lines) {
      if (M === L || M.house !== L.house || M.zs[1] < L.zs[0] + 0.005 || M.zs[0] > L.zs[1] - 0.005 || M.x1 < L.x0 || M.x0 > L.x1) continue;
      const f0 = M.y - M.drop - 0.05, f1 = M.y + 0.05 + L.drop;      // L's pipe in (f0, f1): the loads meet
      if (f0 >= L.y - 1e-4 && f0 < L.hi - 1e-3 && (!up || f0 < up.y)) up = { M, y: f0 };
      if (f1 <= L.y + 1e-4 && f1 > L.lo + 1e-3 && (!down || f1 > down.y)) down = { M, y: f1 };
    }
    return { up, down };
  }
  // one line, one step (dt s): the show's followed, or the hands' run → whether it moved
  one(L, dt) {
    {
      if (!L.hand) {                                             // the show's: follow what it does (its sway only drawn while it is ours)
        const y = L.read(); L.v = dt > 0 ? (y - L.y) / dt : 0; L.y = y; L.want = y; return false;
      }
      // in hand: did the show write it since we last did? then that is where it wants it now
      const r = L.read(); if (L.written != null && Math.abs(r - L.written) > 1e-5) L.want = r;
      const D = L.drive; let vt = 0, cap = Infinity;
      if (D && D.mode === 'hold') {
        const sp = this.handSpeed(L, D.dir), mk = D.at ? null : this.nextMark(L, D.dir, D.pass);
        vt = D.at ? 0 : D.dir * sp;
        if (mk) { const dist = Math.abs(mk.y - L.y); cap = Math.sqrt(2 * this.acc * 0.85 * dist); if (dist < 0.003 && Math.abs(L.v) < 0.05) { L.y = mk.y; L.v = 0; vt = 0; D.at = mk; this.note(L, `at ${mk.name}`); } }
      } else if (D && (D.mode === 'to' || D.mode === 'give')) {
        const ty = D.mode === 'give' ? clamp(L.want, L.lo, L.hi) : D.y, dist = ty - L.y;
        const sp = Math.min(D.speed, this.handSpeed(L, Math.sign(dist) || 1) * (D.mode === 'to' ? this.speed : 1) + (D.mode === 'give' ? 0.4 : 0));
        vt = Math.sign(dist) * Math.min(sp, Math.sqrt(2 * this.acc * 0.85 * Math.abs(dist)));
        if (Math.abs(dist) < 0.002 && Math.abs(L.v) < 0.06) {
          L.y = ty; L.v = 0; vt = 0;
          if (D.mode === 'give') { L.hand = false; L.drive = null; L.locked = true; L.apply(L.y, 0); L.sway = L.swayV = 0; L.written = null; if (L.release) L.release(); return true; }
          L.drive = null;
        }
      }
      if (Math.abs(vt) > cap) vt = Math.sign(vt) * cap;
      // ease: the velocity approaches what the hands want at the line's acceleration
      const dv = clamp(vt - L.v, -this.acc * dt, this.acc * dt), a = dt > 0 ? dv / dt : 0; L.v += dv;
      let ny = L.y + L.v * dt;
      if (ny < L.lo) { ny = L.lo; L.v = 0; } if (ny > L.hi) { ny = L.hi; L.v = 0; }
      const f = L.v ? this.fouls(L, ny) : null;
      if (f && !this.fouls(L, L.y)) { ny = L.y; L.v = 0; if (!L.foul) this.say(`Line ${L.n} stopped at ${ftIn(L.y - (L.deck || 0))}: fouled by ${f.label} (line ${f.n})`); L.foul = f; if (D && D.mode !== 'hold') L.drive = null; } else if (!L.v) L.foul = f;
      else L.foul = null;
      // the sway: a pendulum the length of its load, pushed by the change of speed, settling (ζ 0.06)
      const len = Math.max(1.2, L.drop * 0.6 + 1), w = Math.sqrt(9.81 / len);
      L.swayV += (-w * w * L.sway - 2 * 0.06 * w * L.swayV - a * 0.35 / len) * dt; L.sway += L.swayV * dt; L.sway = clamp(L.sway, -0.05, 0.05);
      if (Math.abs(L.sway) < 1e-5 && Math.abs(L.swayV) < 1e-5) L.sway = L.swayV = 0;
      const moved = Math.abs(ny - L.y) > 1e-7 || L.sway !== 0;
      L.y = ny; L.apply(L.y, L.sway); L.written = L.read();
      L.open += ((L.locked ? 0 : 1) - L.open) * Math.min(1, dt * 8); if (Math.abs(L.open - (L.locked ? 0 : 1)) < 0.01) L.open = L.locked ? 0 : 1;
      return moved;
    }
  }
  step(dt) {
    let any = false;
    for (const L of this.lines) if (this.one(L, dt)) any = true;
    // HEADS: anyone under a moving load, four times a second
    this.headsT -= dt;
    if (this.headsT <= 0) {
      this.headsT = 0.25; this.heads = [];
      const mov = this.lines.filter(l => Math.abs(l.v) > 0.02);
      if (mov.length) { const P0 = this.people(), m = new THREE.Matrix4(), v = new THREE.Vector3(); for (const L of mov) { let P = P0; if (L.frame) { m.copy(L.frame.matrixWorld).invert(); P = P0.map(p => { v.set(p.x, p.y, p.z).applyMatrix4(m); return { x: v.x, y: v.y, z: v.z, who: p.who }; }); } const who = P.filter(p => p.x > L.x0 - 0.3 && p.x < L.x1 + 0.3 && p.z > L.zs[0] - 0.6 && p.z < L.zs[1] + 0.6 && p.y < L.y - L.drop + 0.2 && p.y > L.y - L.drop - 6); L.heads = who.length > 0; if (L.heads) this.heads.push({ L, who }); } }
      for (const L of this.lines) if (!mov.includes(L)) L.heads = false;
    }
    return any;
  }
}

/* ---------------------------------------------------------------- THE PROPS ENGINE
   A prop: { key, house, name, obj (the Object3D that is moved), kind: 'carry' | 'push', box (its local box, in obj's frame),
   read() (its pose in the scene: { p: Vector3 world, yaw }), apply(p, yaw) (put it there), release() }.
   The page gives the engine its floor (floorAt(x, z, fromY) → y | null) and the player. In hand: the show does not snatch it. */
export class PropEngine {
  constructor(o) { this.props = []; this.floorAt = o.floorAt; this.say = o.say || (() => {}); this.held = null; this.spikes = []; this.log = []; this.box = new THREE.Box3(); this.edge = o.edge || 0.2; this.drop = o.drop || 0.55; }
  add(P) { Object.assign(P, { hand: false, written: null, want: null, glide: null, lift: null }); const r = P.read(); P.want = { p: r.p.clone(), yaw: r.yaw }; this.props.push(P); return P; }
  byKey(k) { return this.props.find(p => p.key === k); }
  note(P, s) { this.log.unshift(`${P.name}: ${s}`); if (this.log.length > 30) this.log.length = 30; }
  inHand() { return this.props.filter(p => p.hand); }
  // the corners of its footprint at p, yaw (world)
  foot(P, p, yaw, out = []) { const b = P.box, c = Math.cos(yaw), s = Math.sin(yaw); out.length = 0; for (const [x, z] of [[b.min.x, b.min.z], [b.max.x, b.min.z], [b.min.x, b.max.z], [b.max.x, b.max.z], [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2]]) out.push([p.x + c * x + s * z, p.z - s * x + c * z]); return out; }
  // where it would stand at (x, z) dropped from y: the highest floor under its footprint, or null (off an edge, uneven, too far down)
  rest(P, p, yaw, fromY) {
    const pts = this.foot(P, p, yaw), hs = [];
    for (const [x, z] of pts) { const h = this.floorAt(x, z, fromY); if (h == null) return { ok: false, why: 'nothing under it there' }; hs.push(h); }
    const top = Math.max(...hs), low = Math.min(...hs);
    if (top - low > this.edge) return { ok: false, why: top - low > 0.5 ? 'it would hang off an edge' : 'the floor is uneven there' };
    return { ok: true, y: top - P.box.min.y };
  }
  take(P) { if (!P.hand) { P.hand = true; P.written = null; const r = P.read(); P.want = { p: r.p.clone(), yaw: r.yaw }; this.note(P, 'in hand'); } }
  giveBack(P, sec = 1.2) { if (!P.hand) return; const r = P.read(); P.glide = { t: 0, sec, p0: r.p.clone(), y0: r.yaw }; if (this.held === P) this.held = null; this.note(P, 'put back'); }
  giveBackAll(sec) { let n = 0; for (const P of this.props) if (P.hand) { this.giveBack(P, sec); n++; } return n; }
  step(dt) {
    let any = false;
    for (const P of this.props) {
      if (!P.hand) continue;
      const r = P.read();
      if (P.written && (r.p.distanceToSquared(P.written.p) > 1e-8 || Math.abs(r.yaw - P.written.yaw) > 1e-5)) P.want = { p: r.p.clone(), yaw: r.yaw };   // the show moved it: where it wants it now
      let p = P.pose ? P.pose.p : r.p, yaw = P.pose ? P.pose.yaw : r.yaw;
      if (P.lift && P.lift.y0 != null) { const ly = P.lift.y(); p = p.clone(); p.y = P.lift.at + (ly - P.lift.y0); }   // on the pit lift: rides it
      if (P.glide) {
        const G = P.glide; G.t += dt; const k = Math.min(1, G.t / G.sec), e = k * k * (3 - 2 * k);
        p = G.p0.clone().lerp(P.want.p, e); let dy = P.want.yaw - G.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw = G.y0 + dy * e;
        if (k >= 1) { P.glide = null; P.hand = false; P.pose = null; P.lift = null; P.apply(P.want.p, P.want.yaw); P.written = null; if (P.release) P.release(); any = true; continue; }
      }
      P.apply(p, yaw); const w = P.read(); P.written = { p: w.p.clone(), yaw: w.yaw }; any = true;
    }
    return any;
  }
}

/* ---------------------------------------------------------------- THE PANELS (DOM; one style) */
const CSS = `
.sc-panel{position:absolute;z-index:30;background:rgba(18,19,22,.94);color:#e8e6e0;font:12px/1.35 system-ui,sans-serif;border:1px solid #3a3c42;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.5);}
.sc-panel h3{margin:0;padding:6px 10px;font-size:13px;background:#26272c;border-radius:6px 6px 0 0;display:flex;gap:8px;align-items:center;cursor:move}
.sc-panel h3 .x{margin-left:auto;cursor:pointer;border:0;background:none;color:#ccc;font-size:15px}
.sc-panel .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid #303238}
.sc-panel button{background:#33353b;color:#eee;border:1px solid #4a4d55;border-radius:3px;padding:2px 7px;font:inherit;cursor:pointer}
.sc-panel button:hover{background:#40434a}.sc-panel button.on{background:#7a5c18;border-color:#b58b2a}
.sc-panel select,.sc-panel input[type=range]{font:inherit;max-width:118px}
.sc-panel table{border-collapse:collapse;width:100%}
.sc-panel td,.sc-panel th{padding:2px 5px;border-bottom:1px solid #2a2c31;white-space:nowrap;text-align:left}
.sc-panel th{position:sticky;top:0;background:#1d1e22;font-weight:600}
.sc-panel tr.hand td{background:rgba(150,110,30,.18)} .sc-panel tr.warn td{background:rgba(170,40,30,.35)}
.sc-panel .scroll{max-height:56vh;overflow:auto}
.sc-panel .lbl{max-width:210px;overflow:hidden;text-overflow:ellipsis}
.sc-panel .h{font-variant-numeric:tabular-nums;min-width:56px;display:inline-block;text-align:right}
.sc-panel .msg{padding:4px 10px;color:#f0c060;min-height:16px}
.sc-heads{position:absolute;left:50%;top:22%;transform:translateX(-50%);z-index:31;font:800 44px/1 system-ui,sans-serif;color:#ffcc33;text-shadow:0 0 8px #000,0 2px 0 #000;letter-spacing:.06em;pointer-events:none}
.sc-look{position:absolute;left:50%;top:calc(50% + 22px);transform:translateX(-50%);z-index:29;font:600 13px/1.2 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.55);padding:3px 8px;border-radius:3px;pointer-events:none;white-space:nowrap}
`;
export function installCss() { if (document.getElementById('sc-css')) return; const s = document.createElement('style'); s.id = 'sc-css'; s.textContent = CSS; document.head.appendChild(s); }
export function panel(id, title, x, y, w) {
  installCss();
  let el = document.getElementById(id); if (el) return el;
  el = document.createElement('div'); el.id = id; el.className = 'sc-panel'; el.hidden = true; el.style.left = x + 'px'; el.style.top = y + 'px'; if (w) el.style.width = w + 'px';
  el.innerHTML = `<h3><span>${title}</span><button class="x" title="Close">✕</button></h3><div class="body"></div>`;
  el.querySelector('.x').addEventListener('click', () => { el.hidden = true; });
  const h = el.querySelector('h3'); let d = null;
  h.addEventListener('pointerdown', e => { if (e.target.closest('.x')) return; d = { x: e.clientX - el.offsetLeft, y: e.clientY - el.offsetTop }; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', e => { if (d) { el.style.left = (e.clientX - d.x) + 'px'; el.style.top = (e.clientY - d.y) + 'px'; } });
  h.addEventListener('pointerup', () => { d = null; });
  for (const ev of ['keydown', 'keyup']) el.addEventListener(ev, e => { if (/^(INPUT|SELECT)$/.test(e.target.tagName)) e.stopPropagation(); });
  (document.getElementById('stage') || document.body).appendChild(el);
  return el;
}

/* THE FLY PANEL: every line set of the house the camera is in, a row each — its number, what hangs on it, its height now (feet
   and inches), In / Out / Stop / to a trim, the show's positions where the show gives them, in hand or the show's, give back;
   a group (the ticked rows) run together; the speed for panel runs. opts: { house() → key, houseName(key), lines(key) } */
export function flyPanel(E, o) {
  const el = panel('sc-flys', 'Flys — the fly rail', 12, 64, 760), body = el.querySelector('.body');
  body.innerHTML = `<div class="bar"><span class="where"></span>
    <label title="Speed of the runs started here (a fly person's hands): ×1 is a steady 1 m/s on a balanced set">Speed <input class="sp" type="range" min="0.2" max="2" step="0.05" value="1"> <span class="spv">×1.00</span></label>
    <span>Ticked:</span><button data-g="in">In</button><button data-g="out">Out</button><button data-g="stop">Stop</button><select class="gt"><option value="">to…</option><option value="low">low trim</option><option value="high">high trim</option><option value="show">show position now</option></select>
    <button class="gb" title="Every line in hand goes back to where the show wants it now, at fly speed">Give all back to the show</button><button class="none">Untick</button></div>
    <div class="msg"></div><div class="scroll"><table><thead><tr><th></th><th>#</th><th>On it</th><th>Height</th><th></th><th>Run</th><th>Show position for cue…</th><th></th></tr></thead><tbody></tbody></table></div>`;
  const tb = body.querySelector('tbody'), msg = body.querySelector('.msg'), sp = body.querySelector('.sp'), spv = body.querySelector('.spv'), where = body.querySelector('.where');
  sp.addEventListener('input', () => { E.speed = +sp.value; spv.textContent = '×' + E.speed.toFixed(2); });
  const ticked = new Set(); let built = null, rows = new Map();
  const trimY = (L, w) => { const m = E.marksOf(L); if (w === 'low') return (m.find(k => k.kind === 'low' && k.name !== 'low limit') || m[0]).y; if (w === 'high') return (m.slice().reverse().find(k => k.kind === 'high' && k.name !== 'high limit') || m[m.length - 1]).y; if (w === 'show') return L.want; return +w; };
  const act = (L, a, v) => {
    if (a === 'in') E.run(L, trimY(L, 'low')); else if (a === 'out') E.run(L, trimY(L, 'high'));
    else if (a === 'stop') E.stop(L); else if (a === 'give') E.giveBack(L); else if (a === 'to' && v !== '') E.run(L, v === 'show' ? L.want : +v);
  };
  body.querySelector('.gb').addEventListener('click', () => { const n = E.giveBackAll(); msg.textContent = n ? `${n} line${n > 1 ? 's' : ''} going back to the show at fly speed` : 'Nothing is in hand'; });
  body.querySelector('.none').addEventListener('click', () => { ticked.clear(); for (const r of rows.values()) r.cb.checked = false; });
  body.querySelectorAll('[data-g]').forEach(b => b.addEventListener('click', () => { const ls = [...ticked].map(k => E.byKey(k)).filter(Boolean); if (!ls.length) { msg.textContent = 'Tick the lines to run together first'; return; } ls.forEach(L => act(L, b.dataset.g)); msg.textContent = `${b.dataset.g === 'stop' ? 'Stopping' : 'Running'} ${ls.map(L => L.n).join(', ')}`; }));
  body.querySelector('.gt').addEventListener('change', e => { const v = e.target.value; e.target.value = ''; const ls = [...ticked].map(k => E.byKey(k)).filter(Boolean); ls.forEach(L => E.run(L, trimY(L, v))); msg.textContent = ls.length ? `Running ${ls.map(L => L.n).join(', ')} to ${v === 'show' ? 'the show\'s position now' : v + ' trim'}` : 'Tick the lines to run together first'; });
  function build(house) {
    tb.innerHTML = ''; rows = new Map(); built = house;
    const ls = E.lines.filter(L => L.house === house);
    where.textContent = ls.length ? `${o.houseName(house)} · ${ls.length} line sets` : `${o.houseName(house)}: no fly system here`;
    for (const L of ls) {
      const tr = document.createElement('tr');
      const marks = E.marksOf(L);
      const opts = ['<option value="">to…</option>', ...marks.map(k => `<option value="${k.y}">${k.name} (${ftIn(k.y - (L.deck || 0))})</option>`)].join('');
      const shows = (L.wants || []).length ? ['<option value="">cue…</option>', ...L.wants.map(w => `<option value="${w.y}">${w.name} — ${ftIn(w.y - (L.deck || 0))}</option>`)].join('') : '';
      tr.innerHTML = `<td><input type="checkbox"></td><td>${L.n}</td><td class="lbl" title="${L.label}">${L.label}</td><td><span class="h"></span></td><td class="st"></td>
        <td><button data-a="in" title="In to its low trim">In</button><button data-a="out" title="Out to its high trim">Out</button><button data-a="stop">Stop</button><select class="to">${opts}</select></td>
        <td>${shows ? `<select class="cue">${shows}</select>` : '<span style="color:#777">—</span>'}</td><td><button data-a="give" title="Give this line back to the show: it flies to where the show wants it now">Give back</button></td>`;
      const cb = tr.querySelector('input'); cb.checked = ticked.has(L.key); cb.addEventListener('change', () => { if (cb.checked) ticked.add(L.key); else ticked.delete(L.key); });
      tr.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => act(L, b.dataset.a)));
      tr.querySelector('.to').addEventListener('change', e => { act(L, 'to', e.target.value); e.target.value = ''; });
      const cs = tr.querySelector('.cue'); if (cs) cs.addEventListener('change', e => { if (e.target.value !== '') E.run(L, +e.target.value); e.target.value = ''; });
      tb.appendChild(tr); rows.set(L.key, { tr, h: tr.querySelector('.h'), st: tr.querySelector('.st'), cb, L, last: '' });
    }
  }
  let acc = 0;
  return {
    el, msg: s => { msg.textContent = s; },
    open(v) { el.hidden = v === undefined ? !el.hidden : !v; if (!el.hidden) build(o.house()); },
    tick(dt) {
      if (el.hidden) return; const h = o.house(); if (h !== built) build(h);
      if ((acc += dt) < 0.15) return; acc = 0;
      for (const r of rows.values()) {
        const L = r.L, pa = E.path(L), fo = (k, a) => a ? ` · ${k} fouled by ${a.M.label.replace(/ \(The Understudy\)| \(Beetlejuice.*\)/, '')} at ${ftIn(a.y - (L.deck || 0))}` : '';
        const s = `${ftIn(L.y - (L.deck || 0))}|${L.hand}|${L.locked}|${L.v.toFixed(2)}|${L.heads}|${!!L.foul}|${pa.up && pa.up.M.n}:${pa.up && pa.up.y.toFixed(2)}|${pa.down && pa.down.M.n}:${pa.down && pa.down.y.toFixed(2)}`;
        if (s === r.last) continue; r.last = s; r.h.textContent = ftIn(L.y - (L.deck || 0));
        r.st.textContent = (L.heads ? '⚠ HEADS — someone under it · ' : '') + (L.foul ? `⚠ stopped: fouled by ${L.foul.label} (line ${L.foul.n}) · ` : '') + (L.hand ? (L.locked ? 'in hand, locked' : Math.abs(L.v) > 0.01 ? (L.v > 0 ? 'in hand ▲ out' : 'in hand ▼ in') : 'in hand, unlocked') : 'the show\'s') + fo('▲ out', pa.up) + fo('▼ in', pa.down);
        r.st.title = r.st.textContent;
        r.tr.className = L.heads || L.foul ? 'warn' : L.hand ? 'hand' : '';
      }
    },
  };
}
