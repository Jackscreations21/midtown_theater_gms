/* THE VAN WEZEL: THE SCENE STORE AND THE UNDERSTAGE PROP STORE  (assets/van-wezel/storage.js)
   Where a production lives when it is not on the Van Wezel's stage (the owner, 2026-12-22: "bringing the smaller props on the pit
   elevator and storing them down there and making a storage place attached to the van wezel to store the big stuff ... i want to
   eventually be able to run shows there in repertory"). One plain (classic) script, three.js handed in, the way
   assets/carol-morsani/backstage.js is; midtown.html's THE LOAD-OUT builds it, moves things into it and out of it.
   docs/van-wezel-repertory.md is the manual.

     var api = window.VW_STORE.build(THREE, { base: 'assets/understudy/' });
     scene.add(api.group);                 // WORLD metres: no frame of its own (Y up, the deck 2.557, upstage +z)

   WHERE. The Van Wezel's model carries a back block behind its stage house: a hollow box (its outer faces x 53.84…100.16,
   z 15.24…30.78, a floor slab at y 2.46…2.59 — the deck's level — and a roof at 11.24), empty inside, with the basement's lower
   corridor, green room and offices under it. That block is the SCENE STORE now: lined, roofed, floored, lit, a scene dock
   door through the stage house's back wall upstage centre (x 73.5…80.5, 7.0 × 7.5 m, a roller shutter), so the whole thing
   changes nothing of the hall's outside: not its front, doors or marquee, not the street, the queues or the stage door's
   areaway (that goes down to the basement outside the block's north face). Inside: 44.8 × 14.4 m clear, 8.3 m to the trusses.
     BAY 1  THE UNDERSTUDY   east of the dock apron and over it, north of the forklift lane
     BAY 2  REPERTORY        west of the apron (marked, empty: the next production's)
     BAY 3  REPERTORY        the west end (marked, empty)
   with a dock apron kept clear inside the door, a forklift lane along the store, a batten and pipe rack (cantilever arms on the
   north wall), a flat and truss rack, a cloth store (hampers on castors and shelves of bagged soft goods) along the east wall,
   rows painted for road cases, a forklift and a pallet truck, a work bench and tool wall, a crew room (where the load-out call
   waits), name boards over the bays, plain practical lighting (LED high-bays, baked: no real light).
   UNDERSTAGE: the trap room under the stage (floor −2.778, the model's), reached from the orchestra lift at its BOTTOM stop
   through the pit door: steel shelving bays with labelled crates and tubs, an instrument shelf, a prop table, a hanging rail,
   skips, kept off the day's way to the trap room (x 77, z 10…13.9) and the pit door's path.
   SLOTS: api.bays (floor rectangles a planner fills), api.shelves (shelf levels: what may stand on each), api.under (its floor
   areas), api.standby / api.crewRoom (where the crew wait).
   MERGED one mesh a zone and material ('store', 'under'); 'solid' parts in the group 'vw store' (the walk's grid), the small
   ones in 'vw store small'. Lit by a light baked into the vertex colours (MeshBasicMaterial). The shutter is live: setDoor(u). */
(function (root) {
'use strict';

function build(THREE, opts) {
  opts = opts || {};
  const BASE = opts.base || 'assets/understudy/';
  const t0 = performance.now(), V3 = THREE.Vector3, PI = Math.PI;
  const warnings = [];

  /* ---------------------------------------------------------------- THE SPEC (world metres) */
  const S = {
    x0: 54.60, x1: 99.40, z0: 15.62, z1: 30.05, floor: 2.60, roof: 11.00, truss: 9.70,
    deck: 2.557, back: { z0: 14.02, z1: 15.62 },                    // the stage house's back wall's inner face, the store's south lining
    door: { x0: 73.50, x1: 80.50, top: 10.05 },                       // the scene dock door, through the back wall
    apron: [72.40, 81.60, 15.62, 21.40],                              // inside the door: kept clear
    lane: [56.20, 99.20, 22.20, 24.70],                               // the forklift lane, along the store
    crew: [54.60, 59.40, 15.62, 20.40],                               // the crew room
    under: { floor: -2.778, ceil: -0.034, x0: 64.90, x1: 89.10, z0: 0.69, z1: 13.94 },
    // THE ANNEX: a shed on the back block's east side (the void between the Van Wezel and Carol Morsani, behind the foyer, which hides
    // it from the street: its roof under the foyer's), reached from the store's lane through the block's east wall; a truck door north
    annex: { x0: 100.50, x1: 117.00, z0: 0.60, z1: 30.20, roof: 10.20, ground: 0.88, door: { z0: 21.20, z1: 25.70, top: 7.60 }, truck: { x0: 106.80, x1: 111.60, top: 5.40 }, spine: [107.80, 110.20], lane: [22.20, 24.70] },
  };
  const BAYS = [
    { key: 'b1', no: 1, name: 'THE UNDERSTUDY', show: 'understudy', rects: [[81.80, 96.00, 15.85, 22.00], [59.80, 72.20, 15.85, 22.00], [72.40, 81.80, 24.90, 28.95], [81.80, 96.00, 24.90, 28.55], [63.40, 72.20, 24.90, 28.40], [59.80, 63.20, 24.90, 28.40], [101.00, 107.60, 15.00, 22.00], [110.40, 116.60, 15.00, 22.00], [101.00, 107.60, 9.90, 14.80], [110.40, 116.60, 9.90, 14.80], [101.00, 106.40, 24.90, 29.70], [112.00, 116.60, 24.90, 29.70], [72.40, 75.40, 18.00, 22.00]] },   // (the last: the dock apron's back corner, west — filled last, emptied first; its east side the way from the door to the lane)
    { key: 'b2', no: 2, name: 'REPERTORY', show: null, rects: [[101.00, 107.60, 2.80, 9.60]] },   // (its back row the inbound pallet, the hampers, the ladder)
    { key: 'b3', no: 3, name: 'REPERTORY', show: null, rects: [[110.40, 116.60, 1.00, 9.60]] },
  ];

  /* ---------------------------------------------------------------- a seeded random */
  let seed = 41017;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();

  /* ---------------------------------------------------------------- canvases */
  const disposables = [];
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const ctex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; disposables.push(t); return t; };
  function grime(g, w, h, o) {
    o = o || {};
    for (let i = 0; i < (o.n || 900); i++) { g.fillStyle = `rgba(${o.rgb || '0,0,0'},${rr(0.02, o.a || 0.08).toFixed(3)})`; const s = rr(1, o.s || 3); g.fillRect(rr(0, w), rr(0, h), s, s); }
    for (let i = 0; i < (o.blots || 30); i++) {
      const x = rr(0, w), y = rr(0, h), r = rr(w * 0.02, w * (o.blotR || 0.12)), gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(${o.rgb || '0,0,0'},${rr(0.02, o.blotA || 0.10).toFixed(3)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }
  function blockCanvas() {                                            // painted concrete block (neutral: the vertex colour tints it)
    const c = cnv(512, 512), g = c.getContext('2d'), rows = 12, bh = 512 / rows, bw = 512 / 6;
    g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < rows; r++) for (let k = -1; k < 7; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, v = 205 + Math.floor(rr(-10, 10));
      g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${rr(0.03, 0.09).toFixed(3)})`; g.fillRect(x + rr(3, bw - 4), y + rr(3, bh - 4), rr(1, 2.5), rr(1, 2.5)); }
    }
    g.strokeStyle = 'rgba(60,60,58,0.55)'; g.lineWidth = 2.2;
    for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * bh); g.lineTo(512, r * bh); g.stroke(); }
    for (let r = 0; r < rows; r++) for (let k = -1; k < 7; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0); g.beginPath(); g.moveTo(x, r * bh); g.lineTo(x, r * bh + bh); g.stroke(); }
    grime(g, 512, 512, { n: 1600, blots: 26, blotA: 0.07, blotR: 0.18 });
    return ctex(c, true);
  }
  function concCanvas() {                                             // a power-floated slab, sealed, worn by castors and forks
    const c = cnv(512, 512), g = c.getContext('2d');
    g.fillStyle = '#c4c2bd'; g.fillRect(0, 0, 512, 512);
    grime(g, 512, 512, { n: 6000, a: 0.10, s: 2.5, blots: 80, blotA: 0.13, blotR: 0.22 });
    grime(g, 512, 512, { n: 900, rgb: '255,255,255', a: 0.06, blots: 12, blotA: 0.05 });
    for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(0,0,0,${rr(0.04, 0.10).toFixed(3)})`; g.lineWidth = rr(2, 9); g.beginPath(); const y = rr(0, 512); g.moveTo(0, y); g.bezierCurveTo(170, y + rr(-60, 60), 340, y + rr(-60, 60), 512, y + rr(-30, 30)); g.stroke(); }   // tyre tracks
    g.strokeStyle = 'rgba(40,40,40,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 511); g.lineTo(512, 511); g.moveTo(511, 0); g.lineTo(511, 512); g.stroke();   // saw-cut joints
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(0,0,0,${rr(0.05, 0.12).toFixed(3)})`; g.lineWidth = rr(0.6, 1.4); g.beginPath(); let x = rr(0, 512), y = rr(0, 512); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rr(-30, 30); y += rr(-30, 30); g.lineTo(x, y); } g.stroke(); }
    return ctex(c, true);
  }
  function hazardCanvas() {                                           // yellow and black chevron tape
    const c = cnv(256, 64), g = c.getContext('2d');
    g.fillStyle = '#e8b818'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#141414';
    for (let x = -64; x < 320; x += 48) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 24, 64); g.lineTo(x + 88, 0); g.lineTo(x + 64, 0); g.closePath(); g.fill(); }
    grime(g, 256, 64, { n: 400, a: 0.12, blots: 6, blotA: 0.12 });
    return ctex(c, true);
  }
  // THE PRINT: one atlas — floor paint, boards, labels (a cell each: [u0, u1, v0, v1])
  const PR = { W: 2048, H: 1536, cells: {}, x: 0, y: 0, row: 0, c: null, g: null };
  PR.c = cnv(PR.W, PR.H); PR.g = PR.c.getContext('2d'); PR.g.fillStyle = '#808080'; PR.g.fillRect(0, 0, PR.W, PR.H);
  function cell(name, w, h, draw) {
    if (PR.x + w > PR.W) { PR.x = 0; PR.y += PR.row; PR.row = 0; }
    if (PR.y + h > PR.H) { warnings.push('print atlas full at ' + name); return; }
    const g = PR.g; g.save(); g.translate(PR.x, PR.y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    PR.cells[name] = [(PR.x + 0.5) / PR.W, (PR.x + w - 0.5) / PR.W, 1 - (PR.y + h - 0.5) / PR.H, 1 - (PR.y + 0.5) / PR.H];
    PR.x += w; PR.row = Math.max(PR.row, h);
  }
  const font = (px, wt) => `${wt || 700} ${px}px "Arial Black", "Impact", "Arial", sans-serif`;
  const fit = (g, text, x, y, w, px, wt) => { g.font = font(px, wt); const m = g.measureText(text).width; if (m > w) g.font = font(px * w / m, wt); g.fillText(text, x, y); };
  function stencil(text, sub) { return (g, w, h) => {                 // floor paint: a worn stencil
    g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2c51c'; fit(g, text, w / 2, sub ? h * 0.38 : h / 2, w * 0.94, h * (sub ? 0.46 : 0.7));
    if (sub) { g.fillStyle = '#e8e6df'; fit(g, sub, w / 2, h * 0.8, w * 0.9, h * 0.22, 700); }
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${rr(0.2, 0.8).toFixed(2)})`; g.fillRect(rr(0, w), rr(0, h), rr(2, 10), rr(1, 4)); } g.globalCompositeOperation = 'source-over';
  }; }
  function board(title, sub, bg, fg) { return (g, w, h) => {          // a painted name board over a bay
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg; fit(g, title, w / 2, h * 0.42, w * 0.9, h * 0.42);
    g.font = `600 ${Math.round(h * 0.16)}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(sub, w / 2, h * 0.78, w * 0.9);
    grime(g, w, h, { n: 300, a: 0.10, blots: 6, blotA: 0.08 });
  }; }
  function label(text, bg, fg) { return (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(h * 0.5)}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(text, w / 2, h / 2 + 1, w * 0.92); }; }
  cell('bay1', 512, 160, stencil('BAY 1', 'THE UNDERSTUDY'));
  cell('bay2', 512, 160, stencil('BAY 2', 'REPERTORY · NEXT SHOW'));
  cell('bay3', 512, 160, stencil('BAY 3', 'REPERTORY'));
  cell('clear', 512, 128, stencil('KEEP CLEAR'));
  cell('cases', 512, 128, stencil('ROAD CASES'));
  cell('lane', 512, 128, stencil('FORKLIFT LANE'));
  cell('board1', 512, 128, board('BAY 1 · THE UNDERSTUDY', 'Van Wezel · in repertory · Trans-Saskatchewan Orchestra', '#1c2a44', '#f2d27a'));
  cell('board2', 512, 128, board('BAYS 2 + 3 · NYSM LIVE', 'now you see me live — and the house’s stock behind', '#2a2b2e', '#e8e8e8'));
  cell('board3', 512, 128, board('BAY 3 · REPERTORY', 'reserved', '#2a2b2e', '#e8e8e8'));
  cell('dock', 512, 96, board('SCENE DOCK', 'stage ↔ store · keep the door clear', '#0f3d22', '#ecf5ee'));
  cell('crew', 384, 96, board('CREW ROOM', 'sign in · hard hats · gloves', '#3a1d10', '#f6e9dc'));
  cell('exit', 256, 96, (g, w, h) => { g.fillStyle = '#06140a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3cff6e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(60); g.fillText('EXIT', w / 2, h / 2 + 3); });
  cell('nosmoke', 128, 128, (g, w, h) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d0201a'; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, 7); g.stroke(); g.fillStyle = '#222'; g.fillRect(w * 0.25, h * 0.47, w * 0.42, h * 0.08); g.beginPath(); g.moveTo(w * 0.2, h * 0.2); g.lineTo(w * 0.8, h * 0.8); g.stroke(); });
  cell('list', 256, 320, (g, w, h) => { g.fillStyle = '#f5f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3a8a'; g.font = '700 20px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('LOAD-OUT · BAY 1', 14, 30);
    g.font = '500 13px "IBM Plex Sans", system-ui, sans-serif'; ['decks + platforms', 'wagons ×3', 'zamboni', 'LED wall · cases', 'truss sections', 'amps ×10', 'ice cover rolls', 'boards', 'soft goods → hampers', 'props → UNDERSTAGE'].forEach((t, i) => { g.fillStyle = i % 3 ? '#222' : '#1b3a8a'; g.fillText('☐ ' + t, 16, 62 + i * 24); });
    g.strokeStyle = '#c01818'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 300); g.lineTo(140, 296); g.stroke(); });
  cell('crate', 256, 96, label('UNDERSTUDY · PROPS', '#e8d9b4', '#2a1a0a'));
  cell('crateB', 256, 96, label('UNDERSTUDY · BAND', '#b9d3e8', '#0a1a2a'));
  cell('crateH', 256, 96, label('UNDERSTUDY · HOUSE', '#e8c0b4', '#2a0a0a'));
  cell('crateR', 256, 96, label('REPERTORY · EMPTY', '#d8d8d8', '#333'));
  cell('motor', 256, 96, label('CHAIN MOTOR · 1 T · HOUSE', '#1d1e22', '#f2c51c'));
  cell('cable', 256, 96, label('CABLE · 63 A · HOUSE', '#1d1e22', '#7fd0ff'));
  cell('deckL', 256, 96, label('STEELDECK 8×4 · HOUSE STOCK', '#2a2c30', '#f2f2f2'));
  cell('marley', 256, 96, label('DANCE FLOOR · BLACK · 2 m', '#f2f2f2', '#111'));
  cell('inbound', 256, 128, label('INBOUND · BAY 2 · CHECK IN', '#e8d9b4', '#7a1010'));
  cell('keepfree', 256, 320, (g, w, h) => { g.fillStyle = '#f2c51c'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#f2c51c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, 'BAY 2', w / 2, h * 0.22, w * 0.8, 70); g.font = '700 26px "IBM Plex Sans", system-ui, sans-serif'; g.fillText('KEEP FREE', w / 2, h * 0.45); g.fillText('FOR THE', w / 2, h * 0.58); g.fillText('NEXT IN', w / 2, h * 0.71);
    g.font = '500 16px "IBM Plex Sans", system-ui, sans-serif'; g.fillStyle = '#e8e6df'; g.fillText('ask the production office', w / 2, h * 0.88); });
  cell('hold', 256, 96, label('HOUSE STOCK · BAY 3 · NOT FOR SHOWS', '#7a1010', '#f6e9dc'));
  cell('shelfA', 256, 96, label('SHELF A · HAND PROPS', '#202226', '#f2f2f2'));
  cell('shelfB', 256, 96, label('SHELF B · BAND GEAR', '#202226', '#f2f2f2'));
  cell('shelfC', 256, 96, label('SHELF C · PIT + HOUSE', '#202226', '#f2f2f2'));
  cell('understage', 512, 96, board('UNDERSTAGE PROP STORE', 'off the orchestra lift · bottom stop', '#202226', '#f2d27a'));
  cell('pegboard', 256, 256, (g, w, h) => { g.fillStyle = '#c7a878'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,40,20,0.55)'; for (let y = 6; y < h; y += 12) for (let x = 6; x < w; x += 12) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    const tool = (x, y, ww, hh, c) => { g.fillStyle = c; g.fillRect(x, y, ww, hh); };
    tool(20, 30, 8, 70, '#2d2d2d'); tool(14, 24, 20, 16, '#c02020'); tool(50, 30, 6, 80, '#aaa'); tool(46, 26, 14, 10, '#e0b000'); tool(80, 20, 60, 10, '#666'); tool(130, 15, 10, 30, '#1b5ac0');
    tool(170, 30, 50, 8, '#999'); tool(175, 50, 40, 8, '#999'); tool(180, 70, 30, 8, '#999'); tool(24, 140, 90, 14, '#e05a10'); tool(140, 130, 70, 70, '#2a2a2a'); g.strokeStyle = '#ddd'; g.lineWidth = 3; g.strokeRect(150, 140, 50, 50);
    g.fillStyle = '#111'; g.font = '700 14px Arial'; g.fillText('RETURN TOOLS!', 30, 230); });
  cell('flat1', 256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a8fb4'); gr.addColorStop(1, '#d9c9a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#3a5a3a'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 30, h); g.lineTo(i * 30 + 25, h * 0.45 - rr(0, 40)); g.lineTo(i * 30 + 50, h); g.fill(); } grime(g, w, h, { n: 300, blots: 10 }); });
  cell('flat2', 256, 256, (g, w, h) => { g.fillStyle = '#8a3a2a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8c8a8'; g.lineWidth = 3; for (let y = 0; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 22) % 2 ? 0 : 30; x < w; x += 60) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 22); g.stroke(); } } grime(g, w, h, { n: 300, blots: 10 }); });
  cell('wrap', 128, 128, (g, w, h) => { g.fillStyle = '#cfd6da'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, rr(0, h)); g.lineTo(w, rr(0, h)); g.stroke(); } grime(g, w, h, { n: 200, a: 0.06, blots: 4 }); });
  cell('kettle', 128, 64, label('TEA · COFFEE', '#2a2a2a', '#f0e0c0'));
  cell('clock', 128, 128, (g, w, h) => { g.fillStyle = '#fafafa'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, 7); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 5; g.stroke(); for (let i = 0; i < 12; i++) { const a = i * PI / 6; g.fillStyle = '#222'; g.fillRect(w / 2 + Math.sin(a) * w * 0.38 - 2, h / 2 - Math.cos(a) * h * 0.38 - 2, 4, 4); } g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 20, h / 2 - 18); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - 4, h / 2 - 40); g.stroke(); });

  /* ---------------------------------------------------------------- MATERIALS: unlit, the light in the vertices */
  const loader = new THREE.TextureLoader();
  const TEX = {
    ply: ['textures-s/plywood/plywood_diff_1k@512.jpg', 1.2], steel: ['textures-s/acg_SheetMetal001/SheetMetal001_1K-JPG_Color@512.jpg', 1.2],
    metal: ['textures-s/acg_Metal009/Metal009_1K-JPG_Color@512.jpg', 0.8], deck: ['textures-s/black_painted_planks/black_painted_planks_diff_2k@512.jpg', 2.4],
    shutter: ['textures-s/painted_metal_shutter/painted_metal_shutter_diff_1k@256.jpg', 1.6], hessian: ['textures-s/hessian_230/hessian_230_diff_1k@512.jpg', 1.0],
    fabric: ['textures-s/acg_Fabric079/Fabric079_1K-JPG_Color@256.jpg', 0.5], paint: ['textures-s/acg_PaintedWood006B/PaintedWood006B_1K-JPG_Color@512.jpg', 1.4],
    rubber: ['textures-s/acg_Rubber004/Rubber004_1K-JPG_Color@512.jpg', 0.9], velvet: ['textures-s/velour_velvet/velour_velvet_diff_1k@512.jpg', 0.9],
    wood: ['textures-s/wood_floor_worn/wood_floor_worn_diff_2k@512.jpg', 2.2], plastic: ['textures-s/acg_Plastic012B/Plastic012B_1K-JPG_Color@256.jpg', 0.6],
    brick: ['textures-s/acg_Bricks088/Bricks088_1K-JPG_Color@512.jpg', 1.6],
  };
  const MAT = {}, REP = {};
  const basic = (name, o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, toneMapped: false }, o || {})); m.name = 'vw store: ' + name; MAT[name] = m; disposables.push(m); return m; };
  let pendingTex = 0;
  for (const [k, [file, rep]] of Object.entries(TEX)) {
    const m = basic(k); REP[k] = rep; pendingTex++;
    loader.load(BASE + file, t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; m.map = t; m.needsUpdate = true; disposables.push(t); pendingTex--; if (opts.onTexture) opts.onTexture(k); },
      undefined, () => { warnings.push('texture not loaded: ' + file); pendingTex--; });
  }
  basic('block', { map: blockCanvas() }); REP.block = 2.4;
  basic('conc', { map: concCanvas() }); REP.conc = 3.2;
  basic('hazard', { map: hazardCanvas() }); REP.hazard = 0.5;
  basic('plain'); basic('glow');
  const printTex = ctex(PR.c, false);
  basic('print', { map: printTex }); basic('decal', { map: printTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  MAT.decal.forceSinglePass = true;

  /* ---------------------------------------------------------------- THE BUCKETS: zone → solid|small → material → pieces */
  const BK = { store: { solid: {}, small: {} }, under: { solid: {}, small: {} }, shell: { solid: {}, small: {} } };
  let ZONE = 'store', KIND = 'solid', ROOM = null;
  const M = new THREE.Matrix4(); const MS = [];
  const push = (x, y, z, ry) => { MS.push(M.clone()); M.multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); };
  const pop = () => M.copy(MS.pop());
  const inFrame = (x, y, z, ry, fn) => { push(x, y, z, ry); try { fn(); } finally { pop(); } };
  const small = fn => { const k = KIND; KIND = 'small'; try { fn(); } finally { KIND = k; } };
  const col = h => new THREE.Color(h);
  let TRIS = 0;
  function add(g, mat, c, o) {
    o = o || {};
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    if (!o.raw) g.applyMatrix4(M);
    for (const k of Object.keys(g.attributes)) if (!/^(position|normal|uv)$/.test(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    const bk = BK[o.zone || ZONE][o.kind || KIND]; (bk[mat] = bk[mat] || []).push({ g, c: c instanceof THREE.Color ? c : col(c), room: o.room || ROOM, emit: !!o.emit, keepUV: !!o.keepUV, rep: o.rep });
    TRIS += g.attributes.position.count / 3;
    return g;
  }
  const segs = (len, s) => Math.max(1, Math.min(28, Math.ceil(len / (s || 0.9))));
  function box(mat, c, x0, x1, y0, y1, z0, z1, o) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0); if (w < 1e-4 || h < 1e-4 || d < 1e-4) return null;
    const t = o && o.tess === false ? 1 : null;
    const g = new THREE.BoxGeometry(w, h, d, t || segs(w), t || segs(h), t || segs(d)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(g, mat, c, o);
  }
  // a chamfered box (44 triangles): every edge bevelled b, the bevel's normals the faces' either side: it shades rounded
  function cb(mat, c, x0, x1, y0, y1, z0, z1, b, o) {
    const hx = Math.abs(x1 - x0) / 2, hy = Math.abs(y1 - y0) / 2, hz = Math.abs(z1 - z0) / 2; b = Math.min(b === undefined ? 0.012 : b, hx * 0.45, hy * 0.45, hz * 0.45);
    if (b <= 1e-4) return box(mat, c, x0, x1, y0, y1, z0, z1, Object.assign({ tess: false }, o));
    const P = [], tri = (a, b2, c2) => { const ab = new V3().subVectors(b2, a), ac = new V3().subVectors(c2, a), n = ab.cross(ac), cen = new V3().add(a).add(b2).add(c2); if (n.dot(cen) < 0) P.push(a, c2, b2); else P.push(a, b2, c2); };
    const quad = (a, b2, c2, d2) => { tri(a, b2, c2); tri(a, c2, d2); };
    const pt = (sx, sy, sz, ax) => new V3(sx * (ax === 0 ? hx : hx - b), sy * (ax === 1 ? hy : hy - b), sz * (ax === 2 ? hz : hz - b));
    for (const s of [-1, 1]) {
      quad(pt(s, -1, -1, 0), pt(s, 1, -1, 0), pt(s, 1, 1, 0), pt(s, -1, 1, 0));
      quad(pt(-1, s, -1, 1), pt(1, s, -1, 1), pt(1, s, 1, 1), pt(-1, s, 1, 1));
      quad(pt(-1, -1, s, 2), pt(1, -1, s, 2), pt(1, 1, s, 2), pt(-1, 1, s, 2));
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) quad(pt(sx, sy, -1, 0), pt(sx, sy, 1, 0), pt(sx, sy, 1, 1), pt(sx, sy, -1, 1));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) quad(pt(sx, -1, sz, 0), pt(sx, 1, sz, 0), pt(sx, 1, sz, 2), pt(sx, -1, sz, 2));
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) quad(pt(-1, sy, sz, 1), pt(1, sy, sz, 1), pt(1, sy, sz, 2), pt(-1, sy, sz, 2));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(pt(sx, sy, sz, 0), pt(sx, sy, sz, 1), pt(sx, sy, sz, 2));
    const g = new THREE.BufferGeometry(), a = new Float32Array(P.length * 3); P.forEach((p, i) => { a[3 * i] = p.x; a[3 * i + 1] = p.y; a[3 * i + 2] = p.z; });
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(g, mat, c, o);
  }
  function cyl(mat, c, r, x, y0, y1, z, seg, o) { const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), seg || 12); g.translate(x, (y0 + y1) / 2, z); return add(g, mat, c, o); }
  function rod(mat, c, r, a, b, seg, o) {
    const A = new V3(a[0], a[1], a[2]), B = new V3(b[0], b[1], b[2]), len = A.distanceTo(B); if (len < 1e-4) return null;
    const g = new THREE.CylinderGeometry(r, r, len, seg || 8, 1, !(o && o.capped)); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(A.x, A.y, A.z);
    return add(g, mat, c, o);
  }
  function ball(mat, c, r, x, y, z, o) { const g = new THREE.SphereGeometry(r, 12, 8); g.translate(x, y, z); return add(g, mat, c, o); }
  function quadAt(mat, c, w, h, x, y, z, ry, uv, o) {
    const g = new THREE.PlaneGeometry(w, h); if (uv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + (uv[1] - uv[0]) * a.getX(i), uv[2] + (uv[3] - uv[2]) * a.getY(i)); }
    if (o && o.tilt) g.rotateX(o.tilt); g.rotateY(ry || 0); g.translate(x, y, z); return add(g, mat, c, Object.assign({ keepUV: !!uv }, o));
  }
  // paint on the floor: a printed cell laid flat, its top toward −z turned ry
  function floorPaint(name, w, h, x, z, ry, y) { const uv = PR.cells[name]; if (!uv) return; const g = new THREE.PlaneGeometry(w, h); const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + (uv[1] - uv[0]) * a.getX(i), uv[2] + (uv[3] - uv[2]) * a.getY(i)); g.rotateX(-PI / 2); g.rotateY(ry || 0); g.translate(x, (y || S.floor) + 0.004, z); add(g, 'decal', 0xffffff, { keepUV: true, kind: 'small', emit: false }); }
  // a painted strip on the floor x0…x1 × z0…z1 (lines, hatching), its colour baked
  function stripe(c, x0, x1, z0, z1, y) { const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0)); g.rotateX(-PI / 2); g.translate((x0 + x1) / 2, (y || S.floor) + 0.003, (z0 + z1) / 2); add(g, 'plain', c, { kind: 'small' }); }
  // a lathe (bags, drums, wheels' tyres): profile [[r, y]...] about y at (x, y0, z), seg sides
  function lathe(mat, c, prof, x, y0, z, seg, o) { const g = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0], p[1])), seg || 14); g.translate(x, y0, z); return add(g, mat, c, o); }
  // a print on a face: ry 0 faces +z
  function printed(name, w, h, x, y, z, ry, o) { const uv = PR.cells[name]; if (!uv) return; return quadAt('print', 0xffffff, w, h, x, y, z, ry, uv, Object.assign({ kind: 'small' }, o)); }

  /* ---------------------------------------------------------------- ROOMS: the light each surface takes */
  const ROOMS = {};
  function room(key, x0, x1, y0, y1, z0, z1, o) { o = o || {}; const r = { key, box: [x0, x1, y0, y1, z0, z1], amb: o.amb || [0.30, 0.30, 0.31], sky: o.sky || 0, lights: [] }; ROOMS[key] = r; return r; }
  const L = (r, x, y, z, c, i, rng, o) => { r.lights.push(Object.assign({ p: [x, y, z], c: [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], i, r: rng }, o || {})); };
  const COOL = 0xf0f3ff, TUBE = 0xf4f0e2, WARM = 0xffe2b8;
  let ROUTSIDE = null;
  const RS = room('store', S.x0, S.x1, S.floor, S.roof, S.z0, S.z1, { amb: [0.22, 0.225, 0.24] });
  const HB = [];                                                     // the high-bays: a 6 × 2 grid under the trusses
  for (let x = 57.6; x < 99; x += 7.45) for (const z of [19.0, 26.6]) { HB.push([x, z]); L(RS, x, S.truss - 0.6, z, COOL, 1.15, 8.5, { down: true }); }
  const RD = room('dock', S.door.x0 - 0.3, S.door.x1 + 0.3, S.deck, S.door.top, S.back.z0, S.back.z1, { amb: [0.24, 0.24, 0.25] }); L(RD, 77, 9.5, 15.0, COOL, 0.8, 5);
  const RC = room('crewroom', S.crew[0], S.crew[1], S.floor, S.floor + 2.8, S.crew[2], S.crew[3], { amb: [0.30, 0.28, 0.26] }); L(RC, 57.0, S.floor + 2.6, 18.0, WARM, 1.0, 3.5, { down: true });
  const U = S.under, RU = room('under', U.x0, U.x1, U.floor, U.ceil, U.z0, U.z1, { amb: [0.20, 0.20, 0.21] });
  for (let x = 67.5; x < 89; x += 5.2) for (const z of [3.4, 8.8]) L(RU, x, U.ceil - 0.15, z, TUBE, 0.85, 4.6, { down: true });

  /* ---------------------------------------------------------------- THE BAKE: albedo × (ambient + lights) × corner shade */
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function bake(pc) {
    const g = pc.g, P = g.attributes.position, N = g.attributes.normal, n = P.count, C = new Float32Array(n * 3), cr = pc.c.r, cg = pc.c.g, cbb = pc.c.b;
    if (pc.emit) { for (let i = 0; i < n; i++) { C[3 * i] = cr; C[3 * i + 1] = cg; C[3 * i + 2] = cbb; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return; }
    const R = pc.room || RS, B = R.box, lights = R.lights;
    for (let i = 0; i < n; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      let lr = R.amb[0], lg = R.amb[1], lb = R.amb[2];
      if (ny > 0) { lr += 0.06 * ny; lg += 0.06 * ny; lb += 0.065 * ny; }          // the light off the floor's sealed concrete
      for (const l of lights) {
        const dx = l.p[0] - px, dy = l.p[1] - py, dz = l.p[2] - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        let k = (nx * dx + ny * dy + nz * dz) / d; k = Math.max(0, k * 0.8 + 0.2);
        if (l.down) k *= Math.max(0, -dy / d) * 0.7 + 0.3;
        const f = l.i / (1 + (d / l.r) * (d / l.r)) * k;
        lr += l.c[0] * f; lg += l.c[1] * f; lb += l.c[2] * f;
      }
      let ao = 1;
      if (B) {
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        const dxw = Math.min(px - B[0], B[1] - px), dyf = py - B[2], dyc = B[3] - py, dzw = Math.min(pz - B[4], B[5] - pz);
        let d = Infinity;
        if (ax < 0.7) d = Math.min(d, Math.max(0, dxw)); if (az < 0.7) d = Math.min(d, Math.max(0, dzw)); if (ay < 0.7) d = Math.min(d, Math.max(0, dyf) * 1.3, Math.max(0, dyc) * 2.2);
        if (d < Infinity && dxw > -0.3 && dzw > -0.3 && dyf > -0.3 && dyc > -0.3) ao = 0.6 + 0.4 * sm(0, 0.9, d);
      }
      const knee = v => v < 0.68 ? v : 0.68 + (v - 0.68) * 0.38;
      C[3 * i] = Math.min(0.93, knee(cr * lr * ao)); C[3 * i + 1] = Math.min(0.93, knee(cg * lg * ao)); C[3 * i + 2] = Math.min(0.93, knee(cbb * lb * ao));
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  }
  function autoUV(g, rep) {
    const P = g.attributes.position, n = P.count, Uu = new Float32Array(n * 2), a = new V3(), b = new V3(), c = new V3(), e1 = new V3(), e2 = new V3();
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2);
      const fn = e1.subVectors(b, a).cross(e2.subVectors(c, a)), ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
      for (let k = 0; k < 3; k++) { const v = k === 0 ? a : k === 1 ? b : c; let u, w; if (ay >= ax && ay >= az) { u = v.x; w = v.z; } else if (ax >= az) { u = v.z; w = v.y; } else { u = v.x; w = v.y; } Uu[2 * (t + k)] = u / rep; Uu[2 * (t + k) + 1] = w / rep; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(Uu, 2));
  }
  function mergeBucket(list, mat) {
    let n = 0; for (const p of list) n += p.g.attributes.position.count;
    const Pp = new Float32Array(n * 3), Nn = new Float32Array(n * 3), Uu = new Float32Array(n * 2), Cc = new Float32Array(n * 3);
    let o = 0;
    for (const p of list) {
      const g = p.g;
      if (!p.keepUV || !g.attributes.uv) autoUV(g, p.rep || REP[mat] || 1);
      bake(p);
      Pp.set(g.attributes.position.array, o * 3); Nn.set(g.attributes.normal.array, o * 3); Uu.set(g.attributes.uv.array, o * 2); Cc.set(g.attributes.color.array, o * 3);
      o += g.attributes.position.count; g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); G.setAttribute('uv', new THREE.BufferAttribute(Uu, 2)); G.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    G.computeBoundingBox(); G.computeBoundingSphere();
    return G;
  }

  /* ================================================================ THE STORE */
  ZONE = 'store'; ROOM = RS;
  const F = S.floor, X0 = S.x0, X1 = S.x1, Z0 = S.z0, Z1 = S.z1, D = S.door;
  // the floor: one slab (a topping over the block's own), the passage's under the door at the deck's level, a steel threshold
  box('conc', 0xb9b6ae, X0, X1, F - 0.14, F, Z0, Z1);
  ROOM = RD; box('conc', 0xa8a59e, D.x0 - 0.2, D.x1 + 0.2, S.deck - 0.14, S.deck, S.back.z0, Z0 - 0.35);
  { const g = new THREE.BufferGeometry(), y0 = S.deck, z0 = Z0 - 0.35;    // a 35 cm steel ramp plate from the deck up to the store's floor (4.3 cm)
    const p = [D.x0 - 0.2, y0, z0, D.x1 + 0.2, y0, z0, D.x1 + 0.2, F, Z0, D.x0 - 0.2, y0, z0, D.x1 + 0.2, F, Z0, D.x0 - 0.2, F, Z0];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); add(g, 'steel', 0x8a8c90, {}); }
  box('hazard', 0xffffff, D.x0 - 0.2, D.x1 + 0.2, S.deck, S.deck + 0.004, S.back.z0 + 0.02, S.back.z0 + 0.14, { kind: 'small', tess: false });
  // the passage's linings, jambs to the head (the stage house's back wall and the block's south wall are cut through: the page)
  for (const [xa, xb] of [[D.x0 - 0.22, D.x0], [D.x1, D.x1 + 0.22]]) {
    box('block', 0x8d8f93, xa, xb, S.deck, D.top, S.back.z0 - 0.02, Z0 + 0.02);
    box('hazard', 0xffffff, xa === D.x0 - 0.22 ? D.x0 - 0.005 : D.x1, xa === D.x0 - 0.22 ? D.x0 : D.x1 + 0.005, S.deck + 0.05, S.deck + 1.6, Z0 - 0.5, Z0, { kind: 'small', tess: false });   // the jambs' bump strips
  }
  box('block', 0x8d8f93, D.x0 - 0.22, D.x1 + 0.22, D.top, D.top + 0.35, S.back.z0 - 0.02, Z0 + 0.02);
  // the roller shutter's coil box over the head (store side), its guides; the shutter itself is live (below)
  cb('steel', 0x5c6066, D.x0 - 0.35, D.x1 + 0.35, D.top + 0.02, D.top + 0.75, Z0 + 0.02, Z0 + 0.62, 0.04);
  for (const x of [D.x0 - 0.12, D.x1 + 0.04]) box('steel', 0x4a4d52, x, x + 0.08, F, D.top + 0.05, Z0 + 0.03, Z0 + 0.16, { tess: false });
  inFrame(D.x1 + 0.55, F + 1.35, Z0 + 0.03, 0, () => { cb('steel', 0xd8c020, -0.12, 0.12, -0.18, 0.18, 0, 0.08, 0.01); small(() => { ball('plain', 0x22b030, 0.025, 0, 0.08, 0.09, { emit: true }); ball('plain', 0xd02020, 0.025, 0, 0.0, 0.09, { emit: true }); ball('plain', 0x2a2a2a, 0.025, 0, -0.08, 0.09); }); });
  printed('dock', 2.6, 0.48, 77.0, D.top + 1.05, Z0 + 0.05, 0);
  // THE WALLS: lined in painted block, a dark dado, the door's hole in the south one
  const wall = (x0, x1, z0, z1) => { box('block', 0x55585e, x0, x1, F, F + 1.2, z0, z1); box('block', 0xd4d0c6, x0, x1, F + 1.2, S.roof, z0, z1); };
  wall(X0 - 0.2, X1 + 0.2, Z1, Z1 + 0.2);                                         // north
  { const A = S.annex.door; wall(X0 - 0.2, X0, Z0, Z1); wall(X1, X1 + 0.2, Z0, A.z0); wall(X1, X1 + 0.2, A.z1, Z1); box('block', 0xd4d0c6, X1, X1 + 0.2, F + A.top, S.roof, A.z0, A.z1); }   // west, east (the annex's door through it)
  wall(X0 - 0.2, D.x0 - 0.22, Z0 - 0.2, Z0); wall(D.x1 + 0.22, X1 + 0.2, Z0 - 0.2, Z0);
  box('block', 0xd4d0c6, D.x0 - 0.22, D.x1 + 0.22, D.top + 0.35, S.roof, Z0 - 0.2, Z0);
  // THE STEEL: a portal frame every ~7.45 m (columns on both long walls, a truss across), purlins, the roof deck over it
  const steelC = 0x3f5a78;
  for (let x = X0 + 0.25; x <= X1 - 0.2; x += (X1 - X0 - 0.45) / 6) {
    for (const z of [Z0 + 0.02, Z1 - 0.22]) { if (z < Z0 + 0.1 && x > D.x0 - 0.4 && x < D.x1 + 0.4) continue; box('steel', steelC, x - 0.15, x + 0.15, F, S.truss + 0.9, z, z + 0.04, { tess: false }); box('steel', steelC, x - 0.15, x + 0.15, F, S.truss + 0.9, z + 0.16, z + 0.2, { tess: false }); box('steel', steelC, x - 0.012, x + 0.012, F, S.truss + 0.9, z, z + 0.2, { tess: false }); box('steel', 0x2c2e32, x - 0.2, x + 0.2, F, F + 0.02, z - 0.02, z + 0.22, { tess: false }); }
    if (Math.abs(x - 77) < 4) continue;                                           // (none over the door's head: the coil box)
    small(() => { rod('metal', steelC, 0.06, [x, S.truss, Z0 + 0.1], [x, S.truss, Z1 - 0.1], 8); rod('metal', steelC, 0.06, [x, S.truss + 1.1, Z0 + 0.1], [x, S.truss + 1.1, Z1 - 0.1], 8);
      const n = 10; for (let k = 0; k < n; k++) { const za = Z0 + 0.1 + (Z1 - Z0 - 0.2) * k / n, zb = Z0 + 0.1 + (Z1 - Z0 - 0.2) * (k + 1) / n; rod('metal', steelC, 0.03, [x, k % 2 ? S.truss : S.truss + 1.1, za], [x, k % 2 ? S.truss + 1.1 : S.truss, zb], 6); rod('metal', steelC, 0.025, [x, S.truss, zb], [x, S.truss + 1.1, zb], 6); } });
  }
  small(() => { for (let z = Z0 + 1.6; z < Z1 - 0.5; z += 2.4) box('steel', 0x56606a, X0, X1, S.roof - 0.18, S.roof - 0.02, z - 0.04, z + 0.04, { tess: false }); });
  box('shutter', 0x9aa0a6, X0, X1, S.roof, S.roof + 0.05, Z0, Z1);
  // THE LIGHT: LED high-bays on drops from the trusses (their discs glow)
  small(() => { for (const [x, z] of HB) { rod('metal', 0x333333, 0.008, [x, S.truss + 0.05, z], [x, S.truss - 0.45, z], 4); lathe('metal', 0x7a7e84, [[0.04, 0], [0.30, -0.04], [0.30, -0.10], [0.05, -0.10]], x, S.truss - 0.45, z, 18); cyl('glow', 0xfafcff, 0.26, x, S.truss - 0.565, S.truss - 0.555, z, 18, { emit: true }); } });
  // THE FLOOR PAINT: the bays' lines (yellow), the lane's edges (white, broken), the apron hatched, names stencilled
  const Y = 0xd8b21e, W = 0xe6e3da;
  for (const b of BAYS) for (const [x0, x1, z0, z1] of b.rects) { stripe(Y, x0 - 0.05, x1 + 0.05, z0 - 0.05, z0); stripe(Y, x0 - 0.05, x1 + 0.05, z1, z1 + 0.05); stripe(Y, x0 - 0.05, x0, z0, z1); stripe(Y, x1, x1 + 0.05, z0, z1); }
  for (let x = S.lane[0]; x < S.lane[1] - 1; x += 2.0) { stripe(W, x, x + 1.2, S.lane[2], S.lane[2] + 0.08); stripe(W, x, x + 1.2, S.lane[3] - 0.08, S.lane[3]); }
  { const [ax0, ax1, az0, az1] = S.apron; stripe(Y, ax0, ax1, az1 - 0.08, az1); stripe(Y, ax0, ax0 + 0.08, Z0, az1); stripe(Y, ax1 - 0.08, ax1, Z0, az1);
    for (let x = ax0 - 4; x < ax1; x += 0.9) { const g = new THREE.PlaneGeometry(0.12, 6.2); g.rotateX(-PI / 2); g.rotateY(PI / 4); g.translate(x + 2.6, F + 0.0025, (Z0 + az1) / 2 + 0.6);
      const P = g.attributes.position; let ok = true; for (let i = 0; i < P.count; i++) { if (P.getX(i) < ax0 + 0.1 || P.getX(i) > ax1 - 0.1 || P.getZ(i) < Z0 + 0.6 || P.getZ(i) > az1 - 0.1) ok = false; } if (ok) add(g, 'plain', 0xb89a1a, { kind: 'small', raw: true }); } }
  floorPaint('clear', 4.0, 1.0, 77.0, 19.6, 0);
  floorPaint('bay1', 3.6, 1.12, 89.6, 23.45, 0); floorPaint('bay1', 3.6, 1.12, 66.0, 23.45, 0);
  floorPaint('lane', 3.0, 0.75, 77.0, 23.45, 0);
  floorPaint('cases', 2.8, 0.7, 77.0, 28.9, 0);
  // THE BAYS' NAME BOARDS: hung on chains from the trusses over each bay, facing the dock
  const boardAt = (name, x, z) => { small(() => { for (const dx of [-1.1, 1.1]) rod('metal', 0x333333, 0.006, [x + dx, S.truss, z], [x + dx, 7.15, z], 4); }); cb('ply', 0x2a2c30, x - 1.35, x + 1.35, 6.48, 7.2, z - 0.03, z + 0.03, 0.01); printed(name, 2.56, 0.64, x, 6.84, z - 0.035, PI); };
  boardAt('board1', 90.0, 22.0); boardAt('board1', 66.0, 22.0);
  // THE BATTEN AND PIPE RACK: cantilever columns on the north wall (bay 1), five arms each: the lower three at hand height for the
  // show's long pieces (scaffold tubes, posts, laid along it: THE LOAD-OUT's rack slots, api.rack), the upper two the house's spare
  // pipes and a box truss section
  ROOM = RS;
  const rackXs = [], RK = { x0: 82.2, x1: 97.8, z0: Z1 - 1.28, z1: Z1 - 0.32, levels: [F + 0.95, F + 1.85, F + 2.75, F + 3.65, F + 4.55] };
  for (let x = 83.0; x <= 97.0; x += 2.8) rackXs.push(x);
  for (const x of rackXs) {
    cb('steel', 0x2f6fb4, x - 0.1, x + 0.1, F, 6.0 + F - 2.0, Z1 - 0.32, Z1 - 0.02, 0.01); cb('steel', 0x2f6fb4, x - 0.35, x + 0.35, F, F + 0.12, Z1 - 1.3, Z1 - 0.02, 0.01);
    for (const y of RK.levels) { cb('steel', 0x2f6fb4, x - 0.05, x + 0.05, y - 0.12, y, RK.z0 - 0.02, Z1 - 0.3, 0.008); box('steel', 0xd8b21e, x - 0.055, x + 0.055, y - 0.005, y + 0.04, RK.z0 - 0.04, RK.z0 + 0.04, { tess: false }); }
  }
  small(() => { for (const k of [3, 4]) { const y = RK.levels[k], n = 6 + (k % 2); for (let j = 0; j < n; j++) { const z = Z1 - 0.4 - j * 0.12, x0 = rackXs[0] - 0.8 + rr(-0.4, 0.4), len = k % 2 ? 12.2 : 6.4 * (1 + (j % 2)); rod('metal', j % 3 ? 0x1a1a1c : 0x8a8c90, 0.024, [x0, y + 0.024, z], [Math.min(rackXs[rackXs.length - 1] + 0.9, x0 + len), y + 0.024, z], 8, { capped: true }); } } });
  // a spare box truss section on the top arms
  small(() => { const y = RK.levels[4] + 0.03, z0 = Z1 - 1.15, x0 = 85.0, x1 = 94.0; for (const [dy, dz] of [[0, 0], [0.29, 0], [0, 0.29], [0.29, 0.29]]) rod('metal', 0xc8ccd2, 0.024, [x0, y + dy + 0.03, z0 + dz], [x1, y + dy + 0.03, z0 + dz], 8, { capped: true }); for (let x = x0; x < x1; x += 0.5) { rod('metal', 0xc8ccd2, 0.012, [x, y + 0.03, z0], [x + 0.5, y + 0.32, z0], 5); rod('metal', 0xc8ccd2, 0.012, [x, y + 0.03, z0 + 0.29], [x + 0.5, y + 0.32, z0 + 0.29], 5); } });
  // THE FLAT AND TRUSS RACK: bay 2's north wall, a steel frame of vertical slots; a few painted flats of a past show stand in it
  const fr = { x0: 63.6, x1: 71.9, z0: Z1 - 1.5, z1: Z1 - 0.05, h: 4.4 };
  box('steel', 0x4a4d52, fr.x0, fr.x1, F, F + 0.1, fr.z0, fr.z1, { tess: false });
  for (let x = fr.x0; x <= fr.x1 + 1e-6; x += (fr.x1 - fr.x0) / 14) { rod('metal', 0x5b7d38, 0.03, [x, F + 0.1, fr.z0 + 0.05], [x, F + fr.h, fr.z0 + 0.05], 8, { capped: true }); rod('metal', 0x5b7d38, 0.03, [x, F + 0.1, fr.z1 - 0.05], [x, F + fr.h, fr.z1 - 0.05], 8, { capped: true }); rod('metal', 0x5b7d38, 0.022, [x, F + fr.h, fr.z0 + 0.05], [x, F + fr.h, fr.z1 - 0.05], 6); rod('metal', 0x5b7d38, 0.022, [x, F + 1.4, fr.z0 + 0.05], [x, F + 1.4, fr.z1 - 0.05], 6); }
  rod('metal', 0x5b7d38, 0.03, [fr.x0, F + fr.h, fr.z0 + 0.05], [fr.x1, F + fr.h, fr.z0 + 0.05], 8); rod('metal', 0x5b7d38, 0.03, [fr.x0, F + fr.h, fr.z1 - 0.05], [fr.x1, F + fr.h, fr.z1 - 0.05], 8);
  small(() => { for (const [x, w, h, t] of [[64.3, 0.06, 3.6, 'flat1'], [64.85, 0.06, 3.0, 'flat2'], [65.4, 0.06, 3.6, 'flat1'], [70.6, 0.06, 2.4, 'flat2']]) { cb('ply', 0xbfa77d, x - w / 2, x + w / 2, F + 0.1, F + 0.1 + h, fr.z0 + 0.12, fr.z1 - 0.12, 0.008); printed(t, fr.z1 - fr.z0 - 0.3, h - 0.1, x - w / 2 - 0.002, F + 0.12 + h / 2, (fr.z0 + fr.z1) / 2, -PI / 2); } });
  // THE CLOTH STORE: the east wall, shelves of bagged soft goods over hampers on castors
  const cs = { x0: 97.55, x1: X1 - 0.05, z0: 16.0, z1: 29.8 };
  const csRuns = [[cs.z0, S.annex.door.z0 - 0.25], [S.annex.door.z1 + 0.25, cs.z1]];   // (in two runs: the annex's door between them)
  for (const [za, zb] of csRuns) { for (let k = 0; k <= 3; k++) { const z = za + (zb - za) * k / 3; cb('steel', 0xc85a14, cs.x0, cs.x0 + 0.08, F, F + 6.2, z - 0.04, z + 0.04, 0.01); cb('steel', 0xc85a14, cs.x1 - 0.08, cs.x1, F, F + 6.2, z - 0.04, z + 0.04, 0.01); }
    for (const y of [F + 2.3, F + 3.6, F + 4.9, F + 6.1]) { cb('steel', 0xc85a14, cs.x0, cs.x1, y - 0.1, y, za - 0.04, zb + 0.04, 0.01); box('ply', 0xa88a60, cs.x0 + 0.04, cs.x1 - 0.04, y, y + 0.018, za, zb, { tess: false }); } }
  small(() => { const cols = [0x18181a, 0x18181a, 0x2b2b30, 0x7a6a50, 0x18181a, 0x3a2030, 0x9a8a6a];
    for (const [za, zb] of csRuns) for (const y of [F + 2.3, F + 3.6, F + 4.9]) for (let z = za + 0.45; z < zb - 0.3; z += rr(0.62, 0.8)) { const r = rr(0.24, 0.32), c = cols[Math.floor(rnd() * cols.length)];   // a bag laid along the shelf: a soft roll with its drawstring
      const g = new THREE.CylinderGeometry(r, r, cs.x1 - cs.x0 - 0.12, 12, 1); g.rotateZ(PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const yy = P.getY(i); P.setY(i, yy * (yy < 0 ? 0.72 : 0.92)); } g.translate((cs.x0 + cs.x1) / 2, y + 0.02 + r * 0.72, z); add(g, 'hessian', c, {});
      ball('fabric', 0xd8d0b8, 0.05, cs.x0 + 0.03, y + 0.02 + r * 0.72, z, {}); } });
  // hampers on castors under the bottom shelf? no: in front of it, the empty ones the soft goods come home to (THE LOAD-OUT fills them)
  const HAMPERS = [];
  for (let k = 0; k < 6; k++) {
    const z = k < 4 ? 16.5 + k * 1.15 : 26.6 + (k - 4) * 1.15, x1 = cs.x0 - 0.15, x0 = x1 - 1.3, y0 = F + 0.13, y1 = F + 1.0;
    cb('hessian', 0x6a6458, x0, x1, y0, y0 + 0.05, z - 0.48, z + 0.48, 0.02);
    for (const [a, b, c2, d] of [[x0, x0 + 0.05, z - 0.48, z + 0.48], [x1 - 0.05, x1, z - 0.48, z + 0.48], [x0, x1, z - 0.48, z - 0.43], [x0, x1, z + 0.43, z + 0.48]]) cb('hessian', 0x6a6458, a, b, y0, y1, c2, d, 0.015);
    for (const [a, b, c2, d] of [[x0, x0 + 0.05, z - 0.48, z + 0.48], [x1 - 0.05, x1, z - 0.48, z + 0.48], [x0, x1, z - 0.48, z - 0.43], [x0, x1, z + 0.43, z + 0.48]]) cb('ply', 0x8a6a40, a - 0.005, b + 0.005, y1 - 0.05, y1, c2 - 0.005, d + 0.005, 0.01);
    small(() => { for (const [cx, cz] of [[x0 + 0.12, z - 0.36], [x1 - 0.12, z - 0.36], [x0 + 0.12, z + 0.36], [x1 - 0.12, z + 0.36]]) { box('steel', 0x333333, cx - 0.04, cx + 0.04, F + 0.08, F + 0.13, cz - 0.04, cz + 0.04, { tess: false }); const g = new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12); g.rotateX(PI / 2); g.translate(cx, F + 0.05, cz); add(g, 'rubber', 0x1a1a1a, {}); } });
    HAMPERS.push({ x: (x0 + x1) / 2, z, x0: x0 + 0.06, x1: x1 - 0.06, z0: z - 0.42, z1: z + 0.42, y0: y0 + 0.05, y1 });
  }
  // THE ROAD-CASE ROWS: painted bays in bay 1's north half (the show's cases go there); a few of the house's own along the west wall
  for (let k = 0; k < 4; k++) stripe(W, 72.6, 81.4, 26.1 + k * 1.0, 26.13 + k * 1.0);
  const houseCase = (x0, x1, z0, z1, h, c) => { cb('plastic', c, x0, x1, F + 0.1, F + h, z0, z1, 0.02); small(() => { for (const y of [F + 0.1, F + h - 0.04]) for (const [a, b] of [[x0 - 0.005, x0 + 0.04], [x1 - 0.04, x1 + 0.005]]) box('metal', 0xb8bcc2, a, b, y, y + 0.04, z0 - 0.005, z1 + 0.005, { tess: false }); box('metal', 0xb8bcc2, (x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, F + h * 0.7, F + h * 0.7 + 0.06, z0 - 0.012, z0, { tess: false });
    for (const [cx, cz] of [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]]) { const g = new THREE.CylinderGeometry(0.05, 0.05, 0.035, 10); g.rotateZ(PI / 2); g.translate(cx, F + 0.05, cz); add(g, 'rubber', 0x1a1a1a, {}); } }); };
  for (let k = 0; k < 4; k++) houseCase(54.7, 55.9, 25.0 + k * 1.05, 25.95 + k * 1.05, 1.1 + (k % 2) * 0.2, k % 2 ? 0x232326 : 0x1b1c20);
  // THE WORK BENCH: the west wall, a timber top on a steel frame, a vice, a tool wall over it, a chop saw, a red tool chest
  const wb = { x0: X0 + 0.05, x1: X0 + 0.85, z0: 20.9, z1: 24.4 };
  cb('wood', 0xb08a58, wb.x0, wb.x1, F + 0.86, F + 0.92, wb.z0, wb.z1, 0.01);
  for (const [x, z] of [[wb.x0 + 0.06, wb.z0 + 0.06], [wb.x1 - 0.06, wb.z0 + 0.06], [wb.x0 + 0.06, wb.z1 - 0.06], [wb.x1 - 0.06, wb.z1 - 0.06]]) box('steel', 0x3a3d42, x - 0.03, x + 0.03, F, F + 0.86, z - 0.03, z + 0.03, { tess: false });
  box('ply', 0x9a7a50, wb.x0 + 0.05, wb.x1 - 0.05, F + 0.18, F + 0.2, wb.z0 + 0.05, wb.z1 - 0.05, { tess: false });
  printed('pegboard', 2.6, 1.3, X0 + 0.012, F + 1.75, (wb.z0 + wb.z1) / 2, PI / 2);
  small(() => {
    inFrame(wb.x1 - 0.15, F + 0.92, wb.z0 + 0.4, 0, () => { cb('steel', 0x2f5a9a, -0.1, 0.1, 0, 0.1, -0.12, 0.12, 0.01); cb('steel', 0x2f5a9a, -0.08, 0.08, 0.1, 0.18, -0.1, 0.1, 0.01); rod('metal', 0xc0c0c0, 0.01, [0.1, 0.12, 0], [0.32, 0.12, 0], 6); });
    inFrame((wb.x0 + wb.x1) / 2, F + 0.92, wb.z1 - 0.7, 0, () => { cb('plastic', 0x2a2a2c, -0.25, 0.25, 0, 0.06, -0.3, 0.3, 0.01); cyl('metal', 0x9a9a9a, 0.15, 0, 0.12, 0.13, 0, 18); cb('plastic', 0x1a5ab0, -0.08, 0.08, 0.06, 0.32, -0.1, 0.12, 0.02); });
    cb('plastic', 0x1a1a1a, wb.x0 + 0.2, wb.x0 + 0.5, F + 0.92, F + 1.02, 22.3, 22.6, 0.01);            // a battery drill's case
    cb('wood', 0xc8a070, wb.x0 + 0.1, wb.x1 - 0.1, F + 0.92, F + 0.94, 22.8, 23.6, 0.004);            // offcuts
  });
  inFrame(X0 + 0.45, F, 25.2 - 0.6, 0, () => { cb('steel', 0xb01818, -0.35, 0.35, 0.1, 1.05, -0.28, 0.28, 0.015); small(() => { for (let k = 0; k < 6; k++) box('metal', 0xc8ccd2, 0.351, 0.36, 0.25 + k * 0.13, 0.27 + k * 0.13, -0.2, 0.2, { tess: false }); for (const [x, z] of [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]]) { const g = new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10); g.rotateZ(PI / 2); g.translate(x, 0.05, z); add(g, 'rubber', 0x1a1a1a, {}); } }); });
  // THE FORKLIFT, parked at the west end (a counterbalance truck: body, counterweight, overhead guard, mast, forks), a pallet truck
  inFrame(58.0, F, 27.6, PI / 2, () => {
    cb('paint', 0xe0a414, -0.55, 0.55, 0.25, 1.15, -0.95, 0.7, 0.06);                   // the body (local +z the forks' end)
    cb('paint', 0x3a3a3c, -0.58, 0.58, 0.25, 1.05, -1.25, -0.9, 0.08);                  // the counterweight
    cb('fabric', 0x222222, -0.3, 0.3, 1.15, 1.25, -0.45, 0.05, 0.03); cb('fabric', 0x222222, -0.3, 0.3, 1.25, 1.7, -0.5, -0.4, 0.03);   // the seat
    for (const [x, z] of [[-0.5, 0.55], [0.5, 0.55], [-0.5, -0.75], [0.5, -0.75]]) rod('metal', 0x2a2a2c, 0.035, [x, 1.15, z], [x, 2.15, z], 8, { capped: true });
    cb('metal', 0x2a2a2c, -0.55, 0.55, 2.12, 2.18, -0.8, 0.6, 0.02); for (let k = 0; k < 5; k++) box('metal', 0x2a2a2c, -0.5, 0.5, 2.13, 2.17, -0.6 + k * 0.28, -0.56 + k * 0.28, { tess: false });
    rod('metal', 0x111111, 0.12, [0.32, 1.45, -0.1], [0.12, 1.25, 0.25], 10); cyl('metal', 0x111111, 0.16, 0.12, 1.25, 1.28, 0.25, 16);   // the wheel
    for (const x of [-0.42, 0.42]) cb('steel', 0x2a2a2c, x - 0.06, x + 0.06, 0.1, 2.6, 0.72, 0.84, 0.01);   // the mast
    cb('steel', 0x2a2a2c, -0.48, 0.48, 0.1, 0.22, 0.82, 0.9, 0.01); cb('steel', 0x2a2a2c, -0.48, 0.48, 0.65, 0.75, 0.82, 0.9, 0.01);
    for (const x of [-0.3, 0.3]) { cb('steel', 0x3a3a3c, x - 0.06, x + 0.06, 0.08, 0.13, 0.9, 2.05, 0.01); cb('steel', 0x3a3a3c, x - 0.06, x + 0.06, 0.08, 0.75, 0.86, 0.92, 0.01); }
    for (const [x, z, r] of [[-0.6, 0.45, 0.25], [0.6, 0.45, 0.25], [-0.6, -0.85, 0.2], [0.6, -0.85, 0.2]]) { const g = new THREE.CylinderGeometry(r, r, 0.2, 16); g.rotateZ(PI / 2); g.translate(x, r, z); add(g, 'rubber', 0x151515, {}); const h = new THREE.CylinderGeometry(r * 0.55, r * 0.55, 0.205, 12); h.rotateZ(PI / 2); h.translate(x, r, z); add(h, 'metal', 0xc0a010, {}); }
    small(() => { cb('plastic', 0xff6a00, -0.12, 0.12, 2.18, 2.3, -0.7, -0.6, 0.02); box('plain', 0x111111, 0.551, 0.552, 0.5, 0.8, -0.6, 0.4, { tess: false }); });
  });
  inFrame(58.6, F, 29.1, Math.PI / 2, () => { cb('steel', 0xc01818, -0.28, 0.28, 0.08, 0.22, -0.2, 0.35, 0.02); for (const x of [-0.2, 0.2]) cb('steel', 0xc01818, x - 0.08, x + 0.08, 0.04, 0.09, 0.35, 1.55, 0.01); rod('metal', 0x222222, 0.02, [0, 0.22, -0.05], [0, 1.15, -0.35], 6); cb('plastic', 0x222222, -0.18, 0.18, 1.1, 1.2, -0.4, -0.3, 0.02); });
  // pallets with a shrink-wrapped load (a past show's), and a stack of empty ones
  const pallet = (x, z, h, wrap) => { for (let k = 0; k < 3; k++) box('wood', 0xb8955e, x - 0.6, x + 0.6, F + 0.02, F + 0.12, z - 0.4 + k * 0.36, z - 0.32 + k * 0.36, { tess: false }); for (let k = 0; k < 7; k++) box('wood', 0xc8a56e, x - 0.6 + k * 0.19, x - 0.48 + k * 0.19, F + 0.12, F + 0.14, z - 0.4, z + 0.4, { tess: false }); if (h) cb('plastic', 0xd4dade, x - 0.55, x + 0.55, F + 0.14, F + 0.14 + h, z - 0.37, z + 0.37, 0.05); };
  pallet(56.0, 21.0, 1.2); pallet(56.0, 22.0, 0.9); for (let k = 0; k < 5; k++) pallet(56.4, 29.35, 0), M.multiply(new THREE.Matrix4().makeTranslation(0, 0.14, 0)); M.identity();
  // THE CREW ROOM: a box in the south-west corner (a door on its east side), a table, chairs, lockers, the kettle, a fridge, a notice board
  ROOM = RC;
  const C = S.crew, ch = F + 2.8, dz0 = 17.3, dz1 = 18.4;
  box('block', 0xcfcbc1, C[1] - 0.12, C[1], F, ch, C[2], dz0); box('block', 0xcfcbc1, C[1] - 0.12, C[1], F, ch, dz1, C[3]); box('block', 0xcfcbc1, C[1] - 0.12, C[1], F + 2.1, ch, dz0, dz1);
  box('block', 0xcfcbc1, C[0], C[1], F, ch, C[3] - 0.12, C[3]);
  box('ply', 0x8a8478, C[0], C[1], ch, ch + 0.08, C[2], C[3]);
  box('metal', 0x3a3a3c, C[1] - 0.14, C[1] + 0.02, F, F + 2.12, dz0 - 0.05, dz0, { tess: false }); box('metal', 0x3a3a3c, C[1] - 0.14, C[1] + 0.02, F, F + 2.12, dz1, dz1 + 0.05, { tess: false });
  printed('crew', 1.4, 0.35, C[1] + 0.005, F + 2.38, (dz0 + dz1) / 2, PI / 2);
  box('wood', 0xb59a74, C[0], C[1] - 0.12, F, F + 0.012, C[2], C[3] - 0.12, { kind: 'small', tess: false });
  cb('wood', 0xa07a4e, 56.0, 57.8, F + 0.72, F + 0.76, 17.2, 18.2, 0.01);
  for (const [x, z] of [[56.08, 17.28], [57.72, 17.28], [56.08, 18.12], [57.72, 18.12]]) box('steel', 0x2a2a2a, x - 0.025, x + 0.025, F, F + 0.72, z - 0.025, z + 0.025, { tess: false });
  small(() => { for (const [x, z, ry] of [[56.4, 16.8, 0], [57.4, 16.8, 0], [56.4, 18.6, PI], [57.4, 18.6, PI], [58.2, 17.7, -PI / 2]]) inFrame(x, F, z, ry, () => { cb('plastic', 0x2a4a7a, -0.21, 0.21, 0.42, 0.46, -0.2, 0.2, 0.02); cb('plastic', 0x2a4a7a, -0.21, 0.21, 0.46, 0.86, -0.22, -0.18, 0.02); for (const [a, b] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) rod('metal', 0xaaaaaa, 0.01, [a, 0, b], [a, 0.42, b], 5); });
    cyl('plastic', 0xe8e8e8, 0.04, 56.6, F + 0.76, F + 0.86, 17.5, 10); cyl('plastic', 0xc02020, 0.04, 57.2, F + 0.76, F + 0.86, 17.9, 10); cb('print', 0xffffff, 56.9, 57.3, F + 0.76, F + 0.78, 17.4, 17.7, 0.004); });
  for (let k = 0; k < 6; k++) { const x = C[0] + 0.05 + k * 0.42; cb('steel', k % 2 ? 0x5a6a7a : 0x506070, x, x + 0.4, F, F + 1.9, C[3] - 0.62, C[3] - 0.13, 0.01); small(() => { box('metal', 0x2a2a2a, x + 0.08, x + 0.32, F + 1.6, F + 1.65, C[3] - 0.625, C[3] - 0.62, { tess: false }); box('metal', 0xc0c0c0, x + 0.32, x + 0.34, F + 0.95, F + 1.1, C[3] - 0.64, C[3] - 0.62, { tess: false }); }); }
  cb('plastic', 0xe8e8e4, C[0] + 0.05, C[0] + 0.7, F, F + 0.88, 15.75, 16.45, 0.02); cb('wood', 0x9a7a54, C[0] + 0.75, C[0] + 2.3, F + 0.88, F + 0.92, 15.7, 16.3, 0.01); cb('steel', 0xcfcfcf, C[0] + 0.75, C[0] + 2.3, F, F + 0.88, 15.72, 16.28, 0.01);
  small(() => { cyl('metal', 0xc0c0c0, 0.08, C[0] + 1.0, F + 0.92, F + 1.15, 16.0, 14); printed('kettle', 0.5, 0.25, C[0] + 1.6, F + 1.35, Z0 + 0.012, 0); printed('list', 0.6, 0.75, C[0] + 0.02, F + 1.5, 18.8, PI / 2); printed('clock', 0.32, 0.32, 57.0, F + 2.35, C[3] - 0.13, PI); });
  // signs round the store: EXIT over the crew room's door and the dock door's side, no smoking, an extinguisher on every other column
  ROOM = RS;
  printed('exit', 0.6, 0.22, C[1] + 0.005, F + 2.62, (dz0 + dz1) / 2, PI / 2);
  printed('exit', 0.6, 0.22, D.x0 - 0.6, F + 2.6, Z0 + 0.005, 0);
  printed('nosmoke', 0.4, 0.4, 70.0, F + 1.9, Z0 + 0.005, 0); printed('nosmoke', 0.4, 0.4, 84.0, F + 1.9, Z0 + 0.005, 0);
  printed('list', 0.75, 0.94, 82.6, F + 1.65, Z0 + 0.006, 0);
  small(() => { for (const [x, z, ry] of [[66.8, Z0 + 0.25, 0], [88.0, Z0 + 0.25, 0], [77.0, Z1 - 0.3, PI], [X1 - 0.3, 23.0, -PI / 2]]) inFrame(x, F, z, ry, () => { cb('plastic', 0xc81818, -0.08, 0.08, 1.05, 1.62, -0.08, 0.08, 0.03); cyl('metal', 0x111111, 0.03, 0, 1.62, 1.7, 0, 8); cb('plastic', 0xf0f0f0, -0.09, 0.09, 1.75, 1.95, -0.1, -0.09, 0.005); }); });
  // lived in: an A-frame ladder against the north wall, a broom and a mop bucket, a bin, cable reels, a cone, gaffer rolls on the bench
  small(() => {
    inFrame(72.0, F, Z1 - 0.55, 0, () => { for (const x of [-0.25, 0.25]) { rod('metal', 0xc8ccd2, 0.025, [x, 0, -0.35], [x * 0.7, 2.6, 0.05], 6, { capped: true }); rod('metal', 0xc8ccd2, 0.025, [x, 0, 0.35], [x * 0.7, 2.6, 0.12], 6, { capped: true }); } for (let k = 1; k < 9; k++) { const t = k / 9; rod('metal', 0xd8b21e, 0.018, [-0.25 + 0.075 * t, 2.6 * t, -0.35 + 0.4 * t], [0.25 - 0.075 * t, 2.6 * t, -0.35 + 0.4 * t], 6); } });
    inFrame(57.6, F, 21.5, 0, () => { lathe('plastic', 0xe0c020, [[0, 0], [0.2, 0], [0.22, 0.32], [0.2, 0.33]], 0, 0, 0, 16); rod('wood', 0xb08a58, 0.014, [0.05, 0.1, 0], [0.4, 1.4, 0.1], 6); rod('wood', 0xb08a58, 0.014, [0.3, 0.02, 0.3], [0.38, 1.45, 0.18], 6); cb('plastic', 0x222222, 0.22, 0.6, 0.0, 0.05, 0.25, 0.35, 0.01); });
    inFrame(57.2, F, 25.3, 0, () => { lathe('plastic', 0x2a4a2a, [[0, 0], [0.26, 0], [0.3, 0.8], [0.32, 0.82]], 0, 0, 0, 16); });
    for (const [x, z] of [[57.9, 25.9], [57.9, 26.5]]) inFrame(x, F, z, Math.PI / 2, () => { const g = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18); g.rotateZ(PI / 2); g.translate(0.15, 0.3, 0); add(g, 'steel', 0xc8c8c8, {}); const h = g.clone(); h.translate(-0.3, 0, 0); add(h, 'steel', 0xc8c8c8, {}); const k = new THREE.CylinderGeometry(0.22, 0.22, 0.25, 18, 1, true); k.rotateZ(PI / 2); k.translate(0, 0.3, 0); add(k, 'rubber', z > 26 ? 0x1a3ab0 : 0xd85a10, {}); });
    inFrame(81.62, F, 22.05, 0, () => { lathe('plastic', 0xff5a10, [[0, 0], [0.18, 0], [0.16, 0.05], [0.035, 0.7], [0, 0.71]], 0, 0, 0, 14); box('plastic', 0x1a1a1a, -0.18, 0.18, 0, 0.03, -0.18, 0.18, { tess: false }); });
    for (const [z, c] of [[22.0, 0x111111], [22.2, 0xe8e8e8], [21.8, 0x1a3ab0]]) { const g = new THREE.CylinderGeometry(0.055, 0.055, 0.05, 14, 1, true); g.translate(wb.x0 + 0.55, F + 0.945, z); add(g, 'plain', c, {}); }
  });


  /* ================================================================ THE ANNEX (bays 2 and 3, and the end of bay 1) */
  {
    const N = S.annex, AX0 = N.x0, AX1 = N.x1, AZ0 = N.z0, AZ1 = N.z1, G0 = N.ground, RF = N.roof, D2 = N.door, TK = N.truck;
    const RA = room('annex', AX0, AX1, F, RF, AZ0, AZ1, { amb: [0.22, 0.225, 0.24] });
    const HB2 = []; for (let x = AX0 + 2.6; x < AX1 - 1; x += 5.5) for (let z = AZ0 + 3.2; z < AZ1 - 1; z += 6.2) { HB2.push([x, z]); L(RA, x, RF - 1.6, z, COOL, 1.1, 8, { down: true }); }
    const ROUT = { key: 'annex-out', box: null, amb: [0.40, 0.41, 0.44], sky: 0.25, lights: [] }; ROUTSIDE = ROUT;
    ZONE = 'store'; ROOM = RA;
    box('conc', 0xb9b6ae, AX0, AX1, F - 0.14, F, AZ0, AZ1);
    box('conc', 0xa8a59e, X1 + 0.2, AX0, F - 0.14, F, D2.z0, D2.z1);                          // the threshold through the block's wall
    // the walls (inside: block, a dark dado), the door from the block and the truck door north
    const awall = (x0, x1, z0, z1) => { box('block', 0x55585e, x0, x1, F, F + 1.2, z0, z1); box('block', 0xd4d0c6, x0, x1, F + 1.2, RF, z0, z1); };
    awall(AX0, AX0 + 0.2, AZ0, D2.z0); awall(AX0, AX0 + 0.2, D2.z1, AZ1); box('block', 0xd4d0c6, AX0, AX0 + 0.2, F + D2.top, RF, D2.z0, D2.z1);
    awall(AX1 - 0.2, AX1, AZ0, AZ1); awall(AX0, AX1, AZ0, AZ0 + 0.2);
    awall(AX0, TK.x0, AZ1 - 0.2, AZ1); awall(TK.x1, AX1, AZ1 - 0.2, AZ1); box('block', 0xd4d0c6, TK.x0, TK.x1, F + TK.top, RF, AZ1 - 0.2, AZ1);
    for (const z of [D2.z0, D2.z1]) box('hazard', 0xffffff, AX0 + 0.19, AX0 + 0.205, F + 0.05, F + 1.6, z + (z === D2.z0 ? 0 : -0.5), z + (z === D2.z0 ? 0.5 : 0), { kind: 'small', tess: false });
    // its steel: columns down the long walls, trusses across, the roof deck, high-bays
    for (let z = AZ0 + 0.25; z <= AZ1 - 0.2; z += (AZ1 - AZ0 - 0.45) / 5) { for (const x of [AX0 + 0.22, AX1 - 0.42]) { if (x < AX0 + 1 && z > D2.z0 - 0.4 && z < D2.z1 + 0.4) continue; box('steel', steelC, x, x + 0.2, F, RF - 0.2, z - 0.15, z + 0.15, { tess: false }); }
      small(() => { rod('metal', steelC, 0.06, [AX0 + 0.3, RF - 1.4, z], [AX1 - 0.3, RF - 1.4, z], 8); rod('metal', steelC, 0.06, [AX0 + 0.3, RF - 0.4, z], [AX1 - 0.3, RF - 0.4, z], 8);
        for (let k = 0; k < 8; k++) { const xa = AX0 + 0.3 + (AX1 - AX0 - 0.6) * k / 8, xb = AX0 + 0.3 + (AX1 - AX0 - 0.6) * (k + 1) / 8; rod('metal', steelC, 0.03, [xa, k % 2 ? RF - 1.4 : RF - 0.4, z], [xb, k % 2 ? RF - 0.4 : RF - 1.4, z], 6); } }); }
    box('shutter', 0x9aa0a6, AX0, AX1, RF, RF + 0.05, AZ0, AZ1);
    small(() => { for (const [x, z] of HB2) { rod('metal', 0x333333, 0.008, [x, RF - 0.4, z], [x, RF - 1.5, z], 4); lathe('metal', 0x7a7e84, [[0.04, 0], [0.30, -0.04], [0.30, -0.10], [0.05, -0.10]], x, RF - 1.5, z, 18); cyl('glow', 0xfafcff, 0.26, x, RF - 1.615, RF - 1.605, z, 18, { emit: true }); } });
    // the truck door north: a roller shutter down (the trucks back up to it from the yard), its guides, a dock bumper pair outside
    box('shutter', 0x8a9096, TK.x0, TK.x1, F, F + TK.top, AZ1 - 0.12, AZ1 - 0.08); for (const x of [TK.x0 - 0.1, TK.x1]) box('steel', 0x4a4d52, x, x + 0.1, F, F + TK.top + 0.1, AZ1 - 0.16, AZ1 - 0.04, { tess: false });
    cb('steel', 0x5c6066, TK.x0 - 0.2, TK.x1 + 0.2, F + TK.top, F + TK.top + 0.55, AZ1 - 0.62, AZ1 - 0.04, 0.04);
    // the floor's paint: the lane on from the block, the spine, the bays, their names
    for (let x = AX0 + 0.4; x < AX1 - 1; x += 2.0) { stripe(W, x, x + 1.2, N.lane[0], N.lane[0] + 0.08); stripe(W, x, x + 1.2, N.lane[1] - 0.08, N.lane[1]); }
    for (let z = AZ0 + 0.6; z < N.lane[0] - 1; z += 2.0) { stripe(W, N.spine[0], N.spine[0] + 0.08, z, z + 1.2); stripe(W, N.spine[1] - 0.08, N.spine[1], z, z + 1.2); }
    floorPaint('bay1', 3.0, 0.93, 104.3, 18.4, 0); floorPaint('bay1', 3.0, 0.93, 113.5, 18.4, 0);
    floorPaint('bay2', 3.6, 1.12, 104.3, 5.2, 0); floorPaint('bay3', 3.6, 1.12, 113.5, 5.2, 0);
    floorPaint('lane', 3.0, 0.75, 109.0, 23.45, 0);
    boardAt('board2', 104.3, 9.75); boardAt('board3', 113.5, 9.75);
    printed('exit', 0.6, 0.22, AX0 + 0.21, F + 2.6, 27.0, PI / 2);
    small(() => { for (const [x, z, ry] of [[AX1 - 0.3, 12.0, -PI / 2], [AX0 + 0.3, 8.0, PI / 2]]) inFrame(x, F, z, ry, () => { cb('plastic', 0xc81818, -0.08, 0.08, 1.05, 1.62, -0.08, 0.08, 0.03); cyl('metal', 0x111111, 0.03, 0, 1.62, 1.7, 0, 8); }); });
    // THE REPERTORY BAYS DRESSED (baked, no light of their own): bay 3 the house's stock (steel decks on dollies, chain motors, cable
    // trunks, the black dance floor in rolls, pipe and base), bay 2 kept free for the next production (its back row only: an inbound
    // pallet, empty hampers, a ladder, the sign), hazard tape round both, bulkhead lights over them
    const rcase = (x0, x1, z0, z1, h, c, lab, F0 = F) => { const F = F0; cb('plastic', c, x0, x1, F + 0.11, F + h, z0, z1, 0.03); small(() => {
        for (const y of [F + 0.11 + (h - 0.11) * 0.5]) box('metal', 0x8a8d92, x0 - 0.004, x1 + 0.004, y - 0.02, y + 0.02, z0 - 0.004, z1 + 0.004, { tess: false });
        for (const [cx, cz] of [[x0 + 0.08, z0 + 0.08], [x1 - 0.08, z0 + 0.08], [x0 + 0.08, z1 - 0.08], [x1 - 0.08, z1 - 0.08]]) cyl('rubber', 0x151515, 0.05, cx, F, F + 0.1, cz, 10);
        if (lab) printed(lab, Math.min(0.5, x1 - x0 - 0.08), 0.19, (x0 + x1) / 2, F + h - 0.16, z1 + 0.004, 0); }); };
    // bay 3: the house's stock, stacked against its back wall so that the rest of the bay is free (the visiting magic show's set stands there: assets/magic-show/loadout.js, STORE). Steel decks, two stacks of twelve on dollies
    for (const [k, x] of [[0, 110.8], [1, 113.8]]) { const x0 = x, x1 = x0 + 2.44, z0 = 1.05, z1 = 2.27;
      cb('steel', 0x2b2d31, x0 + 0.1, x1 - 0.1, F + 0.1, F + 0.16, z0 + 0.05, z1 - 0.05, 0.02);
      small(() => { for (const [cx, cz] of [[x0 + 0.25, z0 + 0.2], [x1 - 0.25, z0 + 0.2], [x0 + 0.25, z1 - 0.2], [x1 - 0.25, z1 - 0.2]]) cyl('rubber', 0x151515, 0.05, cx, F, F + 0.1, cz, 10); });
      void k; for (let i = 0; i < 12; i++) { const y = F + 0.16 + i * 0.105; cb('steel', i % 2 ? 0x41444a : 0x3a3d42, x0, x1, y, y + 0.1, z0, z1, 0.008); cb('deck', 0x1c1c1e, x0 + 0.02, x1 - 0.02, y + 0.098, y + 0.104, z0 + 0.02, z1 - 0.02, 0.003, { kind: 'small' }); }
      small(() => printed('deckL', 0.6, 0.22, (x0 + x1) / 2, F + 0.5, z1 + 0.006, 0)); }
    // chain motors (six cases), cable trunks (three), stacked two high in places
    for (let i = 0; i < 6; i++) { const x0 = 110.85 + (i % 3) * 0.78; rcase(x0, x0 + 0.7, 2.42, 3.04, 0.78, 0x18191c, 'motor', F + Math.floor(i / 3) * 0.79); }
    for (let i = 0; i < 3; i++) { const z0 = i < 2 ? 2.42 : 1.2; rcase(113.9, 116.2, z0, z0 + 0.92, 0.82, i === 1 ? 0x22303e : 0x1a1b1f, 'cable', F + [0, 0.83, 1.43][i]); }
    // the dance floor in rolls on a pallet, pipe and base on an A-frame cart
        small(() => { for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(0.17, 0.17, 2.0, 16); g.rotateZ(PI / 2); g.translate(112.02, F + 1.60 + (i > 2 ? 0.3 : 0), 1.30 + (i % 3) * 0.36 + (i > 2 ? 0.18 : 0)); add(g, 'rubber', 0x111214); } printed('marley', 0.5, 0.19, 112.02, F + 1.15, 2.277, 0); });
    { const x0 = 110.9, x1 = 113.2, z0 = 3.18, z1 = 4.18; cb('steel', 0x3f5a78, x0, x1, F + 0.12, F + 0.18, z0, z1, 0.02); small(() => { for (const [cx, cz] of [[x0 + 0.2, z0 + 0.15], [x1 - 0.2, z0 + 0.15], [x0 + 0.2, z1 - 0.15], [x1 - 0.2, z1 - 0.15]]) cyl('rubber', 0x151515, 0.05, cx, F, F + 0.12, cz, 10);
        for (const x of [x0 + 0.1, x1 - 0.1]) { rod('metal', 0x3f5a78, 0.025, [x, F + 0.18, z0 + 0.05], [x, F + 1.6, (z0 + z1) / 2], 6); rod('metal', 0x3f5a78, 0.025, [x, F + 0.18, z1 - 0.05], [x, F + 1.6, (z0 + z1) / 2], 6); }
        for (let i = 0; i < 9; i++) rod('metal', 0xb8bcc2, 0.024, [x0 + 0.05, F + 0.45 + (i % 3) * 0.06, (z0 + z1) / 2 - 0.25 + Math.floor(i / 3) * 0.25], [x1 - 0.05, F + 0.45 + (i % 3) * 0.06, (z0 + z1) / 2 - 0.25 + Math.floor(i / 3) * 0.25], 6, { capped: true });
        for (let i = 0; i < 4; i++) cb('steel', 0x2b2d31, x0 + 0.3 + i * 0.5, x0 + 0.75 + i * 0.5, F + 0.18, F + 0.2, (z0 + z1) / 2 - 0.22, (z0 + z1) / 2 + 0.22, 0.004); }); }
    // bay 2: kept free — its back row only
    cb('wood', 0x9a7a4c, 101.3, 102.5, F, F + 0.14, 1.3, 2.5, 0.01); cb('plain', 0xcfd6da, 101.35, 102.45, F + 0.14, F + 1.25, 1.35, 2.45, 0.05);
    small(() => { quadAt('print', 0xffffff, 1.0, 1.0, 101.9, F + 0.7, 2.451, 0, PR.cells.wrap); printed('inbound', 0.5, 0.25, 101.9, F + 0.95, 2.456, 0); });
    for (const x of [103.0, 104.5]) { const x1 = x + 1.3, z = 1.9; cb('hessian', 0x5c574d, x, x1, F + 0.13, F + 0.18, z - 0.48, z + 0.48, 0.02);
      for (const [a, b, c2, dd] of [[x, x + 0.05, z - 0.48, z + 0.48], [x1 - 0.05, x1, z - 0.48, z + 0.48], [x, x1, z - 0.48, z - 0.43], [x, x1, z + 0.43, z + 0.48]]) cb('hessian', 0x5c574d, a, b, F + 0.13, F + 1.0, c2, dd, 0.015);
      small(() => { for (const [cx, cz] of [[x + 0.12, z - 0.36], [x1 - 0.12, z - 0.36], [x + 0.12, z + 0.36], [x1 - 0.12, z + 0.36]]) cyl('rubber', 0x151515, 0.05, cx, F, F + 0.13, cz, 10); }); }
    small(() => { // a step ladder against the east... the bay's back wall; the A-frame sign at the bay's front
      rod('metal', 0xd0b020, 0.02, [106.4, F, 1.0], [106.6, F + 2.4, 0.86], 6); rod('metal', 0xd0b020, 0.02, [107.1, F, 1.0], [106.9, F + 2.4, 0.86], 6);
      for (let i = 1; i < 8; i++) { const u = i / 8; rod('metal', 0xd0b020, 0.012, [106.4 + 0.2 * u, F + 2.4 * u, 1.0 - 0.14 * u], [107.1 - 0.2 * u, F + 2.4 * u, 1.0 - 0.14 * u], 4); }
      inFrame(107.1, F, 2.0, 0, () => { for (const s2 of [-1, 1]) { const g = new THREE.PlaneGeometry(0.62, 0.9); g.rotateX(s2 * 0.22); g.translate(0, 0.5, s2 * 0.1); const uv = PR.cells.keepfree, a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + (uv[1] - uv[0]) * a.getX(i), uv[2] + (uv[3] - uv[2]) * a.getY(i)); if (s2 < 0) g.rotateY(PI); add(g, 'print', 0xffffff, { keepUV: true }); } }); });
    // hazard tape round the bays' fronts, a taped "next set" outline in bay 2, the house stock's sign
    for (const [x0, x1] of [[101.0, 107.6], [110.4, 116.6]]) { stripe(0xf2c51c, x0, x1, 9.55, 9.62); stripe(0x111111, x0, x1, 9.62, 9.67); }
    for (const [x0, x1, z0, z1] of [[102.2, 106.4, 4.0, 8.6]]) { stripe(0xe86a8a, x0, x1, z0, z0 + 0.05); stripe(0xe86a8a, x0, x1, z1 - 0.05, z1); stripe(0xe86a8a, x0, x0 + 0.05, z0, z1); stripe(0xe86a8a, x1 - 0.05, x1, z0, z1); }
    small(() => printed('hold', 1.2, 0.3, AX1 - 0.21, F + 2.2, 5.0, -PI / 2));
    // bulkhead lights over the bays (baked: their glow, and the light they give the walls round them)
    small(() => { for (const [x, z, ry] of [[AX1 - 0.21, 3.0, -PI / 2], [AX1 - 0.21, 7.5, -PI / 2], [AX0 + 0.21, 3.0, PI / 2], [AX0 + 0.21, 7.5, PI / 2]]) inFrame(x, F + 3.2, z, ry, () => { cb('metal', 0x2a2c30, -0.16, 0.16, -0.09, 0.09, 0, 0.08, 0.02); quadAt('glow', 0xfff0d8, 0.26, 0.13, 0, 0, 0.082, 0, null, { emit: true }); }); });
    for (const [x, z] of [[AX1 - 0.5, 3.0], [AX1 - 0.5, 7.5], [AX0 + 0.5, 3.0], [AX0 + 0.5, 7.5]]) L(RA, x, F + 3.1, z, WARM, 0.45, 5.5);
    // OUTSIDE: brick on a concrete plinth from the yard's level, a metal fascia, downpipes, the store's name over the truck door, the
    // dock's apron and its steps, bollards. (Seen from the stage door's yard and from Carol Morsani: behind the foyer from Broadway)
    ZONE = 'shell'; ROOM = ROUT; KIND = 'solid';
    const T = 0.25;
    box('conc', 0x9a978f, AX0 - T, AX1 + T, G0, F + 0.05, AZ0 - T, AZ0); box('conc', 0x9a978f, AX1, AX1 + T, G0, F + 0.05, AZ0 - T, AZ1 + T); box('conc', 0x9a978f, AX0 - T, AX0, G0, F + 0.05, AZ0 - T, 15.24);
    box('conc', 0x9a978f, AX0 - T, AX1 + T, G0, F + 0.05, AZ1, AZ1 + T);
    const brick = (x0, x1, z0, z1, y0, y1) => box('brick', 0xb07a5e, x0, x1, y0, y1, z0, z1);
    brick(AX0 - T, AX1 + T, AZ0 - T, AZ0, F + 0.05, RF + 0.3); brick(AX1, AX1 + T, AZ0, AZ1, F + 0.05, RF + 0.3); brick(AX0 - T, AX0, AZ0, 15.24, F + 0.05, RF + 0.3);
    brick(AX0 - T, TK.x0, AZ1, AZ1 + T, F + 0.05, RF + 0.3); brick(TK.x1, AX1 + T, AZ1, AZ1 + T, F + 0.05, RF + 0.3); brick(TK.x0, TK.x1, AZ1, AZ1 + T, F + TK.top, RF + 0.3);
    box('steel', 0x2e3a46, AX0 - T - 0.03, AX1 + T + 0.03, RF + 0.3, RF + 0.75, AZ0 - T - 0.03, AZ1 + T + 0.03);          // the fascia (a closed band round the roof)
    box('steel', 0x55606a, AX0 - T, AX1 + T, RF + 0.05, RF + 0.3, AZ0 - T, AZ1 + T, { tess: false });
    for (const [x, z] of [[AX1 + T + 0.06, 5.0], [AX1 + T + 0.06, 25.0], [AX0 - T - 0.06, 5.0]]) { rod('metal', 0x3a4048, 0.05, [x, G0, z], [x, RF + 0.4, z], 10, { capped: true }); }
    box('shutter', 0x7f868c, TK.x0, TK.x1, F, F + TK.top, AZ1 + T - 0.06, AZ1 + T);
    // the dock outside the truck door: a concrete apron at the yard's level, the dock's face with its bumpers, steps up at its side
    box('conc', 0x8f8c85, AX0 - 0.6, AX1 + 0.6, G0 - 0.25, G0, AZ1 + T, AZ1 + 6.0);
    box('conc', 0x8a8780, TK.x0 - 1.0, TK.x1 + 1.0, G0, F, AZ1 + T, AZ1 + T + 1.6);
    for (const x of [TK.x0 + 0.3, TK.x1 - 0.5]) cb('rubber', 0x151515, x, x + 0.2, F - 0.6, F - 0.1, AZ1 + T + 1.6, AZ1 + T + 1.72, 0.02);
    for (let k = 0; k < 9; k++) { const h = (F - G0) / 9; box('conc', 0x9a978f, TK.x1 + 1.0, TK.x1 + 2.2, G0, G0 + h * (9 - k), AZ1 + T + k * 0.18, AZ1 + T + (k + 1) * 0.18); }
    rod('metal', 0xd8b21e, 0.025, [TK.x1 + 2.15, F + 0.9, AZ1 + T], [TK.x1 + 2.15, G0 + 0.9, AZ1 + T + 1.62], 8);
    for (const x of [TK.x0 - 1.6, TK.x1 + 3.0]) { cyl('metal', 0xd8b21e, 0.1, x, G0, G0 + 1.1, AZ1 + T + 2.6, 14); }
    ROOM = ROUT; printed('dock', 4.4, 0.82, (TK.x0 + TK.x1) / 2, F + TK.top + 1.2, AZ1 + T + 0.006, 0, { zone: 'shell' });
    small(() => { for (let x = AX0 + 1.5; x < AX1 - 1; x += 3.0) { box('glow', 0xfff1d8, x - 0.25, x + 0.25, RF - 0.2, RF - 0.12, AZ1 + T + 0.01, AZ1 + T + 0.08, { emit: true, tess: false, zone: 'shell' }); } });
    ZONE = 'store'; ROOM = RS;
  }

  /* ================================================================ UNDERSTAGE: the trap room's prop store */
  ZONE = 'under'; ROOM = RU;
  const UF = U.floor, shelves = [], UNDER_AREAS = [];
  // a steel shelving bay: uprights, four levels (the lowest 0.12 off the floor), x0…x1 along the wall, depth d out from it (dir: +1 / −1 on x or z)
  function shelving(axis, at, a0, a1, d, dir, tag, levels) {
    levels = levels || [0.12, 0.62, 1.12, 1.62]; const top = 2.05, n = Math.max(1, Math.round((a1 - a0) / 1.8)), step = (a1 - a0) / n;
    const P = (a, o, y) => axis === 'x' ? [at + dir * o, y, a] : [a, y, at + dir * o];   // along the wall a, out from it o
    const bx2 = (mat, c, aa, ab, oa, ob, ya, yb) => { const p = P(aa, oa, ya), q = P(ab, ob, yb); cb(mat, c, Math.min(p[0], q[0]), Math.max(p[0], q[0]), ya, yb, Math.min(p[2], q[2]), Math.max(p[2], q[2]), 0.006); };
    for (let k = 0; k <= n; k++) { const a = a0 + k * step; for (const o of [0.04, d - 0.04]) bx2('steel', 0x2f6fb4, a - 0.03, a + 0.03, o - 0.03, o + 0.03, UF, UF + top); }
    for (const y of levels) for (let k = 0; k < n; k++) { const aa = a0 + k * step + 0.03, ab = aa + step - 0.06;
      bx2('steel', 0xd8b21e, aa, ab, 0.01, 0.07, UF + y - 0.05, UF + y); bx2('steel', 0xd8b21e, aa, ab, d - 0.07, d - 0.01, UF + y - 0.05, UF + y); bx2('ply', 0xa88a60, aa, ab, 0.02, d - 0.02, UF + y, UF + y + 0.018);
      const nextY = levels[levels.indexOf(y) + 1], free = (nextY !== undefined ? nextY : top) - y - 0.06;
      const c = P((aa + ab) / 2, d / 2, UF + y + 0.018); shelves.push({ tag, axis, x: c[0], y: UF + y + 0.018, z: c[2], len: ab - aa, depth: d - 0.06, free: +free.toFixed(3), along: axis === 'x' ? 'z' : 'x' }); }
    return n;
  }
  // east wall: shelf A (hand props), shelf B (band gear, deeper, two levels and the floor) — x 87.7…89.0, z 2.2…12.9
  shelving('x', U.x1 - 0.06, 2.3, 7.7, 0.9, -1, 'A');
  shelving('x', U.x1 - 0.06, 8.0, 12.9, 1.2, -1, 'B', [0.12, 0.92, 1.72]);
  // west wall: shelf C (the pit's and the house's small things), x 64.96…65.86, z 3.0…9.6
  shelving('x', U.x0 + 0.06, 3.0, 9.6, 0.9, 1, 'C');
  // north wall, west of the trap room's door's way (x 66.5…73.8): crates on the floor in rows, the hanging rail, skips
  printed('understage', 2.4, 0.45, 77.0 - 6.0, UF + 1.95, U.z1 - 0.02, PI);
  for (const [tag, x, z, ry] of [['shelfA', U.x1 - 0.07, 5.0, -PI / 2], ['shelfB', U.x1 - 0.07, 10.4, -PI / 2], ['shelfC', U.x0 + 0.07, 6.3, PI / 2]]) printed(tag, 0.8, 0.3, x, UF + 2.2, z, ry);
  // the hanging rail (wardrobe-style, on castors: the show's coats and hi-vis), and two skips (wicker hampers) beside it
  inFrame(69.2, UF, 12.7, 0, () => { for (const x of [-1.0, 1.0]) { rod('metal', 0xc0c4c8, 0.02, [x, 0.1, 0], [x, 1.75, 0], 8, { capped: true }); cb('steel', 0x3a3a3a, x - 0.04, x + 0.04, 0.06, 0.1, -0.3, 0.3, 0.01); } rod('metal', 0xc0c4c8, 0.02, [-1.0, 1.75, 0], [1.0, 1.75, 0], 8, { capped: true });
    small(() => { for (let k = 0; k < 9; k++) { const x = -0.85 + k * 0.21; rod('metal', 0x888888, 0.004, [x, 1.75, 0], [x, 1.68, 0], 4); const c = [0x1a1a1a, 0xe8d018, 0x2a2a2e, 0x7a1a1a, 0x1a1a1a][k % 5]; cb('fabric', c, x - 0.035, x + 0.035, 0.95 + (k % 3) * 0.08, 1.68, -0.24, 0.24, 0.03); } }); });
  const SKIPS = [];
  for (const [x, z] of [[71.6, 12.9], [72.9, 12.9]]) { cb('hessian', 0x9a8460, x - 0.55, x + 0.55, UF + 0.1, UF + 0.85, z - 0.4, z + 0.4, 0.06); cb('ply', 0x6a5030, x - 0.57, x + 0.57, UF + 0.83, UF + 0.9, z - 0.42, z + 0.42, 0.02); SKIPS.push({ x, z }); }
  // the prop table: a long black-topped table, the outlines taped on it (white), a clip light
  const pt = { x0: 67.2, x1: 70.4, z0: 6.0, z1: 6.9 };
  cb('deck', 0x1a1a1c, pt.x0, pt.x1, UF + 0.86, UF + 0.9, pt.z0, pt.z1, 0.01);
  for (const [x, z] of [[pt.x0 + 0.06, pt.z0 + 0.06], [pt.x1 - 0.06, pt.z0 + 0.06], [pt.x0 + 0.06, pt.z1 - 0.06], [pt.x1 - 0.06, pt.z1 - 0.06]]) box('steel', 0x2a2a2a, x - 0.025, x + 0.025, UF, UF + 0.86, z - 0.025, z + 0.025, { tess: false });
  small(() => { for (let k = 0; k < 7; k++) { const x = pt.x0 + 0.25 + k * 0.42, w = rr(0.18, 0.32), d = rr(0.15, 0.4); for (const [a, b, c2, e] of [[x, x + w, pt.z0 + 0.15, pt.z0 + 0.165], [x, x + w, pt.z0 + 0.15 + d, pt.z0 + 0.165 + d], [x, x + 0.015, pt.z0 + 0.15, pt.z0 + 0.165 + d], [x + w - 0.015, x + w, pt.z0 + 0.15, pt.z0 + 0.165 + d]]) box('plain', 0xe8e8e8, a, b, UF + 0.9, UF + 0.902, c2, e, { tess: false }); }
    inFrame(pt.x0 + 0.1, UF + 0.9, pt.z1 - 0.05, 0, () => { rod('metal', 0x222222, 0.008, [0, 0, 0], [0.05, 0.35, -0.1], 5); lathe('metal', 0x222222, [[0.01, 0], [0.06, -0.02], [0.07, -0.09]], 0.05, 0.35, -0.1, 10); }); });
  // labelled crates and tubs on the floor rows (the empty ones THE LOAD-OUT fills; their lids open), north of the prop table
  const CRATES = [];
  for (let k = 0; k < 5; k++) { const x = 66.4 + k * 0.95, z = 9.4; cb('plastic', k % 2 ? 0x2a4a7a : 0x3a3a40, x - 0.4, x + 0.4, UF + 0.02, UF + 0.6, z - 0.3, z + 0.3, 0.03); printed(k < 3 ? 'crate' : 'crateR', 0.5, 0.19, x, UF + 0.42, z - 0.302, PI); CRATES.push({ x, z }); }
  // the floor areas the planner may fill (clear of the day's way to the trap room at x 77, z 9.5…13.94, and the pit door's walk)
  UNDER_AREAS.push([66.2, 72.3, 1.4, 5.4], [82.6, 87.4, 2.4, 6.2], [83.6, 87.0, 9.0, 12.8], [78.7, 82.4, 2.5, 12.6], [73.8, 75.4, 2.5, 12.6]);   // (x 75.5…78.5 kept for the day's way to the trap room; x 72.4…73.7 the pit door's walk in)
  for (const [x0, x1, z0, z1] of UNDER_AREAS) { stripe(0xd8b21e, x0, x1, z0, z0 + 0.05, UF); stripe(0xd8b21e, x0, x1, z1 - 0.05, z1, UF); stripe(0xd8b21e, x0, x0 + 0.05, z0, z1, UF); stripe(0xd8b21e, x1 - 0.05, x1, z0, z1, UF); }

  /* ---------------------------------------------------------------- MERGE: one mesh a zone, kind and material */
  const group = new THREE.Group(); group.name = 'vw store';                // solid: the walk's grid (midtown.html's colliderMeshes)
  const smallG = new THREE.Group(); smallG.name = 'vw store small'; smallG.userData.noCollide = true;
  const zones = { store: [], under: [], shell: [] };
  let draws = 0, tris = 0;
  printTex.needsUpdate = true;
  for (const [z, kinds] of Object.entries(BK)) for (const [kind, mats] of Object.entries(kinds)) for (const [k, list] of Object.entries(mats)) {
    if (!list.length) continue;
    const geo = mergeBucket(list, k), mesh = new THREE.Mesh(geo, MAT[k]);
    mesh.name = `vw store: ${z}: ${kind}: ${k}`; mesh.userData.zone = z; mesh.castShadow = mesh.receiveShadow = false; mesh.matrixAutoUpdate = false;
    if (MAT[k].transparent) mesh.renderOrder = 2;
    (kind === 'solid' ? group : smallG).add(mesh); zones[z].push(mesh); draws++; tris += geo.attributes.position.count / 3;
  }
  // THE SHUTTER: a slatted steel curtain in the passage under the coil box; setDoor(u) rolls it up (0 shut … 1 open): it shortens
  // from its foot into the box, the slats' print riding up with it (its UVs move, not stretch)
  const SH = { x0: D.x0, x1: D.x1, y0: S.deck, y1: D.top, z: Z0 - 0.12 };
  const shG = new THREE.PlaneGeometry(SH.x1 - SH.x0, SH.y1 - SH.y0, 1, 1); shG.translate((SH.x0 + SH.x1) / 2, -(SH.y1 - SH.y0) / 2, 0);
  const shM = new THREE.MeshBasicMaterial({ color: 0x9da3aa, side: THREE.DoubleSide, toneMapped: false }); shM.name = 'vw store: shutter'; disposables.push(shM);
  loader.load(BASE + TEX.shutter[0], t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((SH.x1 - SH.x0) / 1.6, (SH.y1 - SH.y0) / 1.6); shM.map = t; shM.needsUpdate = true; disposables.push(t); }, undefined, () => {});
  const shutter = new THREE.Mesh(shG, shM); shutter.name = 'vw store: shutter'; shutter.position.set(0, SH.y1, SH.z); shutter.userData.noCollide = true; shutter.matrixAutoUpdate = true;
  smallG.add(shutter); zones.store.push(shutter); draws++;
  const api = { group, small: smallG, zones, spec: S, bays: BAYS, shelves, under: UNDER_AREAS, hampers: HAMPERS, crates: CRATES, skips: SKIPS, door: 0, warnings, rack: { x0: RK.x0, x1: RK.x1, z0: RK.z0, z1: RK.z1, levels: RK.levels.slice(0, 3) },
    crewRoom: { door: [S.crew[1] + 0.6, (dz0 + dz1) / 2], inside: [[56.2, 16.4], [57.6, 16.4], [56.2, 19.2], [57.6, 19.2], [58.6, 16.6], [58.6, 19.5], [55.4, 18.0], [58.9, 18.0]] },
    standby: (() => { const o = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) o.push([56.4 + i * 0.8, 22.5 + j * 0.65]); return o; })(),   // (18: one each)
    stats: { draws, triangles: Math.round(tris), ms: 0 } };
  api.setDoor = function (u) { u = Math.max(0, Math.min(1, +u || 0)); if (u === api.door && shutter.userData.set) return api; api.door = u; shutter.userData.set = true; const h = Math.max(0.02, 1 - u); shutter.scale.set(1, h, 1); if (shM.map) shM.map.offset.y = u * (SH.y1 - SH.y0) / 1.6; shutter.visible = u < 0.995; return api; };
  api.setDoor(0);
  api.ready = () => pendingTex === 0;
  api.dispose = () => { for (const d of disposables) d.dispose(); group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); smallG.traverse(o => { if (o.geometry) o.geometry.dispose(); }); };
  api.stats.ms = Math.round(performance.now() - t0);
  return api;
}

root.VW_STORE = { build };
})(typeof window !== 'undefined' ? window : this);
