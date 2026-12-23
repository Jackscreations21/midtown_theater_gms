// ROOM 7: THE TIME LOCK. The strongroom of a small-town bank, a Friday evening in 1934: engine-turned steel over a cream
// marble dado, brass numbers, green glass shades. Built to docs/escape-rooms/room-module.md from rooms.json's entry; the
// room's page is docs/escape-rooms/rooms/07-the-time-lock.md (it gives every answer away).
// Everything is modelled as you would look at it: +x to your right, +z toward you, y up from the item's foot.
export const meta = { number: 7, id: '07-the-time-lock', version: 1 };

const STEEL = '#b9bec2', STEELD = '#7e868c', STEELB = '#4a5056', OX = '#6b2326', MARBLE = '#e8e1d2', BRASS = '#c0973f', BRASSD = '#8a6a2a', GREEN = '#2c5140',
  WAL = '#6d4024', WALD = '#472818', INK = '#1d1a18', PAPER = '#efe6cf';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (k, a, b) => clamp((k - a) / (b - a)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', CIPHER = 'ZLCLU IHYZ';
const back = (s, n) => [...s].map(c => (c === ' ' ? ' ' : ALPHA[(ALPHA.indexOf(c) - n + 26) % 26])).join('');

// ---- THE PAPERS: every clue drawn from here, on the wall and large on the player's screen
const RULES = ['We close Friday five p.m. We open Monday eight a.m. sharp.', 'Hats are not worn before the vault.', 'An error is a number too.', 'No pipe, cigar or lucifer past the gate.',
  'Two keys, two people, one moment.', 'A drawer left open is a question left unanswered.', 'Everything has its turn.', 'Listen before you pull.'];
const LEDGERS = [
  ['Received of the miller, forty', 'Clerks must pull the blind at noon', 'Always close the gate behind you', 'Eleven dollars, short by a dime'],
  ['Paid to cash, eleven even', 'Open no window after dark', 'Count silver twice, then again', 'Mr Doyle has the other pen'],
  ['Count the coin before you sign', 'Book keeping is a quiet art', 'Ink is not free of charge', 'Nine sacks, sealed and weighed'],
  ['Mind that step by the grille', 'No dogs in the strongroom', 'Lamp wicks, forty cents a box', 'Carried forward, with regret'],
];
// R. M. Quill, in a clerk's hand. q open: the Q's bowl does not close; sq: the dot on the i is square; cross: a bar through the double l
function signature(g, x, y, s, { open, sq, cross, slope = 0.18, wob = 0 }) {
  g.save(); g.translate(x, y); g.transform(1, 0, -slope, 1, 0, 0); g.scale(s, s); g.strokeStyle = g.fillStyle = '#1c2440'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
  const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 6) g.bezierCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5]); g.stroke(); };
  const dot = (a, b, r = 2.4) => { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); };
  // R.
  L(4, 0, 6, -20, 10, -40, 14, -52); L(4, -44, 14, -60, 40, -60, 34, -42, 30, -30, 16, -28, 12, -28, 22, -26, 26, -6, 38, 0); dot(45, -1);
  // M.
  L(58, 0, 62, -20, 66, -40, 70, -52, 72, -36, 74, -22, 78, -14, 84, -28, 92, -42, 98, -52, 98, -34, 96, -14, 104, 0); dot(112, -1);
  // Q: an oval that does or does not close, and its tail
  g.beginPath(); if (open) g.ellipse(150, -27, 22 + wob, 27, 0, -1.05, 4.35); else g.ellipse(150, -27, 22 + wob, 27, 0, 0, TAU); g.stroke();
  L(140, -8, 152, -16, 160, 6, 178, 0);
  // u i l l
  L(178, 0, 184, -10, 186, -20, 188, -26, 184, -10, 184, 0, 192, 0, 200, 0, 204, -14, 206, -26, 202, -8, 204, 0, 212, 0);
  L(212, 0, 218, -10, 220, -20, 221, -26, 217, -10, 217, 0, 226, 0);
  if (sq) g.fillRect(219, -41, 7, 7); else dot(222.5, -37.5, 3.4);
  L(226, 0, 240, -14, 252, -52, 244, -58, 234, -58, 232, -10, 240, 0); L(240, 0, 256, -14, 268, -52, 260, -58, 250, -58, 248, -10, 262, 0, 270, 2, 280, -6, 290, -12);
  if (cross) L(230, -30, 244, -34, 262, -34, 276, -32);
  g.restore();
}
const SIGS = [
  { open: false, sq: true, cross: true }, { open: true, sq: false, cross: true }, { open: true, sq: true, cross: false },
  { open: true, sq: true, cross: true }, { open: false, sq: false, cross: true, slope: 0.3 }, { open: false, sq: true, cross: false, slope: 0.04, wob: 3 },
];
const card = (g, w, h, c = PAPER) => { g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,60,20,.35)'; g.lineWidth = Math.max(1, w / 160); g.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92); };
const stain = (g, x, y, r) => { g.strokeStyle = 'rgba(120,80,30,.16)'; g.lineWidth = r * 0.12; g.beginPath(); g.arc(x, y, r, 0.3, 5.6); g.stroke(); };

// ---- ONE MESH A MATERIAL FOR EVERY ITEM, MOVING PARTS INCLUDED. The parts are made as ordinary pivots; once the prints are in, each item's
// meshes are joined into one a material and the pivots stay as empty nodes. When a node moves, or is hidden, its own vertices are written
// again (only then), so a room with a hundred moving parts is still a few dozen draws. A node with userData.live keeps its own mesh.
function joiner(THREE, kit, fold) {
  const rigs = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), SKIP = new Set(['contact', 'screen', 'pool', 'beam', 'smoke', 'lamps', 'halos']);
  const isLive = (o, root) => { for (; o && o !== root; o = o.parent) if (o.userData.live) return true; return false; };
  // a control whose object has no box of its own to look at gets one round its drawn parts
  function hits(objects) {
    for (const o of new Set(objects)) {
      let has = false; o.traverse(m => { if (m.userData.hit) has = true; }); if (has) continue;
      o.updateWorldMatrix(true, true); const B = new THREE.Box3(), inv = o.matrixWorld.clone().invert(), s = new THREE.Vector3(), c = new THREE.Vector3();
      o.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) B.expandByPoint(v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); });
      if (B.isEmpty()) continue; B.getSize(s); B.getCenter(c); kit.hit(o, [Math.max(0.08, s.x), Math.max(0.08, s.y), Math.max(0.08, s.z)], [c.x, c.y, c.z]);
    }
  }
  function sync(R) {
    for (const n of R.nodes) {
      const o = n.o; if (o.matrixAutoUpdate) o.updateMatrix(); if (n.up) n.rel.multiplyMatrices(n.up.rel, o.matrix); else n.rel.copy(o.matrix); n.vis = o.visible && (!n.up || n.up.vis);
      const e = n.rel.elements, w = n.was; let same = w[16] === (n.vis ? 1 : 0); if (same && n.vis) for (let i = 0; i < 16; i++) if (e[i] !== w[i]) { same = false; break; }
      if (same) continue; for (let i = 0; i < 16; i++) w[i] = e[i]; w[16] = n.vis ? 1 : 0; const N = nm.setFromMatrix4(n.rel).elements;
      for (const P of n.parts) {
        const p = P.A.position.array, q = P.A.normal.array, a = P.p, b = P.q; let j = P.i0 * 3;
        for (let i = 0; i < P.n * 3; i += 3, j += 3) {
          if (!n.vis) { p[j] = e[12]; p[j + 1] = e[13]; p[j + 2] = e[14]; continue; }
          const x = a[i], y = a[i + 1], z = a[i + 2], u = b[i], s = b[i + 1], t = b[i + 2];
          p[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; p[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; p[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          q[j] = N[0] * u + N[3] * s + N[6] * t; q[j + 1] = N[1] * u + N[4] * s + N[7] * t; q[j + 2] = N[2] * u + N[5] * s + N[8] * t;
        }
        for (const k of ['position', 'normal']) { if (R.drawn && P.A[k].addUpdateRange) { if (P.A[k].updateRanges.length > 99) P.A[k].clearUpdateRanges(); P.A[k].addUpdateRange(P.i0 * 3, P.n * 3); } P.A[k].needsUpdate = true; }
      }
    }
  }
  function join(root, own = {}) {
    const by = new Map(), nodes = new Map(), take = [], R = { root, nodes: [], drawn: false };
    const node = o => { if (o === root) return null; if (nodes.has(o)) return nodes.get(o); const up = node(o.parent), n = { o, up, rel: new THREE.Matrix4(), was: new Float64Array(17).fill(NaN), vis: true, parts: [] }; nodes.set(o, n); R.nodes.push(n); return n; };
    root.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.userData.hit || SKIP.has(m.name) || isLive(m, root)) return; const k = m.material.userData && m.material.userData.key; if (k && kit.mat[k] === m.material) take.push([m, own[k] || fold[k] || k]); });
    for (const [m, k] of take) { if (!by.has(k)) by.set(k, []); by.get(k).push([m, node(m.parent)]); }
    for (const [k, list] of by) {
      const n = list.reduce((a, [m]) => a + m.geometry.attributes.position.count, 0), g = new THREE.BufferGeometry(), A = {}; let i0 = 0;
      for (const [q, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(q, A[q] = new THREE.BufferAttribute(new Float32Array(n * s), s));
      for (const [m, nd] of list) { const a = m.geometry.attributes, c = a.position.count; A.uv.array.set(a.uv.array, i0 * 2); A.color.array.set(a.color.array, i0 * 3); nd.parts.push({ A, i0, n: c, p: a.position.array, q: a.normal.array }); i0 += c; m.removeFromParent(); m.geometry.deleteAttribute('uv'); m.geometry.deleteAttribute('color'); }
      const x = new THREE.Mesh(kit.keep(g), kit.mat[k]); x.name = 'joined: ' + k; x.userData.esc = x.userData.noCollide = true; x.renderOrder = k === 'print' ? 2 : k === 'glass' || k === 'water' ? 4 : 0;
      x.onBeforeRender = () => { R.drawn = true; }; root.add(x);
    }
    sync(R); for (const m of root.children) if (m.name.startsWith('joined: ')) { m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 0.6; } rigs.push(R);
  }
  return { hits, join, sync() { for (const R of rigs) sync(R); } };
}

export async function build(ctx) {
  const { THREE, kit, game, data } = ctx, full = !!ctx.detail, F = kit.font, ease = kit.ease;
  const M = 'steel';
  const J = joiner(THREE, kit, full ? { velvet: 'card', fabric: 'card', leather: 'card', rubber: 'card', paper: 'card', gold: M } : { velvet: 'gloss', leather: 'gloss', wood: 'gloss', walnut: 'gloss', rubber: 'gloss', paper: 'gloss', card: 'gloss', fabric: 'gloss', gold: 'gloss', metal: 'gloss', iron: 'gloss', stone: 'gloss', steel: 'gloss' });
  // a glass or a bulb that brightens by itself: a clone of the material, on its own small mesh
  const glowing = (parent, p, key, q, fn) => { const m = kit.material(key, q), g = kit.pivot(parent, p, fn, 'glowing', { [key]: m }); g.userData.live = true; return { group: g, set: o => m.set(o) }; };
  const bulb = (parent, pts, r, c) => { const g = glowing(parent, [0, 0, 0], 'glow', { c, glow: 0.1 }, b => pts.forEach(p => b.sphere('glow', r, p, { c: '#ffffff' }))); return { set: (i, k) => g.set({ glow: 0.12 + 1.5 * k }) }; };
  kit.printPage(2048);
  const txt = (g, s, x, y, px, { f = F.serif, c = INK, a = 'center', b = '' } = {}) => { g.font = `${b} ${px}px ${f}`.trim(); g.fillStyle = c; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(s, x, y); };

  // ---- THE PRINT PAGE
  const plate = (name, w, h, lines, { bg = '#d9b45c', c = '#2a1d08', f = F.serif, px } = {}) => kit.print(name, w, h, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, '#' + new THREE.Color(bg).multiplyScalar(0.7).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = c; g.globalAlpha = 0.6; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); g.globalAlpha = 1;
    const p = px || h / (lines.length + 0.8); lines.forEach((s, i) => txt(g, s, w / 2, h * (i + 0.9) / (lines.length + 0.8) , p * 0.72, { c, f, b: 'bold' }));
  });
  for (let d = 0; d < 10; d++) kit.print('n' + d, 28, 40, (g, w, h) => { g.fillStyle = '#d8b562'; g.fillRect(0, 0, w, h); txt(g, String(d), w / 2, h * 0.54, 36, { c: '#22180a', b: 'bold' }); });
  for (const c of ALPHA) {
    kit.print('o' + c, 36, 40, (g, w, h) => { g.fillStyle = '#efe4c6'; g.fillRect(0, 0, w, h); txt(g, c, w / 2, h * 0.54, 34, { b: 'bold' }); });
    kit.print('i' + c, 36, 40, (g, w, h) => { g.fillStyle = '#6b2326'; g.fillRect(0, 0, w, h); txt(g, c, w / 2, h * 0.54, 34, { b: 'bold', c: '#f2dfae' }); });
  }
  const drawRules = (g, w, h) => {
    card(g, w, h, '#f1e9d3'); g.save(); g.scale(w / 840, h / 600);
    txt(g, 'RULES OF THIS STRONGROOM', 420, 52, 38, { b: 'bold' }); txt(g, 'A. J. Ashby, Chief Clerk', 420, 90, 22, { f: F.hand });
    RULES.forEach((r, i) => {
      txt(g, `${i + 1}.`, 78, 140 + i * 43, 27, { a: 'right', b: 'bold' }); txt(g, r, 92, 140 + i * 43, 27, { a: 'left' });
      if (i === 6) { g.fillStyle = OX; const tw = g.measureText(r).width; g.fillRect(56, 158 + i * 43, tw + 40, 4); }
    });
    g.fillStyle = 'rgba(107,35,38,.10)'; g.fillRect(180, 496, 480, 70); txt(g, CIPHER, 420, 532, 50, { f: F.mono, b: 'bold', c: OX }); stain(g, 730, 470, 46); g.restore();
  };
  kit.print('rules', 700, 500, drawRules);
  const drawSlip = (g, w, h) => {
    card(g, w, h, '#f6efdc'); g.save(); g.scale(w / 420, h / 560); txt(g, 'AUDIT SLIP', 210, 46, 34, { b: 'bold' }); txt(g, 'Friday, close of business', 210, 82, 20, { f: F.hand });
    ['412', '268', '95', '540'].forEach((n, i) => txt(g, n, 280, 140 + i * 54, 46, { f: F.hand, a: 'right', c: '#23305a' })); txt(g, '+', 150, 302, 44, { f: F.hand, c: '#23305a' });
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(120, 338); g.lineTo(300, 338); g.stroke(); txt(g, '1,642', 280, 378, 50, { f: F.hand, a: 'right', c: '#23305a' });
    txt(g, 'says the clerk.', 296, 424, 24, { f: F.hand }); txt(g, 'How far out is he, and where', 210, 480, 22, { f: F.hand, c: OX }); txt(g, 'would you look?', 210, 508, 22, { f: F.hand, c: OX }); g.restore();
  };
  kit.print('slip', 150, 200, drawSlip);
  const drawMemo = (g, w, h) => {
    card(g, w, h, '#f3ead2'); g.save(); g.scale(w / 560, h / 400); txt(g, 'FROM THE DESK OF MR ASHBY', 280, 46, 26, { b: 'bold' }); txt(g, 'To whoever keeps honest books:', 280, 100, 26, { f: F.hand });
    txt(g, '1-2-3', 280, 168, 54, { f: F.mono, b: 'bold', c: OX }); txt(g, '3-1-2', 280, 230, 54, { f: F.mono, b: 'bold', c: OX }); txt(g, '4-3-1', 280, 292, 54, { f: F.mono, b: 'bold', c: OX });
    txt(g, 'A. J. A.', 440, 354, 34, { f: F.hand }); stain(g, 90, 300, 40); g.restore();
  };
  kit.print('memo', 190, 136, drawMemo);
  const drawLedger = n => (g, w, h) => {
    g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, w, h); g.save(); g.scale(w / 900, h / 620); g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(442, 0, 16, 620);
    g.strokeStyle = 'rgba(70,110,150,.35)'; g.lineWidth = 2; for (let y = 120; y < 600; y += 48) { g.beginPath(); g.moveTo(30, y + 18); g.lineTo(870, y + 18); g.stroke(); }
    g.strokeStyle = 'rgba(170,50,50,.5)'; g.beginPath(); g.moveTo(86, 0); g.lineTo(86, 620); g.stroke();
    txt(g, `LEDGER ${n + 1}`, 250, 54, 34, { b: 'bold' }); txt(g, 'first page', 660, 54, 26, { f: F.hand, c: '#6a5a40' });
    LEDGERS[n].forEach((l, i) => { txt(g, String(i + 1), 60, 124 + i * 96, 30, { b: 'bold', c: OX }); txt(g, l, 106, 124 + i * 96, 42, { f: F.hand, a: 'left', c: '#23305a' }); });
    g.fillStyle = OX; g.fillRect(452, 0, 12, 640); stain(g, 760, 520, 50); g.restore();
  };
  for (let i = 0; i < 4; i++) { kit.print('led' + i, 180, 124, drawLedger(i)); plate('spine' + i, 60, 60, [String(i + 1)], { bg: '#d8b562' }); }
  const drawSig = i => (g, w, h) => {
    card(g, w, h, i < 0 ? '#fbf5e3' : ['#efe6cf', '#eee3c6', '#f0e8d4', '#efe6cf', '#ebe0c4', '#f1e9d6'][i]); const s = w / 340; txt(g, i < 0 ? 'SPECIMEN' : `CARD ${i + 1}`, w * 0.2, h * 0.17, h * 0.13, { b: 'bold', c: OX });
    signature(g, w * 0.09, h * 0.72, s, i < 0 ? { open: true, sq: true, cross: true } : SIGS[i]); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(w * 0.06, h * 0.82); g.lineTo(w * 0.94, h * 0.82); g.stroke();
  };
  kit.print('specimen', 340, 150, drawSig(-1)); for (let i = 0; i < 6; i++) kit.print('sig' + i, 300, 150, drawSig(i));
  const drawFace = kind => (g, w) => {                                      // three clocks: the day, the hour, the minute
    const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = '#f3ead4'; g.beginPath(); g.arc(c, c, c * 0.99, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(c, c, c * 0.9, 0, TAU); g.stroke();
    const n = kind === 'day' ? 7 : 60; for (let i = 0; i < n; i++) { const a = i / n * TAU, l = kind !== 'day' && i % 5 ? 0.86 : 0.8; g.lineWidth = l < 0.85 ? 4 : 1.5; g.beginPath(); g.moveTo(c + Math.sin(a) * c * 0.9, c - Math.cos(a) * c * 0.9); g.lineTo(c + Math.sin(a) * c * l, c - Math.cos(a) * c * l); g.stroke(); }
    const L = kind === 'day' ? ['FRI', 'SAT', 'SUN', 'MON', 'TUE', 'WED', 'THU'] : kind === 'hour' ? ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'] : ['60', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];
    L.forEach((s, i) => { const a = i / L.length * TAU; txt(g, s, c + Math.sin(a) * c * 0.66, c - Math.cos(a) * c * 0.66, c * (kind === 'day' ? 0.2 : 0.22), { b: 'bold' }); });
    txt(g, { day: 'DAY', hour: 'HOUR', minute: 'MINUTE' }[kind], c, c * 1.32, c * 0.13, { c: OX, b: 'bold' });
  };
  kit.print('day', 200, 200, drawFace('day')); kit.print('hour', 200, 200, drawFace('hour')); kit.print('minute', 200, 200, drawFace('minute'));
  plate('plTogether', 260, 60, ['TOGETHER']); plate('plA', 60, 60, ['A']); plate('plB', 60, 60, ['B']); plate('plWind', 460, 60, ['WIND ON TO THE HOUR WE OPEN']); plate('plTens', 180, 40, ['HOURS TENS']); plate('plUnits', 180, 40, ['HOURS UNITS']);
  plate('plLevers', 420, 44, ['BOLT ONE       BOLT TWO       BOLT THREE']); plate('plMaker', 300, 90, ['ASHBY & DAUGHTER', 'TIME LOCKS, 1911']); plate('plScale', 240, 54, ['BULLION: BARS ONLY']); plate('plTeller', 220, 54, ['TELLER No. 2']);
  const LEVTXT = ['Lever 1 always moves.', 'Lever 2 moves only while bolt 1 is shut.', 'Lever 3 moves only while bolt 2 is shut and bolt 1 is open.'];
  const drawLevCard = (g, w, h) => { card(g, w, h); g.save(); g.scale(w / 640, h / 260); txt(g, 'THE THREE BOLTS', 320, 46, 32, { b: 'bold' }); LEVTXT.forEach((s, i) => txt(g, s, 26, 104 + i * 46, 21.5, { a: 'left' })); g.restore(); };
  kit.print('levcard', 360, 146, drawLevCard);
  const drawSafeCard = (g, w, h) => { card(g, w, h, '#e6d9b8'); g.save(); g.scale(w / 300, h / 340); ['FOUR TURNS', 'LEFT,', 'THREE RIGHT,', 'TWO LEFT.'].forEach((s, i) => txt(g, s, 150, 56 + i * 50, 34, { b: 'bold' })); txt(g, 'Stop when it drops.', 150, 270, 28, { f: F.hand, c: OX }); stain(g, 230, 280, 40); g.restore(); };
  kit.print('safecard', 120, 136, drawSafeCard);
  kit.print('calendar', 150, 190, (g, w, h) => { card(g, w, h, '#f5efe0'); g.fillStyle = OX; g.fillRect(6, 8, w - 12, 40); txt(g, 'FRIDAY', w / 2, 30, 26, { c: '#f5efe0', b: 'bold' }); g.fillStyle = '#d8ccb0'; g.beginPath(); g.moveTo(16, 64); for (let i = 0; i <= 12; i++) g.lineTo(16 + i * (w - 32) / 12, 60 + (i % 2) * 8); g.lineTo(w - 16, h - 20); g.lineTo(16, h - 20); g.fill(); txt(g, '1934', w / 2, h - 34, 22, { b: 'bold' }); });
  kit.print('gauge', 130, 130, (g, w) => { g.fillStyle = '#f0e6cc'; g.fillRect(0, 0, w, w); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w * 0.78, w * 0.5, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); txt(g, 'QUIET', 32, 106, 15, { b: 'bold' }); txt(g, 'DROP', 100, 106, 15, { b: 'bold', c: OX }); });
  kit.print('papers', 150, 200, (g, w, h) => { card(g, w, h, '#efe7d2'); txt(g, 'STATEMENT', w / 2, 24, 18, { b: 'bold' }); g.fillStyle = 'rgba(30,30,60,.55)'; for (let i = 0; i < 13; i++) { g.fillRect(16, 44 + i * 11, 40 + (i * 37) % 44, 3); g.fillRect(112, 44 + i * 11, 22, 3); } });
  kit.print('blotter', 200, 140, (g, w, h) => { g.fillStyle = '#d7e0cf'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(30,40,90,.22)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse((i * 71) % w, (i * 47) % h, 3 + (i % 5) * 2, 2 + (i % 3), i, 0, TAU); g.fill(); } });
  // the swirls of engine turning, laid over the steel fronts as a print of their own
  kit.print('turned', 256, 256, (g, w) => { g.fillStyle = '#aab0b4'; g.fillRect(0, 0, w, w); for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) for (let r = 30; r > 0; r -= 3.4) { const x = i * 51 + (j % 2) * 25.6 - 12, y = j * 51 - 4; const gr = g.createConicGradient ? g.createConicGradient(r * 0.5 + i, x, y) : null; if (gr) { gr.addColorStop(0, '#e3e7ea'); gr.addColorStop(0.2, '#8d959b'); gr.addColorStop(0.5, '#dfe4e7'); gr.addColorStop(0.7, '#8a9298'); gr.addColorStop(1, '#e3e7ea'); } g.strokeStyle = gr || '#ccd2d6'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } });

  kit.print('front', 168, 213, (g, w, h) => { g.fillStyle = '#aeb5ba'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) for (let r = 27; r > 0; r -= 3.4) { const x = i * 46 + (j % 2) * 23 - 10, y = j * 44 - 4, q = g.createConicGradient(r * 0.5 + i, x, y); q.addColorStop(0, '#e3e7ea'); q.addColorStop(0.2, '#8d959b'); q.addColorStop(0.5, '#dfe4e7'); q.addColorStop(0.7, '#8a9298'); q.addColorStop(1, '#e3e7ea'); g.strokeStyle = q; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
    const e = 9; for (const [c, P] of [['#eef2f4', [[0, 0], [w, 0], [w - e, e], [e, e]]], ['#cfd6da', [[0, 0], [e, e], [e, h - e], [0, h]]], ['#7d858b', [[w, 0], [w, h], [w - e, h - e], [w - e, e]]], ['#5f676d', [[0, h], [e, h - e], [w - e, h - e], [w, h]]]]) { g.fillStyle = c; g.beginPath(); P.forEach((v, i) => (i ? g.lineTo(...v) : g.moveTo(...v))); g.fill(); } });
  for (let q = 0; q < 3; q++) kit.print('marble' + q, 250, 250, (g, w) => {   // cream marble, grey veins; the third is the dark tile
    g.fillStyle = ['#e9e2d2', '#e2d9c6', '#6f6a63'][q]; g.fillRect(0, 0, w, w); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${q === 2 ? '40,38,36' : '196,184,160'},0.07)`; g.beginPath(); g.ellipse(ctx.rnd() * w, ctx.rnd() * w, 20 + ctx.rnd() * 60, 10 + ctx.rnd() * 30, ctx.rnd() * 3, 0, TAU); g.fill(); }
    for (let i = 0; i < 11; i++) { let x = ctx.rnd() * w, y = -10; g.strokeStyle = q === 2 ? `rgba(214,206,190,${0.12 + ctx.rnd() * 0.3})` : `rgba(120,116,112,${0.10 + ctx.rnd() * 0.3})`; g.lineWidth = 0.6 + ctx.rnd() * 1.8; g.beginPath(); g.moveTo(x, y); while (y < w + 10) { x += (ctx.rnd() - 0.42) * 26; y += 6 + ctx.rnd() * 18; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(40,36,30,.5)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); });

  // ---- SMALL PARTS used more than once
  const digits = (b, n, x, y, z, h = 0.022) => [...String(n)].forEach((d, i, a) => b.print('n' + d, [h * 0.7, h], [x + (i - (a.length - 1) / 2) * h * 0.7, y, z]));
  const boxDoor = (b, n, x, y, z, w = 0.168, h = 0.213) => {                  // one deposit box front: its middle, its back at z
    b.box(M, [w, h, 0.012], [x, y, z + 0.006], { c: STEEL, r: 0 }); b.print('front', [w, h], [x, y, z + 0.0122]);
    if (!full) { b.box(M, [0.056, 0.03, 0.004], [x, y + h * 0.27, z + 0.014], { c: BRASS, r: 0 }); return; }
    b.box(M, [0.056, 0.03, 0.004], [x, y + h * 0.27, z + 0.014], { c: BRASS, r: 0 }); digits(b, n, x, y + h * 0.27, z + 0.0168);
    for (const dx of [-0.026, 0.026]) { b.cyl(M, [0.013, 0.013, 0.006], [x + dx, y - 0.02, z + 0.014], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 8 }); b.box(M, [0.003, 0.012, 0.004], [x + dx, y - 0.021, z + 0.0165], { c: '#1a1408', r: 0 }); }
    b.cyl(M, [0.005, 0.005, h * 0.7], [x - w / 2 + 0.004, y, z + 0.012], { c: STEELD, seg: 6 });
  };
  const COLS = 6, ROWS = 8, CW = 0.18, CH = 0.225, X0 = -0.54, Y1 = 1.965;
  const cell = (r, c) => [X0 + (c + 0.5) * CW, Y1 - (r + 0.5) * CH];
  const boxWall = (item, base, gap) => {                                       // carcase, frame and the static fronts; gap(r, c): leave this cell open
    const b = kit.builder();
    b.box(M, [1.2, 0.13, 0.44], [0, 0.065, 0.22], { c: '#3b4146', r: 0.012 });
    b.box(M, [1.2, 1.94, 0.02], [0, 1.1, 0.02], { c: STEELB }); for (const s of [-1, 1]) b.box(M, [0.05, 1.9, 0.42], [s * 0.573, 1.08, 0.22], { c: STEELD, r: 0.01 });
    b.box(M, [1.2, 0.07, 0.445], [0, 2.02, 0.222], { c: STEELD, r: 0.02 }); b.box(M, [1.16, 0.03, 0.43], [0, 2.07, 0.215], { c: BRASS, r: 0.01 }); b.box(M, [1.1, 0.03, 0.42], [0, 0.146, 0.22], { c: STEELD });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const [x, y] = cell(r, c); if (gap(r, c)) continue; b.box(M, [CW, CH, 0.02], [x, y, 0.398], { c: STEELB, r: 0 }); boxDoor(b, base + r * COLS + c, x, y, 0.408);
    }
    if (full) b.screws(M, [-1, 1].flatMap(s => [0.3, 0.7, 1.1, 1.5, 1.9].map(y => [s * 0.573, y, 0.431])), 0.007);
    b.into(item, 'boxes'); return b;
  };
  const deskLamp = (b, x, y, z, ry = 0) => b.at(x, y, z, ry, () => {            // a banker's lamp: turned brass, a green glass trough
    b.lathe(M, [[0, 0], [0.085, 0], [0.088, 0.012], [0.06, 0.022], [0.02, 0.034], [0.012, 0.06], [0.018, 0.085], [0.01, 0.11], [0.01, 0.27], [0, 0.275]], [0, 0, 0], { c: BRASS, seg: 20 });
    b.tube(M, [[0, 0.26, 0], [0, 0.3, 0.01], [0, 0.305, 0.05]], 0.006, { c: BRASS });
  });
  const lampShade = (parent, x, y, z, ry = 0) => glowing(parent, [x, y, z], 'gloss', { c: '#ffffff', glow: 0.1, side: THREE.DoubleSide }, b => {
    const g = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 18, 1, true, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2 + 0.35); g.scale(1, 0.75, 1); g.rotateY(ry); b.geo('gloss', g, [0, 0, 0], { c: '#1f6b45' });
  });

  // ================================================================ THE ITEMS
  const I = (id, q) => kit.item(id, q), OFF = { contact: false };
  const lampMats = [];

  // ---- R1: deposit boxes 300 to 347; box 327 opens and its tin tray slides out
  const boxesA = I('boxesA', OFF); boxWall(boxesA, 300, (r, c) => r * COLS + c === 27);
  const [x27, y27] = cell(4, 3);
  { const b = kit.builder(); for (const [w, h, dx, dy] of [[0.006, CH, -CW / 2, 0], [0.006, CH, CW / 2, 0], [CW, 0.006, 0, CH / 2], [CW, 0.006, 0, -CH / 2]]) b.box(M, [w, h, 0.36], [x27 + dx, y27 + dy, 0.22], { c: '#23272b', r: 0 }); b.into(boxesA, 'hole327'); }
  const door327 = kit.pivot(boxesA, [x27 - 0.082, y27, 0.41], b => boxDoor(b, 327, 0.082, 0, 0));
  const tray327 = kit.pivot(boxesA, [x27, y27 - 0.02, 0.22], b => {
    for (const s of [-1, 1]) b.box(M, [0.004, 0.09, 0.33], [s * 0.07, 0, 0], { c: '#8d8f86' }); b.box(M, [0.14, 0.004, 0.33], [0, -0.045, 0], { c: '#6e7068' }); b.box(M, [0.144, 0.1, 0.006], [0, 0.002, 0.166], { c: '#9b9d92' });
    b.torus(M, [0.02, 0.003], [0, -0.01, 0.174], { c: BRASS, seg: 12 });
  });
  const discProp = kit.pivot(tray327, [0, -0.028, 0.09], b => { b.cyl(M, [0.058, 0.058, 0.008], [0, 0, 0], { c: BRASS, seg: 28 }); b.cyl(M, [0.04, 0.04, 0.012], [0, 0.002, 0], { c: OX, seg: 24 }); b.cyl(M, [0.008, 0.008, 0.02], [0, 0.004, 0], { c: BRASSD, seg: 10 }); });

  // ---- R3 and L3: the twin locks. The middle four cells of each are one: the big box on the right wall, a lock panel on the left
  const mid = (r, c) => (r === 3 || r === 4) && (c === 2 || c === 3), yMid = Y1 - 4 * CH;
  const boxesB = I('boxesB', OFF); boxWall(boxesB, 600, mid);
  { const b = kit.builder(); for (const s of [-1, 1]) { b.box(M, [0.012, 0.45, 0.37], [s * 0.176, yMid, 0.22], { c: '#23272b' }); b.box(M, [0.35, 0.012, 0.37], [0, yMid + s * 0.221, 0.22], { c: '#23272b' }); }
    b.cyl(M, [0.012, 0.012, 0.32], [0, yMid - 0.2, 0.3], { c: STEEL, rot: [0, 0, Math.PI / 2] }); b.into(boxesB, 'bigHole'); }
  const bigBox = kit.pivot(boxesB, [0, yMid, 0.22], b => {
    for (const s of [-1, 1]) b.box(M, [0.006, 0.2, 0.35], [s * 0.155, -0.09, 0], { c: '#80857f' }); b.box(M, [0.31, 0.006, 0.35], [0, -0.188, 0], { c: '#666b66' }); b.box('velvet', [0.29, 0.012, 0.32], [0, -0.178, 0], { c: GREEN });
    b.box(M, [0.338, 0.43, 0.018], [0, 0, 0.196], { c: STEEL, r: 0.006 }); b.print('turned', [0.31, 0.4], [0, 0, 0.2058]);
    b.frame(M, [0.3, 0.39], [0, 0, 0.206], { c: BRASS, bar: 0.012, depth: 0.008 }); b.print('plA', [0.05, 0.05], [-0.09, 0.13, 0.2075]); digits(b, 620, 0.04, 0.13, 0.2075, 0.04);
    b.lathe(M, [[0.035, 0], [0.035, 0.006], [0.02, 0.012], [0, 0.012]], [0, 0.03, 0.205], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 20 }); b.tube(M, [[-0.07, -0.11, 0.206], [-0.07, -0.11, 0.235], [0.07, -0.11, 0.235], [0.07, -0.11, 0.206]], 0.007, { c: BRASS });
    b.print('plTogether', [0.13, 0.03], [0, -0.055, 0.2075]);
  });
  const boxesC = I('boxesC', OFF); boxWall(boxesC, 800, mid);
  { const b = kit.builder(); b.box(M, [0.35, 0.44, 0.03], [0, yMid, 0.4], { c: STEELD, r: 0.008 }); b.print('turned', [0.31, 0.4], [0, yMid, 0.4158]); b.frame(M, [0.31, 0.4], [0, yMid, 0.416], { c: BRASS, bar: 0.014, depth: 0.01 });
    b.print('plB', [0.05, 0.05], [0, yMid + 0.13, 0.4175]); b.lathe(M, [[0.045, 0], [0.045, 0.008], [0.028, 0.016], [0, 0.016]], [0, yMid + 0.03, 0.415], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 20 }); b.print('plTogether', [0.18, 0.042], [0, yMid - 0.1, 0.4175]); b.into(boxesC, 'lockB'); }
  const keyShape = (b, flat) => { b.torus(M, [0.018, 0.0045], [0, 0.052, 0], { c: flat ? STEEL : BRASS, seg: 16 }); b.box(M, [flat ? 0.012 : 0.008, 0.055, 0.004], [0, 0.012, 0], { c: flat ? STEEL : BRASS, r: 0.0015 }); b.box(M, [0.012, 0.005, 0.004], [0.007, -0.01, 0], { c: flat ? STEEL : BRASS, r: 0 }); b.box(M, [0.009, 0.005, 0.004], [0.006, -0.002, 0], { c: flat ? STEEL : BRASS, r: 0 }); };
  const lockKey = (parent, p, flat) => { const g = kit.pivot(parent, p, b => { b.torus(M, [0.02, 0.005], [0, 0, 0.05], { c: flat ? STEEL : BRASS, seg: 16 }); b.box(M, [0.01, 0.006, 0.05], [0, 0, 0.012], { c: flat ? STEEL : BRASS, r: 0.001 }); }); return g; };
  const keyAin = lockKey(bigBox, [0, 0.03, 0.216], false), keyBin = lockKey(boxesC, [0, yMid + 0.03, 0.43], true);
  const noteLamps = [bulb(boxesB, [[0, yMid + 0.2, 0.36]], 0.012, '#ffd890'), bulb(boxesC, [[0, yMid + 0.18, 0.43]], 0.01, '#ffd890')];
  const memoProp = kit.pivot(bigBox, [0, -0.168, 0.06], b => { b.print('memo', [0.19, 0.136], [0, 0.004, 0], { rot: [-Math.PI / 2, 0, 0] }); b.cyl(M, [0.014, 0.016, 0.005], [0.06, 0.006, 0.045], { c: '#8c1f22', seg: 12 }); });

  // ---- R2: the bolt work behind glass, three levers under it
  const bw = I('boltwindow'), BY = 1.27;                                       // the works' middle (the item's own foot is the floor: base is in the data)
  { const b = kit.builder();
    b.box(M, [1.2, 1.6, 0.02], [0, 1.2, 0.042], { c: '#3c4247' }); b.print('turned', [0.5, 0.5], [-0.26, BY + 0.22, 0.0535]); b.print('turned', [0.5, 0.5], [0.26, BY + 0.22, 0.0535]); b.print('turned', [0.5, 0.5], [-0.26, BY - 0.27, 0.0535]); b.print('turned', [0.5, 0.5], [0.26, BY - 0.27, 0.0535]);
    for (const s of [-1, 1]) b.box(M, [0.08, 1.2, 0.36], [s * 0.56, BY + 0.08, 0.19], { c: STEELD, r: 0.02 }); b.box(M, [1.2, 0.09, 0.37], [0, 1.955, 0.195], { c: STEELD, r: 0.02 }); b.box(M, [1.2, 0.36, 0.37], [0, 0.58, 0.195], { c: STEELD, r: 0.02 }); b.box(M, [1.16, 0.02, 0.38], [0, 0.77, 0.2], { c: BRASS });
    b.frame(M, [1.06, 1.16], [0, 1.345, 0.36], { c: BRASS, bar: 0.03, depth: 0.03 }); b.screws(M, [...Array(8)].flatMap((_, i) => [[-0.56, 0.86 + i * 0.145, 0.372], [0.56, 0.86 + i * 0.145, 0.372]]), 0.012);
    // the fixed guides, a train of wheels' arbors and the brass bridge
    for (const [i, y] of [[0, BY + 0.33], [1, BY], [2, BY - 0.33]]) for (const x of [-0.3, 0.12]) { b.box(M, [0.05, 0.13, 0.09], [x, y, 0.095], { c: BRASS, r: 0.012 }); b.screws(M, [[x, y + 0.05, 0.143], [x, y - 0.05, 0.143]], 0.007); }
    b.box(M, [0.03, 1.02, 0.05], [0.49, BY + 0.02, 0.2], { c: BRASS, r: 0.006 }); b.print('plMaker', [0.24, 0.072], [-0.09, BY + 0.17, 0.09]); b.box(M, [0.26, 0.09, 0.03], [-0.09, BY + 0.17, 0.072], { c: BRASS, r: 0.008 });
    b.print('levcard', [0.36, 0.146], [-0.37, 0.52, 0.382]); b.print('plLevers', [0.62, 0.05], [0.2, 0.73, 0.382]);
    for (const x of [0, 0.2, 0.4]) { b.box(M, [0.05, 0.26, 0.012], [x, 0.57, 0.384], { c: '#23282c', r: 0.004 }); } b.into(bw, 'boltcase'); }
  const boltAt = [BY + 0.33, BY, BY - 0.33], bolts = boltAt.map((y, i) => kit.pivot(bw, [0, y, 0.105], b => {
    b.cyl(M, [0.034, 0.034, 0.62], [-0.1, 0, 0], { c: STEEL, rot: [0, 0, Math.PI / 2], seg: 24 }); b.cyl(M, [0.034, 0.02, 0.05], [-0.434, 0, 0], { c: '#d6dade', rot: [0, 0, Math.PI / 2], seg: 24 }); b.torus(M, [0.037, 0.006], [-0.06, 0, 0], { c: BRASS, rot: [0, Math.PI / 2, 0], seg: 20 }); b.box(M, [0.05, 0.1, 0.03], [0.18, 0.02, 0.04], { c: BRASS, r: 0.008 }); digits(b, i + 1, -0.17, 0, 0.0365, 0.045);
  }));
  const cranks = boltAt.map((y, i) => kit.pivot(bw, [0.33, y - 0.1, 0.155], b => { b.cyl(M, [0.05, 0.05, 0.02], [0, 0, 0], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 20 }); b.box(M, [0.03, 0.2, 0.016], [0, 0.07, 0.014], { c: STEEL, r: 0.007 }); b.cyl(M, [0.016, 0.016, 0.03], [0, 0.15, 0.02], { c: BRASSD, rot: [Math.PI / 2, 0, 0], seg: 12 }); }));
  // the great bars: twelve, in four sets that go one after another
  const bars = [0, 1, 2, 3].map(q => kit.pivot(bw, [0, 0, 0], b => { for (let i = q; i < 12; i += 4) { const y = BY - 0.42 + i * 0.079; b.box(M, [0.2, 0.034, 0.05], [0.41, y, 0.235], { c: i % 2 ? STEEL : '#a4abb0', r: 0.008 }); b.cyl(M, [0.013, 0.013, 0.04], [0.33, y, 0.245], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 10 }); } }));
  const gearShape = (r, n) => { const p = []; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, rr = i % 4 < 2 ? r : r * 0.88; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } return p; };
  const gears = [[-0.4, BY + 0.165, 0.1, 22], [-0.4, BY - 0.165, 0.085, 18]].map(([x, y, r, n]) => kit.pivot(bw, [x, y, 0.15], b => {
    const holes = [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return [...Array(10)].map((_, j) => [Math.cos(a) * r * 0.55 + Math.cos(-j / 10 * TAU) * r * 0.2, Math.sin(a) * r * 0.55 + Math.sin(-j / 10 * TAU) * r * 0.2]); });
    b.extrude(M, gearShape(r, n), 0.014, [0, 0, 0], { c: BRASS, r: 0.001, holes }); b.cyl(M, [0.018, 0.018, 0.04], [0, 0, 0.01], { c: STEELD, rot: [Math.PI / 2, 0, 0], seg: 12 }); }));
  const levers = [0, 0.2, 0.4].map((x, i) => kit.pivot(bw, [x, 0.5, 0.34], b => { b.cyl(M, [0.028, 0.028, 0.045], [0, 0, 0.02], { c: BRASS, rot: [0, 0, Math.PI / 2], seg: 14 }); b.tube(M, [[0, 0, 0.02], [0, 0.07, 0.04], [0, 0.15, 0.05]], 0.011, { c: STEEL }); b.sphere(M, 0.026, [0, 0.17, 0.052], { c: [OX, GREEN, '#22324f'][i] }); digits(b, i + 1, 0, 0.17, 0.0785, 0.026); }));
  const guard = kit.pivot(bw, [0.2, 0.7, 0.378], b => { b.box(M, [0.56, 0.02, 0.03], [0, 0, 0.04], { c: BRASS }); for (let i = 0; i <= 8; i++) b.box(M, [0.012, 0.22, 0.008], [-0.27 + i * 0.0675, -0.11, 0.042], { c: BRASS, r: 0.003 }); b.box(M, [0.56, 0.02, 0.012], [0, -0.22, 0.042], { c: BRASS }); for (const s of [-1, 1]) b.box(M, [0.012, 0.02, 0.05], [s * 0.274, 0, 0.02], { c: BRASS }); });
  { const b = kit.builder(); b.box('glass', [1.02, 1.12, 0.006], [0, 1.345, 0.35], { r: 0 }); b.into(bw, 'boltglass'); }
  const boltSlot = bulb(bw, [...Array(5)].map((_, i) => [-0.42 + i * 0.21, 1.885, 0.3]), 0.012, '#dff0ff');

  // ---- L1: the ledger shelf
  const led = I('ledgers', OFF);
  { const b = kit.builder();
    for (const s of [-1, 1]) b.box('oak', [0.035, 2.02, 0.36], [s * 0.58, 1.05, 0.18], { c: WAL }); b.box('oak', [1.2, 2.0, 0.015], [0, 1.05, 0.045], { c: WALD }); b.box('oak', [1.2, 0.08, 0.38], [0, 0.04, 0.19], { c: WALD });
    for (const y of [0.1, 0.46, 0.78, 1.32, 1.66, 2.02]) b.box('oak', [1.13, 0.025, 0.35], [0, y, 0.18], { c: WAL }); b.moulding('oak', [[0, 0], [0.03, 0.012], [0.03, 0.03], [0.045, 0.05], [0, 0.05]], [[-0.6, 2.03, 0.36], [0.6, 2.03, 0.36]], { c: WAL });
    b.box('oak', [1.13, 0.02, 0.24], [0, 0.97, 0.25], { c: WAL, rot: [0.42, 0, 0] }); b.box('oak', [1.13, 0.03, 0.02], [0, 0.92, 0.372], { c: WALD });
    const row = (y, h, cols) => { let x = -0.53, i = 0; while (x < 0.5) { const w = 0.035 + ctx.rnd() * 0.03, bh = h * (0.84 + ctx.rnd() * 0.16); if (ctx.rnd() > 0.1) b.book([w, bh, 0.22], [x + w / 2, y + bh / 2, 0.19], { c: cols[i++ % cols.length] }); x += w + 0.003; } };
    if (full) { row(0.112, 0.31, ['#4a3b2a', '#5b2a26', '#2e3e38', '#6a5637']); row(1.335, 0.29, ['#6b5a3a', '#3a4650', '#4c2a26', '#7a6a4a', '#2c5140']); } else b.box('paper', [1.05, 0.27, 0.2], [0, 1.47, 0.16], { c: '#5b4434' });
    // the tea things somebody forgot, deed boxes and a bowler hat
    b.at(-0.36, 1.675, 0.2, 0, () => { b.lathe('gloss', [[0, 0], [0.05, 0], [0.085, 0.04], [0.09, 0.075], [0.06, 0.12], [0.035, 0.13], [0.03, 0.135], [0, 0.15]], [0, 0, 0], { c: '#7a4a28', seg: 22 }); b.sphere('gloss', 0.011, [0, 0.157, 0], { c: '#7a4a28' }); b.tube('gloss', [[0.08, 0.05, 0], [0.12, 0.07, 0], [0.135, 0.12, 0]], 0.011, { c: '#7a4a28' }); b.torus('gloss', [0.04, 0.007], [-0.095, 0.075, 0], { c: '#7a4a28' }); });
    for (const x of [-0.13, -0.02]) { b.lathe('gloss', [[0, 0.004], [0.05, 0.004], [0.062, 0.012], [0.06, 0.014], [0, 0.01]], [x, 1.673, 0.22], { c: '#efe9dc', seg: 20 }); b.lathe('gloss', [[0.018, 0], [0.036, 0.03], [0.04, 0.055], [0.037, 0.055], [0.03, 0.02], [0, 0.012]], [x, 1.685, 0.22], { c: '#efe9dc', seg: 20 }); }
    b.at(0.3, 1.675, 0.18, 0.3, () => b.lathe('fabric', [[0.155, 0.02], [0.16, 0.028], [0.15, 0.02], [0.1, 0.008], [0.096, 0.02], [0.098, 0.07], [0.085, 0.11], [0.05, 0.13], [0, 0.135]], [0, 0, 0], { c: '#26221f', seg: 30 }));
    for (const [x, c] of [[-0.3, '#2a2e2a'], [0.25, '#3a2420']]) { b.box('gloss', [0.42, 0.16, 0.26], [x, 0.56, 0.19], { c, r: 0.012 }); b.tube(M, [[x - 0.05, 0.6, 0.32], [x - 0.05, 0.585, 0.34], [x + 0.05, 0.585, 0.34], [x + 0.05, 0.6, 0.32]], 0.004, { c: BRASS }); b.box(M, [0.07, 0.03, 0.006], [x, 0.52, 0.322], { c: BRASS }); }
    if (full) b.print('papers', [0.12, 0.16], [-0.06, 0.652, 0.2], { rot: [-Math.PI / 2, 0, 0.3] });
    b.tube(M, [[0.02, 1.31, 0.31], [0.02, 1.27, 0.31]], 0.007, { c: BRASS }); b.cyl(M, [0.03, 0.03, 0.008], [0.02, 1.305, 0.31], { c: BRASS, seg: 14 }); b.into(led, 'shelf'); }
  lampMats.push(lampShade(led, 0.02, 1.225, 0.31));
  const bookX = i => -0.42 + i * 0.28;
  { const b = kit.builder(); for (let i = 0; i < 4; i++) b.at(bookX(i), 0.99, 0.262, 0, () => {      // open on the slope, a ribbon at the first page
      b.box('leather', [0.255, 0.19, 0.014], [0, 0, 0], { c: OX, rot: [-1.15, 0, 0], r: 0.006 }); b.box('paper', [0.24, 0.175, 0.02], [0, 0.012, 0.006], { c: '#e9dfc4', rot: [-1.15, 0, 0], r: 0.004 }); b.print('led' + i, [0.236, 0.17], [0, 0.0216, 0.0104], { rot: [-1.15, 0, 0] });
      b.box('velvet', [0.008, 0.05, 0.002], [0, -0.052, 0.112], { c: '#a02a30', r: 0 }); b.print('spine' + i, [0.045, 0.045], [0, -0.052, 0.125]); }); b.into(led, 'ledgers'); }

  // ---- L2: the teller's grille
  const gr = I('grille');
  { const b = kit.builder(); b.box('oak', [1.2, 0.62, 0.3], [0, 0.61, 0.15], { c: WAL, r: 0.01 }); for (const x of [-0.39, 0, 0.39]) { b.frame('oak', [0.35, 0.48], [x, 0.6, 0.3], { c: WALD, bar: 0.03, depth: 0.016 }); }
    b.box('gloss', [1.2, 0.035, 0.35], [0, 0.94, 0.175], { c: MARBLE, r: 0.012 }); b.box('oak', [1.2, 1.04, 0.02], [0, 1.48, 0.028], { c: '#6e4a2e' }); b.box('leather', [1.02, 0.86, 0.012], [0, 1.43, 0.036], { c: '#31513f' });
    for (const s of [-1, 1]) { b.lathe('oak', [[0.04, 0], [0.04, 0.05], [0.03, 0.06], [0.026, 0.12], [0.026, 0.8], [0.034, 0.83], [0.042, 0.88], [0.042, 0.92], [0, 0.92]], [s * 0.555, 0.957, 0.1], { c: WAL, seg: 16 }); }
    b.box('oak', [1.2, 0.07, 0.17], [0, 1.915, 0.09], { c: WAL, r: 0.014 }); b.box(M, [1.18, 0.015, 0.18], [0, 1.958, 0.092], { c: BRASS });
    // brass bars and scrolls across the top third, an arch over the cards
    for (let i = 0; i <= 16; i++) { const x = -0.48 + i * 0.06; b.cyl(M, [0.0045, 0.0045, 0.16], [x, 1.8, 0.12], { c: BRASS, seg: 6 }); if (full && i < 16) b.torus(M, [0.02, 0.0035], [x + 0.03, 1.735, 0.12], { c: BRASS, seg: 12, seg2: 5 }); } b.cyl(M, [0.008, 0.008, 1.04], [0, 1.71, 0.12], { c: BRASS, rot: [0, 0, Math.PI / 2], seg: 8 });
    b.print('plTeller', [0.22, 0.054], [0, 1.915, 0.177]); b.print('specimen', [0.34, 0.15], [0.02, 1.615, 0.0475]); b.frame(M, [0.36, 0.17], [0.02, 1.615, 0.044], { c: BRASS, bar: 0.012, depth: 0.012 }); b.print('calendar', [0.15, 0.19], [-0.38, 1.59, 0.0475], { rot: [0, 0, 0.03] });
    // the tray in the counter
    b.lathe(M, [[0, 0], [0.1, 0], [0.13, 0.012], [0.135, 0.018], [0.125, 0.016], [0.1, 0.005], [0, 0.005]], [0, 0.957, 0.23], { c: BRASS, seg: 28 }); deskLamp(b, 0.43, 0.957, 0.2, -0.3);
    b.lathe('gloss', [[0, 0], [0.028, 0], [0.032, 0.012], [0.03, 0.035], [0.016, 0.04], [0.016, 0.05], [0, 0.05]], [-0.46, 0.957, 0.22], { c: '#20304a', seg: 16 }); b.tube('oak', [[-0.45, 1.0, 0.22], [-0.41, 1.12, 0.17]], 0.004, { c: '#8a3a22', straight: true });
    b.into(gr, 'grille'); }
  lampMats.push(lampShade(gr, 0.43 - 0.012, 1.24, 0.24, -0.3));
  const SW = 0.21, sx = i => -0.215 + (i % 3) * 0.22, sy = i => (i < 3 ? 1.375 : 1.2);
  const sigCard = (b, i, x, y, z) => { b.box('card', [SW, 0.118, 0.005], [x, y, z], { c: '#d9ccab', r: 0.002 }); b.print('sig' + i, [SW - 0.006, 0.108], [x, y, z + 0.0028]); };
  { const b = kit.builder(); for (let i = 0; i < 6; i++) { if (i !== 3) sigCard(b, i, sx(i), sy(i), 0.055); b.box(M, [SW + 0.008, 0.012, 0.022], [sx(i), sy(i) - 0.066, 0.053], { c: BRASS, r: 0.003 }); } b.box('fabric', [0.08, 0.1, 0.004], [sx(3), sy(3), 0.044], { c: '#15110f', r: 0 }); b.into(gr, 'cards'); }
  const card4 = kit.pivot(gr, [sx(3), sy(3) - 0.058, 0.055], b => sigCard(b, 3, 0, 0.058, 0));
  const keyBhome = kit.pivot(gr, [sx(3), sy(3), 0.05], b => keyShape(b, true));

  // ---- B1: the ventilator and the pull-lamp
  const vent = I('ventilator', OFF);
  { const b = kit.builder(); b.box(M, [0.88, 0.9, 0.05], [0, 0.45, 0.03], { c: STEELD, r: 0.012 }); b.print('turned', [0.42, 0.42], [-0.21, 0.45, 0.056]); b.print('turned', [0.42, 0.42], [0.21, 0.45, 0.056]); b.box(M, [0.88, 0.98, 0.05], [0, 1.4, 0.03], { c: '#5f6a63', r: 0.012 });
    b.lathe(M, [[0.27, 0], [0.33, 0], [0.335, 0.05], [0.31, 0.07], [0.275, 0.06], [0.265, 0.02], [0.27, 0]], [-0.05, 1.42, 0.055], { c: '#7b8a80', rot: [Math.PI / 2, 0, 0], seg: 40 }); b.cyl(M, [0.265, 0.265, 0.01], [-0.05, 1.42, 0.058], { c: '#14181a', rot: [Math.PI / 2, 0, 0], seg: 36 });
    for (let r = 0.05; r < 0.27; r += 0.043) b.torus(M, [r, 0.0035], [-0.05, 1.42, 0.13], { c: STEEL, seg: 30 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.tube(M, [[-0.05 + Math.cos(a) * 0.04, 1.42 + Math.sin(a) * 0.04, 0.132], [-0.05 + Math.cos(a) * 0.28, 1.42 + Math.sin(a) * 0.28, 0.122]], 0.004, { c: STEEL, straight: true }); }
    b.tube(M, [[-0.36, 0.0, 0.12], [-0.36, 0.5, 0.12], [-0.36, 0.95, 0.12], [-0.3, 1.08, 0.12]], 0.035, { c: '#7b8a80' }); for (const y of [0.18, 0.6]) b.torus(M, [0.042, 0.008], [-0.36, y, 0.12], { c: STEELD, rot: [Math.PI / 2, 0, 0], seg: 20 });
    b.box(M, [0.2, 0.26, 0.08], [0.1, 0.62, 0.09], { c: '#6a2224', r: 0.02 }); b.screws(M, [[0.03, 0.72, 0.131], [0.17, 0.72, 0.131], [0.03, 0.52, 0.131], [0.17, 0.52, 0.131]], 0.007); b.cyl(M, [0.05, 0.05, 0.015], [0.1, 0.64, 0.135], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 20 });
    // the lamp's bracket, a swan neck
    b.lathe(M, [[0.04, 0], [0.04, 0.01], [0.015, 0.025], [0, 0.025]], [0.36, 1.72, 0.055], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 18 }); b.tube(M, [[0.36, 1.72, 0.06], [0.36, 1.78, 0.12], [0.36, 1.8, 0.18], [0.36, 1.75, 0.2]], 0.008, { c: BRASS });
    b.screws(M, [[-0.4, 1.85, 0.056], [0.4, 1.85, 0.056], [-0.4, 0.94, 0.056], [0.4, 0.94, 0.056], [-0.4, 0.05, 0.056], [0.4, 0.05, 0.056]], 0.012); b.into(vent, 'vent'); }
  const fan = kit.pivot(vent, [-0.05, 1.42, 0.085], b => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.box(M, [0.2, 0.09, 0.004], [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0], { c: '#8a9a90', rot: [0.45, 0, a] }); } b.sphere(M, 0.035, [0, 0, 0.01], { c: BRASS }); });
  fan.userData.live = true;
  const lathe = (b, prof, y, x = 0, z = 0) => b.lathe('gloss', prof, [x, y, z], { c: '#1f6b45', seg: 34 });
  const pullShadeM = glowing(vent, [0, 0, 0], 'gloss', { glow: 0.06, side: THREE.DoubleSide }, b => lathe(b, [[0.02, 0.09], [0.03, 0.085], [0.07, 0.05], [0.095, 0.0], [0.098, -0.004]], 1.66, 0.36, 0.2)), pullBulb = bulb(vent, [[0.36, 1.67, 0.2]], 0.024, '#eaffd8');
  const cord = kit.pivot(vent, [0.4, 1.68, 0.2], b => { b.tube(M, [[0, 0, 0], [0, -0.4, 0]], 0.0025, { c: BRASS, straight: true }); b.lathe(M, [[0, 0], [0.008, 0], [0.015, -0.02], [0.012, -0.045], [0, -0.05]], [0, -0.4, 0], { c: '#a02a30', seg: 14 }); });

  // ---- B2: the old iron safe. Its door (0.5 m) is hinged on the left; the listening gauge and the worn card are beside it
  const safe = I('oldsafe', OFF), SD = 0.35, DX = -0.47, DYm = 0.84;                 // door: hinge x, front plane; its middle height
  { const b = kit.builder(); const IR = '#4b6459', IR2 = '#5d786c';
    for (const [w, h, d, x, y, z] of [[1.08, 0.2, SD, 0, 0.17, SD / 2], [1.08, 0.24, SD, 0, 1.43, SD / 2], [0.07, 1.06, SD, -0.505, 0.8, SD / 2], [0.51, 1.06, SD, 0.285, 0.8, SD / 2]]) b.box('gloss', [w, h, d], [x, y, z], { c: IR, r: 0.018 });
    b.box('gloss', [0.52, 1.06, 0.03], [-0.22, 0.8, 0.03], { c: '#161a18' }); b.moulding('gloss', [[0, 0], [0.03, 0], [0.04, 0.02], [0.02, 0.035], [0, 0.04]], [[-0.54, 1.55, 0.34], [0.54, 1.55, 0.34]], { c: IR2 }); for (const s of [-1, 1]) b.lathe('gloss', [[0, 0], [0.05, 0], [0.055, 0.03], [0.03, 0.06], [0.04, 0.09], [0, 0.09]], [s * 0.45, 0, 0.27], { c: IR2, seg: 16 });
    b.box('gloss', [0.4, 0.05, 0.2], [-0.21, 0.88, 0.15], { c: '#5c1c26', r: 0.02 }); b.box('gloss', [0.48, 0.02, 0.26], [-0.22, 0.845, 0.16], { c: WALD });
    // gold lines and a painted cartouche, rubbed
    const gl = (w, h, x, y, z) => { for (const s of [-1, 1]) { b.box(M, [w, 0.005, 0.002], [x, y + s * h / 2, z], { c: '#b58f3c', r: 0 }); b.box(M, [0.005, h, 0.002], [x + s * w / 2, y, z], { c: '#b58f3c', r: 0 }); } }; gl(1.0, 0.15, 0, 1.43, SD + 0.001); gl(0.42, 0.98, 0.29, 0.8, SD + 0.001);
    b.print('gauge', [0.13, 0.13], [0.29, 1.12, SD + 0.014]); b.lathe(M, [[0.085, 0], [0.1, 0], [0.1, 0.02], [0.09, 0.028], [0.085, 0.02]], [0.29, 1.12, SD], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 30 }); b.box('gloss', [0.2, 0.2, 0.01], [0.29, 1.12, SD + 0.003], { c: '#20262a' });
    b.print('safecard', [0.15, 0.17], [0.29, 0.82, SD + 0.003], { rot: [0, 0, -0.03] }); b.screws(M, [[0.22, 0.9, SD], [0.36, 0.89, SD]], 0.005); b.screws('gloss', [...Array(9)].map((_, i) => [-0.48 + i * 0.12, 0.13, SD]), 0.012); b.into(safe, 'safe'); }
  const safeDoor = kit.pivot(safe, [DX, DYm - 0.04, SD - 0.03], b => {
    b.box('gloss', [0.495, 1.05, 0.06], [0.25, 0, 0.01], { c: '#56705f', r: 0.014 }); b.box('gloss', [0.4, 0.92, 0.03], [0.25, 0, 0.045], { c: '#48604f', r: 0.012 }); for (const y of [-0.36, 0.36]) b.cyl(M, [0.02, 0.02, 0.14], [0, y, 0.05], { c: BRASSD, seg: 12 });
    b.lathe(M, [[0.1, 0], [0.13, 0], [0.13, 0.008], [0.115, 0.016], [0.1, 0.012]], [0.25, 0.16, 0.06], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 36 }); b.extrude(M, [[-0.012, 0], [0.012, 0], [0, -0.022]], 0.006, [0.25, 0.305, 0.06], { c: '#a02a30', r: 0 }); b.print('plMaker', [0.2, 0.06], [0.25, 0.37, 0.0615]);
    for (const y of [-0.3, 0, 0.3]) b.cyl(M, [0.018, 0.018, 0.06], [0.49, y, -0.005], { c: STEEL, rot: [0, 0, Math.PI / 2], seg: 14 }); });
  const dial = kit.pivot(safeDoor, [0.25, 0.16, 0.064], b => { b.lathe(M, [[0, 0.02], [0.035, 0.02], [0.05, 0.012], [0.098, 0.01], [0.1, 0], [0, 0]], [0, 0, 0], { c: '#1c2124', rot: [Math.PI / 2, 0, 0], seg: 40 }); b.lathe(M, [[0.034, 0], [0.036, 0.02], [0.028, 0.045], [0, 0.05]], [0, 0, 0.012], { c: STEEL, rot: [Math.PI / 2, 0, 0], seg: 20 });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; b.box(M, [big ? 0.0035 : 0.0018, big ? 0.014 : 0.008, 0.001], [Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0.0118], { c: '#e8dfc4', r: 0, rot: [0, 0, -a] }); if (big && i % 10 === 0) b.at(0, 0, 0, 0, () => { const s = String(i), h = 0.02; [...s].forEach((d, j) => b.print('n' + d, [h * 0.62, h], [Math.sin(a) * 0.067 + Math.cos(a) * (j - (s.length - 1) / 2) * h * 0.64, Math.cos(a) * 0.067 - Math.sin(a) * (j - (s.length - 1) / 2) * h * 0.64, 0.0148], { rot: [0, 0, -a] })); }); } });
  const handle = kit.pivot(safeDoor, [0.38, -0.12, 0.066], b => { b.cyl(M, [0.03, 0.034, 0.03], [0, 0, 0.012], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 18 }); b.tube(M, [[0, 0, 0.03], [-0.05, 0.005, 0.045], [-0.13, 0, 0.045], [-0.15, -0.01, 0.04]], 0.011, { c: BRASS }); b.sphere(M, 0.017, [-0.155, -0.012, 0.04], { c: BRASS }); });
  const needle = kit.pivot(safe, [0.29, 1.075, SD + 0.018], b => { b.box(M, [0.004, 0.075, 0.002], [0, 0.034, 0], { c: '#a02a30', r: 0 }); b.cyl(M, [0.008, 0.008, 0.006], [0, 0, 0], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 10 }); });
  const keyAhome = kit.pivot(safe, [-0.21, 0.916, 0.15], b => b.at(0, 0, 0, 0, () => { b.torus(M, [0.018, 0.0045], [0.05, 0, 0], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 16 }); b.box(M, [0.07, 0.006, 0.008], [0, 0, 0], { c: BRASS }); b.box(M, [0.006, 0.006, 0.02], [-0.03, 0, 0.012], { c: BRASS }); }));
  const steth = b => { b.tube('rubber', [[-0.05, 0.12, 0], [-0.045, 0.02, 0.01], [0, -0.04, 0.012], [0.045, 0.02, 0.01], [0.05, 0.12, 0]], 0.0045, { c: '#26282a' }); b.tube('rubber', [[0, -0.04, 0.012], [0.02, -0.1, 0.01], [-0.02, -0.15, 0.01], [0, -0.19, 0.008]], 0.0045, { c: '#26282a' }); b.cyl(M, [0.022, 0.022, 0.012], [0, -0.2, 0.008], { c: STEEL, rot: [Math.PI / 2, 0, 0], seg: 18 }); for (const s of [-1, 1]) b.sphere(M, 0.008, [s * 0.05, 0.125, 0], { c: '#e8e0cc' }); };
  const stethUsed = kit.pivot(safeDoor, [0.13, 0.12, 0.066], b => steth(b));

  // ---- H: Mr Ashby's rules, and the peg for the disc (the frame is 1.4 × 1.0 × 0.05, its foot 0.9 up)
  const cal = I('calendar'), RY = 1.4, PEG = [0.5, 1.33];
  { const b = kit.builder(); b.box('oak', [1.38, 0.97, 0.018], [0, RY, 0.01], { c: WALD }); b.frame('oak', [1.4, 1.0], [0, RY, 0.004], { c: WAL, bar: 0.05, depth: 0.036 }); b.frame(M, [1.3, 0.9], [0, RY, 0.016], { c: BRASS, bar: 0.012, depth: 0.012 });
    b.print('rules', [0.96, 0.686], [-0.15, RY, 0.0205]); b.box('oak', [0.29, 0.6, 0.004], [PEG[0] - 0.005, RY, 0.0195], { c: '#31513f', r: 0 }); b.cyl(M, [0.007, 0.007, 0.03], [PEG[0], PEG[1], 0.034], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 10 });
    b.torus(M, [0.012, 0.003], [PEG[0], PEG[1] + 0.2, 0.024], { c: BRASS, seg: 14 }); b.into(cal, 'rules'); }
  const letterRing = (b, pre, R, h, z, cw) => { for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; b.print(pre + ALPHA[i], [h * 0.86, h], [Math.sin(a) * R, Math.cos(a) * R, z], { rot: [0, 0, -a] }); } };
  const discOn = kit.pivot(cal, [PEG[0] - 0.004, PEG[1], 0.024], b => { b.cyl(M, [0.137, 0.137, 0.008], [0, 0, 0.002], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 52 }); letterRing(b, 'o', 0.12, 0.026, 0.0068); b.extrude(M, [[-0.008, 0], [0.008, 0], [0, -0.014]], 0.004, [0, 0.149, 0.004], { c: OX, r: 0 }); });
  const discIn = kit.pivot(discOn, [0, 0, 0.007], b => { b.cyl(M, [0.104, 0.104, 0.007], [0, 0, 0.002], { c: '#d6b05a', rot: [Math.PI / 2, 0, 0], seg: 48 }); letterRing(b, 'i', 0.088, 0.024, 0.0062); b.lathe(M, [[0.06, 0.004], [0.062, 0.006], [0.03, 0.007], [0.022, 0.014], [0, 0.015]], [0, 0, 0], { c: BRASSD, rot: [Math.PI / 2, 0, 0], seg: 26 }); });

  // ---- F: the time lock. Three clocks behind a glass that swings up, two number wheels and a winder under it
  const tl = I('timelock'), CY = 1.52, CX = [-0.41, 0, 0.41];
  { const b = kit.builder(); b.box(M, [1.4, 1.58, 0.1], [0, 1.2, 0.05], { c: STEELD, r: 0.02 }); for (const x of [-0.45, 0, 0.45]) b.print('turned', [0.44, 0.44], [x, 0.66, 0.1008]); b.box(M, [1.34, 0.74, 0.03], [0, CY, 0.112], { c: '#4e2a1c', r: 0.01 });
    b.frame(M, [1.38, 0.78], [0, CY, 0.11], { c: BRASS, bar: 0.035, depth: 0.05 });
    CX.forEach((x, i) => { b.lathe(M, [[0.165, 0], [0.195, 0], [0.2, 0.012], [0.186, 0.028], [0.17, 0.02], [0.165, 0.004]], [x, CY + 0.04, 0.128], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 44 }); b.print(['day', 'hour', 'minute'][i], [0.332, 0.332], [x, CY + 0.04, 0.1305]); b.cyl(M, [0.168, 0.168, 0.004], [x, CY + 0.04, 0.128], { c: '#e6d8b4', rot: [Math.PI / 2, 0, 0], seg: 36 }); if (full) b.screws(M, [0, 1, 2, 3].map(q => [x + Math.cos(q * TAU / 4 + 0.785) * 0.225, CY + 0.04 + Math.sin(q * TAU / 4 + 0.785) * 0.225, 0.128]), 0.008); });
    b.print('plMaker', [0.3, 0.09], [0, CY - 0.27, 0.129]); b.box(M, [1.3, 0.3, 0.05], [0, 0.87, 0.12], { c: '#525a60', r: 0.014 }); b.print('plWind', [0.52, 0.068], [0, 1.055, 0.112]);
    b.print('plTens', [0.2, 0.044], [-0.36, 0.755, 0.1465]); b.print('plUnits', [0.2, 0.044], [0.0, 0.755, 0.1465]); for (const x of [-0.36, 0]) { b.frame(M, [0.17, 0.16], [x, 0.875, 0.145], { c: BRASS, bar: 0.016, depth: 0.014 }); }
    b.screws(M, [[-0.62, 0.99, 0.146], [0.62, 0.99, 0.146], [-0.62, 0.75, 0.146], [0.62, 0.75, 0.146]], 0.011); for (const s of [-1, 1]) for (const y of [0.45, 1.05, 1.95]) b.sphere(M, 0.02, [s * 0.665, y, 0.1], { c: BRASS, scale: [1, 1, 0.6] }); b.into(tl, 'timelock'); }
  const hand = (len, w, c) => b => { b.extrude(M, [[-w, -len * 0.18], [w, -len * 0.18], [w * 0.7, len * 0.6], [w * 1.8, len * 0.72], [0, len], [-w * 1.8, len * 0.72], [-w * 0.7, len * 0.6]], 0.003, [0, 0, 0], { c, r: 0 }); b.cyl(M, [0.01, 0.01, 0.01], [0, 0, 0.002], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 12 }); };
  const hands = CX.map((x, i) => kit.pivot(tl, [x, CY + 0.04, 0.136], hand([0.115, 0.095, 0.13][i], [0.005, 0.006, 0.004][i], '#20242a')));
  const drum = x => kit.pivot(tl, [x, 0.875, 0.09], b => { b.cyl(M, [0.075, 0.075, 0.14], [0, 0, 0], { c: '#e4d7b2', rot: [0, 0, Math.PI / 2], seg: 40 }); for (let d = 0; d < 10; d++) { const a = -d / 10 * TAU; b.print('n' + d, [0.036, 0.05], [0, -Math.sin(a) * 0.0757, Math.cos(a) * 0.0757], { rot: [a, 0, 0] }); } });
  const drums = [drum(-0.36), drum(0)];
  const winder = kit.pivot(tl, [0.4, 0.88, 0.146], b => { b.cyl(M, [0.03, 0.036, 0.03], [0, 0, 0.012], { c: BRASSD, rot: [Math.PI / 2, 0, 0], seg: 20 }); for (const s of [-1, 1]) { b.torus(M, [0.045, 0.01], [s * 0.05, 0, 0.045], { c: BRASS, seg: 20 }); } b.cyl(M, [0.012, 0.012, 0.05], [0, 0, 0.03], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 12 }); });
  const clockGlass = kit.pivot(tl, [0, CY + 0.38, 0.168], b => { b.frame(M, [1.3, 0.74], [0, -0.375, -0.006], { c: BRASS, bar: 0.02, depth: 0.012 }); b.box('glass', [1.26, 0.7, 0.004], [0, -0.375, 0], { r: 0 }); b.sphere(M, 0.012, [0, -0.735, 0.014], { c: BRASS }); });

  // ---- U3: the bullion scale. A lock-up plinth, a steel plate on a ram, a beam and pointer over it
  const sc = I('scale');
  { const b = kit.builder(); const PG = '#2f4b3e'; b.box(M, [1.06, 0.07, 0.76], [0, 0.035, 0], { c: '#23302a', r: 0.02 }); for (const [w, h, d, x, y, z] of [[1.0, 0.46, 0.03, 0, 0.3, -0.34], [0.03, 0.46, 0.7, -0.485, 0.3, 0], [0.03, 0.46, 0.7, 0.485, 0.3, 0], [0.3, 0.46, 0.03, -0.35, 0.3, 0.34], [0.3, 0.46, 0.03, 0.35, 0.3, 0.34], [0.4, 0.09, 0.03, 0, 0.115, 0.34], [0.4, 0.07, 0.03, 0, 0.495, 0.34]]) b.box('gloss', [w, h, d], [x, y, z], { c: PG, r: 0.008 });
    b.box(M, [1.04, 0.03, 0.74], [0, 0.545, 0], { c: STEELD, r: 0.01 }); b.box('velvet', [0.42, 0.01, 0.3], [0, 0.165, 0.18], { c: '#3a1518', r: 0 }); b.box('fabric', [0.44, 0.34, 0.01], [0, 0.32, 0.02], { c: '#14110f', r: 0 }); for (const s of [-1, 1]) b.frame(M, [0.25, 0.34], [s * 0.34, 0.31, 0.352], { c: '#b58f3c', bar: 0.008, depth: 0.004, lip: false });
    // two turned columns at the back, a crosshead between them
    for (const s of [-1, 1]) b.lathe(M, [[0.05, 0], [0.05, 0.02], [0.03, 0.035], [0.022, 0.08], [0.02, 0.45], [0.028, 0.5], [0.038, 0.52], [0.03, 0.55], [0, 0.57]], [s * 0.42, 0.56, -0.29], { c: BRASS, seg: 18 }); b.box(M, [0.9, 0.05, 0.05], [0, 1.06, -0.29], { c: STEELD, r: 0.012 });
    b.lathe(M, [[0.07, 0], [0.09, 0], [0.09, 0.02], [0.075, 0.03]], [0, 1.09, -0.262], { c: BRASS, rot: [Math.PI / 2, 0, 0], seg: 28 }); b.cyl(M, [0.076, 0.076, 0.004], [0, 1.09, -0.258], { c: '#efe6cc', rot: [Math.PI / 2, 0, 0], seg: 28 }); b.print('plScale', [0.24, 0.054], [0, 0.545, 0.372]); b.into(sc, 'scale'); }
  const beam = kit.pivot(sc, [0, 0.99, -0.245], b => { b.extrude(M, [[-0.44, -0.012], [-0.1, -0.03], [0, -0.042], [0.1, -0.03], [0.44, -0.012], [0.44, 0.012], [0.1, 0.024], [0, 0.034], [-0.1, 0.024], [-0.44, 0.012]], 0.014, [0, 0, 0], { c: BRASS, r: 0.003 }); for (const s of [-1, 1]) { b.lathe(M, [[0, 0], [0.02, 0], [0.03, -0.03], [0.022, -0.07], [0, -0.08]], [s * 0.42, -0.02, 0.007], { c: STEEL, seg: 16 }); } b.box(M, [0.005, 0.14, 0.003], [0, 0.09, 0.016], { c: '#20242a', r: 0 }); });
  const beamLock = kit.pivot(sc, [0.3, 1.035, -0.22], b => { b.box(M, [0.03, 0.09, 0.02], [0, -0.03, 0], { c: '#a02a30', r: 0.006 }); b.sphere(M, 0.012, [0, 0.02, 0.012], { c: BRASS }); });
  const scPlate = kit.pivot(sc, [0, 0.69, 0.03], b => { b.box(M, [0.74, 0.024, 0.5], [0, 0, 0], { c: STEEL, r: 0.01 }); b.cyl(M, [0.05, 0.05, 0.16], [0, -0.09, 0], { c: '#d3d8dc', seg: 24 }); b.screws(M, [], 0.01); for (const s of [-1, 1]) b.box(M, [0.74, 0.018, 0.012], [0, 0.016, s * 0.244], { c: BRASS, r: 0.004 }); });
  const scDoor = kit.pivot(sc, [-0.195, 0.305, 0.345], b => { b.box('gloss', [0.39, 0.29, 0.02], [0.195, 0, 0], { c: '#38594a', r: 0.006 }); b.frame(M, [0.36, 0.26], [0.195, 0, 0.011], { c: '#b58f3c', bar: 0.008, depth: 0.004, lip: false }); b.sphere(M, 0.013, [0.355, 0, 0.02], { c: BRASS }); });
  const bag = kit.pivot(sc, [0, 0.17, 0.2], b => { b.lathe('fabric', [[0, 0], [0.09, 0.005], [0.115, 0.05], [0.1, 0.11], [0.05, 0.15], [0.03, 0.165], [0.045, 0.19], [0.02, 0.185], [0, 0.18]], [0, 0, 0], { c: '#b09a6c', seg: 20 }); b.torus('fabric', [0.032, 0.005], [0, 0.162, 0], { c: OX, rot: [Math.PI / 2, 0, 0], seg: 14 }); b.box('card', [0.08, 0.05, 0.002], [0.0, 0.07, 0.112], { c: PAPER, rot: [-0.1, 0, 0.1] }); });

  // ---- THE BARS: twelve on the trolley, moved one at a time to the plate: twelve in each place, and how many show
  const barAt = (b, x, y, z, ry = 0) => b.at(x, y, z, ry, () => { b.extrude('gold', [[-0.045, 0], [0.045, 0], [0.033, 0.042], [-0.033, 0.042]], 0.19, [0, 0, -0.095], { c: '#d9ae4a', r: 0.004 }); });
  const stack = (parent, place) => { const L = [...Array(12)].map((_, i) => { const [x, y, z, ry = 0] = place(i); const g = kit.pivot(parent, [x, y, z], b => barAt(b, 0, 0, 0)); g.rotation.y = ry; return g; }); return n => L.forEach((g, i) => { g.visible = i < n; }); };
  const tr = I('trolley');
  { const b = kit.builder(); for (const y of [0.22, 0.6]) { b.box('oak', [1.08, 0.03, 0.6], [0, y, 0], { c: '#6a4a30', r: 0.008 }); for (const s of [-1, 1]) { b.box(M, [1.12, 0.05, 0.012], [0, y + 0.004, s * 0.306], { c: STEELB, r: 0.004 }); b.box(M, [0.012, 0.05, 0.62], [s * 0.553, y + 0.004, 0], { c: STEELB, r: 0.004 }); } }
    for (const x of [-0.53, 0.53]) for (const z of [-0.29, 0.29]) { b.box(M, [0.035, 0.58, 0.035], [x, 0.36, z], { c: STEELB, r: 0.006 }); b.torus('rubber', [0.055, 0.02], [x, 0.075, z], { c: '#1e1e1e', rot: [0, 0, 0], seg: 20 }); b.cyl(M, [0.045, 0.045, 0.02], [x, 0.075, z], { c: STEELD, rot: [Math.PI / 2, 0, 0], seg: 16 }); }
    b.tube(M, [[-0.56, 0.62, -0.26], [-0.58, 0.86, -0.25], [-0.58, 0.88, 0], [-0.58, 0.86, 0.25], [-0.56, 0.62, 0.26]], 0.014, { c: BRASS }); b.box('velvet', [0.98, 0.012, 0.5], [0, 0.62, 0], { c: GREEN, r: 0.004 });
    b.at(-0.25, 0.236, 0.02, 0.2, () => { b.lathe('fabric', [[0, 0], [0.12, 0], [0.15, 0.06], [0.13, 0.15], [0.06, 0.21], [0.04, 0.22], [0.06, 0.26], [0, 0.25]], [0, 0, 0], { c: '#b8a67c', seg: 20 }); b.torus('fabric', [0.045, 0.006], [0, 0.215, 0], { c: '#5a4a30', rot: [Math.PI / 2, 0, 0] }); }); b.at(0.08, 0.236, -0.06, 0.8, () => b.lathe('fabric', [[0, 0], [0.11, 0], [0.13, 0.05], [0.12, 0.12], [0.05, 0.18], [0.035, 0.19], [0.05, 0.22], [0, 0.21]], [0, 0, 0], { c: '#a89468', seg: 20 }));
    b.box(M, [0.26, 0.12, 0.34], [0.36, 0.297, 0], { c: '#2c3d50', r: 0.01 }); b.box(M, [0.05, 0.035, 0.006], [0.36, 0.31, 0.172], { c: BRASS }); b.into(tr, 'trolley'); }
  const showTrolley = stack(tr, i => [-0.36 + (i % 6) * 0.13, 0.627, i < 6 ? -0.115 : 0.115, 0]);
  const showPlate = stack(scPlate, i => (i < 4 ? [-0.21 + i * 0.14, 0.013, 0] : i < 7 ? [-0.14 + (i - 4) * 0.14, 0.057, 0] : [-0.2 + (i - 7) * 0.1, 0.1, 0]));
  const barsProp = new THREE.Group(); tr.add(barsProp);

  // ---- T: the auditor's desk, its adding machine
  const dk = I('desk'), DT = 0.775;
  { const b = kit.builder(); b.box('oak', [1.66, 0.045, 0.86], [0, DT - 0.0225, 0], { c: WAL, r: 0.012 }); b.box('leather', [1.4, 0.004, 0.62], [0, DT + 0.001, 0.0], { c: GREEN, r: 0.001 }); for (const s of [-1, 1]) { b.box(M, [1.42, 0.003, 0.006], [0, DT + 0.002, s * 0.313], { c: '#b58f3c', r: 0 }); b.box(M, [0.006, 0.003, 0.63], [s * 0.708, DT + 0.002, 0], { c: '#b58f3c', r: 0 }); }
    for (const s of [-1, 1]) { b.box('oak', [0.44, 0.68, 0.74], [s * 0.56, 0.4, 0], { c: WAL, r: 0.01 }); b.box('oak', [0.47, 0.06, 0.78], [s * 0.56, 0.03, 0], { c: WALD, r: 0.012 }); for (let i = 0; i < 3; i++) for (const f of [-1, 1]) { b.box('oak', [0.37, 0.18, 0.016], [s * 0.56, 0.18 + i * 0.205, f * 0.374], { c: '#6b472c', r: 0.007 }); b.tube(M, [[s * 0.56 - 0.045, 0.19 + i * 0.205, f * 0.383], [s * 0.56, 0.175 + i * 0.205, f * 0.402], [s * 0.56 + 0.045, 0.19 + i * 0.205, f * 0.383]], 0.005, { c: BRASS }); } }
    b.box('oak', [0.7, 0.1, 0.72], [0, 0.69, 0], { c: WAL }); b.print('blotter', [0.42, 0.29], [-0.03, DT + 0.0045, 0.13], { rot: [-Math.PI / 2, 0, 0] }); for (const s of [-1, 1]) b.box('leather', [0.035, 0.006, 0.31], [-0.03 + s * 0.215, DT + 0.005, 0.13], { c: OX, r: 0.002 });
    // the adding machine: a curved black case, keys in rows, a paper roll, the crank on its right
    b.at(0.45, DT, 0.0, 0, () => { const sh = new THREE.Shape(); sh.moveTo(-0.19, 0); sh.lineTo(0.17, 0); sh.quadraticCurveTo(0.2, 0.0, 0.2, 0.03); sh.lineTo(0.2, 0.06); sh.lineTo(0.02, 0.17); sh.quadraticCurveTo(-0.03, 0.24, -0.1, 0.24); sh.quadraticCurveTo(-0.19, 0.24, -0.19, 0.14); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 8 }); g.rotateY(-Math.PI / 2); g.translate(0.14, 0, 0); b.geo('gloss', g, [0, 0, 0], { c: '#1d2220' });
      for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const z = 0.17 - r * 0.031, y = 0.083 + r * 0.0205; b.cyl('gloss', [0.0095, 0.011, 0.014], [-0.1 + c * 0.033, y, z], { c: c === 6 ? '#a02a30' : (c % 3 === 2 ? '#2c5140' : '#efe6d0'), rot: [0.54, 0, 0], seg: 10 }); }
      b.cyl('paper', [0.026, 0.026, 0.12], [0, 0.262, -0.12], { c: '#f3ecd8', rot: [0, 0, Math.PI / 2], seg: 20 }); b.box('paper', [0.115, 0.1, 0.001], [0, 0.29, -0.09], { c: '#f6f0de', rot: [-0.25, 0, 0], r: 0 }); b.box(M, [0.2, 0.05, 0.01], [0, 0.2, 0.016], { c: BRASS, rot: [-0.55, 0, 0], r: 0.004 }); });
    // pencils in a pot, sharpened; papers; an ink-stand; a bowler's worth of clutter
    b.lathe('leather', [[0.034, 0], [0.036, 0.09], [0.031, 0.09], [0.03, 0.01], [0, 0.01]], [-0.62, DT, -0.24], { c: OX, seg: 18 }); for (let i = 0; i < 5; i++) { const a = i * 1.3; b.tube('oak', [[-0.62 + Math.cos(a) * 0.012, DT + 0.012, -0.24 + Math.sin(a) * 0.012], [-0.62 + Math.cos(a) * 0.036, DT + 0.17 - i * 0.006, -0.24 + Math.sin(a) * 0.036]], 0.0036, { c: ['#c9962e', '#8c1f2c', '#2c5140', '#c9962e', '#22324f'][i], straight: true, seg: 6 }); }
    b.tube('oak', [[-0.2, DT + 0.009, 0.3], [-0.03, DT + 0.009, 0.32]], 0.004, { c: '#c9962e', straight: true }); if (full) { b.print('papers', [0.15, 0.2], [-0.52, DT + 0.004, 0.12], { rot: [-Math.PI / 2, 0, 0.15] }); b.print('papers', [0.15, 0.2], [-0.48, DT + 0.006, 0.09], { rot: [-Math.PI / 2, 0, -0.12] }); }
    b.box(M, [0.2, 0.012, 0.1], [-0.1, DT + 0.006, -0.28], { c: BRASS, r: 0.004 }); for (const s of [-1, 1]) b.lathe('gloss', [[0, 0.004], [0.03, 0.004], [0.034, 0.02], [0.028, 0.04], [0.014, 0.044], [0.014, 0.05]], [-0.1 + s * 0.05, DT + 0.01, -0.28], { c: '#2a3f55', seg: 14 });
    deskLamp(b, -0.36, DT, -0.22); b.into(dk, 'desk'); }
  lampMats.push(lampShade(dk, -0.36, DT + 0.285, -0.18));
  const crank = kit.pivot(dk, [0.62, DT + 0.12, 0.0], b => { b.cyl(M, [0.02, 0.02, 0.02], [0, 0, 0], { c: STEEL, rot: [0, 0, Math.PI / 2], seg: 14 }); b.tube(M, [[0.01, 0, 0], [0.018, 0.07, -0.01], [0.018, 0.12, -0.01]], 0.007, { c: STEEL }); b.lathe('gloss', [[0, 0], [0.012, 0.005], [0.015, 0.03], [0.01, 0.05], [0, 0.052]], [0.018, 0.115, -0.01], { c: '#26201c', seg: 14 }); });
  const total = kit.screen(192, 48, [0.17, 0.0425]); total.mesh.position.set(0.45, DT + 0.2, 0.0225); total.mesh.rotation.x = -0.55; dk.add(total.mesh);
  const drawTotal = n => total.draw((g, w, h) => { g.fillStyle = '#17150f'; g.fillRect(0, 0, w, h); [...String(n).padStart(6, ' ')].forEach((c, i) => { g.fillStyle = '#efe6cc'; g.fillRect(4 + i * 31, 4, 28, h - 8); txt(g, c, 18 + i * 31, h / 2 + 2, 38, { b: 'bold' }); }); });
  const slip = kit.pivot(dk, [-0.03, DT + 0.008, 0.13], b => { b.box('paper', [0.13, 0.0015, 0.174], [0, 0, 0], { c: '#f3ebd4', r: 0 }); b.print('slip', [0.128, 0.171], [0, 0.0012, 0], { rot: [-Math.PI / 2, 0, 0] }); }); slip.rotation.y = 0.12;

  // ---- C1: the green-shaded pendant
  const pen = I('desklamp');
  { const b = kit.builder(); b.lathe(M, [[0, 0], [0.055, 0], [0.05, -0.02], [0.02, -0.045], [0, -0.05]], [0, 0, 0], { c: BRASS, seg: 20 }); b.cyl(M, [0.006, 0.006, 0.52], [0, -0.3, 0], { c: BRASS, seg: 8 }); b.lathe(M, [[0, 0], [0.03, 0], [0.04, -0.03], [0.05, -0.07], [0.045, -0.09]], [0, -0.55, 0], { c: BRASS, seg: 20 }); b.into(pen, 'pendant'); }
  const penM = glowing(pen, [0, 0, 0], 'gloss', { glow: 0.25, side: THREE.DoubleSide }, b => lathe(b, [[0.045, 0.2], [0.06, 0.195], [0.12, 0.16], [0.21, 0.09], [0.27, 0.01], [0.275, 0.0]], -0.84)), penBulb = bulb(pen, [[0, -0.76, 0]], 0.045, '#fff0cf');

  // ---- THE WALLS: steel plates, riveted, over a marble dado with a brass rail
  const doors = [[0.31, 1.49], [4.51, 5.69]], hatch = [[1.72, 4.28]];
  const dress = (W, H, gaps) => b => {                                        // the marble, the brass rail and the riveted battens; the doorways left out
    let runs = [[0, W]]; for (const [a, c] of gaps) runs = runs.flatMap(([x, y]) => [[x, Math.min(y, a)], [Math.max(x, c), y]]).filter(r => r[1] - r[0] > 0.03);
    for (const [x0, x1] of runs) { const n = Math.max(1, Math.round((x1 - x0) / 0.7)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { b.box('stone', [w - 0.006, 0.78, 0.02], [x0 + (i + 0.5) * w, 0.5, 0.04], { c: MARBLE, r: 0.004 }); b.print('marble' + (i % 2), [w - 0.012, 0.772], [x0 + (i + 0.5) * w, 0.5, 0.0505], { rot: [0, 0, i % 4 > 1 ? Math.PI : 0] }); } b.box('stone', [x1 - x0, 0.12, 0.035], [(x0 + x1) / 2, 0.06, 0.046], { c: '#6e6a62', r: 0.01 }); b.box('stone', [x1 - x0, 0.05, 0.045], [(x0 + x1) / 2, 0.91, 0.05], { c: '#b98f3a', r: 0.012 }); }
    const inGap = x => gaps.some(([a, c]) => x > a && x < c); for (let x = 0.6; x < W - 0.3; x += 1.2) { if (inGap(x)) continue; b.box('stone', [0.05, H - 1.08, 0.014], [x, 0.94 + (H - 1.08) / 2, 0.035], { c: '#7f888e', r: 0.004 }); if (full) for (let i = 0; i < 7; i++) b.cyl('stone', [0.008, 0.010, 0.006], [x, 1.1 + i * 0.29, 0.044], { c: '#b9bec2', rot: [Math.PI / 2, 0, 0], seg: 5 }); }
    b.box('stone', [W, 0.09, 0.03], [W / 2, H - 0.06, 0.044], { c: '#7f888e', r: 0.01 });
  };
  const skin = gaps => (full ? { add: (b, W, H) => dress(W, H, gaps)(b) } : {});
  kit.skins({ all: { mat: 'steel', c: '#98a1a7', skirt: false }, right: skin([]), left: skin([]), front: skin(doors), back: skin(hatch) });
  const T5 = 0.5, soft = kit.softGoods({ floor: { mat: 'steel', c: '#5d5a54', add(b, W, D) { for (let i = 0; i < W / T5; i++) for (let j = 0; j < D / T5; j++) { const edge = i === 0 || j === 0 || i === W / T5 - 1 || j === D / T5 - 1; b.print('marble' + (edge || (i % 3 === 1 && j % 3 === 1) ? 2 : (i + j) % 2), [T5, T5], [(i + 0.5) * T5, 0.0125, (j + 0.5) * T5], { rot: [-Math.PI / 2, 0, ((i * 7 + j * 3) % 4) * Math.PI / 2] }); } } },
    ceiling: { mat: 'steel', c: '#a7aeb2', y: 3.12, holes: ['C1'], add(b, W, D, y) { for (const x of [0.05, 1.5, 4.5, 5.95]) b.box('steel', [0.1, 0.05, D], [x, y - 0.02, D / 2], { c: '#7f888e', r: 0 }); for (const z of [0.05, 1.75, 5.25, 6.95]) b.box('steel', [W, 0.06, 0.1], [W / 2, y - 0.02, z], { c: '#7f888e', r: 0 }); } }, entry: { mat: 'steel', c: '#8a9298' }, exit: { mat: 'steel', c: '#8a9298' } });

  // ================================================================ LIGHT: one function of four figures, so any moment can be posed
  kit.ambient('#aebac2', '#6f675a', 0.62);
  const L = {
    pend: kit.light({ at: [3, 2.35, 3.5], c: '#fff1d8', k: 1.1, range: 4.6 }), near: kit.light({ at: [3, 2.95, 1.5], c: '#e9f1f6', k: 0.9, range: 4.8 }), far: kit.light({ at: [3, 2.95, 5.5], c: '#e9f1f6', k: 0.9, range: 4.8 }),
    grille: kit.light({ at: [5.6, 1.35, 3.3], c: '#ffe2a8', k: 0.25, range: 1.8 }), ledger: kit.light({ at: [5.65, 1.4, 1.7], c: '#ffe2a8', k: 0.22, range: 1.7 }), pull: kit.light({ at: [0.65, 1.62, 6.6], c: '#8effb8', k: 0, range: 5 }), bolt: kit.light({ at: [0.32, 1.95, 3.5], c: '#dff0ff', k: 0.3, range: 2.0 }), door: kit.light({ at: [5.1, 2.1, 0.7], c: '#ffd9a0', k: 0, range: 3.2 }),
  };
  const S = { pull: 0, twin: 0, fin: 0, last: '' };
  function relight() {
    const g = S.pull * (1 - ease(seg(S.fin, 0.2, 3.5))), key = `${g.toFixed(3)}|${S.fin.toFixed(2)}`; if (key === S.last) return; S.last = key;
    const mixc = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), g).getHexString(), up = ease(seg(S.fin, 0.2, 3.5));
    kit.ambient(mixc('#aebac2', '#3f6b52'), mixc('#6f675a', '#223428'), lerp(0.62, 0.62, g) + 0.1 * up);
    L.pend.set({ k: lerp(1.1, 0.35, g) + 0.4 * up, c: mixc('#fff1d8', '#7dffb0') }); L.near.set({ k: lerp(0.9, 0.62, g) + 0.3 * up, c: mixc('#e9f1f6', '#8fd8ac') }); L.far.set({ k: lerp(0.9, 0.16, g) + 0.3 * up, c: mixc('#e9f1f6', '#8fd8ac') });
    for (const n of ['grille', 'ledger']) L[n].set({ k: lerp(0.24, 0.75, g), c: mixc('#ffe2a8', '#a8ffc4') }); L.pull.set({ k: 0.95 * g }); L.bolt.set({ k: lerp(0.3, 0.85, g) }); L.door.set({ k: 1.5 * ease(seg(S.fin, 6, 11)) });
    lampMats.forEach(m => m.set({ glow: lerp(0.12, 0.95, g) })); pullShadeM.set({ glow: lerp(0.06, 1.0, g) }); penM.set({ glow: lerp(0.3, 0.12, g) }); pullBulb.set(0, g); penBulb.set(0, lerp(1, 0.12, g)); boltSlot.set(0, 0.25 + 0.75 * g);
  }

  // ================================================================ THE EXIT DOOR's great wheel: it stands on the wall between the time lock and the door
  soft.floor.traverse(m => { if (m.isMesh && m.material === kit.mat.print) m.material = kit.material('print', { rough: 0.16, grime: 0.1 }); });   // the marble is polished
  const doorwork = new THREE.Group(); doorwork.name = 'soft: doorwork'; doorwork.userData.soft = 'doorwork'; kit.piece('soft-goods').add(doorwork);
  const wheelAt = new THREE.Group(); wheelAt.position.set(4.12, 1.76, 0.03); doorwork.add(wheelAt);
  { const b = kit.builder(); b.lathe(M, [[0, 0], [0.14, 0], [0.15, 0.015], [0.12, 0.03], [0.05, 0.04], [0.045, 0.07], [0, 0.075]], [0, 0, 0], { c: STEELD, rot: [Math.PI / 2, 0, 0], seg: 36 }); b.screws(M, [...Array(8)].map((_, i) => [Math.cos(i / 8 * TAU) * 0.125, Math.sin(i / 8 * TAU) * 0.125, 0.026]), 0.009); b.into(wheelAt, 'wheelboss'); }
  const greatWheel = kit.pivot(wheelAt, [0, 0, 0.085], b => { b.wheel(M, 0.2, [0, 0, 0], { c: BRASS, spokes: 5 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.sphere(M, 0.02, [Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0], { c: STEEL }); } });
  // a line of light round the door
  const LINE = 31, lineAt = i => (i < 12 ? [4.49, 0.15 + i * 0.175, 0.1] : i < 19 ? [4.6 + (i - 12) * 0.167, 2.24, 0.1] : [5.71, 2.075 - (i - 19) * 0.175, 0.1]);
  const doorLine = [...Array(LINE)].map((_, i) => kit.pivot(doorwork, lineAt(i), b => b.box('glow', i < 12 || i > 18 ? [0.018, 0.165, 0.012] : [0.16, 0.018, 0.012], [0, 0, 0], { c: '#ffe2a4', r: 0 })));

  // ================================================================ THE POSES
  const pose = { bolt: [0, 0, 0], all: 0, open: [0, 0, 0] };
  const poseBolts = () => {
    const a = pose.all;
    bolts.forEach((g, i) => { g.position.x = 0.13 * pose.open[i] + 0.04 * ease(seg(a, 0, 0.2)); }); cranks.forEach((g, i) => { g.rotation.z = -0.35 - 0.8 * pose.open[i] - 0.3 * ease(seg(a, 0.1, 0.5)); }); levers.forEach((g, i) => { g.rotation.x = -0.35 + 0.95 * pose.open[i]; });
    bars.forEach((g, q) => { const k = ease(seg(a, 0.15 + q * 0.16, 0.45 + q * 0.16)); g.position.x = -0.17 * k; }); gears[0].rotation.z = ease(a) * TAU * 1.5; gears[1].rotation.z = -ease(a) * TAU * 1.5 * 22 / 18;
  };
  const bolted = v => { const o = [0, 0, 0]; for (const n of v || []) o[n - 1] ^= 1; return o; };
  const START = 17 * 60;                                                       // Friday 5:00 pm, in minutes
  const poseClocks = (mins, sec = 0) => { hands[0].rotation.z = -(mins / 1440 / 7) * TAU; hands[1].rotation.z = -((mins / 720) % 1) * TAU; hands[2].rotation.z = -((mins / 60) % 1) * TAU - sec; };
  const N = { ring: 0, dial: 0, needle: 0, drums: [0, 0], adds: 0 }, FIG = [412, 268, 95, 540];

  const mechanisms = {
    box327(k) { door327.rotation.y = -1.75 * ease(seg(k, 0, 0.4)); tray327.position.z = 0.22 + 0.24 * ease(seg(k, 0.3, 1)); },
    scaleArm(k) { const f = seg(k, 0.2, 1); beamLock.position.y = 1.035 + 0.05 * ease(seg(k, 0, 0.25)); beamLock.rotation.z = -0.9 * ease(seg(k, 0, 0.25)); beam.rotation.z = Math.sin(f * 14) * 0.13 * (1 - f) * Math.min(1, f * 8); },
    scalePlate(k) { scPlate.position.y = 0.69 - 0.085 * ease(seg(k, 0, 0.55)); scDoor.rotation.y = -1.7 * ease(seg(k, 0.55, 1)); },
    safeDoor(k) { handle.rotation.z = 0.95 * ease(seg(k, 0.05, 0.25)); safeDoor.rotation.y = -1.08 * ease(seg(k, 0.3, 1)); },
    cardFour(k) { card4.rotation.x = 1.75 * ease(seg(k, 0, 0.45)); const f = seg(k, 0.35, 0.8), e = f * f; keyBhome.position.set(lerp(sx(3), 0.0, f), lerp(sy(3), 0.968, e), lerp(0.05, 0.23, Math.min(1, f * 1.6))); keyBhome.rotation.set(-1.5 * f, 0, 2.2 * f); },
    twinBox(k) { bigBox.position.z = 0.22 + 0.27 * ease(seg(k, 0.12, 1)); const g = ease(seg(k, 0, 0.12)); noteLamps[0].set(0, g); noteLamps[1].set(0, g); },
    pullLamp(k) { cord.position.y = 1.68 - 0.05 * Math.sin(Math.PI * seg(k, 0, 0.18)); S.pull = ease(seg(k, 0.12, 0.4)); clockGlass.rotation.x = -1.2 * ease(seg(k, 0.4, 1)); relight(); },
    clockRun(k) { const e = ease(seg(k, 0, 0.84)); poseClocks(START + 63 * 60 * e); guard.position.y = 0.7 - 0.27 * ease(seg(k, 0.86, 1)); guard.visible = true; winder.rotation.z = -e * TAU * 2; },
    bolts(k) { pose.all = k; poseBolts(); },
  };

  const cues = { box327: [[0, 'click'], [0.35, 'slide'], [0.95, 'thunk']], scaleArm: [[0, 'click'], [0.2, 'ding']], scalePlate: [[0, 'motor'], [0.5, 'thunk'], [0.58, 'creak']], safeDoor: [[0, 'clunk'], [0.08, 'clunk'], [0.3, 'creak'], [0.96, 'thunk']], cardFour: [[0, 'click'], [0.75, 'coin']], twinBox: [[0, 'chime'], [0.12, 'slide'], [0.95, 'thunk']], pullLamp: [[0.08, 'click'], [0.42, 'creak']], clockRun: [[0, 'ratchet'], [0.3, 'ratchet'], [0.6, 'ratchet'], [0.85, 'chime'], [0.9, 'chime'], [0.95, 'chime'], [0.99, 'clunk']], bolts: [[0, 'clunk'], [0.18, 'slide'], [0.34, 'clunk'], [0.5, 'clunk'], [0.66, 'clunk'], [0.82, 'thunk']] };

  const inputs = {
    audit: { initial: '', show() {}, wrong() { ctx.sfx('knock'); } },
    disc: { initial: '', judge: 'submit', show(v) { let n = 0; if (v) for (let i = 0; i < 26; i++) if (back(CIPHER, i) === v) n = i; N.ring = n; discIn.rotation.z = n / 26 * TAU; }, wrong() { ctx.sfx('buzz', { gain: 0.4 }); ctx.toast('The spring stays put.'); } },
    bars7: { initial: 0, show(v) { showPlate(v | 0); showTrolley(12 - (v | 0)); } },
    dialsafe: { initial: [], show(v) { N.dial = v && v.length ? v[v.length - 1] : 0; dialPose(); }, work(k, t) { N.dial = (Math.sin(t * 0.7) * 24 + 60) % 60; N.needle = Math.max(0, Math.sin(t * 2.3) * 4 - 3); dialPose(); } },
    signature: { initial: 0, show() {}, wrong() { ctx.sfx('buzz', { gain: 0.4 }); ctx.toast('The rack does not stir. A copy.'); } },
    twinkeys: { initial: [], show(v) { keyAin.rotation.z = (v || []).includes('key A') ? -Math.PI / 2 : 0; keyBin.rotation.z = (v || []).includes('key B') ? -Math.PI / 2 : 0; } },
    bookcipher: { initial: null, show() {} },
    clocks: { initial: '00', judge: 'submit', show(v) { const s = String(v || '00').padStart(2, '0'); N.drums = [+s[0], +s[1]]; drums.forEach((d, i) => { d.rotation.x = N.drums[i] / 10 * TAU; }); }, wrong() { ctx.sfx('buzz', { gain: 0.5 }); ctx.toast('The winder springs back. Not that many hours.'); } },
    boltwork: { initial: [], judge: v => { const o = bolted(v); return !!(o[0] && o[1] && o[2]); }, show(v) { pose.open = bolted(v); poseBolts(); } },
  };
  function dialPose() { dial.rotation.z = N.dial / 60 * TAU; needle.rotation.z = 0.75 - 1.5 * clamp(N.needle); }

  // ================================================================ THE CONTROLS
  const controls = [], C = o => controls.push(o), hit = (p, s, at) => kit.hit(p, s, at);
  const boxHits = (item, base, skip) => { for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { if (skip(r, c)) continue; const n = base + r * COLS + c, [x, y] = cell(r, c); C({ id: `box-${n}`, object: hit(item, [0.17, 0.215, 0.05], [x, y, 0.425]), label: `Box ${n}`, hint: 'try it', ...(base === 300 ? { puzzle: 'audit' } : {}), when: () => !(n === 327 && game.state('audit') === 'done'), press() { if (base === 300 && game.can('audit') && game.state('audit') === 'ready') { ctx.sfx('knock', { gain: 0.5 }); if (n !== 327) ctx.toast('Locked.'); game.set('audit', String(n)); } else { ctx.sfx('knock', { gain: 0.5 }); ctx.toast('Locked.'); } } }); } };
  boxHits(boxesA, 300, () => false); boxHits(boxesB, 600, mid); boxHits(boxesC, 800, mid);
  C({ id: 'auditslip', prop: 'auditslip', object: slip });
  C({ id: 'adder', object: hit(dk, [0.34, 0.3, 0.42], [0.47, DT + 0.15, 0.0]), label: () => (N.adds ? 'Adding machine' : 'Adding machine, cleared'), hint: 'ring up the next figure', press() { N.adds = (N.adds + 1) % 5; ctx.sfx('ratchet'); N.crank = 1; const t = FIG.slice(0, N.adds).reduce((a, b2) => a + b2, 0); drawTotal(t); ctx.toast(N.adds ? `Plus ${FIG[N.adds - 1]}: ${t.toLocaleString('en-US')}` : 'Cleared.'); } });
  C({ id: 'rules', object: hit(cal, [0.95, 0.7, 0.03], [-0.16, RY, 0.025]), label: 'Mr Ashby\'s rules', read: { title: 'Rules of this strongroom', w: 1050, h: 750, draw: drawRules } });
  C({ id: 'cipherdisc', prop: 'cipherdisc', object: discProp });
  const discHung = () => game.propState('cipherdisc') === 'used';
  C({ id: 'peg', puzzle: 'disc', object: hit(cal, [0.26, 0.26, 0.04], [PEG[0], PEG[1], 0.03]), label: 'A brass peg', hint: 'hang the disc on it', when: () => !discHung(), press() { if (!game.has('cipherdisc')) return ctx.toast('A peg with nothing on it.'); game.use('cipherdisc', 'disc'); ctx.sfx('click'); } });
  const turnRing = n => { if (game.state('disc') !== 'ready') return; const r = (N.ring + n + 26) % 26; ctx.sfx('click', { gain: 0.5 }); game.set('disc', back(CIPHER, r)); };
  C({ id: 'ring-left', puzzle: 'disc', object: hit(cal, [0.095, 0.26, 0.05], [PEG[0] - 0.09, PEG[1], 0.034]), label: () => `Cipher disc, turned ${N.ring}`, hint: 'turn it back one', when: discHung, press: () => turnRing(-1), wheel: n => turnRing(n > 0 ? 1 : -1) });
  C({ id: 'ring-right', puzzle: 'disc', object: hit(cal, [0.095, 0.26, 0.05], [PEG[0] + 0.09, PEG[1], 0.034]), label: () => `Cipher disc, turned ${N.ring}`, hint: 'turn it on one', when: discHung, press: () => turnRing(1), wheel: n => turnRing(n > 0 ? 1 : -1) });
  C({ id: 'ring-boss', puzzle: 'disc', object: hit(cal, [0.075, 0.08, 0.06], [PEG[0], PEG[1], 0.036]), label: () => `The boss of the disc. The line reads: ${N.ring ? back(CIPHER, N.ring) : CIPHER}`, hint: 'press it home', when: discHung, press() { ctx.sfx('click'); game.submit('disc'); } });
  C({ id: 'barpile', puzzle: 'bars7', object: hit(tr, [0.95, 0.16, 0.5], [0, 0.68, 0]), label: 'Gold-painted bars', hint: 'carry one to the scale', press() { if (game.state('bars7') !== 'ready') return ctx.toast('Heavy. And the scale is locked.'); ctx.sfx('thunk'); game.set('bars7', (game.value('bars7') | 0) + 1); } });
  C({ id: 'plate', puzzle: 'bars7', object: hit(sc, [0.74, 0.16, 0.5], [0, 0.72, 0.03]), label: () => `Steel plate: ${game.value('bars7') | 0 || 'nothing'} on it`, hint: 'take one off', press() { const n = game.value('bars7') | 0; if (game.state('bars7') === 'ready' && n) { ctx.sfx('thunk'); game.set('bars7', n - 1); } } });
  C({ id: 'stethoscope', prop: 'stethoscope', object: bag });
  C({ id: 'safecard', object: hit(safe, [0.17, 0.19, 0.03], [0.29, 0.82, SD + 0.01]), label: 'A worn card', read: { title: 'A worn card', w: 600, h: 680, draw: drawSafeCard } });
  // the dial: hold a side and it turns at a steady rate; at the number the tumbler drops and the dial sticks for a second. Let go there and it counts
  const WANT = [18, 42, 27], DIR = [1, -1, 1], RATE = 8, STICK = 1.1; let stick = 0, mark = 0;
  const turning = dir => ({
    hold(dt) {
      if (game.state('dialsafe') !== 'ready') return; if (game.has('stethoscope')) game.use('stethoscope', 'dialsafe');
      const n = (game.value('dialsafe') || []).length, want = WANT[n]; if (stick > 0) { stick -= dt; N.needle = clamp(stick * 3); dialPose(); if (stick <= 0) { stick = 0; N.dial = (N.dial + dir * 0.6 + 60) % 60; } return; }
      const was = N.dial; N.dial = (N.dial + dir * RATE * dt + 60) % 60; if (Math.floor(N.dial) !== mark) { mark = Math.floor(N.dial); ctx.sfx('click', { gain: 0.12 }); }
      const d = (want - was) * dir, dd = ((d % 60) + 60) % 60; if (dir === DIR[n] && dd > 0.05 && dd <= RATE * dt + 0.001) { N.dial = want; stick = STICK; N.needle = 1; ctx.sfx('clunk'); } dialPose();
    },
    release() { if (game.state('dialsafe') !== 'ready') return; if (stick > 0) { stick = 0; N.needle = 0; const v = [...(game.value('dialsafe') || []), Math.round(N.dial)]; ctx.sfx('thunk'); game.set('dialsafe', v); } else { N.needle = 0; dialPose(); } },
  });
  C({ id: 'dial-left', puzzle: 'dialsafe', object: hit(safeDoor, [0.12, 0.24, 0.08], [0.185, 0.16, 0.09]), label: () => `Safe dial, at ${Math.floor(N.dial)}`, hint: 'hold to turn it left, let go when it drops', ...turning(1) });
  C({ id: 'dial-right', puzzle: 'dialsafe', object: hit(safeDoor, [0.12, 0.24, 0.08], [0.315, 0.16, 0.09]), label: () => `Safe dial, at ${Math.floor(N.dial)}`, hint: 'hold to turn it right, let go when it drops', ...turning(-1) });
  C({ id: 'keyA', prop: 'keyA', object: hit(safe, [0.16, 0.08, 0.12], [-0.21, 0.92, 0.16]) });
  C({ id: 'specimen', object: hit(gr, [0.36, 0.17, 0.03], [0.02, 1.615, 0.045]), label: 'Specimen signature', read: { title: 'R. M. Quill: the specimen, and the six cards', w: 1020, h: 760, draw(g, w, h) { g.fillStyle = '#31513f'; g.fillRect(0, 0, w, h); const put = (i, x, y, cw, ch) => { g.save(); g.translate(x, y); drawSig(i)(g, cw, ch); g.restore(); }; put(-1, 300, 24, 420, 186); for (let i = 0; i < 6; i++) put(i, 24 + (i % 3) * 330, 250 + Math.floor(i / 3) * 250, 312, 156); } } });
  for (let i = 0; i < 6; i++) C({ id: `sig-${i + 1}`, puzzle: 'signature', object: hit(gr, [0.205, 0.12, 0.03], [sx(i), sy(i), 0.055]), label: `Signature card ${i + 1}`, hint: 'tip it', press() { ctx.sfx('click'); game.set('signature', i + 1); } });
  C({ id: 'keyB', prop: 'keyB', object: hit(gr, [0.2, 0.08, 0.16], [0, 0.99, 0.23]) });
  const twin = (part, key, item, at) => { C({ id: part.replace(' ', '-').toLowerCase(), puzzle: 'twinkeys', object: hit(item, [0.12, 0.14, 0.12], at), label: () => (game.propState(key) === 'used' ? `Lock ${part.slice(-1)}, the key in it` : `Lock ${part.slice(-1)}`), hint: 'turn and hold', hold() { if (game.state('twinkeys') !== 'ready') return; if (game.propState(key) !== 'used') { if (!game.has(key)) return; game.use(key, 'twinkeys'); ctx.sfx('click'); } game.hold('twinkeys', part, true); }, release() { game.hold('twinkeys', part, false); } }); };
  twin('key A', 'keyA', bigBox, [0, 0.03, 0.24]); twin('key B', 'keyB', boxesC, [0, yMid + 0.03, 0.45]);
  C({ id: 'memo', prop: 'memo', object: hit(bigBox, [0.24, 0.1, 0.2], [0, -0.14, 0.08]) });
  for (let i = 0; i < 4; i++) C({ id: `ledger-${i + 1}`, object: hit(led, [0.26, 0.17, 0.2], [bookX(i), 1.0, 0.27]), label: `Ledger ${i + 1}`, read: { title: `Ledger ${i + 1}, at its ribbon`, w: 1080, h: 744, draw: drawLedger(i) } });
  C({ id: 'pull-lamp', puzzle: 'bookcipher', object: hit(vent, [0.14, 0.5, 0.12], [0.4, 1.45, 0.2]), label: 'A lamp on a pull cord', hint: 'pull', press() { if (game.state('bookcipher') !== 'ready') { ctx.sfx('click'); return ctx.toast('It clicks. Nothing asked it to.'); } game.set('bookcipher', ['PULL', 'THE', 'LAMP']); } });
  const spin = (i, n) => { if (game.state('clocks') !== 'ready') return; const d = [...N.drums]; d[i] = (d[i] + n + 10) % 10; ctx.sfx('ratchet', { gain: 0.5 }); game.set('clocks', d.join('')); };
  [['tens', -0.36], ['units', 0]].forEach(([nm, x], i) => { C({ id: `${nm}-up`, puzzle: 'clocks', object: hit(tl, [0.17, 0.09, 0.1], [x, 0.93, 0.14]), label: () => `Hours ${nm}: ${N.drums[i]}`, hint: 'roll it up one', press: () => spin(i, 1), wheel: n => spin(i, n > 0 ? 1 : -1) }); C({ id: `${nm}-down`, puzzle: 'clocks', object: hit(tl, [0.17, 0.09, 0.1], [x, 0.83, 0.14]), label: () => `Hours ${nm}: ${N.drums[i]}`, hint: 'roll it down one', press: () => spin(i, -1), wheel: n => spin(i, n > 0 ? 1 : -1) }); });
  C({ id: 'winder', puzzle: 'clocks', object: hit(tl, [0.2, 0.16, 0.12], [0.4, 0.88, 0.17]), label: 'The winder', hint: 'wind on', press() { ctx.sfx('ratchet'); game.submit('clocks'); } });
  C({ id: 'clockface', object: hit(tl, [1.2, 0.45, 0.04], [0, CY + 0.04, 0.17]), label: 'Three clocks: Friday, five o\'clock', when: () => game.state('clocks') !== 'done', press() { ctx.toast('Friday, five o\'clock in the evening. They tick a little apart.'); } });
  C({ id: 'levercard', object: hit(bw, [0.37, 0.16, 0.03], [-0.37, 0.52, 0.39]), label: 'A printed card', read: { title: 'The three bolts', w: 900, h: 366, draw: drawLevCard } });
  [0, 0.2, 0.4].forEach((x, i) => C({ id: `lever-${i + 1}`, puzzle: 'boltwork', object: hit(bw, [0.13, 0.3, 0.16], [x, 0.58, 0.42]), label: () => `Lever ${i + 1}: bolt ${i + 1} is ${pose.open[i] ? 'open' : 'shut'}`, hint: 'throw it', press() {
    if (game.state('boltwork') !== 'ready') return ctx.toast('There is a brass guard over the levers.'); const v = game.value('boltwork') || [], o = bolted(v);
    if ((i === 1 && o[0]) || (i === 2 && (o[1] || !o[0]))) { ctx.sfx('knock'); return ctx.toast('It will not move.'); } ctx.sfx('clunk'); let nv = [...v, i + 1]; if (nv.length > 1 && nv[nv.length - 2] === i + 1) nv = nv.slice(0, -2); game.set('boltwork', nv); } }));

  const props = {
    auditslip: { object: slip, label: 'the audit slip', read: { title: 'The audit slip', w: 630, h: 840, draw: drawSlip } }, cipherdisc: { object: discProp, label: 'a brass cipher disc', used: discOn }, bars: { object: barsProp, label: 'gold-painted bars' },
    stethoscope: { object: bag, label: 'a stethoscope', used: stethUsed }, keyA: { object: keyAhome, label: 'the bank key', used: keyAin }, keyB: { object: keyBhome, label: 'the client key', used: keyBin }, memo: { object: memoProp, label: 'Ashby\'s memo', read: { title: 'A sealed memo', w: 980, h: 700, draw: drawMemo } },
  };

  // ================================================================ THE FINALE (18 s)
  let live = 0;
  const finale = t => {
        S.fin = t; relight(); greatWheel.rotation.z = -ease(seg(t, 2.5, 8.5)) * TAU * 2; 
    const run = seg(t, 8, 11.5) * LINE; doorLine.forEach((g, i) => { g.visible = run > i; }); J.sync();
  };
  const finaleCues = [[0.2, 'click'], [2.5, 'ratchet'], [4.2, 'ratchet'], [5.8, 'ratchet'], [7.4, 'clunk'], [8.5, 'bell'], [11.5, 'thunk'], [12, 'creak'], [15, 'door']];

  const update = (dt, { time }) => {                                          // idle life: the ventilator, a second's twitch in each clock, the adding machine's crank springing back
    live += dt; fan.rotation.z = -time * 2.2; if (N.crank > 0) { N.crank = Math.max(0, N.crank - dt * 2.5); crank.rotation.x = 1.1 * Math.sin(N.crank * Math.PI); }
    if (game.state('clocks') !== 'done' && game.state('clocks') !== 'solving') poseClocks(START, Math.sin(time * TAU) > 0.9 ? 0.02 : 0);
    J.sync();
  };
  game.on('reset', () => { N.adds = 0; N.crank = 0; N.needle = 0; stick = 0; crank.rotation.x = 0; drawTotal(0); });

  // everything in the reset room's pose
  for (const f of Object.values(mechanisms)) f(0); for (const p of Object.values(inputs)) p.show(p.initial, { solved: false, instant: true }); finale(0); drawTotal(0); relight(); 
  await kit.ready();
  J.hits(controls.map(c => c.object)); for (const it of Object.values(kit.items)) J.join(it); J.join(doorwork); for (const n of ['skins-right', 'skins-left']) J.join(kit.piece(n));
  for (const [n, f] of Object.entries(mechanisms)) mechanisms[n] = (k, o) => { f(k, o); J.sync(); }; for (const p of Object.values(inputs)) for (const n of ['show', 'work']) if (p[n]) { const f = p[n]; p[n] = (...a) => { f(...a); J.sync(); }; }

  const work = {
    audit: [{ at: [3, 4.45], face: [3, 3.5], pose: 'crank' }, { at: [2.1, 3.5], face: [3, 3.5], pose: 'read' }], disc: [{ at: [2.6, 6.2], face: [2.6, 7], pose: 'reach' }, { at: [3.4, 6.1], face: [3.2, 7], pose: 'read' }],
    bars7: [{ at: [4.1, 4.6], face: [4.1, 5.3], pose: 'reach' }, { at: [3.0, 4.75], face: [2, 5.3], pose: 'hold' }, { at: [1.9, 4.55], face: [1.9, 5.3], pose: 'reach' }], dialsafe: [{ at: [5.05, 6.05], face: [5.05, 7], pose: 'reach' }, { at: [4.4, 6.1], face: [5, 6.8], pose: 'stand' }, { at: [3.7, 6.2], face: [5, 6.6], pose: 'stand' }],
    signature: [{ at: [5.15, 3.3], face: [6, 3.4], pose: 'point' }, { at: [5.1, 3.95], face: [6, 3.6], pose: 'think' }], twinkeys: [{ at: [0.95, 5.3], face: [0, 5.3], pose: 'reach' }, { at: [5.05, 5.3], face: [6, 5.3], pose: 'reach' }],
    bookcipher: [{ at: [5.1, 1.4], face: [6, 1.5], pose: 'read' }, { at: [5.1, 2.1], face: [6, 1.9], pose: 'read' }, { at: [4.5, 2.6], face: [5.6, 1.8], pose: 'read' }], clocks: [{ at: [3.1, 0.95], face: [3.1, 0], pose: 'crank' }, { at: [2.4, 0.95], face: [2.7, 0], pose: 'think' }, { at: [3.8, 0.95], face: [3.3, 0], pose: 'stand' }],
    boltwork: [{ at: [0.95, 3.3], face: [0, 3.3], pose: 'crank' }, { at: [0.95, 3.95], face: [0, 3.7], pose: 'point' }, { at: [1.6, 3.5], face: [0, 3.5], pose: 'think' }],
  };

  const room = { group: kit.group, pieces: kit.pieces(), items: kit.items, mechanisms, cues, inputs, controls, props, finale, finaleCues, work, update, takeOut: () => J.sync(), putIn: () => J.sync(), dispose: () => kit.dispose() };
  room.check = () => kit.check(ctx, room, [
    { name: 'the cipher reads SEVEN BARS at seven', pass: back(CIPHER, 7) === 'SEVEN BARS', detail: back(CIPHER, 7) }, { name: 'the figures come to 1,315', pass: FIG.reduce((a, b) => a + b, 0) === 1315, detail: String(1642 - FIG.reduce((a, b) => a + b, 0)) },
    { name: 'the ledgers hold the words', pass: [[1, 2, 3, 'PULL'], [3, 1, 2, 'THE'], [4, 3, 1, 'LAMP'], [1, 3, 2, 'CLOSE'], [3, 2, 1, 'BOOK']].every(([l, n, w, s]) => LEDGERS[l - 1][n - 1].split(' ')[w - 1].toUpperCase() === s), detail: '1-2-3, 3-1-2, 4-3-1' },
    { name: 'only card four matches the specimen', pass: SIGS.filter(s => s.open && s.sq && s.cross).length === 1 && SIGS.findIndex(s => s.open && s.sq && s.cross) === 3, detail: 'card 4' }, { name: '1, 3, 1, 2, 1 opens all three bolts', pass: bolted([1, 3, 1, 2, 1]).every(Boolean), detail: '' },
  ]);
  return room;
}

export const walkthrough = ['auditslip', 'box-327', 'cipherdisc', 'peg', ...Array(7).fill('ring-right'), 'ring-boss', ...Array(7).fill('barpile'), 'stethoscope', ['dial-left', 2.8], ['dial-right', 5.0], ['dial-left', 6.1], 'keyA', 'sig-4', 'keyB', ['key-a', 3.6], ['key-b', 3.6], 'memo', 'pull-lamp',
  ...Array(6).fill('tens-up'), ...Array(3).fill('units-up'), 'winder', 'lever-1', 'lever-3', 'lever-1', 'lever-2', 'lever-1'];
