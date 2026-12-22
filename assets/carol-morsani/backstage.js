/* CAROL MORSANI HALL: THE BACKSTAGE  (assets/carol-morsani/backstage.js)
   The back of house of THE FOURTH HOUSE (midtown.html, MIDTOWN.carolMorsani), as one plain (classic) script: no imports, three.js
   handed in, the way assets/understudy/scenery.js is.  docs/carol-morsani-backstage.md is the manual.

     var api = window.CMH_BACKSTAGE.build(THREE, { base: 'assets/understudy/', door: { frame, headH }, floorAt: (x, z, y) => y|null });
     CMH.root.add(api.group);            // the hall's own frame (below)

   THE FRAME: the hall's root as midtown.html turns it ('turned'): the proscenium's middle on the stage floor at the origin, the
   deck y 0, UPSTAGE +z, the house −z, +x STAGE RIGHT (house left), metres.  Measured off the model (2026-12-22, rays):
     the stage house inside x ±16.75 (its walls 0.5 thick), from the proscenium wall's upstage face z 2.20 to the back wall's
     inner face z 16.15 (outer 16.65), to the roof's underside y 29.75; the deck a solid slab y −1.6…0; the proscenium opening
     x ±9.15, 12.2 tall, its wall z 1.2…2.2 running out to x ±20.3; the hall's side walls x 17.6…18.0 up to z 1.2; the lobby's
     back face z −2.0 (from y 2.9 up) for |x| up to 29.5; nothing at all beside or behind the stage house (no ground: void).
   WHAT IS BUILT here wraps the stage house inside the lobby's own width (|x| ≤ 29.5): a side block each side (z −2…16.65) and a
   rear block behind (z 16.65…28.65), two floors (stage level y 0, the first floor y 4.5, roof 9.8), a basement under the stage
   (y −4.2), and a back lane at the truck's level (y −1.2: the site falls to the river behind, as the real Straz's does).
   Everything is merged one mesh per zone and material, lit by a light baked into its vertex colours (no real lights), and
   split into ZONES the page shows or hides by camera layer: 'stage' (the stage house and the big open spaces off it), 'back'
   (the rooms), 'under' (the basement), 'shell' (the outside: walls, roof, the lane).
   TIME: nothing here uses a clock; api.tick(dt) moves the flying pieces (dt off the page's frame). */
(function (root) {
'use strict';

function build(THREE, opts) {
  opts = opts || {};
  const BASE = opts.base || 'assets/understudy/';
  const DOORF = (opts.door && opts.door.frame) || 0.05, DOORH = (opts.door && opts.door.headH) || 0.05;
  const t0 = performance.now(), V3 = THREE.Vector3, PI = Math.PI;
  const warnings = [];

  /* ---------------------------------------------------------------- THE SPEC (the turned frame, metres) */
  const S = {
    L0: 0, L1: 4.5, ceil0: 4.15, ceil1: 8.4, high: 9.2, roof: 9.5, roofTop: 9.8, lane: -1.2, base: -4.2, slab: -1.6,
    sh: { x: 16.75, xo: 17.25, z0: 2.2, z1: 16.15, zo: 16.65, top: 29.75 },
    pros: { x: 9.15, h: 12.2, z0: 1.2, z1: 2.2 },
    ann: { x: 29.5, xi: 29.2, zf: -1.98, zfi: -1.7, zr: 28.65, zri: 28.35 },
    laneZ: [28.65, 49.35],
    grid: 27.5, gallery: 25.2,
    lines: { n: 53, z0: 2.75, dz: 0.25, half: 10.0, inMin: 1.0, outMax: 26.0, speed: 1.2 },
    iron: { z: 2.36, half: 9.95, h: 12.9, stored: 12.45 },
    sideOpen: { z0: 2.8, z1: 14.5, h: 9.0 },        // the stage-right wall's opening to the side stage (Beetlejuice's stage-right bay: 1.4 m of it)
    backOpen: { half: 7.0, h: 13.15 },                // the back wall's opening to the rear stage (Beetlejuice: 13.9 × 13.1 asked)
    slOpen: { z0: 2.8, z1: 13.3, h: 6.6 },           // the stage-left wall's opening to the stage-left bay (the attic's lane and parking)
    rear: { half: 10.0, z1: 31.05, h: 13.95 },       // the rear stage and scene dock: clear inside x ±10, z 16.71…31.05, 13.95 high
    flyGal: 8.3,                                      // the fly gallery (the locking rail's floor), stage left, over the bay's opening
  };
  const lineZ = i => S.lines.z0 + S.lines.dz * i;

  /* ---------------------------------------------------------------- a seeded random */
  let seed = 90210;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const rr = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length) % a.length];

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
  // painted concrete block (8×16 in. in 2.4 m), neutral: the vertex colour tints it
  function blockCanvas() {
    const c = cnv(512, 512), g = c.getContext('2d'), rows = 12, bh = 512 / rows, bw = 512 / 6;
    g.fillStyle = '#d9d9d6'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < rows; r++) for (let k = -1; k < 7; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0), y = r * bh, v = 205 + Math.floor(rr(-10, 10));
      g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(0,0,0,${rr(0.03, 0.09).toFixed(3)})`; g.fillRect(x + rr(3, bw - 4), y + rr(3, bh - 4), rr(1, 2.5), rr(1, 2.5)); }   // the block's pores under the paint
    }
    g.strokeStyle = 'rgba(60,60,58,0.55)'; g.lineWidth = 2.2;
    for (let r = 0; r <= rows; r++) { g.beginPath(); g.moveTo(0, r * bh); g.lineTo(512, r * bh); g.stroke(); }
    for (let r = 0; r < rows; r++) for (let k = -1; k < 7; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0); g.beginPath(); g.moveTo(x, r * bh); g.lineTo(x, r * bh + bh); g.stroke(); }
    grime(g, 512, 512, { n: 1600, blots: 26, blotA: 0.07, blotR: 0.18 });
    return ctex(c, true);
  }
  // a poured concrete floor, sealed and worn: neutral
  function concCanvas() {
    const c = cnv(512, 512), g = c.getContext('2d');
    g.fillStyle = '#c8c6c1'; g.fillRect(0, 0, 512, 512);
    grime(g, 512, 512, { n: 5000, a: 0.10, s: 2.5, blots: 70, blotA: 0.12, blotR: 0.22 });
    grime(g, 512, 512, { n: 800, rgb: '255,255,255', a: 0.06, blots: 10, blotA: 0.05 });
    g.strokeStyle = 'rgba(40,40,40,0.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 511); g.lineTo(512, 511); g.moveTo(511, 0); g.lineTo(511, 512); g.stroke();   // the saw-cut joints
    for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(0,0,0,${rr(0.05, 0.12).toFixed(3)})`; g.lineWidth = rr(0.6, 1.4); g.beginPath(); let x = rr(0, 512), y = rr(0, 512); g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += rr(-30, 30); y += rr(-30, 30); g.lineTo(x, y); } g.stroke(); }   // hairline cracks
    return ctex(c, true);
  }
  // vinyl composition tile, two tones in a checker, scuffed: neutral-warm
  function vctCanvas() {
    const c = cnv(512, 512), g = c.getContext('2d'), n = 4, s = 512 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = (i + j) % 2 ? 214 : 186; g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * s, j * s, s, s);
      for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${rr(0.03, 0.10).toFixed(3)})`; g.fillRect(i * s + rr(0, s), j * s + rr(0, s), rr(2, 7), rr(1, 3)); } }
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, 512); g.moveTo(0, i * s); g.lineTo(512, i * s); g.stroke(); }
    grime(g, 512, 512, { n: 400, blots: 30, blotA: 0.08 });
    for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(0,0,0,${rr(0.08, 0.2).toFixed(3)})`; g.lineWidth = rr(1, 3); g.beginPath(); const x = rr(0, 512), y = rr(0, 512); g.moveTo(x, y); g.quadraticCurveTo(x + rr(-40, 40), y + rr(-10, 10), x + rr(-70, 70), y + rr(-20, 20)); g.stroke(); }   // heel scuffs
    return ctex(c, true);
  }
  // THE SIGNS: one atlas, a row each
  const SIGNS = [];
  const signRow = (text, a, style) => { let r = SIGNS.find(s => s.text === text && s.style === style); if (!r) { r = { text, a, style }; SIGNS.push(r); } return r; };
  const SIGN_STYLE = { room: ['#1b1d21', '#e9ebee', '#5a5f66'], way: ['#101114', '#f2f2f2', '#3c4048'], quiet: ['#160606', '#ff4a3c', '#5a1410'], exit: ['#06140a', '#3cff6e', '#1e5a2c'],
    warn: ['#e2b21c', '#111111', '#111111'], white: ['#ecebe6', '#1a1a1a', '#9a9a96'], red: ['#9e1b1b', '#fff4f0', '#5a0e0e'], blue: ['#173a7a', '#f2f6ff', '#0c2148'], brass: ['#7a5a26', '#fff3d6', '#3a2a10'] };
  let signTex = null, signH = 0;
  function signAtlas() {
    const hpx = 96, W = 1024; signH = SIGNS.length * hpx;
    const c = cnv(W, Math.max(64, signH)), g = c.getContext('2d');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    SIGNS.forEach((r, i) => {
      const [bg, fg, edge] = SIGN_STYLE[r.style] || SIGN_STYLE.room, w = Math.min(W, hpx * r.a), x0 = (W - w) / 2, y0 = i * hpx;
      r.v0 = y0; r.v1 = y0 + hpx; r.u0 = x0 / W; r.u1 = (x0 + w) / W;
      g.fillStyle = bg; g.fillRect(x0, y0, w, hpx); g.strokeStyle = edge; g.lineWidth = 5; g.strokeRect(x0 + 7, y0 + 7, w - 14, hpx - 14);
      g.fillStyle = fg; g.font = `600 ${r.style === 'exit' ? 64 : 50}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(r.text, W / 2, y0 + hpx / 2 + 3, w - 40);
    });
    signTex = ctex(c, false); signTex.userData = { H: c.height };
    return signTex;
  }
  // THE BOARDS: one atlas of 256-px cells — posters, the call board, the sign-in board, the monitors, the dimmer racks' faces
  const BOARD = { W: 2048, cell: 256, cells: {} };
  function boardAtlas() {
    const c = cnv(BOARD.W, 1024), g = c.getContext('2d'), C = BOARD.cell;
    let k = 0; const cell = (name, w, h, fn) => { const x = (k % 8) * C, y = Math.floor(k / 8) * C; k += 1; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, C, C); g.clip(); fn(g, C, C); g.restore(); BOARD.cells[name] = { u0: x / BOARD.W, u1: (x + C) / BOARD.W, v0: 1 - (y + C) / 1024, v1: 1 - y / 1024 }; };
    const font = (px, w) => `${w || 600} ${px}px "IBM Plex Sans", system-ui, sans-serif`;
    // posters (made up: no real show, no logo)
    const POST = [['THE LANTERN', 'KEEPER', '#1c2a4a', '#f0c24a'], ['RIVERWALK', 'REVUE', '#6a1630', '#ffd8a8'], ['MIDNIGHT AT', 'THE STRAND', '#0e2e28', '#9fe0c8'], ['A WINTER', 'WALTZ', '#2b2140', '#cfd8ff'],
      ['SEASIDE', 'SERENADE', '#13404e', '#ffe2a0'], ['THE TIN', 'ORCHARD', '#4a2a12', '#ffcf7a']];
    POST.forEach(([a, b, bg, fg], i) => cell('poster' + i, C, C, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, bg); gr.addColorStop(1, '#050507'); g.fillStyle = gr; g.fillRect(0, 0, C, C);
      g.fillStyle = fg; g.globalAlpha = 0.85; for (let s = 0; s < 3; s++) { g.beginPath(); g.arc(C * rr(0.2, 0.8), C * rr(0.25, 0.55), C * rr(0.06, 0.2), 0, 2 * PI); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = font(26, 800); g.fillText(a, C / 2, C * 0.72); g.font = font(34, 800); g.fillText(b, C / 2, C * 0.85);
      g.font = font(11, 500); g.fillStyle = fg; g.fillText('CAROL MORSANI HALL · NOW PLAYING', C / 2, C * 0.95);
    }));
    cell('callboard', C, C, (g) => {   // cork, pinned sheets
      g.fillStyle = '#9a7048'; g.fillRect(0, 0, C, C); for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '60,35,15' : '200,160,110'},${rr(0.1, 0.3).toFixed(2)})`; g.fillRect(rr(0, C), rr(0, C), 2, 2); }
      g.fillStyle = '#3a2a1a'; g.fillRect(0, 0, C, 10); g.fillRect(0, C - 10, C, 10); g.fillRect(0, 0, 10, C); g.fillRect(C - 10, 0, 10, C);
      const sheets = [[18, 18, 70, 92, '#f6f4ee', 'SIGN-IN'], [96, 22, 62, 80, '#fff8c8', 'REHEARSAL'], [166, 16, 72, 96, '#f6f4ee', 'CALL'], [22, 124, 80, 100, '#e8f0ff', 'SAFETY'], [112, 118, 64, 84, '#f6f4ee', 'COSTUMES'], [184, 128, 56, 70, '#ffe0e0', 'NOTICE']];
      for (const [x, y, w, h, col, t] of sheets) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rr(-0.06, 0.06)); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-w / 2 + 2, -h / 2 + 3, w, h); g.fillStyle = col; g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = '#222'; g.font = font(9, 700); g.textAlign = 'center'; g.fillText(t, 0, -h / 2 + 12); g.fillStyle = '#777'; for (let l = 0; l < 9; l++) g.fillRect(-w / 2 + 6, -h / 2 + 20 + l * 7.5, w - 12 - rr(0, 16), 1.5);
        g.fillStyle = pick(['#d22', '#22c', '#2a2', '#dd2']); g.beginPath(); g.arc(0, -h / 2 + 4, 3, 0, 2 * PI); g.fill(); g.restore(); }
    });
    cell('signin', C, C, (g) => {   // the company's sign-in board: a whiteboard grid, names, ticks
      g.fillStyle = '#f2f3f1'; g.fillRect(0, 0, C, C); g.fillStyle = '#8b8f94'; g.fillRect(0, 0, C, 6); g.fillRect(0, C - 6, C, 6);
      g.fillStyle = '#1b2f6b'; g.font = font(15, 800); g.textAlign = 'center'; g.fillText('COMPANY SIGN-IN', C / 2, 22);
      const names = ['ADAIR', 'BELL', 'CRUZ', 'DUNNE', 'ESPOSITO', 'FAIRLEY', 'GRANT', 'HALE', 'IVES', 'JUAREZ', 'KOVAC', 'LINDQVIST', 'MBEKI', 'NOLAN', 'OKAFOR', 'PRYCE', 'QUINN', 'ROSSI'];
      g.textAlign = 'left'; g.font = font(9, 600);
      names.forEach((n, i) => { const col = i < 9 ? 0 : 1, row = i % 9, x = 10 + col * 124, y = 38 + row * 23; g.strokeStyle = '#b9bcc0'; g.lineWidth = 1; g.strokeRect(x, y, 114, 20); g.fillStyle = '#222'; g.fillText(n, x + 4, y + 13);
        if (rnd() < 0.7) { g.strokeStyle = pick(['#1a6a2a', '#16307a']); g.lineWidth = 2; g.beginPath(); g.moveTo(x + 90, y + 10); g.lineTo(x + 95, y + 15); g.lineTo(x + 106, y + 4); g.stroke(); } });
    });
    cell('monitor', C, C, (g) => {   // a show-relay picture: the stage from the house, dim, with a caption
      const gr = g.createLinearGradient(0, 0, 0, C); gr.addColorStop(0, '#05070c'); gr.addColorStop(0.6, '#1a2433'); gr.addColorStop(1, '#2c2a26'); g.fillStyle = gr; g.fillRect(0, 0, C, C);
      g.fillStyle = '#3a4252'; g.fillRect(C * 0.12, C * 0.2, C * 0.76, C * 0.55); g.fillStyle = '#58627a'; g.fillRect(C * 0.12, C * 0.62, C * 0.76, C * 0.13);
      g.fillStyle = '#7a1a22'; g.fillRect(C * 0.12, C * 0.2, C * 0.12, C * 0.55); g.fillRect(C * 0.76, C * 0.2, C * 0.12, C * 0.55);
      g.fillStyle = '#e8e8e8'; g.font = font(14, 700); g.fillText('CAM 1  STAGE  · WIDE', 10, 20); g.fillStyle = '#ff4040'; g.beginPath(); g.arc(C - 16, 14, 5, 0, 2 * PI); g.fill();
    });
    cell('monitor2', C, C, (g) => {   // the conductor / IR camera: greenish
      g.fillStyle = '#071209'; g.fillRect(0, 0, C, C); g.fillStyle = '#1f4a28'; g.beginPath(); g.ellipse(C / 2, C * 0.55, C * 0.16, C * 0.22, 0, 0, 2 * PI); g.fill(); g.fillRect(C * 0.3, C * 0.7, C * 0.4, C * 0.3);
      g.fillStyle = '#8ef0a0'; g.font = font(14, 700); g.fillText('CAM 3  IR  · DECK', 10, 20);
    });
    cell('cuelights', C, C, (g) => {   // the cue-light station's face
      g.fillStyle = '#18191c'; g.fillRect(0, 0, C, C); g.font = font(11, 700); g.textAlign = 'center';
      for (let i = 0; i < 12; i++) { const x = 24 + (i % 6) * 42, y = 50 + Math.floor(i / 6) * 110; g.fillStyle = i % 4 === 0 ? '#ff2020' : i % 4 === 1 ? '#22ee44' : '#3a3a3a'; g.beginPath(); g.arc(x, y, 12, 0, 2 * PI); g.fill();
        g.fillStyle = '#ccc'; g.fillText(['FLY', 'SR', 'SL', 'LX', 'SND', 'AUT', 'PIT', 'SPT1', 'SPT2', 'TRAP', 'CON', 'DECK'][i], x, y + 28); }
    });
    cell('dimmers', C, C, (g) => {   // a dimmer rack's face: modules, breakers, the little lamps
      g.fillStyle = '#2b2e33'; g.fillRect(0, 0, C, C);
      for (let r = 0; r < 12; r++) for (let k = 0; k < 4; k++) { const x = 10 + k * 60, y = 10 + r * 20; g.fillStyle = '#41454c'; g.fillRect(x, y, 54, 16); g.fillStyle = '#16181b'; g.fillRect(x + 4, y + 4, 22, 8); g.fillStyle = rnd() < 0.8 ? '#34ff5a' : '#ff9a20'; g.fillRect(x + 32, y + 5, 4, 4); g.fillStyle = '#d8d8d8'; g.fillRect(x + 42, y + 3, 6, 10); }
    });
    cell('script', C, C, (g) => { g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, C, C); g.fillStyle = '#333'; for (let l = 0; l < 26; l++) g.fillRect(16 + (l % 5 === 0 ? 30 : 0), 14 + l * 9, rr(80, 200), 2); g.fillStyle = '#d02020'; for (let l = 0; l < 5; l++) { g.font = font(10, 700); g.fillText('LX ' + (40 + l * 3) + ' GO', 180, 30 + l * 45); } });
    cell('whiteboard', C, C, (g) => { g.fillStyle = '#f4f5f3'; g.fillRect(0, 0, C, C); g.strokeStyle = '#1b3a8a'; g.lineWidth = 2; g.font = font(12, 600); g.fillStyle = '#1b3a8a'; g.fillText('LOAD-IN  WEEK', 14, 22);
      ['MON  rig + soft goods', 'TUE  scenery, wagons', 'WED  focus, sound check', 'THU  tech 12-6', 'FRI  dress 7pm', 'SAT  OPENING'].forEach((t, i) => { g.fillStyle = i === 5 ? '#c01818' : '#222'; g.fillText(t, 14, 48 + i * 20); }); g.strokeRect(150, 150, 90, 80); g.beginPath(); g.moveTo(150, 190); g.lineTo(240, 190); g.stroke(); });
    cell('rackpanel', C, C, (g) => { g.fillStyle = '#101113'; g.fillRect(0, 0, C, C); for (let r = 0; r < 10; r++) { g.fillStyle = r % 3 ? '#202226' : '#2c2f35'; g.fillRect(6, 6 + r * 25, C - 12, 21); for (let k = 0; k < 6; k++) { g.fillStyle = rnd() < 0.6 ? '#2aa4ff' : '#20ff60'; g.fillRect(14 + k * 8, 14 + r * 25, 3, 3); } } });
    cell('tapeplan', C, C, (g) => { g.fillStyle = '#121213'; g.fillRect(0, 0, C, C); g.strokeStyle = '#e8e8e8'; g.lineWidth = 3; for (const [x, y, w, h] of [[20, 30, 90, 40], [130, 20, 100, 60], [30, 120, 60, 90], [120, 120, 110, 50], [140, 200, 70, 40]]) g.strokeRect(x, y, w, h);
      g.fillStyle = '#f0f0f0'; g.font = font(11, 700); ['TRAY', 'LANTERN', 'BOOK', 'CANE', 'CASE'].forEach((t, i) => g.fillText(t, [26, 136, 36, 126, 146][i], [52, 52, 140, 145, 222][i])); });
    const t = ctex(c, false); return t;
  }

  /* ---------------------------------------------------------------- MATERIALS: unlit, the light in the vertices */
  const loader = new THREE.TextureLoader();
  const TEX = {
    deck: ['textures-s/black_painted_planks/black_painted_planks_diff_2k@512.jpg', 2.4], ply: ['textures-s/plywood/plywood_diff_1k@512.jpg', 1.2],
    steel: ['textures-s/acg_SheetMetal001/SheetMetal001_1K-JPG_Color@512.jpg', 1.2], metal: ['textures-s/acg_Metal009/Metal009_1K-JPG_Color@512.jpg', 0.8],
    velvet: ['textures-s/velour_velvet/velour_velvet_diff_1k@512.jpg', 0.9], carpet: ['textures-s/dirty_carpet/dirty_carpet_diff_1k@512.jpg', 2.0],
    wood: ['textures-s/wood_floor_worn/wood_floor_worn_diff_2k@512.jpg', 2.2], shutter: ['textures-s/painted_metal_shutter/painted_metal_shutter_diff_1k@256.jpg', 1.6],
    hessian: ['textures-s/hessian_230/hessian_230_diff_1k@512.jpg', 1.0], fabric: ['textures-s/acg_Fabric079/Fabric079_1K-JPG_Color@256.jpg', 0.5],
    leather: ['textures-s/acg_Leather027/Leather027_1K-JPG_Color@256.jpg', 0.5], cherry: ['textures-s/lacquered_cherry_wood/lacquered_cherry_wood_diff_1k@256.jpg', 1.0],
    brick: ['textures-s/acg_Bricks088/Bricks088_1K-JPG_Color@512.jpg', 1.8], paint: ['textures-s/acg_PaintedWood006B/PaintedWood006B_1K-JPG_Color@512.jpg', 1.4],
    rubber: ['textures-s/acg_Rubber004/Rubber004_1K-JPG_Color@512.jpg', 0.9],
  };
  const MAT = {}, REP = {};
  const basic = (name, o) => { const m = new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, toneMapped: false }, o || {})); m.name = 'cmh backstage: ' + name; MAT[name] = m; disposables.push(m); return m; };
  let pendingTex = 0;
  for (const [k, [file, rep]] of Object.entries(TEX)) {
    const m = basic(k); REP[k] = rep; pendingTex++;
    loader.load(BASE + file, t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; m.map = t; m.needsUpdate = true; disposables.push(t); pendingTex--; if (opts.onTexture) opts.onTexture(k); },
      undefined, () => { warnings.push('texture not loaded: ' + file); pendingTex--; });
  }
  basic('block', { map: blockCanvas() }); REP.block = 2.4;
  basic('conc', { map: concCanvas() }); REP.conc = 3.0;
  basic('vct', { map: vctCanvas() }); REP.vct = 1.2;
  basic('plain'); basic('glow'); basic('glass', { transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  basic('sign'); basic('board', { map: boardAtlas() });
  MAT.velvet.side = THREE.DoubleSide;                  // the house curtain's red velvet: seen from both sides
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, 256, 256); grime(g, 256, 256, { n: 6000, a: 0.12, s: 1.5, blots: 40, blotA: 0.08, blotR: 0.3 }); grime(g, 256, 256, { n: 3000, rgb: '255,255,255', a: 0.06, s: 1.2, blots: 0 });
    basic('velour', { map: ctex(c, true), side: THREE.DoubleSide }); REP.velour = 0.8; }   // black velour masking (neutral: the vertex colour makes it black)
  basic('index');                                      // the locking rail's index strip

  /* ---------------------------------------------------------------- THE BUCKETS: zone → material → pieces */
  const BK = { stage: {}, back: {}, under: {}, shell: {} };
  let ZONE = 'back', ROOM = null, TARGET = null;      // TARGET: a flying piece's own buckets (mat → pieces) while it is built
  const M = new THREE.Matrix4(); const MS = [];
  const push = (x, y, z, ry) => { MS.push(M.clone()); M.multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); };
  const pop = () => M.copy(MS.pop());
  const inFrame = (x, y, z, ry, fn) => { push(x, y, z, ry); try { fn(); } finally { pop(); } };
  const col = h => new THREE.Color(h);
  let TRIS = 0;
  // a piece in: g in the current frame; mat a MAT key; c a colour (the albedo the light multiplies); o: { emit, keepUV, zone, room, rep, noBake }
  function add(g, mat, c, o) {
    o = o || {};
    if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
    if (!o.raw) g.applyMatrix4(M);
    if (!g.attributes.normal) g.computeVertexNormals();
    const z = o.zone || ZONE, bk = TARGET || BK[z]; (bk[mat] = bk[mat] || []).push({ g, c: c instanceof THREE.Color ? c : col(c), room: o.room || ROOM, emit: !!o.emit, keepUV: !!o.keepUV, rep: o.rep });
    TRIS += g.attributes.position.count / 3;
    return g;
  }
  const segs = (len, s) => Math.max(1, Math.min(28, Math.ceil(len / (s || 0.9))));
  // a box by its extents (tessellated for the light when big)
  function box(mat, c, x0, x1, y0, y1, z0, z1, o) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0); if (w < 1e-4 || h < 1e-4 || d < 1e-4) return null;
    const t = o && o.tess === false ? 1 : null;
    const g = new THREE.BoxGeometry(w, h, d, t || segs(w), t || segs(h), t || segs(d)); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(g, mat, c, o);
  }
  // a chamfered box (44 triangles): every edge bevelled b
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
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { quad(pt(sx, sy, -1, 0), pt(sx, sy, 1, 0), pt(sx, sy, 1, 1), pt(sx, sy, -1, 1)); }   // edges along z
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { quad(pt(sx, -1, sz, 0), pt(sx, 1, sz, 0), pt(sx, 1, sz, 2), pt(sx, -1, sz, 2)); }   // along y
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) { quad(pt(-1, sy, sz, 1), pt(1, sy, sz, 1), pt(1, sy, sz, 2), pt(-1, sy, sz, 2)); }   // along x
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri(pt(sx, sy, sz, 0), pt(sx, sy, sz, 1), pt(sx, sy, sz, 2));
    const g = new THREE.BufferGeometry(), a = new Float32Array(P.length * 3); P.forEach((p, i) => { a[3 * i] = p.x; a[3 * i + 1] = p.y; a[3 * i + 2] = p.z; });
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(g, mat, c, o);
  }
  // a cylinder standing on (x, y0, z) to y1; a rod from a to b; a sphere
  function cyl(mat, c, r, x, y0, y1, z, seg, o) { const g = new THREE.CylinderGeometry(r, r, Math.abs(y1 - y0), seg || 12); g.translate(x, (y0 + y1) / 2, z); return add(g, mat, c, o); }
  function rod(mat, c, r, a, b, seg, o) {
    const A = new V3(...a), B = new V3(...b), len = A.distanceTo(B); if (len < 1e-4) return null;
    const g = new THREE.CylinderGeometry(r, r, len, seg || 8, 1, true); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(A.x, A.y, A.z);
    return add(g, mat, c, o);
  }
  function ball(mat, c, r, x, y, z, o) { const g = new THREE.SphereGeometry(r, 10, 8); g.translate(x, y, z); return add(g, mat, c, o); }
  // a flat quad facing ry (0: +z) — signs, boards, pictures — with uv from an atlas cell [u0, u1, v0, v1]
  function quadAt(mat, c, w, h, x, y, z, ry, uv, o) {
    const g = new THREE.PlaneGeometry(w, h); if (uv) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + (uv[1] - uv[0]) * a.getX(i), uv[2] + (uv[3] - uv[2]) * a.getY(i)); }
    if (o && o.tilt) g.rotateX(o.tilt); g.rotateY(ry || 0); g.translate(x, y, z); return add(g, mat, c, Object.assign({ keepUV: !!uv }, o));
  }
  // a sign: a 2 cm plate and the lit text face on it
  function sign(text, h, x, y, z, ry, style, a) {
    const r = signRow(text, a || Math.max(2.5, text.length * 0.58 + 1.2), style || 'room'), w = h * r.a, nx = Math.sin(ry), nz = Math.cos(ry);
    push(x, y, z, ry); box('plain', 0x202226, -w / 2 - 0.02, w / 2 + 0.02, -h / 2 - 0.02, h / 2 + 0.02, -0.02, 0, { tess: false }); pop();
    const g = new THREE.PlaneGeometry(w, h); g.rotateY(ry); g.translate(x + nx * 0.002, y, z + nz * 0.002); g.userData.sign = r;
    return add(g, 'sign', 0xffffff, { emit: true, keepUV: true });
  }

  /* ---------------------------------------------------------------- ROOMS: the light each room's surfaces take */
  const ROOMS = {};
  const OUT = { key: 'outside', name: 'outside', box: null, amb: [0.42, 0.44, 0.48], sky: 0.22, lights: [] };
  function room(key, name, x0, x1, y0, y1, z0, z1, o) {
    o = o || {};
    const r = { key, name, box: [x0, x1, y0, y1, z0, z1], amb: o.amb || [0.30, 0.30, 0.31], sky: 0, lights: [], level: y0, zone: o.zone || 'back', floor: o.floor !== false, sign: o.sign };
    ROOMS[key] = r; return r;
  }
  const L = (r, x, y, z, c, i, rng, o) => { r.lights.push(Object.assign({ p: [x, y, z], c: Array.isArray(c) ? c : [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255], i, r: rng }, o || {})); };
  const WARM = 0xffe2b8, COOL = 0xeef2ff, TUBE = 0xf4f0e2, BLUE = 0x3a5cff, AMBER = 0xffb060;

  /* ---------------------------------------------------------------- THE BAKE: albedo × (ambient + lights) × corner shade */
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function bake(pc) {
    const g = pc.g, P = g.attributes.position, N = g.attributes.normal, n = P.count, C = new Float32Array(n * 3), cr = pc.c.r, cg = pc.c.g, cbb = pc.c.b;
    if (pc.emit) { for (let i = 0; i < n; i++) { C[3 * i] = cr; C[3 * i + 1] = cg; C[3 * i + 2] = cbb; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return; }
    const R = pc.room || OUT, B = R.box, lights = R.lights;
    for (let i = 0; i < n; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      let lr = R.amb[0], lg = R.amb[1], lb = R.amb[2];
      if (R.sky && ny > 0) { lr += R.sky * ny; lg += R.sky * ny; lb += R.sky * ny * 1.05; }
      for (const l of lights) {
        const dx = l.p[0] - px, dy = l.p[1] - py, dz = l.p[2] - pz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-4;
        let k = (nx * dx + ny * dy + nz * dz) / d; k = Math.max(0, k * 0.8 + 0.2);
        if (l.down) k *= Math.max(0, -dy / d) * 0.7 + 0.3;          // a downlight: brighter straight under it
        const f = l.i / (1 + (d / l.r) * (d / l.r)) * k;
        lr += l.c[0] * f; lg += l.c[1] * f; lb += l.c[2] * f;
      }
      let ao = 1;
      if (B) {                                                        // dark into the room's corners and along its floor
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
        const dxw = Math.min(px - B[0], B[1] - px), dyf = py - B[2], dyc = B[3] - py, dzw = Math.min(pz - B[4], B[5] - pz);
        let d = Infinity;
        if (ax < 0.7) d = Math.min(d, Math.max(0, dxw)); if (az < 0.7) d = Math.min(d, Math.max(0, dzw)); if (ay < 0.7) d = Math.min(d, Math.max(0, dyf) * 1.3, Math.max(0, dyc) * 2.2);
        if (d < Infinity && dxw > -0.3 && dzw > -0.3 && dyf > -0.3 && dyc > -0.3) ao = 0.58 + 0.42 * sm(0, 0.9, d);
      }
      const knee = v => v < 0.68 ? v : 0.68 + (v - 0.68) * 0.38;
      C[3 * i] = Math.min(0.93, knee(cr * lr * ao)); C[3 * i + 1] = Math.min(0.93, knee(cg * lg * ao)); C[3 * i + 2] = Math.min(0.93, knee(cbb * lb * ao));
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  }
  // box-projected uv in metres / rep, by each triangle's own facing
  function autoUV(g, rep) {
    const P = g.attributes.position, n = P.count, U = new Float32Array(n * 2), a = new V3(), b = new V3(), c = new V3(), e1 = new V3(), e2 = new V3();
    for (let t = 0; t < n; t += 3) {
      a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2);
      const fn = e1.subVectors(b, a).cross(e2.subVectors(c, a)), ax = Math.abs(fn.x), ay = Math.abs(fn.y), az = Math.abs(fn.z);
      for (let k = 0; k < 3; k++) {
        const v = k === 0 ? a : k === 1 ? b : c;
        let u, w; if (ay >= ax && ay >= az) { u = v.x; w = v.z; } else if (ax >= az) { u = v.z; w = v.y; } else { u = v.x; w = v.y; }
        U[2 * (t + k)] = u / rep; U[2 * (t + k) + 1] = w / rep;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
  }
  // one zone's material's pieces → one mesh (position, normal, uv, color)
  function mergeBucket(list, mat) {
    let n = 0; for (const p of list) n += p.g.attributes.position.count;
    const Pp = new Float32Array(n * 3), Nn = new Float32Array(n * 3), Uu = new Float32Array(n * 2), Cc = new Float32Array(n * 3);
    let o = 0;
    for (const p of list) {
      const g = p.g;
      if (!p.keepUV || !g.attributes.uv) autoUV(g, p.rep || REP[mat] || 1);
      if (g.userData.sign) { const r = g.userData.sign, A = g.attributes.uv; for (let i = 0; i < A.count; i++) A.setXY(i, r.u0 + (r.u1 - r.u0) * A.getX(i), 1 - (r.v0 + (1 - A.getY(i)) * (r.v1 - r.v0)) / signH); }
      bake(p);
      const m = g.attributes.position.count;
      Pp.set(g.attributes.position.array, o * 3); Nn.set(g.attributes.normal.array, o * 3); Uu.set(g.attributes.uv.array, o * 2); Cc.set(g.attributes.color.array, o * 3);
      o += m; g.dispose();
    }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); G.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); G.setAttribute('uv', new THREE.BufferAttribute(Uu, 2)); G.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    G.computeBoundingBox(); G.computeBoundingSphere();
    return G;
  }

  /* ---------------------------------------------------------------- THE DOORS (declared first: every wall is holed for them)
     axis 'z': in a wall across z (the plane z = at), the opening along x, c its middle; axis 'x': in a wall across x, along z.
     swing: the side (+1 / −1 along the axis) the leaf opens into, the side its frame plane is on. leaf: 'swing' (the page hangs
     it, on E), 'fixed' (drawn here, shut: the toilets), 'none' (an opening). */
  const DOORS = [];
  const door = (key, name, sign, axis, at, c, w, y, o) => { const d = Object.assign({ key, name: 'Carol Morsani ' + name, sign, axis, at, c, w, y, h: 2.25, T: 0.2, swing: 1, leaf: 'swing', zhi: 1.2 }, o || {}); DOORS.push(d); return d; };
  const G0 = S.L0, G1 = S.L1;
  // the stage house: its upstage corners to the crossover, the pass doors through the proscenium wall to the house
  door('cornerSL', 'stage left crossover door', 'CROSSOVER', 'z', 16.4, -15.0, 1.2, G0, { T: 0.62, h: 2.35, swing: -1, signSide: -1 });   // (opening into the stage: open, a leaf in the crossover would stop it)
  door('cornerSR', 'stage right crossover door', 'CROSSOVER', 'z', 16.4, 15.0, 1.2, G0, { T: 0.62, h: 2.35, swing: -1, signSide: -1 });
  door('passSL', 'pass door, stage left', 'PASS DOOR', 'z', 1.71, -14.0, 0.95, G0, { T: 1.1, h: 2.2, signSide: 1, zhi: 1.1 });
  door('passSR', 'pass door, stage right', 'PASS DOOR', 'z', 1.71, 14.0, 0.95, G0, { T: 1.1, h: 2.2, signSide: 1, zhi: 1.1 });
  // off the crossover (its north wall z 18.65…18.85), into the rear rooms
  door('stairW', 'stairs, stage left', 'STAIRS ↑', 'z', 18.75, -11.0, 1.0, G0);
  door('stairDn', 'stairs to the trap room', 'TRAP ROOM ↓', 'z', 18.75, -15.8, 1.0, G0);
  door('stairDnE', 'stairs to the trap room, stage right', 'TRAP ROOM ↓', 'z', 18.75, 15.8, 1.0, G0);
  door('crew', 'crew room', 'CREW ROOM', 'z', 18.75, -19.6, 1.0, G0);
  door('elec', 'electrics shop', 'ELECTRICS · DIMMERS', 'z', 18.75, -25.9, 1.0, G0);
  door('stairE', 'stairs, stage right', 'STAIRS ↑', 'z', 18.75, 11.0, 1.0, G0);
  door('green', 'green room', 'GREEN ROOM', 'z', 18.75, 19.4, 1.0, G0);
  door('stagedoorIn', 'stage door lobby', 'STAGE DOOR', 'z', 18.75, 27.4, 1.8, G0, { pair: true, zhi: 1.3 });
  door('street', 'stage door', 'STAGE DOOR', 'z', 28.5, 27.4, 1.1, G0, { T: 0.3, h: 2.3, swing: -1, signSide: 1 });   // from the lane: it opens in
  // stage left's side block: the stage-left bay's west wall (x −24.45…−24.25), the prop room's door from the wing
  door('quick', 'quick-change room', 'QUICK CHANGE', 'x', -24.35, 10.8, 1.0, G0, { swing: -1 });
  door('propsW', 'prop room, stage-left door', 'PROPS', 'x', -17.0, 15.0, 1.2, G0, { swing: -1, T: 0.62, h: 2.35, signSide: 1 });
  door('propsX', 'prop room, crossover doors', 'PROPS', 'z', 16.58, -24.3, 1.8, G0, { swing: -1, pair: true, signSide: 1, T: 0.26 });
  door('wc1', 'toilets, women', 'WOMEN', 'x', -24.35, 3.4, 0.9, G0, { swing: -1, leaf: 'fixed', a: 2.6 });
  door('wc2', 'toilets, men', 'MEN', 'x', -24.35, 4.7, 0.9, G0, { swing: -1, leaf: 'fixed', a: 2.6 });
  // the first floor
  door('prin1', 'dressing room 1', 'DRESSING ROOM 1', 'x', -26.35, 4.2, 1.0, G1, { swing: -1 });
  door('prin2', 'dressing room 2', 'DRESSING ROOM 2', 'x', -26.35, 8.0, 1.0, G1, { swing: -1 });
  door('prin3', 'dressing room 3', 'DRESSING ROOM 3', 'x', -26.35, 11.8, 1.0, G1, { swing: -1 });
  door('prin4', 'dressing room 4', 'DRESSING ROOM 4', 'x', -26.35, 15.1, 1.0, G1, { swing: -1 });
  door('wigs', 'wigs room', 'WIGS · MAKE-UP', 'x', -24.38, 15.1, 1.0, G1, { T: 0.26 });
  door('chorusW', 'chorus dressing room, women', 'CHORUS · WOMEN', 'z', 18.75, -25.4, 1.0, G1);
  door('chorusM', 'chorus dressing room, men', 'CHORUS · MEN', 'z', 18.75, -17.5, 1.0, G1);
  door('stairW1', 'stairs, stage left, first floor', 'STAIRS ↓ STAGE', 'z', 18.75, -12.6, 1.0, G1);
  door('stairE1', 'stairs, stage right, first floor', 'STAIRS ↓ STAGE', 'z', 18.75, 12.6, 1.0, G1);
  door('wardrobe', 'wardrobe', 'WARDROBE', 'z', 18.75, 17.3, 1.0, G1);
  door('office', 'production office', 'PRODUCTION OFFICE', 'z', 18.75, 23.2, 1.0, G1);
  door('band', 'band room', 'BAND ROOM', 'z', 18.75, 27.3, 1.0, G1);
  // a door's hole in a wall at (axis, at): [a0, a1, y0, y1] along the wall, or null
  const holeOf = (d, axis, at) => d.axis === axis && Math.abs(d.at - at) < d.T / 2 + 0.3 ? [d.c - d.w / 2, d.c + d.w / 2, d.y, d.y + d.h] : null;

  /* ---------------------------------------------------------------- WALLS, FLOORS, CEILINGS
     wall(axis, at, a0, a1, y0, y1, face, mat, c, holes): a lining 6 cm thick on the face side of the plane (face +1: the
     lining lies at…at+0.06 and faces +axis); holed for every declared door in that plane, and for extra holes */
  function wall(axis, at, a0, a1, y0, y1, face, mat, c, extra, o) {
    const t = (o && o.t) || 0.06, holes = [];
    for (const d of DOORS) { const h = holeOf(d, axis, at + face * 0.03); if (h && h[1] > a0 && h[0] < a1 && h[3] > y0 && h[2] < y1) holes.push(h); }
    if (extra) for (const h of extra) if (h[1] > a0 && h[0] < a1) holes.push(h);
    holes.sort((p, q) => p[0] - q[0]);
    const piece = (b0, b1, c0, c1) => { if (b1 - b0 < 1e-3 || c1 - c0 < 1e-3) return; const p0 = face > 0 ? at : at - t, p1 = face > 0 ? at + t : at;
      if (axis === 'x') box(mat, c, p0, p1, c0, c1, b0, b1, o); else box(mat, c, b0, b1, c0, c1, p0, p1, o); };
    // (holes may overlap: the wall is cut into spans at every hole's edge, and each span keeps what no hole over it takes)
    const xs = [...new Set([a0, a1, ...holes.flatMap(h => [Math.max(a0, Math.min(a1, h[0])), Math.max(a0, Math.min(a1, h[1]))])])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i++) {
      const xa = xs[i], xb = xs[i + 1], m = (xa + xb) / 2; if (xb - xa < 1e-3) continue;
      const ys = holes.filter(h => h[0] < m && h[1] > m).map(h => [Math.max(y0, h[2]), Math.min(y1, h[3])]).filter(q => q[1] > q[0]).sort((p, q) => p[0] - q[0]);
      let y = y0; for (const [ya, yb] of ys) { if (ya > y) piece(xa, xb, y, ya); y = Math.max(y, yb); } if (y < y1) piece(xa, xb, y, y1);
    }
    // the skirting (and not across an opening at the floor)
    if (!(o && o.noSkirt) && y0 <= (o && o.floorY !== undefined ? o.floorY : y0) + 0.01) {
      let q = a0; const sk = (b0, b1) => { if (b1 - b0 < 0.05) return; const p0 = face > 0 ? at + t : at - t - 0.016, p1 = face > 0 ? at + t + 0.016 : at - t;
        if (axis === 'x') box('plain', (o && o.skirt) || 0x2a2a2c, p0, p1, y0, y0 + 0.11, b0, b1, { tess: false }); else box('plain', (o && o.skirt) || 0x2a2a2c, b0, b1, y0, y0 + 0.11, p0, p1, { tess: false }); };
      for (const h of holes) if (h[2] <= y0 + 0.05) { sk(q, Math.max(q, h[0])); q = Math.max(q, h[1]); }
      sk(q, a1);
    }
  }
  // the room's own box: its floor, ceiling and four walls (open spans in o.open: { w|e|s|n: [[a0, a1, y0?, y1?], …] | true })
  function shell(r, o) {
    o = o || {}; const [x0, x1, y0, y1, z0, z1] = r.box, prev = ROOM; ROOM = r;
    const F = o.floor || ['vct', 0xb9b4a8], W = o.wall || ['block', 0xd8d4c8], C = o.ceil || ['plain', 0xc9c8c4];
    if (o.floor !== false) box(F[0], F[1], x0, x1, y0 - 0.06, y0, z0, z1);
    if (o.ceil !== false) box(C[0], C[1], x0, x1, y1, y1 + 0.04, z0, z1);
    const op = o.open || {}, sides = { w: ['x', x0, z0, z1, -1], e: ['x', x1, z0, z1, 1], s: ['z', z0, x0, x1, -1], n: ['z', z1, x0, x1, 1] };
    for (const [k, [axis, at, a0, a1, out]] of Object.entries(sides)) {
      if (op[k] === true) continue;
      const extra = (op[k] || []).map(h => [h[0], h[1], h[2] === undefined ? y0 - 0.1 : h[2], h[3] === undefined ? y1 + 0.1 : h[3]]);
      wall(axis, at, a0, a1, y0, y1, out, W[0], W[1], extra, { floorY: y0, skirt: o.skirt });
    }
    if (o.rail) {                                                       // a bumper rail along the walls at 0.9 (corridors, the dock)
      const rc = o.rail === true ? 0x6b4a2e : o.rail, ys = 0.86;
      for (const [k, [axis, at, a0, a1, out]] of Object.entries(sides)) { if (op[k] === true) continue; const sx = out > 0 ? at - 0.06 : at + 0.02;
        const hs = DOORS.map(d => holeOf(d, axis, at + out * 0.03)).filter(Boolean).concat((op[k] || []).map(h => [h[0], h[1], h[2] === undefined ? y0 : h[2], h[3] === undefined ? y0 + 9 : h[3]])).filter(h => h[1] > a0 && h[0] < a1 && h[3] > y0 + ys && h[2] < y0 + ys + 0.14); hs.sort((p, q) => p[0] - q[0]);   // (this wall's own holes at the rail's height)
        let q = a0 + 0.1; const seg = (b0, b1) => { if (b1 - b0 < 0.3) return; if (axis === 'x') cb('wood', rc, sx, sx + 0.04, y0 + ys, y0 + ys + 0.14, b0, b1, 0.01); else cb('wood', rc, b0, b1, y0 + ys, y0 + ys + 0.14, sx, sx + 0.04, 0.01); };
        for (const h of hs) { seg(q, h[0] - 0.08); q = Math.max(q, h[1] + 0.08); } seg(q, a1 - 0.1); }
    }
    ROOM = prev;
  }
  // a ceiling light: a strip (1.2 × 0.16) or a square panel, its glow and its light into the room
  function tube(r, x, y, z, along, o) {
    o = o || {}; const len = o.len || 1.25, w = o.w || 0.16, prev = ROOM; ROOM = r;
    if (along === 'x') { box('steel', 0xe4e4e0, x - len / 2, x + len / 2, y - 0.06, y, z - w / 2, z + w / 2, { tess: false }); box('glow', o.c || 0xfff6e8, x - len / 2 + 0.03, x + len / 2 - 0.03, y - 0.064, y - 0.06, z - w / 2 + 0.03, z + w / 2 - 0.03, { emit: true, tess: false }); }
    else { box('steel', 0xe4e4e0, x - w / 2, x + w / 2, y - 0.06, y, z - len / 2, z + len / 2, { tess: false }); box('glow', o.c || 0xfff6e8, x - w / 2 + 0.03, x + w / 2 - 0.03, y - 0.064, y - 0.06, z - len / 2 + 0.03, z + len / 2 - 0.03, { emit: true, tess: false }); }
    L(r, x, y - 0.3, z, o.lc || TUBE, o.i || 0.75, o.r || 3.2, { down: true });
    ROOM = prev;
  }
  // a caged work bulb on a short pendant (the trap room, the stairs)
  function cageBulb(r, x, y, z, i) { const prev = ROOM; ROOM = r; rod('metal', 0x2a2a2a, 0.008, [x, y, z], [x, y - 0.35, z], 6); ball('glow', 0xffd9a0, 0.05, x, y - 0.42, z, { emit: true });
    for (let k = 0; k < 4; k++) { const a = k * PI / 2; rod('metal', 0x333333, 0.004, [x + Math.cos(a) * 0.07, y - 0.36, z + Math.sin(a) * 0.07], [x + Math.cos(a) * 0.07, y - 0.5, z + Math.sin(a) * 0.07], 4); }
    L(r, x, y - 0.42, z, WARM, i || 0.8, 3.0); ROOM = prev; }
  // a door's frame, casings, threshold and sign (the leaf is the page's, on E; or drawn here, shut)
  function doorFrame(d) {
    const T = d.T, hw = d.w / 2, top = d.y + d.h, fw = DOORF, a0 = d.at - T / 2, a1 = d.at + T / 2;
    const B = (x0, x1, y0, y1, p0, p1, mat, c) => d.axis === 'z' ? box(mat, c, d.c + x0, d.c + x1, y0, y1, p0, p1, { tess: false }) : box(mat, c, p0, p1, y0, y1, d.c + x0, d.c + x1, { tess: false });
    const CB = (x0, x1, y0, y1, p0, p1, mat, c, b) => d.axis === 'z' ? cb(mat, c, d.c + x0, d.c + x1, y0, y1, p0, p1, b) : cb(mat, c, p0, p1, y0, y1, d.c + x0, d.c + x1, b);
    const steel = 0x3b3d42;
    B(-hw, -hw + fw, d.y, top, a0, a1, 'steel', steel); B(hw - fw, hw, d.y, top, a0, a1, 'steel', steel); B(-hw, hw, top - DOORH, top, a0, a1, 'steel', steel);     // the jambs and head
    for (const [p0, p1] of [[a1, a1 + 0.014], [a0 - 0.014, a0]]) { CB(-hw - 0.06, -hw + 0.004, d.y, top + 0.06, p0, p1, 'steel', steel, 0.006); CB(hw - 0.004, hw + 0.06, d.y, top + 0.06, p0, p1, 'steel', steel, 0.006); CB(-hw - 0.06, hw + 0.06, top - 0.004, top + 0.06, p0, p1, 'steel', steel, 0.006); }   // the casings
    B(-hw, hw, d.y - 0.06, d.y + 0.004, a0 - 0.02, a1 + 0.02, 'metal', 0x9a9890);                       // the threshold across the wall
    B(-hw - 0.1, -hw, d.y - 0.03, d.y - 0.0005, a0 - 0.02, a1 + 0.02, 'conc', 0x8a8780); B(hw, hw + 0.1, d.y - 0.03, d.y - 0.0005, a0 - 0.02, a1 + 0.02, 'conc', 0x8a8780);
    const side = d.signSide || -d.swing, sp = d.at + side * (T / 2 + 0.016);
    if (d.sign) { if (d.axis === 'z') sign(d.sign, 0.15, d.c, top + 0.28, sp, side > 0 ? 0 : PI, d.leaf === 'fixed' ? 'white' : 'room', d.a); else sign(d.sign, 0.15, sp, top + 0.28, d.c, side > 0 ? PI / 2 : -PI / 2, d.leaf === 'fixed' ? 'white' : 'room', d.a); }
    if (d.leaf === 'fixed') {                                                                           // a shut leaf, its kick plate and handle, both faces
      CB(-hw + fw + 0.004, hw - fw - 0.004, d.y + 0.01, top - DOORH - 0.004, d.at - 0.022, d.at + 0.022, 'paint', 0x6f7d86, 0.008);
      for (const s of [-1, 1]) { CB(-hw + fw + 0.03, hw - fw - 0.03, d.y + 0.04, d.y + 0.27, d.at + s * 0.023 - 0.002, d.at + s * 0.023 + 0.002, 'metal', 0xb8b4a8, 0.001);
        const hx = hw - fw - 0.09; d.axis === 'z' ? rod('metal', 0xc8c4b8, 0.011, [d.c + hx, d.y + 1.02, d.at + s * 0.025], [d.c + hx, d.y + 1.02, d.at + s * 0.07], 8) : rod('metal', 0xc8c4b8, 0.011, [d.at + s * 0.025, d.y + 1.02, d.c + hx], [d.at + s * 0.07, d.y + 1.02, d.c + hx], 8); }
    }
  }

  /* ---------------------------------------------------------------- THE ROOMS (boxes: x0, x1, floor, ceiling, z0, z1 — the clear inside) */
  const AMB = [0.26, 0.26, 0.27];
  const R = {
    stage:     room('stage', 'the stage', -16.69, 16.69, 0, S.sh.top, 2.26, 16.09, { zone: 'stage', amb: [0.42, 0.42, 0.44] }),
    xover:     room('xover', 'the crossover', -29.2, 29.2, 0, S.ceil0, 16.71, 18.65, { zone: 'stage', amb: AMB }),
    dock:      room('dock', 'the rear stage and scene dock', -10.0, 10.0, 0, S.rear.h, 18.65, S.rear.z1, { zone: 'stage', amb: [0.26, 0.26, 0.27] }),
    side:      room('side', 'the side stage', 17.31, 29.2, 0, S.high, 2.26, 16.71, { zone: 'stage', amb: [0.22, 0.22, 0.23] }),
    stairE:    room('stairE', 'the stage-right stairs', 10.2, 13.4, 0, S.ceil1, 18.85, 25.2),
    stairW:    room('stairW', 'the stage-left stairs', -13.4, -10.2, 0, S.ceil1, 18.85, 25.2),
    stairDn:   room('stairDn', 'the stairs to the trap room', -16.6, -13.6, 0, S.ceil0, 18.85, 19.9),
    stairDnE:  room('stairDnE', 'the stage-right stairs to the trap room', 13.6, 16.6, 0, S.ceil0, 18.85, 19.9),
    green:     room('green', 'the green room', 16.8, 22.4, 0, 3.6, 18.85, 28.35, { amb: [0.30, 0.28, 0.26] }),
    stagedoor: room('stagedoor', 'the stage door', 22.6, 29.2, 0, 3.4, 18.85, 28.35),
    crew:      room('crew', 'the crew room', -22.4, -16.8, 0, 3.4, 18.85, 28.35),
    elec:      room('elec', 'the electrics shop and dimmer room', -29.2, -22.6, 0, 3.8, 18.85, 28.35),
    slbay:     room('slbay', 'the stage-left bay', -24.25, -17.31, 0, 6.9, 2.4, 13.6, { zone: 'stage', amb: [0.27, 0.27, 0.28] }),
    quick:     room('quick', 'the quick-change room', -29.2, -24.45, 0, 3.4, 8.0, 13.6),
    props:     room('props', 'the prop room', -29.2, -17.31, 0, 3.8, 13.8, 16.45),
    corrW1:    room('corrW1', 'the dressing-room corridor', -26.25, -24.51, S.L1, S.ceil1 - 0.8, 2.4, 16.65),
    corrR1W:   room('corrR1W', 'the first-floor corridor, stage left', -29.2, -10.2, S.L1, S.ceil1 - 0.8, 16.65, 18.65),
    prin1:     room('prin1', 'dressing room 1', -29.2, -26.45, S.L1, 7.3, 2.4, 6.0, { amb: [0.28, 0.27, 0.26] }),
    prin2:     room('prin2', 'dressing room 2', -29.2, -26.45, S.L1, 7.3, 6.2, 9.8, { amb: [0.28, 0.27, 0.26] }),
    prin3:     room('prin3', 'dressing room 3', -29.2, -26.45, S.L1, 7.3, 10.0, 13.6, { amb: [0.28, 0.27, 0.26] }),
    prin4:     room('prin4', 'dressing room 4', -29.2, -26.45, S.L1, 7.3, 13.8, 16.45, { amb: [0.28, 0.27, 0.26] }),
    wigs:      room('wigs', 'the wigs and make-up room', -24.25, -17.51, S.L1, 7.3, 13.8, 16.45),
    chorusW:   room('chorusW', 'the women\'s chorus room', -29.2, -21.6, S.L1, 7.3, 18.85, 28.35, { amb: [0.28, 0.27, 0.26] }),
    chorusM:   room('chorusM', 'the men\'s chorus room', -21.4, -13.6, S.L1, 7.3, 18.85, 28.35, { amb: [0.28, 0.27, 0.26] }),
    corrR1E:   room('corrR1E', 'the first-floor corridor, stage right', 10.2, 29.2, S.L1, S.ceil1 - 0.8, 16.71, 18.65),
    wardrobe:  room('wardrobe', 'wardrobe', 13.6, 21.0, S.L1, 7.4, 18.85, 28.35),
    office:    room('office', 'the production office', 21.2, 25.2, S.L1, 7.3, 18.85, 28.35),
    band:      room('band', 'the band room', 25.4, 29.2, S.L1, 7.3, 18.85, 28.35),
    trap:      room('trap', 'the trap room', -16.69, 16.69, S.base, -1.66, 2.26, 16.09, { zone: 'under', amb: [0.16, 0.16, 0.17] }),
    passB:     room('passB', 'the passage under the crossover', -15.0, -13.6, S.base, -1.9, 16.09, 28.35, { zone: 'under', amb: [0.18, 0.18, 0.19] }),
    shaft:     room('shaft', 'the stair down', -16.6, -15.0, S.base, S.ceil0, 19.9, 28.35, { zone: 'under', amb: [0.2, 0.2, 0.21] }),
    passBE:    room('passBE', 'the passage under the crossover, stage right', 13.6, 15.0, S.base, -1.9, 16.09, 28.35, { zone: 'under', amb: [0.18, 0.18, 0.19] }),
    shaftE:    room('shaftE', 'the stair down, stage right', 15.0, 16.6, S.base, S.ceil0, 19.9, 28.35, { zone: 'under', amb: [0.2, 0.2, 0.21] }),
    lane:      room('lane', 'the back lane', -29.5, 29.5, S.lane, 30, 28.65, 49.35, { zone: 'shell', amb: [0.40, 0.42, 0.46] }),
  };
  R.lane.sky = 0.2; R.lane.box = null;                      // outdoors: no corners to darken

  // ---- the lights each room bakes (L(room, x, y, z, colour, intensity, range))
  for (const x of [-26, -21, -16, -11, -6, 0, 6, 11, 16, 21, 26]) if (Math.abs(x) > 9) tube(R.xover, x, S.ceil0, 17.68, 'x', { i: 0.7 });
  for (const [x, z] of [[-6, 20.5], [6, 20.5], [-6, 25.5], [6, 25.5], [-6, 30.0], [6, 30.0]]) L(R.dock, x, 13.5, z, 0xfff1dc, 1.5, 10.5, { down: true });
  for (const [x, z] of [[20.5, 5], [26, 5], [20.5, 11], [26, 11], [23, 15]]) L(R.side, x, 8.6, z, 0xfff1dc, 1.15, 7.0, { down: true });
  for (const z of [3.6, 7.6, 11.8, 15.5]) tube(R.corrW1, -25.38, R.corrW1.box[3], z, 'z', { i: 0.7 });
  for (const z of [5.0, 11.0]) L(R.slbay, -20.8, 6.6, z, 0xfff1dc, 1.1, 6.0, { down: true });
  for (const x of [-27, -22, -17, -12.5]) tube(R.corrR1W, x, R.corrR1W.box[3], 17.68, 'x', { i: 0.7 });
  for (const x of [12.5, 17, 22, 27]) tube(R.corrR1E, x, R.corrR1E.box[3], 17.68, 'x', { i: 0.7 });
  for (const r of [R.green]) { for (const [x, z] of [[18.2, 21.5], [21.0, 21.5], [18.2, 26], [21.0, 26]]) tube(r, x, r.box[3], z, 'z', { c: 0xfff0d8, lc: WARM, i: 0.55, w: 0.6, len: 0.6 }); }
  for (const [x, z] of [[25.8, 21.2], [25.8, 25.8]]) tube(R.stagedoor, x, R.stagedoor.box[3], z, 'x', { w: 0.6, len: 0.6, i: 0.7 });
  for (const z of [21.2, 25.8]) tube(R.crew, -19.6, R.crew.box[3], z, 'x', { i: 0.75 });
  for (const z of [21.2, 25.8]) tube(R.elec, -25.9, R.elec.box[3], z, 'x', { i: 0.85, lc: COOL });
  for (const z of [9.6, 12.2]) tube(R.quick, -26.8, R.quick.box[3], z, 'x', { i: 0.8 });
  for (const x of [-26.0, -20.5]) tube(R.props, x, R.props.box[3], 15.1, 'x', { i: 0.8 });
  for (const k of ['prin1', 'prin2', 'prin3', 'prin4']) { const r = R[k]; tube(r, -27.8, r.box[3], (r.box[4] + r.box[5]) / 2, 'x', { w: 0.6, len: 0.6, i: 0.4, lc: WARM }); }
  tube(R.wigs, -21.0, R.wigs.box[3], 15.1, 'x', { i: 0.8 });
  for (const k of ['chorusW', 'chorusM']) { const r = R[k], cx = (r.box[0] + r.box[1]) / 2; for (const z of [21.2, 25.8]) tube(r, cx, r.box[3], z, 'x', { i: 0.45, lc: WARM }); }
  for (const z of [21.2, 25.8]) tube(R.wardrobe, 17.3, R.wardrobe.box[3], z, 'x', { i: 0.85, lc: COOL });
  for (const z of [21.2, 25.8]) tube(R.office, 23.2, R.office.box[3], z, 'x', { i: 0.7 });
  for (const z of [21.2, 25.8]) tube(R.band, 27.3, R.band.box[3], z, 'x', { i: 0.6, lc: WARM });
  for (const s of [R.stairE, R.stairW]) { const cx = (s.box[0] + s.box[1]) / 2; cageBulb(s, cx, 4.1, 24.2, 0.8); cageBulb(s, cx, 8.35, 19.5, 0.8); cageBulb(s, cx, 3.9, 19.4, 0.6); }
  cageBulb(R.stairDn, -15.1, 4.1, 19.4, 0.8); cageBulb(R.shaft, -15.8, 0.0, 24.5, 0.6); cageBulb(R.shaft, -15.8, -1.95, 27.4, 0.6);
  for (const z of [17.5, 21.5, 25.5]) cageBulb(R.passB, -14.3, -1.92, z, 0.6);
  cageBulb(R.stairDnE, 15.1, 4.1, 19.4, 0.8); cageBulb(R.shaftE, 15.8, 0.0, 24.5, 0.6); cageBulb(R.shaftE, 15.8, -1.95, 27.4, 0.6);
  for (const z of [17.5, 21.5, 25.5]) cageBulb(R.passBE, 14.3, -1.92, z, 0.6);
  for (const x of [-12, -4, 4, 12]) for (const z of [5.5, 12.5]) cageBulb(R.trap, x, -1.66, z, 0.75);
  // the stage: the grid's work lights (warm, high), the wings' blue running lights low, the prompt desk's lamp
  for (const x of [-6, 6]) for (const z of [5.5, 12.5]) L(R.stage, x, 22, z, 0xffe8c8, 1.5, 19, { down: true });
  for (const s of [-1, 1]) for (const [x, z] of [[10.6, 2.45], [13.4, 2.45], [9.4, 15.9], [12.4, 15.9], [15.4, 15.9]]) L(R.stage, s * x, 0.5, z, BLUE, 0.35, 2.2);
  L(R.stage, -11.4, 1.6, 2.9, 0x6a80ff, 0.5, 1.6);

  /* ---------------------------------------------------------------- THE SHELLS */
  ZONE = 'stage';
  // the crossover, by hand: its floor; its ceiling beside the dock; the stage house's back wall lined (the openings, the corner doors)
  ROOM = R.xover;
  box('conc', 0x8d8a84, -29.2, 29.2, -0.06, 0, 16.71, 18.65);
  box('plain', 0xc9c8c4, -29.2, -10.0, S.ceil0, S.ceil0 + 0.04, 16.71, 18.65); box('plain', 0xc9c8c4, 10.0, 29.2, S.ceil0, S.ceil0 + 0.04, 16.71, 18.65);
  wall('z', 16.71, -10.0, 10.0, 0, S.rear.h, -1, 'block', 0x7a7a7c, [[-S.backOpen.half, S.backOpen.half, 0, S.backOpen.h]], { floorY: 0 });   // the back wall's face over the rear stage, painted
  for (const s of [-1, 1]) wall('z', 16.71, s > 0 ? 10.0 : -17.25, s > 0 ? 17.25 : -10.0, 0, S.ceil0, -1, 'block', 0x7a7a7c, null, { floorY: 0 });
  wall('z', 16.71, -29.2, -17.25, 0, S.ceil0, -1, 'block', 0xd8d4c8, null, { floorY: 0 });
  wall('z', 18.65, -29.2, -10.0, 0, S.ceil0, 1, 'block', 0xd8d4c8, null, { floorY: 0 }); wall('z', 18.65, 10.0, 29.2, 0, S.ceil0, 1, 'block', 0xd8d4c8, null, { floorY: 0 });
  wall('x', -29.2, 16.71, 18.65, 0, S.ceil0, -1, 'block', 0xd8d4c8, null, { floorY: 0 }); wall('x', 29.2, 16.71, 18.65, 0, S.ceil0, 1, 'block', 0xd8d4c8, null, { floorY: 0 });
  box('plain', 0x3c3d40, -10.0, 10.0, S.rear.h, S.rear.h + 0.04, 16.71, 18.65);   // over the rear stage's mouth
  box('block', 0xd8d4c8, 9.94, 10.0, S.ceil0, S.rear.h, 16.71, 18.65); box('block', 0xd8d4c8, -10.0, -9.94, S.ceil0, S.rear.h, 16.71, 18.65);   // its edges up from the crossover's ceiling
  ROOM = R.dock; for (const s of [-1, 1]) { box('block', 0xc9c6bd, s > 0 ? 10.0 : -10.06, s > 0 ? 10.06 : -10.0, 0, S.rear.h, 18.65, S.rear.z1); } ROOM = R.xover;
  for (const x of [-12, 12]) for (const z0 of [16.72]) cb('steel', 0xd2a516, x - 0.12, x + 0.12, 0, 1.05, z0, z0 + 0.1, 0.01);   // corner guards where the carts turn
  sign('CROSSOVER UNDER THE STAGE WHEN THE REAR STAGE IS FULL ↓', 0.12, -20.0, 2.75, 18.64, PI, 'warn', 15.0); sign('CROSSOVER UNDER THE STAGE WHEN THE REAR STAGE IS FULL ↓', 0.12, 20.0, 2.75, 18.64, PI, 'warn', 15.0);
  // the threshold plates where the stage meets the crossover, the side stage and the stage-left bay (over the model's walls)
  box('steel', 0x55575c, -S.backOpen.half, S.backOpen.half, -0.05, 0.003, 16.09, 16.73, { tess: false });
  box('steel', 0x55575c, 16.69, 17.33, -0.05, 0.003, S.sideOpen.z0, S.sideOpen.z1, { tess: false });
  box('steel', 0x55575c, -17.33, -16.69, -0.05, 0.003, S.slOpen.z0, S.slOpen.z1, { tess: false });
  ROOM = R.dock;
  shell(R.dock, { floor: ['deck', 0x7a7a7c], wall: ['block', 0xc9c6bd], ceil: ['plain', 0x3c3d40], open: { s: true, w: true, e: true, n: [[-6.5, -2.9, 0, 5.8], [2.9, 6.5, 0, 5.8]] }, rail: 0x8a6a2a });
  ROOM = R.side;
  shell(R.side, { floor: ['deck', 0x5a5a5c], wall: ['block', 0x48484a], ceil: ['plain', 0x2a2b2e], open: { w: [[S.sideOpen.z0, S.sideOpen.z1, 0, S.sideOpen.h]], n: [[17.31, 29.2, 0, S.ceil0 + 0.04], [19.8, 27.6, 5.6, 7.2]] } });
  ROOM = R.slbay;
  shell(R.slbay, { floor: ['deck', 0x5a5a5c], wall: ['block', 0x48484a], ceil: ['plain', 0x2a2b2e], open: { e: [[S.slOpen.z0, S.slOpen.z1, 0, S.slOpen.h]] } });

  ZONE = 'back';
  const BEIGE = 0xd8d2c4, OFFW = 0xe4e2dc, GREY = 0xbcbab4;
  shell(R.quick, { floor: ['vct', 0xa8a69c], wall: ['block', OFFW] });
  shell(R.props, { floor: ['conc', 0x9a968e], wall: ['block', GREY] });
  shell(R.green, { floor: ['wood', 0xb89a78], wall: ['block', 0xc7b79a], ceil: ['plain', 0xd4cfc6], skirt: 0x3a2a1c });
  shell(R.stagedoor, { floor: ['vct', 0xb0aa9c], wall: ['block', 0xcfd3d6] });
  shell(R.crew, { floor: ['vct', 0xa4a096], wall: ['block', 0xb9c2c6] });
  shell(R.elec, { floor: ['conc', 0x8f8c86], wall: ['block', 0xd0d0cc] });
  shell(R.corrW1, { floor: ['vct', 0xb6b0a2], wall: ['block', BEIGE], open: { n: true }, rail: true });
  shell(R.corrR1W, { floor: ['vct', 0xb6b0a2], wall: ['block', BEIGE], open: { s: [[-26.25, -24.51]] }, rail: true });
  shell(R.corrR1E, { floor: ['vct', 0xb6b0a2], wall: ['block', BEIGE], open: { s: [[19.8, 27.6, 5.6, 7.2]] }, rail: true });   // a long window over the side stage
  for (const k of ['prin1', 'prin2', 'prin3', 'prin4']) shell(R[k], { floor: ['carpet', 0x8a7a6a], wall: ['block', 0xd6c9b4], ceil: ['plain', 0xd8d4cc], skirt: 0x3a2a1c });
  shell(R.wigs, { floor: ['vct', 0xaaa69c], wall: ['block', OFFW] });
  shell(R.chorusW, { floor: ['vct', 0xa8a294], wall: ['block', 0xd9cbbf] });
  shell(R.chorusM, { floor: ['vct', 0xa8a294], wall: ['block', 0xc6ccc4] });
  shell(R.wardrobe, { floor: ['vct', 0xb2aea4], wall: ['block', OFFW] });
  shell(R.office, { floor: ['carpet', 0x6f7680], wall: ['block', 0xd8d8d2] });
  shell(R.band, { floor: ['carpet', 0x5f5a6a], wall: ['block', 0xcfc6d0] });
  // THE STAIR CORES (switchback, 26 risers of 0.173 to the first floor): flight A up from the crossover's door, the landing at
  // the back, flight B back up to the first floor's landing over the door
  function switchback(r, s) {
    const prev = ROOM; ROOM = r; const [x0, x1, , , z0, z1] = r.box, rise = S.L1 / 26, g = 0.28, zs = z0 + 1.25;
    const xa = s > 0 ? [x0 + 0.1, x0 + 1.45] : [x1 - 1.45, x1 - 0.1], xb = s > 0 ? [x0 + 1.75, x1 - 0.1] : [x0 + 0.1, x1 - 1.75], xm = s > 0 ? [x0 + 1.45, x0 + 1.75] : [x1 - 1.75, x1 - 1.45];
    box('conc', 0x8d8a84, x0, x1, -0.06, 0, z0, zs);                                                     // the bottom landing
    for (let k = 1; k <= 12; k++) { const y = k * rise, a = zs + (k - 1) * g; box('conc', 0x7f7c76, xa[0], xa[1], y - 0.24, y, a, a + g + 0.02); box('metal', 0xc8a020, xa[0], xa[1], y - 0.012, y + 0.002, a, a + 0.04, { tess: false }); }
    const zm = zs + 12 * g; box('conc', 0x8d8a84, x0, x1, 13 * rise - 0.22, 13 * rise, zm, z1);           // the half landing
    for (let j = 1; j <= 12; j++) { const y = (13 + j) * rise, b = zm - (j - 1) * g; box('conc', 0x7f7c76, xb[0], xb[1], y - 0.24, y, b - g - 0.02, b); box('metal', 0xc8a020, xb[0], xb[1], y - 0.012, y + 0.002, b - 0.04, b, { tess: false }); }
    box('conc', 0x8d8a84, x0, x1, S.L1 - 0.22, S.L1, z0, zs);                                            // the first floor's landing
    box('block', 0xd0ccc0, xm[0], xm[1], 0, S.L1 + 1.05, zs, zm);                                        // the wall between the flights
    box('metal', 0x2a2a2a, xa[0], xa[1], S.L1 + 0.95, S.L1 + 1.0, zs - 0.02, zs + 0.02, { tess: false });   // the landing's guard over flight A
    for (const x of [xa[0] + 0.02, xa[1] - 0.02]) rod('metal', 0x2a2a2a, 0.018, [x, S.L1, zs], [x, S.L1 + 1.0, zs], 8);
    rod('metal', 0x2a2a2a, 0.02, [s > 0 ? x0 + 0.06 : x1 - 0.06, rise + 0.9, zs], [s > 0 ? x0 + 0.06 : x1 - 0.06, 12 * rise + 0.9, zm], 8);   // handrails on the walls
    rod('metal', 0x2a2a2a, 0.02, [s > 0 ? x1 - 0.06 : x0 + 0.06, 14 * rise + 0.9, zm], [s > 0 ? x1 - 0.06 : x0 + 0.06, 25 * rise + 0.9, zs], 8);
    wall('x', x0, z0, z1, 0, S.ceil1, -1, 'block', 0xd0ccc0, null, { floorY: 0, noSkirt: true }); wall('x', x1, z0, z1, 0, S.ceil1, 1, 'block', 0xd0ccc0, null, { floorY: 0, noSkirt: true });
    wall('z', z0, x0, x1, 0, S.ceil1, -1, 'block', 0xd0ccc0, null, { floorY: 0, noSkirt: true }); wall('z', z1, x0, x1, 0, S.ceil1, 1, 'block', 0xd0ccc0, null, { floorY: 0, noSkirt: true });
    box('plain', 0xc9c8c4, x0, x1, S.ceil1, S.ceil1 + 0.04, z0, z1);
    sign('1', 0.3, s > 0 ? x1 - 0.002 : x0 + 0.002, S.L1 + 1.9, (z0 + zs) / 2, s > 0 ? -PI / 2 : PI / 2, 'white', 1.0); sign('G', 0.3, s > 0 ? x1 - 0.002 : x0 + 0.002, 1.9, (z0 + zs) / 2, s > 0 ? -PI / 2 : PI / 2, 'white', 1.0);
    ROOM = prev;
  }
  switchback(R.stairE, 1); switchback(R.stairW, -1);
  // THE STAIRS DOWN to the trap room (s −1 stage left, +1 stage right): 24 risers of 0.175 from the landing behind its door, a
  // shaft, a passage back under the crossover into the trap room — the crossover under the stage when the rear stage is full
  function stairDown(s, r, shaftR, passR) {
    const X = x => s * x;
    ROOM = r; const [x0, x1, , , z0, z1] = r.box;
    box('conc', 0x8d8a84, x0, x1, -0.06, 0, z0, z1);
    wall('x', x0, z0, z1, 0, S.ceil0, -1, 'block', 0xd0ccc0, null, { floorY: 0 }); wall('x', x1, z0, z1, 0, S.ceil0, 1, 'block', 0xd0ccc0, null, { floorY: 0 });
    wall('z', z1, Math.min(X(-15.0), X(-13.6)), Math.max(X(-15.0), X(-13.6)), 0, S.ceil0, 1, 'block', 0xd0ccc0, null, { floorY: 0 }); box('plain', 0xc9c8c4, x0, x1, S.ceil0, S.ceil0 + 0.04, z0, z1);
    wall('z', z0, x0, x1, 0, S.ceil0, -1, 'block', 0xd0ccc0, null, { floorY: 0 });
    ROOM = shaftR; ZONE = 'under';
    const rise = -S.base / 24, g = 0.28, zs = 19.9, xf = [X(-16.5), X(-15.1)].sort((a, b) => a - b), xs = [X(-16.6), X(-15.0)].sort((a, b) => a - b), xp = [X(-15.0), X(-13.6)].sort((a, b) => a - b);
    for (let k = 1; k <= 23; k++) { const y = -k * rise, a = zs + (k - 1) * g; box('conc', 0x7f7c76, xf[0], xf[1], y - 0.25, y, a - 0.02, a + g); box('metal', 0xc8a020, xf[0], xf[1], y - 0.012, y + 0.002, a - 0.02, a + 0.02, { tess: false }); }
    const zb = zs + 23 * g, xo = X(-16.6), xm = X(-15.0), xe = X(-13.6);
    box('conc', 0x8a877f, Math.min(xo, xe), Math.max(xo, xe), S.base - 0.06, S.base, zb, 28.35);                     // the landing at the foot
    wall('x', xo, zs, 28.35, S.base, S.ceil0, s, 'block', 0xc8c4b8, null, { floorY: S.base });
    wall('x', xm, zs, zb, S.base, S.ceil0, -s, 'block', 0xc8c4b8, null, { floorY: S.base });                            // shaft | passage
    wall('x', xm, zb, 28.35, -1.9, S.ceil0, -s, 'block', 0xc8c4b8, null, { noSkirt: true });
    wall('z', 28.35, Math.min(xo, xe), Math.max(xo, xe), S.base, S.ceil0, 1, 'block', 0xc8c4b8, null, { floorY: S.base });
    box('block', 0xc8c4b8, xs[0], xs[1], S.base, 0, zs - 0.06, zs);                                                  // under the top landing
    rod('metal', 0x2a2a2a, 0.02, [X(-16.54), -rise + 0.9, zs], [X(-16.54), -23 * rise + 0.9, zb], 8); rod('metal', 0x2a2a2a, 0.02, [X(-15.06), -rise + 0.9, zs], [X(-15.06), -23 * rise + 0.9, zb], 8);
    box('plain', 0xc9c8c4, xs[0], xs[1], S.ceil0, S.ceil0 + 0.04, zs, 28.35);
    ROOM = passR;
    box('conc', 0x8a877f, xp[0], xp[1], S.base - 0.06, S.base, 16.09, zb);
    box('plain', 0xb8b6b0, Math.min(xo, xe), Math.max(xo, xe), -1.9, -1.86, zb, 28.35); box('plain', 0xb8b6b0, xp[0], xp[1], -1.9, -1.86, 16.09, zb);
    wall('x', xe, 16.09, 28.35, S.base, -1.9, -s, 'block', 0xc8c4b8, null, { floorY: S.base });
    wall('x', xm, 16.09, zs, S.base, -1.9, s, 'block', 0xc8c4b8, null, { floorY: S.base });
    sign(s < 0 ? 'TRAP ROOM →' : '← TRAP ROOM', 0.14, X(-13.62), S.base + 2.0, 24.0, s * PI / 2, 'way', 5.5);
    ZONE = 'back';
  }
  stairDown(-1, R.stairDn, R.shaft, R.passB); stairDown(1, R.stairDnE, R.shaftE, R.passBE);

  /* ---------------------------------------------------------------- THE OUTSIDE: walls, roof, the lane (the rear stage stands 2.7 m out of the rear block, 14.5 m tall) */
  ZONE = 'shell'; ROOM = OUT;
  const BR = 0x9a6a52, A = S.ann, RS = S.rear, RX0 = RS.half + 0.06, RX1 = RS.half + 0.36, RZ = RS.z1 + 0.3, RT = RS.h + 0.6;
  for (const s of [-1, 1]) {
    box('brick', BR, s > 0 ? A.xi + 0.06 : -A.x, s > 0 ? A.x : -A.xi - 0.06, -0.3, S.roofTop, A.zf, A.zr);                  // the side walls (behind them the next lots)
    box('brick', BR, s > 0 ? S.sh.xo : -A.x, s > 0 ? A.x : -S.sh.xo, -0.3, S.roofTop, A.zf, A.zfi - 0.06);          // the side blocks' fronts, behind the lobby
    box('rubber', 0x3a3b3e, s > 0 ? S.sh.xo : -A.x, s > 0 ? A.x : -S.sh.xo, S.roof, S.roof + 0.3, A.zf, S.sh.zo);   // the roofs
    box('brick', BR, s > 0 ? A.x - 0.25 : -A.x, s > 0 ? A.x : -A.x + 0.25, S.roofTop, S.roofTop + 0.6, A.zf, A.zr);   // the parapets
    box('conc', 0x6e6c68, s > 0 ? S.sh.xo : -A.x, s > 0 ? A.x : -S.sh.xo, -0.36, -0.06, A.zfi, S.sh.zo);        // the slab
    box('rubber', 0x3a3b3e, s > 0 ? RX1 : -A.x, s > 0 ? A.x : -RX1, S.roof, S.roof + 0.3, S.sh.zo, A.zr);        // the rear block's roof each side of the rear stage
    box('brick', BR, s > 0 ? RX0 : -RX1, s > 0 ? RX1 : -RX0, S.roof, RT, S.sh.zo, RZ);                             // the rear stage's side walls over the roof
    box('brick', BR, s > 0 ? RX0 : -RX1, s > 0 ? RX1 : -RX0, S.lane - 0.3, S.roof, A.zr, RZ);                      // and where it stands out of the block
    box('brick', BR, s > 0 ? RX1 : -A.x, s > 0 ? A.x : -RX1, S.roofTop, S.roofTop + 0.6, A.zr - 0.25, A.zr);     // the rear parapet
  }
  box('rubber', 0x3a3b3e, -RX1, RX1, RT - 0.3, RT, S.sh.zo, RZ);                                                    // the rear stage's roof
  box('brick', BR, -RX1, RX1, RT, RT + 0.5, RZ - 0.25, RZ);
  for (const [x0, x1] of [[-A.x, -16.7], [-13.5, 13.5], [16.7, A.x]]) box('conc', 0x6e6c68, x0, x1, -0.36, -0.06, S.sh.zo, A.zri);   // (open over the two stairs down)
  for (const s of [-1, 1]) box('conc', 0x6e6c68, s > 0 ? 13.5 : -16.7, s > 0 ? 16.7 : -13.5, -0.36, -0.06, S.sh.zo, 18.85);
  box('conc', 0x6e6c68, -RS.half, RS.half, -0.36, -0.06, A.zri, RS.z1);
  // the back walls onto the lane: the rooms' (the stage door through it), the rear stage's (its two dock doors)
  ROOM = R.lane;
  for (const s of [-1, 1]) wall('z', A.zri + 0.06, s > 0 ? RX1 : -A.x, s > 0 ? A.x : -RX1, S.lane - 0.3, S.roofTop, 1, 'brick', BR, null, { t: 0.24, noSkirt: true });
  wall('z', RS.z1 + 0.06, -RX1, RX1, S.lane - 0.3, RT, 1, 'brick', BR, [[-6.5, -2.9, 0, 5.8], [2.9, 6.5, 0, 5.8]], { t: 0.24, noSkirt: true });
  for (const s of [-1, 1]) box('conc', 0x77746e, s > 0 ? RX1 : -A.x, s > 0 ? A.x : -RX1, S.lane - 0.3, 0.0, A.zr - 0.02, A.zr + 0.02);   // the base course
  box('conc', 0x77746e, -RX1, RX1, S.lane - 0.3, 0.0, RZ - 0.02, RZ + 0.02);
  for (const x of [-20, -14, 14, 20]) { box('conc', 0x55534f, x - 0.25, x + 0.25, 0.9, 1.2, A.zr, A.zr + 0.15); }
  // the lane: asphalt, lines, the walls round it (its ground rises to the street behind), a gate at the east end
  box('conc', 0x4a4a4c, -A.x, A.x, S.lane - 0.3, S.lane, A.zr, S.laneZ[1], { rep: 4 });
  for (let x = -26; x <= 26; x += 4) if (Math.abs(x) > 11) box('plain', 0xd8c84a, x - 0.05, x + 0.05, S.lane, S.lane + 0.004, A.zr + 2.5, A.zr + 8.5, { tess: false });
  box('plain', 0xd8c84a, -8.0, -1.4, S.lane, S.lane + 0.004, RZ + 0.2, RZ + 0.32, { tess: false }); box('plain', 0xd8c84a, 1.4, 8.0, S.lane, S.lane + 0.004, RZ + 0.2, RZ + 0.32, { tess: false });
  box('conc', 0x77746e, -A.x - 0.3, A.x + 0.3, S.lane - 0.3, 3.4, S.laneZ[1], S.laneZ[1] + 0.35);           // the retaining wall at the back
  for (const s of [-1, 1]) box('conc', 0x77746e, s > 0 ? A.x : -A.x - 0.3, s > 0 ? A.x + 0.3 : -A.x, S.lane - 0.3, 3.4, A.zr + (s > 0 ? 6.5 : 0), S.laneZ[1]);   // its ends (the east one opens to the ramp)
  for (let x = -A.x; x <= A.x + 1e-6; x += 2.5) rod('metal', 0x3a3c40, 0.025, [x, 3.4, S.laneZ[1] + 0.17], [x, 4.45, S.laneZ[1] + 0.17], 6);   // the railing on top
  box('metal', 0x3a3c40, -A.x, A.x, 4.42, 4.48, S.laneZ[1] + 0.14, S.laneZ[1] + 0.2, { tess: false });
  { const gx = A.x + 0.15, z0 = A.zr + 0.3, z1 = A.zr + 6.3;                                                // the gate: steel posts and a mesh panel
    for (const z of [z0, z1]) cyl('metal', 0x2c2e31, 0.06, gx, S.lane, 1.4, z, 10);
    box('metal', 0x2c2e31, gx - 0.03, gx + 0.03, 1.28, 1.34, z0, z1, { tess: false }); box('metal', 0x2c2e31, gx - 0.03, gx + 0.03, S.lane + 0.15, S.lane + 0.21, z0, z1, { tess: false });
    for (let z = z0 + 0.15; z < z1; z += 0.15) box('metal', 0x5a5d62, gx - 0.006, gx + 0.006, S.lane + 0.2, 1.3, z - 0.004, z + 0.004, { tess: false }); }
  // the wall packs over the doors (their pools on the lane)
  for (const [x, y, z] of [[-4.7, 6.6, RZ], [4.7, 6.6, RZ], [27.4, 3.2, A.zr], [-18, 5.5, A.zr], [16, 5.5, A.zr]]) {
    cb('metal', 0x2a2b2d, x - 0.16, x + 0.16, y - 0.12, y + 0.12, z, z + 0.16, 0.02); box('glow', 0xffe0b0, x - 0.12, x + 0.12, y - 0.124, y - 0.12, z + 0.02, z + 0.14, { emit: true, tess: false });
    L(R.lane, x, y - 0.3, z + 0.6, 0xffd9a8, 1.1, 5.5, { down: true });
  }

  /* ---------------------------------------------------------------- THE STAGE HOUSE: its walls lined, the deck, the iron, the fly floor */
  ZONE = 'stage'; ROOM = R.stage;
  const SH = S.sh, BLK = 0x4a4a4e;
  wall('x', -SH.x + 0.06, SH.z0 + 0.06, SH.z1 - 0.06, 0, SH.top, -1, 'block', BLK, [[S.slOpen.z0, S.slOpen.z1, 0, S.slOpen.h]], { floorY: 0, skirt: 0x151516 });   // stage left, its opening to the bay
  wall('x', SH.x - 0.06, SH.z0 + 0.06, SH.z1 - 0.06, 0, SH.top, 1, 'block', BLK, [[S.sideOpen.z0, S.sideOpen.z1, 0, S.sideOpen.h]], { floorY: 0, skirt: 0x151516 });   // stage right, its opening to the side stage
  wall('z', SH.z1 - 0.06, -SH.x, SH.x, 0, SH.top, 1, 'block', BLK, [[-S.backOpen.half, S.backOpen.half, 0, S.backOpen.h]], { floorY: 0, skirt: 0x151516 });   // the back wall
  for (const s of [-1, 1]) wall('z', SH.z0 + 0.06, s > 0 ? S.pros.x : -SH.x, s > 0 ? SH.x : -S.pros.x, 0, SH.top, -1, 'block', BLK, null, { floorY: 0, skirt: 0x151516 });   // the proscenium wall's back
  wall('z', SH.z0 + 0.06, -S.pros.x, S.pros.x, S.pros.h, SH.top, -1, 'block', BLK, null, { noSkirt: true });
  box('deck', 0x8a8a8c, -SH.x + 0.06, SH.x - 0.06, 0, 0.004, SH.z0 + 0.06, SH.z1 - 0.06, { rep: 2.4 });     // the deck: black-painted boards, scuffed
  // the iron (the safety curtain) in its smoke pockets, stored up; its line across the deck
  const IR = S.iron;
  for (const s of [-1, 1]) { const xi = s * (IR.half - 0.2), xo = s * (IR.half + 0.3);
    box('steel', 0x4a4c50, Math.min(xi, xo), Math.max(xi, xo), 0, 25.6, 2.26, 2.28, { tess: false }); box('steel', 0x4a4c50, Math.min(xi, xo), Math.min(xi, xo) + 0.03, 0, 25.6, 2.28, 2.56, { tess: false }); box('steel', 0x4a4c50, Math.max(xi, xo) - 0.03, Math.max(xi, xo), 0, 25.6, 2.28, 2.56, { tess: false }); }
  for (let x = -IR.half; x < IR.half - 0.01; x += 0.4) box('plain', ((x + IR.half) / 0.4 | 0) % 2 ? 0xc81e1e : 0xe8e4dc, x, Math.min(IR.half, x + 0.4), 0.004, 0.006, IR.z - 0.05, IR.z + 0.05, { tess: false });
  sign('IRON LINE · KEEP CLEAR', 0.16, -IR.half - 0.45, 1.6, 2.27, 0, 'red', 7.2);
  // the fly floor: a fly gallery along stage left at S.flyGal (over the bay's opening, the attic's lane), double purchase (the
  // arbors travel half the battens' travel, all above the gallery), the locking rail on its onstage edge, the purchase lines,
  // the T-track, a caged ladder up from the deck; the loading gallery and the grid above
  const LN = S.lines, LZ0 = lineZ(0) - 0.2, LZ1 = lineZ(LN.n - 1) + 0.2, RX = -15.1, FG = S.flyGal;
  box('steel', 0x2d2e31, -SH.x + 0.06, -14.9, FG - 0.14, FG, SH.z0 + 0.1, SH.z1 - 0.1);                        // the gallery's floor
  for (let z = SH.z0 + 0.4; z < SH.z1; z += 2.0) { box('steel', 0x2d2e31, -15.0, -14.9, FG - 0.6, FG - 0.14, z, z + 0.1, { tess: false }); rod('steel', 0x2d2e31, 0.03, [-14.95, FG - 0.5, z + 0.05], [-16.65, FG - 1.4, z + 0.05], 6); }   // its brackets (into the wall over the bay's opening)
  for (const z of [LZ0, (LZ0 + LZ1) / 2, LZ1]) { cb('steel', 0x3c3e42, RX - 0.06, RX + 0.06, FG, FG + 1.05, z - 0.06, z + 0.06, 0.008); }
  cb('steel', 0x3c3e42, RX - 0.08, RX + 0.08, FG + 0.92, FG + 1.06, LZ0, LZ1, 0.01);                                 // the rail
  cb('steel', 0x2b2c2f, RX - 0.1, RX + 0.1, FG + 0.30, FG + 0.36, LZ0, LZ1, 0.01);                                   // the tension-block beam
  for (let i = 0; i < LN.n && !opts.railKit; i++) {                                                             // (opts.railKit: the page's stagecraft kit draws the locks, levers and lines, and works them)
    const z = lineZ(i);
    cb('steel', 0x8a1c1c, RX + 0.06, RX + 0.16, FG + 0.98, FG + 1.10, z - 0.04, z + 0.04, 0.008);                      // the rope lock, its lever up
    rod('steel', 0xd8d0c0, 0.012, [RX + 0.12, FG + 1.08, z], [RX + 0.25, FG + 1.38, z], 6);
    rod('rubber', 0xb7a17a, 0.011, [RX - 0.02, FG + 0.34, z], [RX - 0.02, S.grid - 0.2, z], 5);                   // the purchase line, gallery to head block
    ball('steel', 0xe8e4dc, 0.012, RX + 0.25, FG + 1.38, z);
  }
  if (!opts.railKit) { // the index strip along the rail's top, its numbers (a texture of its own; with opts.railKit the kit's, read from the gallery)
    const c = cnv(2048, 64), g = c.getContext('2d'); g.fillStyle = '#efeee8'; g.fillRect(0, 0, 2048, 64); g.textAlign = 'center'; g.textBaseline = 'middle';
    const step = 2048 / LN.n; for (let i = 0; i < LN.n; i++) { g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, 64); g.stroke(); g.fillStyle = '#111'; g.font = '700 20px "IBM Plex Sans", system-ui, sans-serif'; g.fillText(String(i + 1), i * step + step / 2, 22); }
    MAT.index.map = ctex(c, false); const g2 = new THREE.PlaneGeometry(LZ1 - LZ0, 0.1); g2.rotateX(-PI / 2); g2.rotateY(-PI / 2); g2.translate(RX, FG + 1.063, (LZ0 + LZ1) / 2);
    add(g2, 'index', 0xffffff, { emit: true, keepUV: true });
  }
  for (let z = LZ0; z <= LZ1 + 0.01; z += 1.2) box('steel', 0x2b2c2f, -SH.x + 0.06, -SH.x + 0.14, FG, S.gallery, z - 0.05, z + 0.05, { tess: false });   // the T-track's uprights (above the gallery)
  for (const y of [FG + 0.5, FG + 1.0]) box('steel', 0xc8a020, -14.95, -14.9, y, y + 0.04, SH.z0 + 0.1, LZ0 - 0.1, { tess: false });
  { const x = -SH.x + 0.35, z = SH.z0 + 0.32; for (const dz of [-0.22, 0.22]) box('steel', 0xc8a020, x - 0.02, x + 0.02, 0, FG + 1.1, z + dz - 0.02, z + dz + 0.02, { tess: false });   // the ladder to the fly gallery, caged
    for (let y = 0.3; y < FG + 1; y += 0.3) rod('steel', 0xc8a020, 0.012, [x, y, z - 0.22], [x, y, z + 0.22], 6);
    for (let y = 2.4; y < FG; y += 1.2) { const g = new THREE.TorusGeometry(0.36, 0.012, 4, 16, PI); g.rotateY(-PI / 2); g.translate(x, y, z); add(g, 'steel', 0xc8a020); } }
  // the loading gallery (stage left, under the grid) and the grid
  box('steel', 0x2d2e31, -SH.x + 0.06, -15.0, S.gallery - 0.12, S.gallery, SH.z0 + 0.1, SH.z1 - 0.1);
  for (const y of [S.gallery + 0.5, S.gallery + 1.05]) box('steel', 0xc8a020, -15.05, -15.0, y, y + 0.05, SH.z0 + 0.1, SH.z1 - 0.1, { tess: false });
  for (let z = SH.z0 + 0.4; z < SH.z1; z += 1.6) box('steel', 0x2d2e31, -15.05, -15.0, S.gallery, S.gallery + 1.1, z, z + 0.05, { tess: false });
  for (let z = SH.z0 + 0.8; z < SH.z1 - 0.6; z += 0.9) for (let k = 0; k < 3; k++) cb('metal', 0x5c5e62, -16.55, -16.05, S.gallery + k * 0.11, S.gallery + k * 0.11 + 0.1, z - 0.11, z + 0.11, 0.008);   // the bricks, stacked ready
  for (let z = SH.z0 + 0.3; z < SH.z1; z += 0.6) box('steel', 0x26272a, -SH.x + 0.06, SH.x - 0.06, S.grid - 0.18, S.grid, z, z + 0.08, { tess: false });   // the grid's channels
  for (const x of [-16.2, -8.0, -4.0, 0, 4.0, 8.0]) box('steel', 0x202124, x - 0.12, x + 0.12, S.grid, S.grid + 0.35, SH.z0 + 0.1, SH.z1 - 0.1, { tess: false });   // the loft-block wells and the head-block beam
  for (let i = 0; i < LN.n; i++) for (const x of [-16.2, -8.0, -4.0, 0, 4.0, 8.0]) { const g = new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10); g.rotateX(PI / 2); g.translate(x, S.grid + 0.12, lineZ(i)); add(g, 'steel', 0x6a6c70); }
  { const x = -SH.x + 0.35, z = SH.z1 - 0.5; for (const dz of [-0.22, 0.22]) box('steel', 0xc8a020, x - 0.02, x + 0.02, FG, S.gallery + 1.1, z + dz - 0.02, z + dz + 0.02, { tess: false });   // the ladder to the gallery, caged
    for (let y = FG + 0.3; y < S.gallery + 1; y += 0.3) rod('steel', 0xc8a020, 0.012, [x, y, z - 0.22], [x, y, z + 0.22], 6);
    for (let y = FG + 2.4; y < S.gallery; y += 1.2) { const g = new THREE.TorusGeometry(0.36, 0.012, 4, 16, PI); g.rotateY(PI / 2); g.translate(x, y, z); add(g, 'steel', 0xc8a020); } }
  // the work lights hung under the grid (their light baked above), the blue running lights in the wings
  for (const x of [-6, 6]) for (const z of [5.5, 12.5]) { cb('metal', 0x2b2c2f, x - 0.35, x + 0.35, 21.8, 22.1, z - 0.25, z + 0.25, 0.03); box('glow', 0xfff0d6, x - 0.3, x + 0.3, 21.79, 21.8, z - 0.2, z + 0.2, { emit: true, tess: false }); rod('steel', 0x222222, 0.01, [x, 22.1, z], [x, S.grid - 0.2, z], 4); }
  for (const s of [-1, 1]) for (const [x, z, f] of [[10.6, 2.27, 1], [13.4, 2.27, 1], [9.4, 16.08, -1], [12.4, 16.08, -1], [15.4, 16.08, -1]]) {   // on the walls, out of every lane
    cb('metal', 0x1d1d1f, s * x - 0.07, s * x + 0.07, 0.42, 0.56, z + f * 0.0, z + f * 0.1, 0.01); box('glow', 0x5068ff, s * x - 0.05, s * x + 0.05, 0.415, 0.42, Math.min(z + f * 0.02, z + f * 0.09), Math.max(z + f * 0.02, z + f * 0.09), { emit: true, tess: false }); }
  // the lanes taped on the deck: the wagon's (x ±6.85, from the set line up into the rear stage), the attic's to stage left
  for (const s of [-1, 1]) { box('plain', 0xe8e4dc, s * 6.85 - 0.025, s * 6.85 + 0.025, 0.004, 0.0058, 3.6, 16.05, { tess: false }); box('plain', 0xe8e4dc, s * 6.85 - 0.025, s * 6.85 + 0.025, 0.004, 0.0058, 16.75, S.rear.z1 - 0.1, { tess: false }); }
  for (const z of [3.0, 13.0]) box('plain', 0xd8b020, -24.2, -6.8, 0.004, 0.0058, z - 0.025, z + 0.025, { tess: false });
  // glow-tape spikes at the leg lines and the wings' edges, the centre line's marks
  for (const s of [-1, 1]) for (const i of [3, 14, 27, 40]) { const z = lineZ(i); box('glow', 0x9fd8a0, s * 8.3 - 0.06, s * 8.3 + 0.06, 0.004, 0.0055, z - 0.015, z + 0.015, { emit: true, tess: false }); box('glow', 0x9fd8a0, s * 8.3 - 0.015, s * 8.3 + 0.015, 0.004, 0.0055, z - 0.06, z + 0.06, { emit: true, tess: false }); }
  for (let z = 3.0; z < 16; z += 1.0) box('plain', 0xe0ddd4, -0.012, 0.012, 0.004, 0.0056, z - 0.08, z + 0.08, { tess: false });
  for (const [x0, z0, w, d, c] of [[-3.2, 5.3, 0.9, 0.6, 0xd83a3a], [2.4, 7.8, 1.2, 0.7, 0x3a8ad8], [-1.0, 10.6, 2.0, 1.2, 0xd8c83a], [4.6, 4.0, 0.5, 0.5, 0x3ad86a]]) {   // a show's spike marks (corners in coloured tape)
    for (const [cx, cz, sx, sz] of [[x0, z0, 1, 1], [x0 + w, z0, -1, 1], [x0, z0 + d, 1, -1], [x0 + w, z0 + d, -1, -1]]) { box('plain', c, Math.min(cx, cx + sx * 0.14), Math.max(cx, cx + sx * 0.14), 0.004, 0.0056, cz - 0.012, cz + 0.012, { tess: false }); box('plain', c, cx - 0.012, cx + 0.012, 0.004, 0.0056, Math.min(cz, cz + sz * 0.14), Math.max(cz, cz + sz * 0.14), { tess: false }); } }

  /* ---------------------------------------------------------------- THE LINE SETS: 51 single-purchase counterweight sets
     Line i (0-based; its number i + 1) at z lineZ(i), its batten a 48 mm pipe x ±10.0, flying between LN.inMin and LN.outMax
     (the grid at 27.5). What hangs on a line is built here at its in trim, merged a material a line, and moves with it: the
     house curtain (1), the grand border (2), four borders and four pairs of legs, four electrics, an upstage black, a cyc. */
  const HANG = {   // the house hang: the curtain, a grand border, four electrics at 13.6 (over Beetlejuice's 12.76 m houses), four legs and borders, an upstage black, a cyc, the rear stage's black
    0: { label: 'HOUSE CURTAIN', kind: 'curtain', in: 13.03, start: 'out' }, 1: { label: 'GRAND BORDER', kind: 'border', in: 13.4 },
    2: { label: '1ST ELECTRIC', kind: 'electric', in: 13.6 }, 3: { label: 'LEGS 1', kind: 'legs', in: 12.03 }, 4: { label: 'BORDER 1', kind: 'border', in: 12.6 },
    12: { label: '2ND ELECTRIC', kind: 'electric', in: 13.6 }, 14: { label: 'LEGS 2', kind: 'legs', in: 12.03 }, 15: { label: 'BORDER 2', kind: 'border', in: 12.6 },
    25: { label: '3RD ELECTRIC', kind: 'electric', in: 13.6 }, 27: { label: 'LEGS 3', kind: 'legs', in: 12.03 }, 28: { label: 'BORDER 3', kind: 'border', in: 12.6 },
    38: { label: '4TH ELECTRIC', kind: 'electric', in: 13.6 }, 40: { label: 'LEGS 4', kind: 'legs', in: 12.03 }, 41: { label: 'BORDER 4', kind: 'border', in: 12.6 },
    48: { label: 'UPSTAGE BLACK', kind: 'drop', in: 12.53 }, 50: { label: 'CYC', kind: 'cyc', in: 12.53, start: 'out' }, 52: { label: 'REAR STAGE BLACK', kind: 'rear', in: 13.53, start: 'out' },
  };
  const goods = {};
  // a pleated cloth w wide, h tall, its top at (x, yTop, z): folds of depth a every p metres
  function cloth(mat, c, w, h, x, yTop, z, a, p, o) {
    const n = Math.max(8, Math.round(w / p * 6)), g = new THREE.PlaneGeometry(w, h, n, Math.max(1, Math.ceil(h / 3)));
    const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i); P.setZ(i, a * Math.sin(2 * PI * u / p) + (o && o.sag ? 0 : 0)); }
    g.computeVertexNormals(); g.translate(x, yTop - h / 2, z); return add(g, mat, c, o);
  }
  function hangOn(i, fn) { const h = HANG[i]; TARGET = (goods[i] = { mats: {}, inY: h.in }).mats; ZONE = 'stage'; ROOM = R.stage; try { fn(lineZ(i), h.in); } finally { TARGET = null; } }
  for (const [k, h] of Object.entries(HANG)) {
    const i = +k;
    hangOn(i, (z, y) => {
      if (h.kind === 'curtain') {
        cloth('velvet', 0xc05060, 19.8, 13.0, 0, y, z, 0.11, 0.42, { rep: 0.9 });
        box('velvet', 0x7a3040, -9.9, 9.9, y - 13.0, y - 12.88, z - 0.08, z + 0.08, { tess: false });          // the hem's weight pocket
        for (let x = -9.6; x <= 9.6; x += 0.3) { ball('metal', 0xb08a3a, 0.025, x, y - 12.86, z + 0.11); }      // its brass hem chain's beads, seen
      } else if (h.kind === 'border') {
        const tall = i === 1 ? 2.2 : 3.0, w = i === 1 ? 19.8 : 22.0, c = i === 1 ? 0xa84050 : 0x1e1e20;
        cloth(i === 1 ? 'velvet' : 'velour', c, w, tall, 0, y, z, i === 1 ? 0.08 : 0.05, i === 1 ? 0.5 : 0.6, { rep: 0.9 });
        if (i === 1) for (let x = -9.8; x <= 9.8; x += 0.05) box('metal', 0xc8a040, x, x + 0.02, y - tall - 0.18, y - tall, z + 0.07, z + 0.09, { tess: false });   // its gold fringe
      } else if (h.kind === 'legs') {
        for (const s of [-1, 1]) cloth('velour', 0x1e1e20, 3.2, 12.0, s * 9.9, y, z, 0.06, 0.55, { rep: 0.9 });
      } else if (h.kind === 'drop') {
        cloth('velour', 0x1a1a1c, 21.0, 12.5, 0, y, z, 0.05, 0.6, { rep: 0.9 });
      } else if (h.kind === 'rear') {
        cloth('velour', 0x1a1a1c, 15.0, 13.5, 0, y, z, 0.05, 0.6, { rep: 0.9 });
      } else if (h.kind === 'cyc') {
        box('fabric', 0xd8d6d0, -10.5, 10.5, y - 12.5, y, z - 0.01, z + 0.01);
      } else if (h.kind === 'electric') {
        for (let x = -9.1; x <= 9.11; x += 0.7) {                                                                // a profile spot every 0.7 m, hung under the pipe
          const fy = y - 0.5, ty = PI * 0.15 * Math.sign(x || 1) * (Math.abs(x) / 9), dir = new V3(Math.sin(ty) * 0.3, -0.8, -0.55).normalize();
          rod('metal', 0x1c1c1e, 0.012, [x, y, z], [x, y - 0.12, z], 6); box('metal', 0x1c1c1e, x - 0.17, x + 0.17, y - 0.14, y - 0.11, z - 0.012, z + 0.012, { tess: false });   // the clamp and yoke's top
          for (const s of [-1, 1]) box('metal', 0x1c1c1e, x + s * 0.155, x + s * 0.175, fy - 0.08, y - 0.12, z - 0.01, z + 0.01, { tess: false });
          const a = new V3(x, fy, z).addScaledVector(dir, -0.22), b = new V3(x, fy, z).addScaledVector(dir, 0.36);
          rod('metal', 0x222224, 0.12, a.toArray(), new V3(x, fy, z).toArray(), 10); rod('metal', 0x2a2a2c, 0.085, [x, fy, z], b.toArray(), 10);   // the lamp house, the barrel
          const lens = new THREE.CircleGeometry(0.075, 10); lens.lookAt(dir); lens.translate(b.x + dir.x * 0.002, b.y + dir.y * 0.002, b.z + dir.z * 0.002); add(lens, 'glow', 0x3a3832, { emit: true });
        }
        rod('rubber', 0x111112, 0.035, [-9.5, y - 0.07, z + 0.07], [9.5, y - 0.07, z + 0.07], 8);                // the multicable along it
        cb('metal', 0x2a2b2e, -0.5, 0.5, y - 0.2, y - 0.02, z + 0.04, z + 0.2, 0.01);                          // its breakout box
      }
    });
  }

  /* ---------------------------------------------------------------- THE FITTINGS: small things that make the rooms lived in
     Furniture is built in a local frame (push(x, y, z, ry)): local +z its front, local x its width, y up. */
  const BULBS = [];                                                // the mirrors' bulbs: one instanced mesh
  const PAL = [0x8a1f2b, 0x1f3f7a, 0x2f6a3a, 0xc9a227, 0x5a2a6a, 0xd8d0c0, 0x202020, 0xa0522d, 0x3a6a8a, 0x6a3a5a, 0x2a5a5a, 0xb07a40];
  function legsTable(x0, x1, h, z0, z1, c, r) { for (const x of [x0 + 0.05, x1 - 0.05]) for (const z of [z0 + 0.05, z1 - 0.05]) cyl('metal', c || 0x2a2a2c, r || 0.02, x, 0, h, z, 8); }
  function table(w, d, h, top, topC, legC) { cb(top, topC, -w / 2, w / 2, h - 0.035, h, -d / 2, d / 2, 0.008); legsTable(-w / 2, w / 2, h - 0.035, -d / 2, d / 2, legC); }
  function chair(c, o) {                                            // a stacking chair: seat, back, four legs
    cb(o && o.mat || 'plain', c, -0.22, 0.22, 0.43, 0.47, -0.2, 0.22, 0.012); cb(o && o.mat || 'plain', c, -0.21, 0.21, 0.55, 0.86, -0.25, -0.21, 0.012);
    for (const x of [-0.19, 0.19]) for (const z of [-0.18, 0.19]) cyl('metal', 0x2c2c2e, 0.011, x, 0, 0.44, z, 6);
    for (const x of [-0.19, 0.19]) rod('metal', 0x2c2c2e, 0.011, [x, 0.45, -0.23], [x, 0.86, -0.24], 6);
  }
  function stool(c) { cyl('plain', c || 0x1d1d1f, 0.17, 0, 0.66, 0.7, 0, 12); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; rod('metal', 0x2a2a2a, 0.012, [Math.cos(a) * 0.12, 0.66, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], 6); } }
  function roadcase(w, h, d, c, label) {                            // a road case on casters: the shell, its lid's seam, the corners, the handles
    cb('ply', c || 0x1c1c1e, -w / 2, w / 2, 0.12, 0.12 + h, -d / 2, d / 2, 0.012);
    box('metal', 0x9a9a96, -w / 2 - 0.003, w / 2 + 0.003, 0.12 + h * 0.72, 0.12 + h * 0.72 + 0.02, -d / 2 - 0.003, d / 2 + 0.003, { tess: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { for (const y of [0.12, 0.12 + h - 0.06]) box('metal', 0xb0b0aa, sx * w / 2 - (sx > 0 ? 0.05 : -0.05) - 0.03, sx * w / 2 - (sx > 0 ? 0.05 : -0.05) + 0.03, y, y + 0.06, sz * d / 2 - (sz > 0 ? 0.05 : -0.05) - 0.03, sz * d / 2 - (sz > 0 ? 0.05 : -0.05) + 0.03, { tess: false });
      cyl('rubber', 0x222222, 0.05, sx * (w / 2 - 0.08), 0.0, 0.1, sz * (d / 2 - 0.08), 10); }
    box('metal', 0x7a7a76, -0.1, 0.1, 0.12 + h * 0.5, 0.12 + h * 0.5 + 0.04, d / 2, d / 2 + 0.02, { tess: false });
    if (label) box('plain', label, -w * 0.25, w * 0.25, 0.12 + h * 0.3, 0.12 + h * 0.42, d / 2 + 0.001, d / 2 + 0.004, { tess: false });
  }
  function rack(len, n, palette, h) {                                // a costume rail on castors, garments hung along it (local x)
    h = h || 1.7;
    for (const x of [-len / 2, len / 2]) { rod('metal', 0x8a8a8a, 0.016, [x, 0.08, 0], [x, h, 0], 8); box('metal', 0x5a5a5a, x - 0.02, x + 0.02, 0.06, 0.1, -0.28, 0.28, { tess: false }); for (const z of [-0.26, 0.26]) cyl('rubber', 0x222222, 0.035, x, 0, 0.06, z, 8); }
    rod('metal', 0xa0a0a0, 0.014, [-len / 2, h, 0], [len / 2, h, 0], 8);
    for (let k = 0; k < n; k++) { const x = -len / 2 + 0.1 + (len - 0.2) * (k + 0.5) / n, gh = rr(0.75, 1.25), c = pick(palette || PAL), t = rr(0.04, 0.09);
      box('metal', 0x303030, x - 0.006, x + 0.006, h - 0.05, h + 0.01, -0.2, 0.2, { tess: false });
      cb(rnd() < 0.3 ? 'velvet' : 'fabric', c, x - t, x + t, h - 0.05 - gh, h - 0.05, -0.22, 0.22, 0.03); }
  }
  function mirrorStation(w, room, o) {                               // a make-up place: the counter, a bulb-ringed mirror, its clutter, a chair (local: the wall at z 0, the room +z)
    o = o || {};
    cb('cherry', o.top || 0x6a4a32, -w / 2, w / 2, 0.74, 0.78, 0, 0.55, 0.01); box('ply', o.body || 0x8a7a6a, -w / 2 + 0.02, w / 2 - 0.02, 0, 0.74, 0.02, 0.5);
    box('glass', 0x9fb3c0, -w / 2 + 0.12, w / 2 - 0.12, 0.98, 1.78, 0.012, 0.016, { emit: true, tess: false });
    box('plain', 0x1a1c20, -w / 2 + 0.12, w / 2 - 0.12, 0.98, 1.78, 0.004, 0.012, { emit: true, tess: false });
    for (let k = 0; k <= 4; k++) BULBS.push(pt(-w / 2 + 0.12 + (w - 0.24) * k / 4, 1.86, 0.05));
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) BULBS.push(pt(s * (w / 2 - 0.06), 1.0 + k * 0.24, 0.05));
    const lp = pt(0, 1.4, 0.3); L(room, lp.x, lp.y, lp.z, WARM, 0.55, 1.8);
    // the clutter: a palette, brushes in a cup, a water bottle, a towel, a photo tucked in the mirror
    cb('plain', pick([0x2a2a2a, 0xc04a60, 0x6a4a3a]), -0.25, -0.05, 0.78, 0.8, 0.15, 0.3, 0.005); cyl('plain', 0xd8d4cc, 0.035, 0.12, 0.78, 0.88, 0.12, 10);
    for (let k = 0; k < 4; k++) rod('plain', pick([0x2a1a10, 0xc8a070, 0x101010]), 0.005, [0.12 + rr(-0.02, 0.02), 0.84, 0.12 + rr(-0.02, 0.02)], [0.12 + rr(-0.04, 0.04), 0.98, 0.12 + rr(-0.04, 0.04)], 4);
    cyl('glass', 0xb8d8f0, 0.035, 0.3, 0.78, 1.0, 0.3, 10); cb('fabric', pick([0xf0ece0, 0x8ab0d0, 0xe0a0a0]), -w / 2 + 0.1, -w / 2 + 0.4, 0.78, 0.83, 0.25, 0.5, 0.02);
    quadAt('board', 0xffffff, 0.09, 0.12, w / 2 - 0.3, 1.66, 0.018, 0, cell('poster' + (Math.floor(rnd() * 6))), { emit: true });
    if (!o.noChair) inFrame(0, 0, 0.95, PI + rr(-0.3, 0.3), () => chair(pick([0xa84a4a, 0x4a6a9a, 0x6a6a6a]), { mat: 'fabric' }));
  }
  const pt = (x, y, z) => new V3(x, y, z).applyMatrix4(M);
  const cell = n => { const c = BOARD.cells[n]; return c ? [c.u0, c.u1, c.v0, c.v1] : null; };
  function lockers(n, c) { for (let k = 0; k < n; k++) { const x = k * 0.32; cb('steel', c || 0x5a6a7a, x, x + 0.3, 0.08, 1.82, 0.01, 0.46, 0.006); for (let y of [0.5, 1.2]) box('plain', 0x222222, x + 0.04, x + 0.26, y, y + 0.02, 0.461, 0.464, { tess: false }); box('metal', 0xc0c0c0, x + 0.24, x + 0.26, 0.95, 1.08, 0.46, 0.48, { tess: false }); } box('plain', 0x222326, 0, n * 0.32 - 0.02, 0, 0.08, 0.03, 0.44, { tess: false }); }   // (against a wall at z 0)
  function sofa(len, c, mat) { mat = mat || 'fabric'; cb(mat, c, -len / 2, len / 2, 0.12, 0.42, -0.4, 0.45, 0.05); cb(mat, c, -len / 2, len / 2, 0.42, 0.85, -0.45, -0.22, 0.06);
    for (const s of [-1, 1]) cb(mat, c, s * len / 2 - (s > 0 ? 0.2 : 0), s * len / 2 + (s > 0 ? 0 : 0.2), 0.12, 0.62, -0.45, 0.45, 0.06);
    const n = Math.max(2, Math.round(len / 0.7)); for (let k = 0; k < n; k++) { const a = -len / 2 + 0.2 + (len - 0.4) * k / n; cb(mat, c, a + 0.01, a + (len - 0.4) / n - 0.01, 0.42, 0.52, -0.2, 0.43, 0.05); }
    for (const s of [-1, 1]) for (const z of [-0.38, 0.38]) cyl('wood', 0x2a1a10, 0.025, s * (len / 2 - 0.08), 0, 0.12, z, 6); }
  function shelves(w, h, d, n, c) { for (const x of [-w / 2, w / 2 - 0.03]) box('metal', c || 0x3a3c40, x, x + 0.03, 0, h, 0.01, d, { tess: false }); for (let k = 0; k <= n; k++) { const y = 0.1 + (h - 0.12) * k / n; box('metal', c || 0x3a3c40, -w / 2, w / 2, y, y + 0.025, 0.01, d, { tess: false }); } }   // (against a wall at z 0, its front at d)
  function boxesOn(w, h, d, n) { for (let k = 0; k < n; k++) { const bw = rr(0.25, 0.5), bh = rr(0.18, 0.35), x = rr(-w / 2 + bw / 2, w / 2 - bw / 2), y = 0.13 + Math.floor(rnd() * 3) * (h - 0.12) / 3; cb('ply', pick([0xb08a5a, 0x9a7a4a, 0xc8a070, 0x30303a]), x - bw / 2, x + bw / 2, y + 0.025, y + 0.025 + bh, 0.05, d - 0.05, 0.01); } }
  function extinguisher() { cyl('paint', 0xb01818, 0.08, 0, 0.75, 1.3, 0.1, 14); cyl('metal', 0x2a2a2a, 0.03, 0, 1.3, 1.38, 0.1, 8); box('metal', 0x333333, -0.05, 0.05, 0.95, 1.05, 0, 0.02, { tess: false }); rod('rubber', 0x111111, 0.012, [0.03, 1.34, 0.1], [0.12, 1.0, 0.16], 6); }
  function poster(k, x, y, z, ry, s) { s = s || 1; push(x, y, z, ry); cb('plain', 0x101010, -0.37 * s, 0.37 * s, -0.52 * s, 0.52 * s, -0.02, 0.0, 0.006); quadAt('board', 0xffffff, 0.68 * s, 0.96 * s, 0, 0, 0.002, 0, cell('poster' + (k % 6)), { emit: true }); pop(); }
  function cable(points, r, c) { const curve = new THREE.CatmullRomCurve3(points.map(p => new V3(...p))); const g = new THREE.TubeGeometry(curve, Math.max(8, points.length * 6), r || 0.018, 6, false); add(g, 'rubber', c || 0x121213); }
  function lamp(x, y, z, room, c, i) { cb('metal', 0x1c1c1e, x - 0.08, x + 0.08, y - 0.06, y + 0.06, z - 0.08, z + 0.08, 0.02); box('glow', c || 0xffe2b0, x - 0.06, x + 0.06, y - 0.064, y - 0.06, z - 0.06, z + 0.06, { emit: true, tess: false }); L(room, x, y - 0.2, z, c || WARM, i || 0.6, 1.6, { down: true }); }

  // ---- THE STAGE: the prompt desk (stage left), the prop tables, the quick-change booths, road cases, cable, the ghost light
  ROOM = R.stage; ZONE = 'stage';
  inFrame(-11.4, 0, 2.62, 0, () => {                               // down stage left against the proscenium wall, out of the attic's lane (its stored face at x −11.0, from z 3.0)
    cb('ply', 0x1d1d1f, -0.9, 0.9, 0, 0.98, -0.35, 0.35, 0.012);                                         // the desk
    const top = new THREE.BoxGeometry(1.9, 0.04, 0.8); top.rotateX(0.18); top.translate(0, 1.04, 0.02); add(top, 'ply', 0x2a2a2c);
    cb('metal', 0x18181a, -0.85, 0.85, 1.12, 1.62, -0.42, -0.36, 0.01);                                   // the monitor bridge
    quadAt('board', 0xffffff, 0.5, 0.3, -0.5, 1.38, -0.355, 0, cell('monitor'), { emit: true }); quadAt('board', 0xffffff, 0.5, 0.3, 0.05, 1.38, -0.355, 0, cell('monitor2'), { emit: true });
    quadAt('board', 0xffffff, 0.24, 0.2, 0.6, 1.42, -0.355, 0, cell('rackpanel'), { emit: true });
    quadAt('board', 0xffffff, 0.42, 0.3, -0.3, 1.068, 0.04, 0, cell('script'), { emit: true, tilt: -PI / 2 + 0.18 });   // the prompt book, open
    quadAt('board', 0xffffff, 0.36, 0.22, 0.55, 0.62, 0.352, 0, cell('cuelights'), { emit: true });     // the cue-light station on its face
    cyl('metal', 0x1a1a1a, 0.012, 0.75, 1.05, 1.4, 0.2, 6); rod('metal', 0x1a1a1a, 0.01, [0.75, 1.4, 0.2], [0.55, 1.45, 0.05], 6); cb('metal', 0x1a1a1a, 0.48, 0.62, 1.4, 1.46, -0.02, 0.1, 0.01);   // the gooseneck lamp
    box('glow', 0x6a80ff, 0.5, 0.6, 1.395, 1.4, 0.0, 0.08, { emit: true, tess: false });
    cyl('plain', 0x111111, 0.08, -0.7, 1.07, 1.1, 0.15, 12); rod('plain', 0x222222, 0.01, [-0.7, 1.1, 0.15], [-0.62, 1.22, 0.1], 4);   // the headset on its hook
    cyl('plain', 0xf0ece0, 0.04, 0.3, 1.06, 1.16, 0.25, 10);                                              // a coffee cup
  });   // (a standing desk: a stool would stand in the attic's lane, z 3.0 up)
  inFrame(-12.6, 0, 15.3, 0, () => { table(1.6, 0.9, 0.9, 'ply', 0x1a1a1c, 0x222222); quadAt('board', 0xffffff, 1.5, 0.8, 0, 0.902, 0, 0, cell('tapeplan'), { emit: true, tilt: -PI / 2 });   // the stage-left prop table, upstage of the attic's lane
    for (let k = 0; k < 5; k++) cb('ply', pick(PAL), -0.6 + k * 0.3, -0.48 + k * 0.3, 0.9, 0.9 + rr(0.05, 0.2), -0.25, -0.05, 0.01); lamp(0, 1.6, -0.1, R.stage, 0x8aa0ff, 0.5); rod('metal', 0x1a1a1a, 0.01, [0, 0.9, -0.4], [0, 1.6, -0.1], 6); });
  ROOM = R.side; for (const z of [5.0, 11.0]) inFrame(19.45, 0, z, -PI / 2, () => { table(1.6, 0.9, 0.9, 'ply', 0x1a1a1c, 0x222222); quadAt('board', 0xffffff, 1.5, 0.8, 0, 0.902, 0, 0, cell('tapeplan'), { emit: true, tilt: -PI / 2 });   // stage right's, in the side stage past its bay
    for (let k = 0; k < 4; k++) cb('ply', pick(PAL), -0.55 + k * 0.32, -0.42 + k * 0.32, 0.9, 0.9 + rr(0.05, 0.25), -0.2, 0.05, 0.01); cyl('glass', 0xc8a040, 0.07, 0.45, 0.9, 1.2, 0.2, 10); lamp(0, 1.7, -0.1, R.side, 0x8aa0ff, 0.5); }); ROOM = R.stage;
  inFrame(11.9, 0, 15.65, 0, () => roadcase(1.2, 0.8, 0.6, 0x1c1c1e, 0xf0f0f0));
  ROOM = R.side; inFrame(26.6, 0, 14.6, 0, () => roadcase(1.0, 1.1, 0.6, 0x24242a, 0xe0c040)); ROOM = R.stage;
  inFrame(-15.6, 0, 2.27, 0, () => { extinguisher(); });
  inFrame(15.4, 0, 2.4, 0, () => { // the ghost light, parked
    cyl('metal', 0x2a2a2a, 0.22, 0, 0, 0.04, 0, 12); rod('metal', 0x2a2a2a, 0.018, [0, 0.04, 0], [0, 1.7, 0], 8); ball('glow', 0xffe6b8, 0.06, 0, 1.82, 0, { emit: true });
    for (let k = 0; k < 6; k++) { const a = k * PI / 3; rod('metal', 0x2a2a2a, 0.004, [Math.cos(a) * 0.1, 1.72, Math.sin(a) * 0.1], [Math.cos(a) * 0.1, 1.95, Math.sin(a) * 0.1], 4); } L(R.stage, 15.4, 1.8, 2.4, WARM, 0.5, 2.2); });
  cable([[-12.1, 0.02, 2.4], [-14.0, 0.02, 2.33], [-16.0, 0.02, 2.36], [-16.5, 0.02, 2.6]], 0.016); cable([[-16.5, 0.02, 13.6], [-15.6, 0.02, 15.7], [-12.0, 0.02, 15.95], [-8.0, 0.02, 15.95]], 0.02);   // round the lanes, along the walls
  cable([[12.4, 0.02, 2.36], [14.5, 0.02, 2.4], [16.2, 0.02, 2.34]], 0.022); cable([[16.4, 0.02, 15.95], [14.0, 0.02, 15.95], [9.0, 0.02, 15.9]], 0.016);
  sign('QUIET PLEASE', 0.16, -15.0, 2.9, 16.08, PI, 'quiet', 5.2); sign('QUIET PLEASE', 0.16, 15.0, 2.9, 16.08, PI, 'quiet', 5.2);
  sign('SL', 0.5, -16.68, 7.4, 9.0, PI / 2, 'white', 1.3); sign('SR', 0.5, 16.68, 10.5, 15.4, -PI / 2, 'white', 1.3);
  sign('PASS DOOR · HOUSE', 0.13, -14.0, 2.75, 2.27, 0, 'way', 6.5); sign('PASS DOOR · HOUSE', 0.13, 14.0, 2.75, 2.27, 0, 'way', 6.5);

  // ---- THE CROSSOVER: the call board, extinguishers, signs, posters, a line of cases along the wall
  ROOM = R.xover;
  push(-24.0, 0, 18.64, PI); cb('wood', 0x5a3a22, -0.9, 0.9, 1.0, 2.2, -0.03, 0, 0.01); quadAt('board', 0xffffff, 1.7, 1.1, 0, 1.6, 0.002 - 0.03 + 0.03, 0, cell('callboard'), { emit: false }); pop();
  sign('CALL BOARD', 0.14, -24.0, 2.38, 18.62, PI, 'way', 4.0);
  poster(0, -20.0, 1.6, 16.72, 0); poster(1, -27.0, 1.6, 16.72, 0); poster(2, 20.5, 1.6, 18.64, PI); poster(3, 24.0, 1.6, 18.64, PI);
  for (const [x, z, ry] of [[-28.6, 18.64, PI], [12.6, 16.72, 0], [-12.6, 16.72, 0]]) inFrame(x, 0, z, ry, () => extinguisher());
  sign('← STAGE LEFT · DRESSING ROOMS', 0.14, -21.0, 2.7, 16.72, 0, 'way', 10.5); sign('STAGE RIGHT · STAGE DOOR →', 0.14, 21.0, 2.7, 18.64, PI, 'way', 10.0);
  sign('REAR STAGE · SCENE DOCK', 0.2, 0, S.backOpen.h + 0.4, 16.74, 0, 'warn', 7.0);
  // ---- THE REAR STAGE AND SCENE DOCK: its middle kept clear (x ±7, Beetlejuice's house wagon parks there); the two dock doors
  // in its back wall (one rolled up onto the trailer, one shut); road cases, the genie lift, pipe and weight in the strips each side
  ROOM = R.dock; const DZ = S.rear.z1;
  for (const [x0, x1, open] of [[-6.5, -2.9, true], [2.9, 6.5, false]]) {
    cb('metal', 0x5a5d62, x0 - 0.25, x1 + 0.25, 5.8, 6.5, DZ - 0.3, DZ, 0.03);                                 // the coil's hood
    for (const x of [x0 - 0.12, x1 + 0.02]) box('steel', 0x6a6d72, x, x + 0.1, 0, 5.8, DZ - 0.15, DZ, { tess: false });   // the guides
    if (open) box('shutter', 0x8a8e92, x0, x1, 5.55, 5.8, DZ - 0.13, DZ - 0.03);                                    // rolled up: its bottom bar shows
    else { box('shutter', 0x8a8e92, x0, x1, 0.02, 5.8, DZ - 0.11, DZ - 0.05); box('steel', 0x2a2a2a, x0, x1, 0, 0.06, DZ - 0.13, DZ - 0.03, { tess: false }); }
    box('steel', 0x4a4c50, x0, x1, -0.01, 0.006, DZ - 0.45, DZ, { tess: false });                              // the dock plate / leveler lip
    sign(open ? 'DOCK 1' : 'DOCK 2', 0.25, (x0 + x1) / 2, 6.9, DZ - 0.01, PI, 'warn', 3.2);
    for (const x of [x0 + 0.05, x1 - 0.05]) for (let y = 0.15; y < 1.2; y += 0.12) box('plain', (y * 8 | 0) % 2 ? 0x111111 : 0xe0b020, x - 0.03, x + 0.03, y, y + 0.06, DZ - 0.15, DZ - 0.13, { tess: false });   // the hazard stripes
  }
  const caseCols = [0x1c1c1e, 0x26262c, 0x1a2a40, 0x3a1a1a, 0x1c1c1e];
  for (let k = 0; k < 8; k++) inFrame(-8.0, 0, 19.6 + k * 1.3, PI / 2, () => roadcase(1.1, rr(0.7, 1.2), 0.7, pick(caseCols), pick([0xf0f0f0, 0xe0c040, 0xd84040])));
  for (let k = 0; k < 5; k++) inFrame(8.3 + (k % 2) * 0.95, 0, 22.4 + Math.floor(k / 2) * 1.2, PI / 2, () => roadcase(0.9, rr(0.6, 1.4), 0.7, pick(caseCols), 0xf0f0f0));
  inFrame(8.7, 0, 19.9, PI / 2, () => {                              // the genie lift: base on outriggers, the mast, the basket
    cb('paint', 0xc8a018, -0.4, 0.4, 0.1, 0.55, -0.6, 0.6, 0.02); for (const s of [-1, 1]) box('steel', 0x2a2a2a, -1.0, 1.0, 0.04, 0.1, s * 0.5 - 0.04, s * 0.5 + 0.04, { tess: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl('rubber', 0x222222, 0.06, sx * 0.3, 0.0, 0.12, sz * 0.5, 10);
    cb('metal', 0xb8b8b0, -0.12, 0.12, 0.55, 2.6, -0.1, 0.1, 0.01); cb('paint', 0xc8a018, -0.35, 0.35, 2.3, 2.4, -0.38, 0.38, 0.01);
    for (const [a, b] of [[[-0.35, 2.4, -0.38], [-0.35, 3.4, -0.38]], [[0.35, 2.4, -0.38], [0.35, 3.4, -0.38]], [[-0.35, 2.4, 0.38], [-0.35, 3.4, 0.38]], [[0.35, 2.4, 0.38], [0.35, 3.4, 0.38]]]) rod('metal', 0xc8a018, 0.015, a, b, 6);
    box('paint', 0xc8a018, -0.36, 0.36, 3.38, 3.42, -0.39, 0.39, { tess: false }); });
  inFrame(-10.0, 0, 24.5, PI / 2, () => {                             // the pipe rack against the west wall: uprights, cantilever arms, pipe
    for (const x of [-3.5, -1.2, 1.2, 3.5]) { box('steel', 0x2a5a8a, x - 0.06, x + 0.06, 0, 3.2, 0.08, 0.18, { tess: false }); for (let y = 0.6; y < 3.1; y += 0.6) box('steel', 0x2a5a8a, x - 0.04, x + 0.04, y, y + 0.06, 0.18, 0.9, { tess: false }); }
    for (let y = 0.66; y < 3.1; y += 0.6) for (let k = 0; k < 5; k++) rod('metal', 0x9a9a96, 0.024, [-4.0, y + 0.03, 0.3 + k * 0.12], [4.0, y + 0.03, 0.3 + k * 0.12], 8); });
  for (let k = 0; k < 2; k++) inFrame(8.7, 0, 28.4 + k * 1.15, 0, () => {   // counterweight bricks on pallets
    box('wood', 0x9a7a4a, -0.55, 0.55, 0, 0.12, -0.45, 0.45); for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) cb('metal', 0x4a4c50, -0.5, 0.5, 0.12 + r * 0.06, 0.18 + r * 0.06, -0.42 + c * 0.42, 0.0 + c * 0.42, 0.006); });
  inFrame(-8.6, 0, 30.3, PI, () => { box('metal', 0xd02020, -0.35, 0.35, 0.05, 0.12, -0.6, 0.6, { tess: false }); rod('metal', 0x1a1a1a, 0.02, [0, 0.12, 0.6], [0, 1.1, 0.75], 6); });   // the pallet jack
  for (const x of [-9.95, 9.95]) for (const z of [20.0, 26.0]) cb('steel', 0xd2a516, x - 0.05, x + 0.05, 0, 1.2, z - 0.15, z + 0.15, 0.01);
  for (const [x, z] of [[-6, 20.5], [6, 20.5], [-6, 25.5], [6, 25.5], [-6, 30.0], [6, 30.0]]) { cb('metal', 0x2c2d30, x - 0.35, x + 0.35, S.rear.h - 0.3, S.rear.h - 0.05, z - 0.35, z + 0.35, 0.05); box('glow', 0xfff4e0, x - 0.28, x + 0.28, S.rear.h - 0.305, S.rear.h - 0.3, z - 0.28, z + 0.28, { emit: true, tess: false }); }
  sign('LOAD IN · LOAD OUT', 0.22, 0, 7.4, DZ - 0.01, PI, 'warn', 6.5);
  sign('WAGON PARK · KEEP CLEAR', 0.22, 0, 2.2, DZ - 0.01, PI, 'warn', 7.5);
  // ---- THE SIDE STAGE: a wagon, flats in their rack, a stair unit, the work lights
  ROOM = R.side;
  inFrame(24.6, 0, 8.5, 0, () => { cb('ply', 0x2a2a2c, -3.0, 3.0, 0.12, 0.45, -2.0, 2.0, 0.02); for (const x of [-2.7, 0, 2.7]) for (const z of [-1.7, 1.7]) cyl('rubber', 0x222222, 0.07, x, 0, 0.12, z, 10);
    box('paint', 0x5a4a3a, -2.9, 2.9, 0.45, 4.2, 1.85, 1.98); box('wood', 0x7a5a3a, -2.0, -0.6, 0.45, 2.6, 1.83, 1.85, { tess: false }); box('glass', 0xa0b8c8, 0.6, 2.0, 1.5, 2.8, 1.83, 1.85, { emit: true, tess: false }); });
  inFrame(27.8, 0, 9.0, -PI / 2, () => { for (let k = 0; k < 9; k++) { const z = -0.1 - k * 0.12; box('hessian', pick([0xc8b898, 0xb8a888, 0xd0c0a0, 0x6a7a5a]), -2.2 + rr(0, 0.4), 2.0 - rr(0, 0.3), 0.05, 4.8 - rr(0, 0.6), z - 0.03, z); }
    for (const x of [-2.4, 2.4]) box('steel', 0x2a2a2a, x - 0.04, x + 0.04, 0, 2.0, -1.3, 0, { tess: false }); });
  inFrame(20.0, 0, 14.6, 0, () => { for (let k = 0; k < 6; k++) cb('ply', 0x2a2a2c, -0.6, 0.6, 0, 0.2 * (k + 1), -0.6 + k * 0.25, -0.35 + k * 0.25, 0.01); });
  for (const [x, z] of [[20.5, 5], [26, 5], [20.5, 11], [26, 11], [23, 15]]) { cb('metal', 0x2c2d30, x - 0.35, x + 0.35, 8.7, 8.95, z - 0.35, z + 0.35, 0.05); box('glow', 0xfff4e0, x - 0.28, x + 0.28, 8.695, 8.7, z - 0.28, z + 0.28, { emit: true, tess: false }); }
  sign('SIDE STAGE · KEEP CLEAR', 0.2, 23.2, 3.0, 2.22, 0, 'warn', 7.0);

  // ---- THE ROOMS' FITTINGS
  ZONE = 'back';
  // the principals' dressing rooms: two mirror places on the outside wall, a rail, a small sofa, a basin, a star on the door side
  for (const k of ['prin1', 'prin2', 'prin3', 'prin4']) {
    const r = R[k], [, , y0, , z0, z1] = r.box, zc = (z0 + z1) / 2, big = z1 - z0 > 3; ROOM = r;
    inFrame(-29.2, y0, zc, PI / 2, () => { for (const x of big ? [-0.75, 0.75] : [0]) inFrame(x, 0, 0, 0, () => mirrorStation(1.35, r)); });
    if (big) inFrame(-27.75, y0, z1 - 0.32, PI, () => rack(1.7, 6, PAL)); else inFrame(-27.0, y0, z0 + 0.32, 0, () => rack(1.4, 5, PAL));
    if (big) inFrame(-27.6, y0, z0 + 0.5, 0, () => sofa(1.5, pick([0x8a3a48, 0x3a5a7a, 0x7a5a3a])));
    inFrame(-26.95, y0, z1 - 0.3, PI, () => { cb('paint', 0xe8e6e0, -0.3, 0.3, 0.6, 0.85, -0.25, 0.25, 0.02); cyl('metal', 0xc0c0c0, 0.015, 0, 0.85, 1.05, -0.15, 6); box('glass', 0x9fb3c0, -0.28, 0.28, 1.15, 1.75, -0.3, -0.29, { emit: true, tess: false }); });
    poster(k.charCodeAt(4), -28.0, y0 + 1.8, z1 - 0.02, PI, 0.7);
  }
  // the chorus rooms: a long counter of places along the back wall, racks down the middle, lockers
  for (const k of ['chorusW', 'chorusM']) {
    const r = R[k], [x0, x1, y0, , z0, z1] = r.box, xc = (x0 + x1) / 2, n = 5, w = 1.36; ROOM = r;
    inFrame(xc, y0, z1, PI, () => { for (let i = 0; i < n; i++) inFrame(-(n - 1) * w / 2 + i * w, 0, 0, 0, () => mirrorStation(w - 0.04, r, { noChair: i % 2 === 1 })); });
    inFrame(xc, y0, (z0 + z1) / 2 - 0.4, 0, () => rack(4.6, 16, k === 'chorusW' ? [0x8a1f2b, 0xd8b0c0, 0x5a2a6a, 0xc9a227, 0xf0e0d0, 0x3a6a8a] : [0x202020, 0x3a3a4a, 0x5a4a3a, 0x1f3f7a, 0x6a6a6a, 0x8a6a4a]));
    inFrame(x0 + 0.02, y0, z0 + 0.4 + 8 * 0.32, PI / 2, () => lockers(8, k === 'chorusW' ? 0x6a5a7a : 0x5a6a7a));
    poster(k === 'chorusW' ? 4 : 5, xc + 2.0, y0 + 1.7, z0 + 0.02, 0, 0.8);
  }
  // wigs: two places, the wig heads on their shelves, the drying cabinet
  { const r = R.wigs, [, , y0, , z0, z1] = r.box; ROOM = r;
    inFrame(-21.0, y0, z1, PI, () => { for (const x of [-0.6, 0.6]) inFrame(x, 0, 0, 0, () => mirrorStation(1.15, r, { noChair: x > 0 })); });
    inFrame(-17.51, y0, 15.1, -PI / 2, () => { shelves(2.4, 2.0, 0.4, 3); for (let s = 0; s < 3; s++) for (let i = 0; i < 5; i++) { const x = -1.0 + i * 0.5, y = 0.13 + (s + 1) * (2.0 - 0.12) / 3 - 0.62; cyl('plain', 0xd8d0c0, 0.03, x, y, y + 0.18, 0.2, 6); ball('plain', 0xe8dccb, 0.1, x, y + 0.28, 0.2); const hc = pick([0x3a2a1a, 0x8a5a2a, 0xd8c080, 0x1a1a1a, 0xa03a2a, 0x6a6a6a]); const hg = new THREE.SphereGeometry(0.115, 10, 8, 0, 2 * PI, 0, PI * 0.62); hg.translate(x, y + 0.29, 0.185); add(hg, 'fabric', hc); } });
    inFrame(-22.9, y0, z0 + 0.4, 0, () => { cb('steel', 0xd8d8d0, -0.45, 0.45, 0, 1.9, -0.32, 0.32, 0.02); box('glass', 0x9fb3c0, -0.35, 0.35, 0.6, 1.7, 0.32, 0.33, { emit: true, tess: false }); }); }
  // wardrobe: sewing tables, a cutting table, racks, the laundry, dress forms, bolts of cloth
  { const r = R.wardrobe, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    for (const x of [15.0, 17.2, 19.4]) inFrame(x, y0, z1 - 0.45, PI, () => { table(1.2, 0.7, 0.76, 'cherry', 0x8a6a4a); cb('paint', 0xe8e4da, -0.25, 0.2, 0.76, 0.98, -0.15, 0.15, 0.03); cb('paint', 0xe8e4da, -0.25, -0.12, 0.76, 1.08, -0.15, 0.15, 0.02); cb('paint', 0xe8e4da, -0.25, 0.25, 1.02, 1.1, -0.15, 0.05, 0.02); cyl('metal', 0xb0b0b0, 0.01, 0.1, 0.9, 1.02, -0.05, 6); lamp(0, 1.5, 0, r, WARM, 0.4); inFrame(0, 0, 0.75, PI, () => chair(0x3a3a3a)); });
    inFrame(17.0, y0, 23.5, 0, () => { table(2.6, 1.2, 0.92, 'ply', 0xd8c8a8); for (let k = 0; k < 3; k++) cb('fabric', pick(PAL), -1.0 + k * 0.7, -0.5 + k * 0.7, 0.92, 0.95, -0.4, 0.3, 0.01); });
    inFrame(x1 - 0.35, y0, 22.5, -PI / 2, () => rack(3.2, 12, PAL)); inFrame(x1 - 0.35, y0, 26.3, -PI / 2, () => rack(2.6, 10, PAL));
    inFrame(x0 + 0.4, y0, 25.8, PI / 2, () => { for (const x of [-0.35, 0.35]) { cb('paint', 0xe8e8e4, x - 0.3, x + 0.3, 0, 0.85, -0.3, 0.3, 0.02); cb('paint', 0xe8e8e4, x - 0.3, x + 0.3, 0.86, 1.71, -0.3, 0.3, 0.02); for (const y of [0.42, 1.28]) { const g = new THREE.CircleGeometry(0.18, 18); g.translate(x, y, 0.302); add(g, 'glass', 0x404850, { emit: true }); } } });
    for (const [x, z] of [[19.8, 20.2], [15.0, 20.4]]) inFrame(x, y0, z, rr(0, 3), () => { cyl('metal', 0x2a2a2a, 0.15, 0, 0, 0.03, 0, 10); rod('metal', 0x2a2a2a, 0.015, [0, 0.03, 0], [0, 1.0, 0], 6); const tor = new THREE.SphereGeometry(0.2, 14, 10); tor.scale(1, 1.6, 0.75); tor.translate(0, 1.3, 0); add(tor, 'hessian', 0xd8c8a8); });
    inFrame(x0 + 0.02, y0, 20.6, PI / 2, () => { shelves(2.4, 2.1, 0.45, 4); for (let s = 1; s < 5; s++) for (let i = 0; i < 7; i++) { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.42, 10); g.rotateX(PI / 2); g.translate(-1.05 + i * 0.32, 0.1 + s * 0.495 - 0.4, 0.23); add(g, 'fabric', pick(PAL)); } });
    inFrame(15.2, y0, 25.0, 0.4, () => { const g = new THREE.BoxGeometry(1.3, 0.03, 0.36); g.translate(0, 0.86, 0); add(g, 'fabric', 0xe0e0e8); for (const s of [-1, 1]) rod('metal', 0x6a6a6a, 0.01, [s * 0.4, 0, 0], [-s * 0.3, 0.86, 0], 4); cb('metal', 0xc0c0c0, 0.35, 0.55, 0.88, 0.98, -0.07, 0.07, 0.02); }); }
  // the production office: desks with screens, a long table, the load-in whiteboard, a printer, shelves
  { const r = R.office, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    for (const x of [22.2, 24.2]) inFrame(x, y0, z1 - 0.45, PI, () => { table(1.6, 0.8, 0.74, 'cherry', 0x6a4a32); cb('plain', 0x111111, -0.3, 0.3, 0.98, 1.34, -0.3, -0.27, 0.005); quadAt('board', 0xffffff, 0.56, 0.32, 0, 1.16, -0.268, 0, cell(pick(['monitor', 'whiteboard', 'rackpanel'])), { emit: true }); cyl('metal', 0x111111, 0.02, 0, 0.74, 0.98, -0.29, 6);
      cb('plain', 0x1a1a1a, -0.22, 0.22, 0.74, 0.76, -0.05, 0.1, 0.004); cyl('plain', 0xe8e4dc, 0.04, 0.5, 0.74, 0.84, 0.1, 10); inFrame(0, 0, 0.7, PI, () => chair(0x2a2a3a, { mat: 'fabric' })); });
    inFrame(23.2, y0, 23.0, 0, () => { table(2.4, 1.0, 0.74, 'cherry', 0x6a4a32); for (const x of [-0.8, 0, 0.8]) for (const s of [-1, 1]) inFrame(x, 0, s * 0.75, s > 0 ? PI : 0, () => chair(0x2a2a3a, { mat: 'fabric' })); for (let k = 0; k < 4; k++) quadAt('board', 0xffffff, 0.21, 0.29, -0.9 + k * 0.55, 0.743, rr(-0.2, 0.2), 0, cell('script'), { emit: true, tilt: -PI / 2 }); });
    push(x1, y0 + 1.5, 23.0, -PI / 2); cb('plain', 0xc0c0c0, -1.1, 1.1, -0.65, 0.65, -0.03, 0, 0.01); quadAt('board', 0xffffff, 2.1, 1.2, 0, 0, 0.002, 0, cell('whiteboard')); pop();
    inFrame(x0 + 0.02, y0, 20.0, PI / 2, () => { shelves(1.8, 2.0, 0.4, 4); boxesOn(1.8, 2.0, 0.4, 8); });
    inFrame(x0 + 0.4, y0, 26.8, PI / 2, () => { cb('paint', 0xd8d8d4, -0.3, 0.3, 0, 0.75, -0.25, 0.25, 0.02); cb('plain', 0x3a3a3c, -0.28, 0.28, 0.75, 1.0, -0.24, 0.24, 0.03); }); }
  // the band room: chairs and stands, cases, an upright piano, lockers
  { const r = R.band, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    inFrame(x1 - 0.35, y0, 23.5, -PI / 2, () => { cb('cherry', 0x2a1810, -0.75, 0.75, 0, 1.3, -0.3, 0.3, 0.02); box('plain', 0xf0ece0, -0.7, 0.7, 0.72, 0.75, 0.3, 0.45, { tess: false }); for (let k = 0; k < 14; k++) box('plain', 0x111111, -0.68 + k * 0.1, -0.64 + k * 0.1, 0.75, 0.77, 0.33, 0.43, { tess: false }); });
    for (let k = 0; k < 6; k++) inFrame(x0 + 0.8 + (k % 3) * 1.0, y0, 21.3 + Math.floor(k / 3) * 1.6, PI, () => { chair(0x1a1a1a); rod('metal', 0x1a1a1a, 0.01, [0, 0, -0.6], [0, 1.1, -0.6], 6); cb('metal', 0x1a1a1a, -0.25, 0.25, 1.05, 1.4, -0.62, -0.6, 0.005); });
    for (let k = 0; k < 5; k++) inFrame(x0 + 0.5 + k * 0.7, y0, z1 - 0.5, PI, () => { const h = rr(0.6, 1.2); cb('leather', pick([0x1a1a1a, 0x3a2a1a, 0x2a1a2a]), -0.22, 0.22, 0, h, -0.15, 0.15, 0.06); });
    inFrame(x0 + 0.02, y0, z0 + 0.4 + 5 * 0.32, PI / 2, () => lockers(5, 0x4a4a5a)); }
  // the green room: sofas round a rug, a coffee table, the kitchenette, the relay screen, a table, a plant
  { const r = R.green, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    box('fabric', 0x7a4a3a, 17.8, 21.8, 0.0, 0.012, 22.0, 25.6, { rep: 0.8 });
    inFrame(19.8, y0, 22.3, 0, () => sofa(2.2, 0x6a88a8)); inFrame(19.8, y0, 25.3, PI, () => sofa(2.2, 0xa86a4a));
    inFrame(19.8, y0, 23.8, 0, () => { table(1.2, 0.6, 0.42, 'cherry', 0x4a2a18, 0x2a1a10); cyl('plain', 0xe8e4dc, 0.04, 0.3, 0.42, 0.52, 0.1, 10); quadAt('board', 0xffffff, 0.21, 0.29, -0.3, 0.423, 0, 0.4, cell('poster2'), { emit: true, tilt: -PI / 2 }); });
    inFrame(x0 + 0.02, y0, 24.0, -PI / 2, () => {   // the kitchenette (turned so its −z is the room)
      cb('paint', 0xe0dcd0, -1.8, 1.8, 0, 0.88, -0.6, 0, 0.01); cb('cherry', 0x4a3a2a, -1.85, 1.85, 0.88, 0.92, -0.62, 0.02, 0.01); box('metal', 0xc0c0c0, -0.4, 0.2, 0.9, 0.925, -0.5, -0.1, { tess: false });
      cb('paint', 0xe0dcd0, -1.8, 1.8, 1.45, 2.15, -0.35, 0, 0.01); cb('steel', 0xd8d8d4, 1.9, 2.6, 0, 1.85, -0.65, 0.0, 0.02);   // the wall cupboards, the fridge
      cb('plain', 0x2a2a2a, -1.5, -1.0, 0.92, 1.22, -0.5, -0.15, 0.02); cb('plain', 0x1a1a1a, 0.6, 0.85, 0.92, 1.3, -0.45, -0.2, 0.02); for (let k = 0; k < 5; k++) cyl('plain', pick([0xf0ece0, 0xc04040, 0x3a6aa0]), 0.04, 1.0 + k * 0.12, 0.92, 1.02, -0.2, 10); });
    push(19.8, 1.55, z1 - 0.03, PI); cb('plain', 0x0a0a0a, -0.75, 0.75, -0.45, 0.45, -0.04, 0, 0.01); quadAt('board', 0xffffff, 1.42, 0.82, 0, 0, 0.002, 0, cell('monitor'), { emit: true }); pop();
    inFrame(20.9, y0, 20.3, 0, () => { table(1.1, 1.1, 0.74, 'cherry', 0x5a3a22); for (const a of [0, PI / 2, PI, -PI / 2]) inFrame(Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75, a + PI, () => chair(0x6a3a2a)); });
    inFrame(x1 - 0.5, y0, z1 - 0.5, 0, () => { cyl('paint', 0x6a4a3a, 0.2, 0, 0, 0.45, 0, 14); for (let k = 0; k < 9; k++) ball('fabric', pick([0x2a5a2a, 0x3a6a2a, 0x2a4a22]), rr(0.12, 0.22), rr(-0.2, 0.2), rr(0.6, 1.3), rr(-0.2, 0.2)); });
    poster(0, x1 - 0.02, 1.6, 21.0, -PI / 2); poster(3, x1 - 0.02, 1.6, 26.5, -PI / 2); poster(5, 18.4, 1.6, z0 + 0.02, 0); }
  // the stage door: the doorman's booth (its window onto the way in), the sign-in board, the call board, the mail, a bench
  { const r = R.stagedoor, [x0, x1, y0, y1, z0, z1] = r.box; ROOM = r; const bx1 = 25.0, bz0 = 24.6;
    box('block', 0xcfd3d6, bx1 - 0.1, bx1, 0, 0.95, bz0, z1); box('block', 0xcfd3d6, bx1 - 0.1, bx1, 2.25, y1, bz0, z1); box('block', 0xcfd3d6, bx1 - 0.1, bx1, 0.95, 2.25, bz0, 25.2); box('block', 0xcfd3d6, bx1 - 0.1, bx1, 0.95, 2.25, 27.6, z1);
    box('glass', 0x9fb8c8, bx1 - 0.06, bx1 - 0.04, 0.95, 2.25, 25.2, 27.6, { tess: false }); cb('cherry', 0x5a3a22, bx1 - 0.3, bx1 + 0.3, 0.95, 1.0, 25.2, 27.6, 0.01);   // the window and its counter through it
    box('block', 0xcfd3d6, x0, 23.6, 0, y1, bz0, bz0 + 0.1); box('block', 0xcfd3d6, 23.6, bx1, 2.2, y1, bz0, bz0 + 0.1);   // its front wall, a way in
    quadAt('board', 0xffffff, 0.3, 0.2, bx1 + 0.15, 1.002, 26.4, 0, cell('signin'), { emit: true, tilt: -PI / 2 });   // the sign-in book on the counter
    inFrame(23.8, 0, 26.4, -PI / 2, () => { table(1.6, 0.6, 0.75, 'cherry', 0x5a3a22); quadAt('board', 0xffffff, 0.4, 0.26, -0.3, 1.0, -0.25, 0, cell('monitor'), { emit: true }); quadAt('board', 0xffffff, 0.4, 0.26, 0.2, 1.0, -0.25, 0, cell('monitor2'), { emit: true }); cb('plain', 0x111111, -0.55, 0.45, 0.75, 1.15, -0.3, -0.26, 0.004); inFrame(0, 0, 0.6, PI, () => chair(0x2a2a2a, { mat: 'leather' })); });
    lamp(23.8, 2.9, 26.4, r, WARM, 0.6);
    push(x1, 1.45, 23.4, -PI / 2); cb('plain', 0xb8b8b8, -0.8, 0.8, -0.8, 0.8, -0.03, 0, 0.01); quadAt('board', 0xffffff, 1.5, 1.5, 0, 0, 0.002, 0, cell('signin'), { emit: false }); pop();
    push(x1, 1.5, 20.5, -PI / 2); cb('wood', 0x5a3a22, -0.85, 0.85, -0.55, 0.55, -0.03, 0, 0.01); quadAt('board', 0xffffff, 1.6, 1.0, 0, 0, 0.002, 0, cell('callboard')); pop();
    sign('SIGN IN', 0.14, x1 - 0.01, 2.4, 23.4, -PI / 2, 'way', 3.2);
    inFrame(x0 + 0.02, 0, 21.2, PI / 2, () => { for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 6; c++) cb('ply', 0xb89870, -1.0 + c * 0.34, -0.7 + c * 0.34, 1.0 + r2 * 0.26, 1.24 + r2 * 0.26, 0.0, 0.32, 0.004); });   // the mail cubbies
    inFrame(28.75, 0, 22.4, -PI / 2, () => { cb('wood', 0x6a4a2a, -0.9, 0.9, 0.42, 0.47, -0.2, 0.2, 0.01); for (const x of [-0.8, 0.8]) cb('metal', 0x2a2a2a, x - 0.03, x + 0.03, 0, 0.42, -0.18, 0.18, 0.005); });
    poster(1, x1 - 0.02, 1.6, 26.0, -PI / 2, 0.9); sign('NO ADMITTANCE · COMPANY AND CREW ONLY', 0.12, 27.4, 2.6, z1 - 0.01, PI, 'red', 13.0); }
  // the crew room: lockers, a table, chairs, a couch, the kitchen corner, the duty board
  { const r = R.crew, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    inFrame(x0 + 0.02, 0, 19.3 + 16 * 0.32, PI / 2, () => lockers(16, 0x3a5a3a));   // (local x runs toward −z: started at the far end)
    inFrame(-19.6, 0, 23.6, 0, () => { table(2.0, 0.9, 0.74, 'ply', 0x9a8a6a); for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) inFrame(x, 0, s * 0.7, s > 0 ? PI : 0, () => chair(0x2a3a5a)); cyl('plain', 0xe8e4dc, 0.04, 0.3, 0.74, 0.84, 0.1, 10); cb('plain', 0xd8d8d0, -0.5, -0.1, 0.74, 0.76, -0.2, 0.1, 0.004); });
    inFrame(-19.6, 0, z1 - 0.5, PI, () => sofa(2.0, 0x8a8a6a, 'fabric'));
    inFrame(x1 - 0.02, 0, 21.0, PI / 2, () => { cb('paint', 0xc8c8c0, -1.0, 1.0, 0, 0.88, -0.6, 0, 0.01); cb('plain', 0x2a2a2a, -0.8, -0.3, 0.88, 1.18, -0.5, -0.15, 0.02); cb('steel', 0xd8d8d4, 1.1, 1.75, 0, 1.75, -0.65, 0, 0.02); cb('plain', 0x1a1a1a, 0.2, 0.45, 0.88, 1.25, -0.45, -0.2, 0.02); });
    push(x1 - 0.02, 1.5, 25.4, -PI / 2); cb('plain', 0xc0c0c0, -0.8, 0.8, -0.5, 0.5, -0.03, 0, 0.01); quadAt('board', 0xffffff, 1.5, 0.9, 0, 0, 0.002, 0, cell('whiteboard')); pop(); }
  // electrics: the dimmer racks, a workbench, fixtures on shelves, cable on reels, a ladder
  { const r = R.elec, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    for (let k = 0; k < 5; k++) inFrame(x0 + 0.02, 0, 20.0 + k * 0.9, PI / 2, () => { cb('steel', 0x2a2d32, -0.42, 0.42, 0.05, 2.2, 0, 0.62, 0.01); quadAt('board', 0xffffff, 0.76, 1.6, 0, 1.25, 0.625, 0, cell('dimmers'), { emit: true }); });
    L(r, x0 + 1.0, 1.4, 22.0, 0x80ffb0, 0.12, 2.0);
    inFrame(-25.9, 0, z1 - 0.4, PI, () => { table(2.6, 0.8, 0.9, 'ply', 0x8a7a5a); for (let k = 0; k < 6; k++) cb('metal', pick([0x1a1a1a, 0x2a2a2a, 0xc0c0c0, 0xd02020]), -1.1 + k * 0.4, -0.95 + k * 0.4, 0.9, 0.95 + rr(0.02, 0.1), -0.2, 0.1, 0.008); cb('plain', 0x6a6a6a, -1.3, 1.3, 1.1, 1.9, -0.42, -0.4, 0.004); lamp(0, 1.9, -0.1, r, COOL, 0.5); });
    inFrame(x1 - 0.02, 0, 22.0, -PI / 2, () => { shelves(3.0, 2.2, 0.5, 4); for (let s = 1; s < 5; s++) for (let i = 0; i < 6; i++) { const x = -1.2 + i * 0.48, y = 0.1 + s * 0.52 - 0.5; rod('metal', 0x1c1c1e, 0.09, [x, y + 0.12, 0.08], [x, y + 0.12, 0.45], 10); } });
    for (let k = 0; k < 3; k++) inFrame(-25.0 + k * 0.9, 0, 21.8, 0, () => { for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18); g.rotateX(PI / 2); g.translate(0, 0.34, s * 0.22); add(g, 'ply', 0xa07a4a); } const cg = new THREE.CylinderGeometry(0.26, 0.26, 0.42, 16); cg.rotateX(PI / 2); cg.translate(0, 0.34, 0); add(cg, 'rubber', pick([0x111111, 0x1a2a6a, 0x6a1a1a])); });
    inFrame(x1 - 0.6, 0, 26.6, 0.2, () => { for (const s of [-1, 1]) { rod('ply', 0xc8a020, 0.025, [s * 0.25, 0, -0.35], [s * 0.2, 2.2, 0], 6); rod('ply', 0xc8a020, 0.025, [s * 0.25, 0, 0.35], [s * 0.2, 2.2, 0], 6); } for (let y = 0.3; y < 2.1; y += 0.3) rod('ply', 0xc8a020, 0.015, [-0.23, y, -0.35 + y * 0.15], [0.23, y, -0.35 + y * 0.15], 4); }); }
  // the quick-change room: booths along the wall, racks, a long mirror
  { const r = R.quick, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    for (let k = 0; k < 2; k++) inFrame(x0 + 0.02, 0, z0 + 1.0 + k * 1.9, PI / 2, () => { for (const x of [-0.7, 0.7]) rod('metal', 0x2a2a2a, 0.018, [x, 0, 0], [x, 2.2, 0], 6); for (const x of [-0.7, 0.7]) rod('metal', 0x2a2a2a, 0.018, [x, 2.2, 0], [x, 2.2, 1.3], 6); rod('metal', 0x2a2a2a, 0.018, [-0.7, 2.2, 1.3], [0.7, 2.2, 1.3], 6);
      push(0.7, 0, 0.65, PI / 2); cloth('velour', 0x1e1e20, 1.3, 2.15, 0, 2.18, 0, 0.03, 0.25); pop(); box('glass', 0x9fb3c0, -0.4, 0.4, 0.5, 1.9, 0.01, 0.02, { emit: true, tess: false }); lamp(0, 2.15, 0.4, r, WARM, 0.35); inFrame(0.3, 0, 0.8, PI, () => chair(0x2a2a2a)); });
    inFrame(-25.6, 0, z1 - 0.4, PI, () => rack(1.6, 7, PAL)); }
  // the prop room: shelving round the walls, a bench, a cart, the show's props waiting
  { const r = R.props, [x0, x1, y0, , z0, z1] = r.box; ROOM = r;
    inFrame(x0 + 0.02, 0, 15.1, PI / 2, () => { shelves(2.2, 2.4, 0.5, 4); boxesOn(2.2, 2.4, 0.5, 9); });
    for (const x of [-26.8, -21.4]) inFrame(x, 0, z1 - 0.02, PI, () => { shelves(2.6, 2.4, 0.5, 4); boxesOn(2.6, 2.4, 0.5, 9); });
    inFrame(-22.6, 0, 14.75, 0, () => { table(2.2, 1.0, 0.9, 'ply', 0x1c1c1e); quadAt('board', 0xffffff, 2.0, 0.9, 0, 0.902, 0, 0, cell('tapeplan'), { emit: true, tilt: -PI / 2 }); for (let k = 0; k < 5; k++) cb('ply', pick(PAL), -0.9 + k * 0.4, -0.7 + k * 0.4, 0.9, 0.9 + rr(0.05, 0.3), -0.3, 0.1, 0.01); lamp(0, 2.2, 0, r, WARM, 0.6); });
    inFrame(-19.0, 0, 14.6, 0.3, () => { cb('steel', 0x5a5a5a, -0.45, 0.45, 0.25, 0.3, -0.3, 0.3, 0.005); cb('steel', 0x5a5a5a, -0.45, 0.45, 0.75, 0.8, -0.3, 0.3, 0.005); for (const x of [-0.42, 0.42]) for (const z of [-0.27, 0.27]) { cyl('metal', 0x5a5a5a, 0.012, x, 0.1, 0.8, z, 6); cyl('rubber', 0x222222, 0.05, x, 0, 0.1, z, 8); } }); }
  // the corridors: posters, route signs, extinguishers
  ROOM = R.slbay; sign('STAGE-LEFT BAY · KEEP CLEAR', 0.2, -20.8, 3.4, 2.41, 0, 'warn', 8.0); sign('QUICK CHANGE →', 0.14, -24.24, 2.6, 9.6, PI / 2, 'way', 5.2); inFrame(-17.4, 0, 2.6, -PI / 2, () => extinguisher());
  ROOM = R.corrW1; for (const z of [6.1, 9.9, 13.7]) poster(z | 0, -24.52, S.L1 + 1.6, z, -PI / 2, 0.8); inFrame(-24.52, S.L1, 3.2, -PI / 2, () => extinguisher());
  ROOM = R.corrR1W; sign('← DRESSING ROOMS 1–4 · WIGS', 0.13, -21.0, S.L1 + 2.35, 16.72, 0, 'way', 9.5); poster(2, -15.5, S.L1 + 1.6, 16.72, 0, 0.8);
  ROOM = R.corrR1E; sign('WARDROBE · OFFICE · BAND ROOM →', 0.13, 14.5, S.L1 + 2.35, 18.64, PI, 'way', 10.5); inFrame(28.6, S.L1, 18.64, PI, () => extinguisher());
  box('glass', 0xa8c0d0, 19.8, 27.6, S.L1 + 1.1, S.L1 + 2.7, 16.66, 16.68, { emit: true, tess: false }); cb('cherry', 0x5a3a22, 19.75, 27.65, S.L1 + 1.06, S.L1 + 1.12, 16.66, 16.86, 0.008);

  // ---- THE TRAP ROOM: posts, the traps' frames overhead, a trap lift, stored risers, cable, a bench
  ZONE = 'under'; ROOM = R.trap;
  box('conc', 0x8a877f, -16.69, 16.69, S.base - 0.06, S.base, 2.26, 16.09);
  wall('x', -16.69, 2.26, 16.09, S.base, -1.66, -1, 'block', 0x8a8a86, null, { floorY: S.base }); wall('x', 16.69, 2.26, 16.09, S.base, -1.66, 1, 'block', 0x8a8a86, null, { floorY: S.base });
  wall('z', 2.26, -16.69, 16.69, S.base, -1.66, -1, 'block', 0x8a8a86, null, { floorY: S.base }); wall('z', 16.09, -16.69, 16.69, S.base, -1.66, 1, 'block', 0x8a8a86, [[-15.0, -13.6, S.base, -1.9], [13.6, 15.0, S.base, -1.9]], { floorY: S.base });
  box('plain', 0x3a3a3c, -16.69, 16.69, -1.66, -1.62, 2.26, 16.09);
  for (let x = -12; x <= 12; x += 4) for (const z of [5.0, 9.2, 13.4]) if (!(Math.abs(x) < 3 && z > 6 && z < 12)) { cb('steel', 0x2a2c30, x - 0.1, x + 0.1, S.base, -1.66, z - 0.1, z + 0.1, 0.01); }
  for (let x = -16; x <= 16; x += 2) box('steel', 0x2a2c30, x - 0.08, x + 0.08, -1.98, -1.66, 2.3, 16.05, { tess: false });   // the deck's joists
  for (const [tx0, tx1, tz0, tz1] of [[-2.4, 2.4, 6.6, 9.0], [-2.4, 2.4, 10.2, 12.6], [-7.2, -4.8, 8.0, 10.4], [4.8, 7.2, 8.0, 10.4]]) {   // the traps, from below: their frames, the lids' undersides
    box('ply', 0xb89a6a, tx0, tx1, -1.7, -1.67, tz0, tz1); for (const z of [tz0, tz1]) box('steel', 0x6a6a6a, tx0, tx1, -1.85, -1.66, z - 0.05, z + 0.05, { tess: false }); for (const x of [tx0, tx1]) box('steel', 0x6a6a6a, x - 0.05, x + 0.05, -1.85, -1.66, tz0, tz1, { tess: false }); }
  inFrame(0, S.base, 7.8, 0, () => {                                    // the scissor lift under the centre trap
    cb('paint', 0xc8a018, -1.2, 1.2, 0, 0.3, -1.0, 1.0, 0.02); cb('ply', 0x2a2a2c, -1.2, 1.2, 1.7, 1.8, -1.0, 1.0, 0.02);
    for (const s of [-1, 1]) { rod('metal', 0x3a3a3a, 0.04, [-1.0, 0.3, s * 0.85], [1.0, 1.7, s * 0.85], 8); rod('metal', 0x3a3a3a, 0.04, [1.0, 0.3, s * 0.85], [-1.0, 1.7, s * 0.85], 8); } });
  for (let k = 0; k < 4; k++) inFrame(-11.0 + k * 2.6, S.base, 14.6, 0, () => { for (let h = 0; h < 3 + k % 2; h++) cb('ply', 0x2a2a2c, -1.1, 1.1, h * 0.22, h * 0.22 + 0.2, -0.6, 0.6, 0.01); });
  inFrame(8.0, S.base, 15.5, PI, () => { table(2.4, 0.8, 0.9, 'ply', 0x8a7a5a); for (let k = 0; k < 4; k++) cb('metal', pick([0x1a1a1a, 0xc0c0c0, 0xd02020]), -0.9 + k * 0.5, -0.7 + k * 0.5, 0.9, 1.0, -0.2, 0.1, 0.008); });
  cable([[-14.3, S.base + 0.02, 15.6], [-8, S.base + 0.02, 13.0], [-1.5, S.base + 0.02, 8.6], [-1.2, S.base + 0.3, 7.8]], 0.02);
  sign('TRAP ROOM', 0.2, -10.0, S.base + 2.0, 16.08, PI, 'room', 4.0); sign('KEEP CLEAR OF THE LIFT', 0.12, 0, S.base + 2.1, 2.27, 0, 'warn', 8.0);

  // ---- THE LANE: the trailer backed onto dock 1, the stage door's stoop, steps, canopy, rail; a dumpster, bollards
  ZONE = 'shell'; ROOM = R.lane;
  const RZo = S.rear.z1 + 0.3;
  box('steel', 0x4a4c50, -6.5, -2.9, -0.01, 0.006, S.rear.z1, RZo + 0.15, { tess: false });                   // dock 1's plate, bridging to the trailer
  inFrame(-4.7, 0, RZo + 0.15, 0, () => {
    const W = 1.3, Ltr = 14.6, Ht = 2.75;
    box('ply', 0xa08a6a, -W, W, -0.05, 0, 0, Ltr); box('sheet', 0x6e706c, -W - 0.04, -W, 0, Ht, 0, Ltr); box('sheet', 0x6e706c, W, W + 0.04, 0, Ht, 0, Ltr); box('sheet', 0x6e706c, -W - 0.04, W + 0.04, Ht, Ht + 0.06, 0, Ltr); box('sheet', 0x6e706c, -W - 0.04, W + 0.04, -0.2, Ht + 0.06, Ltr - 0.04, Ltr);
    for (let z = 0.3; z < Ltr; z += 0.3) for (const s of [-1, 1]) box('sheet', 0x7e807c, s > 0 ? W + 0.04 : -W - 0.06, s > 0 ? W + 0.06 : -W - 0.04, 0.05, Ht - 0.05, z - 0.02, z + 0.02, { tess: false });   // the side posts outside
    for (let z = 0.6; z < Ltr; z += 0.6) for (const x of [-W + 0.01, W - 0.01]) box('ply', 0x8a7a5a, x - 0.01, x + 0.01, 0.4, 1.4, z - 0.05, z + 0.05, { tess: false });   // the logistic posts inside
    box('steel', 0x2a2a2c, -W - 0.04, W + 0.04, -0.3, -0.05, 0, Ltr, { tess: false });                      // the chassis
    for (const s of [-1, 1]) box('sheet', 0x666864, s > 0 ? W + 0.06 : -W - 0.1, s > 0 ? W + 0.1 : -W - 0.06, 0, Ht, 0.03, 1.33, { tess: false });   // the rear doors swung back along its sides
    for (const z of [1.7, 3.0]) for (const s of [-1, 1]) for (const k of [0, 1]) { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 18); g.rotateZ(PI / 2); g.translate(s * (W - 0.3 - k * 0.32), S.lane + 0.5, z); add(g, 'rubber', 0x1a1a1a); }
    for (const s of [-1, 1]) { rod('metal', 0x2a2a2c, 0.05, [s * 0.8, -0.3, 12.2], [s * 0.8, S.lane + 0.06, 12.2], 8); box('metal', 0x2a2a2c, s * 0.8 - 0.15, s * 0.8 + 0.15, S.lane, S.lane + 0.05, 12.05, 12.35, { tess: false }); }
    for (const s of [-1, 1]) box('rubber', 0x111111, s * W - 0.3, s * W + 0.3, -0.6, -0.05, 3.6, 3.63, { tess: false });
    for (let k = 0; k < 4; k++) inFrame(rr(-0.7, 0.7), 0, 9.5 + k * 1.0, 0, () => roadcase(1.1, rr(0.8, 1.3), 0.7, pick(caseCols), 0xf0f0f0));
  });
  for (const x of [-6.7, -2.7, 2.7, 6.7]) cb('rubber', 0x141414, x - 0.15, x + 0.15, -0.45, 0.15, RZo, RZo + 0.13, 0.02);   // the dock bumpers
  { const x0 = 26.4, x1 = 28.4, rise = -S.lane / 7, g = 0.28;                                                // the stage door's stoop and steps, its rail and canopy
    box('conc', 0x8a877f, x0, x1, S.lane, 0, 28.65, 29.95);
    for (let k = 1; k <= 6; k++) box('conc', 0x858279, x0, x1, S.lane, -k * rise, 29.95 + (k - 1) * g, 29.95 + k * g);
    for (const x of [x0 + 0.04, x1 - 0.04]) { rod('metal', 0x2a2a2c, 0.022, [x, 0.95, 28.75], [x, 0.95, 29.95], 8); rod('metal', 0x2a2a2c, 0.022, [x, 0.95, 29.95], [x, S.lane + 0.95 + rise, 31.6], 8); for (const z of [28.8, 29.95, 31.6]) { const y = z < 30 ? 0 : S.lane + rise; rod('metal', 0x2a2a2c, 0.02, [x, y, z], [x, y + 0.95, z], 6); } }
    cb('metal', 0x2a2b2e, x0 - 0.3, x1 + 0.3, 2.75, 2.9, 28.65, 30.2, 0.02); for (const x of [x0 - 0.2, x1 + 0.2]) rod('metal', 0x2a2b2e, 0.012, [x, 2.88, 30.15], [x, 4.2, 28.66], 4); }
  inFrame(18.0, S.lane, 30.6, 0, () => { cb('paint', 0x2a5a3a, -1.0, 1.0, 0.2, 1.4, -0.75, 0.75, 0.03); cb('paint', 0x1f4a2e, -1.05, 1.05, 1.4, 1.5, -0.8, 0.8, 0.02); for (const x of [-0.8, 0.8]) for (const z of [-0.6, 0.6]) cyl('rubber', 0x1a1a1a, 0.08, x, 0, 0.2, z, 10); });
  for (const [x, z] of [[-8.4, RZo + 0.6], [8.4, RZo + 0.6], [25.6, 29.2]]) cyl('paint', 0xd8b018, 0.1, x, S.lane, S.lane + 1.0, z, 14);

  // ---- THE PASS DOORS' WAY DOWN, house side: a landing at the stage's level behind each pass door, steps to the front aisle
  ZONE = 'stage'; ROOM = OUT;
  const PASS = [];
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? 13.45 : -14.55, x1 = s > 0 ? 14.55 : -13.45, zl = 0.45, g = 0.28;
    let yf = opts.floorAt ? opts.floorAt(s * 14.0, -1.4, 0.5) : null; if (yf === null || !(yf < -0.3 && yf > -1.6)) { warnings.push(`pass door ${s > 0 ? 'SR' : 'SL'}: the aisle's floor not found (${yf}) — −0.85 taken`); yf = -0.85; }
    const n = Math.max(2, Math.ceil(-yf / 0.18)), r = -yf / n;
    const roomP = { key: 'pass' + s, box: null, amb: [0.36, 0.33, 0.30], sky: 0.0, lights: [{ p: [s * 14, 3.0, 0.3], c: [1, 0.85, 0.65], i: 0.4, r: 3 }] }; ROOM = roomP;
    box('deck', 0x6a6a6c, x0, x1, yf - 0.02, 0, zl, 1.2);
    for (let k = 1; k < n; k++) { box('ply', 0x2a2a2c, x0, x1, yf - 0.02, -k * r, zl - k * g, zl - (k - 1) * g); box('metal', 0xc8a020, x0, x1, -k * r - 0.01, -k * r + 0.002, zl - k * g, zl - k * g + 0.03, { tess: false }); }
    const xr = s > 0 ? x0 + 0.04 : x1 - 0.04; rod('metal', 0x2a2a2c, 0.02, [xr, 0.92, 1.15], [xr, 0.92, zl], 6); rod('metal', 0x2a2a2c, 0.02, [xr, 0.92, zl], [xr, -(n - 1) * r + 0.92, zl - (n - 1) * g], 6);
    for (const z of [1.15, zl, zl - (n - 1) * g]) { const y = z >= zl ? 0 : -(n - 1) * r; rod('metal', 0x2a2a2c, 0.018, [xr, y, z], [xr, y + 0.92, z], 6); }
    PASS.push({ side: s > 0 ? 'stage right' : 'stage left', foot: +yf.toFixed(3), risers: n, rise: +r.toFixed(3), footZ: +(zl - (n - 1) * g).toFixed(2) });
  }

  /* ---------------------------------------------------------------- THE DOORS' FRAMES (every door: frame, casings, threshold, sign) */
  for (const d of DOORS) { ZONE = d.key.startsWith('pass') || d.key.startsWith('corner') ? 'stage' : d.key === 'street' ? 'shell' : 'back'; ROOM = d.key === 'street' ? R.lane : null; doorFrame(d); }

  /* ---------------------------------------------------------------- MERGE: one mesh a zone and material */
  MAT.sign.map = signAtlas();
  const group = new THREE.Group(); group.name = 'cmh backstage';
  const zones = { stage: [], back: [], under: [], shell: [] };
  let draws = 0, tris = 0;
  for (const [z, mats] of Object.entries(BK)) for (const [k, list] of Object.entries(mats)) {
    if (!list.length) continue;
    const geo = mergeBucket(list, k), mesh = new THREE.Mesh(geo, MAT[k]);
    mesh.name = `cmh backstage: ${z}: ${k}`; mesh.userData.zone = z; mesh.castShadow = mesh.receiveShadow = false; mesh.matrixAutoUpdate = false;
    group.add(mesh); zones[z].push(mesh); draws++; tris += geo.attributes.position.count / 3;
  }
  // the mirrors' bulbs: one instanced mesh (the rooms are 'back')
  if (BULBS.length) {
    const bg = new THREE.SphereGeometry(0.032, 10, 8), bm = new THREE.MeshBasicMaterial({ color: 0xfff0d2, toneMapped: false }); disposables.push(bg, bm);
    const im = new THREE.InstancedMesh(bg, bm, BULBS.length), m4 = new THREE.Matrix4();
    BULBS.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z))); im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
    im.name = 'cmh backstage: back: bulbs'; im.userData.zone = 'back'; im.userData.noCollide = true; group.add(im); zones.back.push(im); draws++;
  }

  /* ---------------------------------------------------------------- THE FLIES: battens, lift lines, arbors (instanced), the goods (merged a line), the iron */
  const flies = new THREE.Group(); flies.name = 'cmh backstage: flies'; flies.userData.noCollide = true; group.add(flies);
  const lines = [];
  for (let i = 0; i < LN.n; i++) {
    const h = HANG[i], inY = h ? h.in : LN.outMax, out = LN.outMax;
    const y0 = h ? (h.start === 'out' ? out : inY) : out;
    lines.push({ n: i + 1, i, z: +lineZ(i).toFixed(3), label: h ? h.label : '', kind: h ? h.kind : 'empty', in: inY, out, y: y0, target: y0, speed: LN.speed, group: null, wait: [] });
  }
  for (const [k, gd] of Object.entries(goods)) {
    const ln = lines[+k], g = new THREE.Group(); g.name = `cmh backstage: line ${ln.n} (${ln.label.toLowerCase()})`;
    for (const [mk, list] of Object.entries(gd.mats)) { const geo = mergeBucket(list, mk); geo.translate(0, -gd.inY, 0); geo.computeBoundingBox(); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, MAT[mk]); m.name = g.name + ': ' + mk; m.userData.zone = 'stage'; g.add(m); zones.stage.push(m); draws++; tris += geo.attributes.position.count / 3; }
    g.position.y = ln.y; flies.add(g); ln.group = g;
  }
  const pipeG = new THREE.CylinderGeometry(0.024, 0.024, 2 * LN.half, 10); pipeG.rotateZ(PI / 2);
  const darkM = new THREE.MeshBasicMaterial({ color: 0x2a2b2e, toneMapped: false }), ropeM = new THREE.MeshBasicMaterial({ color: 0x5a5c60, toneMapped: false }), arbM = new THREE.MeshBasicMaterial({ color: 0x3a3c40, toneMapped: false });
  disposables.push(pipeG, darkM, ropeM, arbM);
  const pipes = new THREE.InstancedMesh(pipeG, darkM, LN.n), liftX = [-8.0, -4.0, 0, 4.0, 8.0];
  const ropeG = new THREE.CylinderGeometry(0.004, 0.004, 1, 4); ropeG.translate(0, 0.5, 0); disposables.push(ropeG);
  const ropes = new THREE.InstancedMesh(ropeG, ropeM, LN.n * liftX.length);
  const arbG = new THREE.BoxGeometry(0.14, 2.0, 0.16); arbG.translate(0, -1.0, 0); disposables.push(arbG);
  const arbors = new THREE.InstancedMesh(arbG, arbM, LN.n);
  for (const im of [pipes, ropes, arbors]) { im.frustumCulled = false; im.userData.zone = 'stage'; im.userData.noCollide = true; flies.add(im); zones.stage.push(im); draws++; }
  if (opts.railKit) arbors.visible = false;                                                                      // (the kit's arbors, with their bricks, run instead)
  pipes.name = 'cmh backstage: battens'; ropes.name = 'cmh backstage: lift lines'; arbors.name = 'cmh backstage: arbors';
  const m4 = new THREE.Matrix4(), arborTop = y => S.grid - 0.9 - (y - LN.inMin) / 2;   // double purchase: the arbor rises half as far as the batten falls (all of its travel over the fly gallery)
  function placeLine(ln) {
    pipes.setMatrixAt(ln.i, m4.makeTranslation(0, ln.y, ln.z));
    liftX.forEach((x, k) => { const len = Math.max(0.05, S.grid - 0.15 - ln.y); ropes.setMatrixAt(ln.i * liftX.length + k, m4.makeScale(1, len, 1).setPosition(x, ln.y, ln.z)); });
    arbors.setMatrixAt(ln.i, m4.makeTranslation(-16.42, arborTop(ln.y), ln.z));
    if (ln.group) ln.group.position.y = ln.y;
  }
  lines.forEach(placeLine); pipes.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = arbors.instanceMatrix.needsUpdate = true;
  // the iron: a steel panel in its pockets, stored up (its own group: it moves)
  const iron = new THREE.Group(); iron.name = 'cmh backstage: iron'; flies.add(iron);
  { TARGET = {}; ROOM = R.stage; const yb = IR.stored, Hh = IR.h;
    box('steel', 0x5a3c34, -IR.half, IR.half, yb, yb + Hh, IR.z - 0.05, IR.z + 0.05);
    for (let y = yb + 0.6; y < yb + Hh; y += 1.2) box('steel', 0x3a2a24, -IR.half, IR.half, y, y + 0.08, IR.z + 0.05, IR.z + 0.09, { tess: false });
    box('rubber', 0x111111, -IR.half, IR.half, yb, yb + 0.12, IR.z - 0.07, IR.z + 0.07, { tess: false });
    for (const [mk, list] of Object.entries(TARGET)) { const geo = mergeBucket(list, mk); geo.translate(0, -yb, 0); const m = new THREE.Mesh(geo, MAT[mk]); m.name = 'cmh backstage: iron: ' + mk; m.userData.zone = 'stage'; iron.add(m); zones.stage.push(m); draws++; }
    TARGET = null; iron.position.y = yb; }
  const ironS = { y: IR.stored, target: IR.stored, speed: 0.45 };

  /* ---------------------------------------------------------------- MOVING THINGS: tick(dt) off the page's frame */
  function tick(dt) {
    let moved = false;
    for (const ln of lines) {
      if (ln.y === ln.target) continue;
      const st = ln.speed * Math.min(dt, 0.1); ln.y = Math.abs(ln.target - ln.y) <= st ? ln.target : ln.y + Math.sign(ln.target - ln.y) * st;
      placeLine(ln); moved = true;
      if (ln.y === ln.target) { const w = ln.wait; ln.wait = []; for (const f of w) f(ln.y); }
    }
    if (moved) { pipes.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = arbors.instanceMatrix.needsUpdate = true; }
    if (ironS.y !== ironS.target) { const st = ironS.speed * Math.min(dt, 0.1); ironS.y = Math.abs(ironS.target - ironS.y) <= st ? ironS.target : ironS.y + Math.sign(ironS.target - ironS.y) * st; iron.position.y = ironS.y; moved = true; }
    return moved;
  }
  const lineOf = n => { const ln = typeof n === 'number' ? lines[n - 1] : lines.find(l => l.label.toLowerCase() === String(n).toLowerCase()); if (!ln) throw new Error('no line set ' + n); return ln; };
  for (const ln of lines) { ln.low = LN.inMin; if (ln.group) { const b = new THREE.Box3(); ln.group.children.forEach(m => { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); }); ln.low = Math.max(LN.inMin, +(-b.min.y + 0.02).toFixed(3)); ln.in = Math.max(ln.in, ln.low); } }   // the lowest the pipe goes: its load's bottom on the deck
  const clampY = (y, ln) => Math.max(ln ? ln.low : LN.inMin, Math.min(LN.outMax, y));
  const FLY = {
    lines, spec: { count: LN.n, firstZ: LN.z0, spacing: LN.dz, batten: 2 * LN.half, inMin: LN.inMin, outMax: LN.outMax, grid: S.grid, speed: LN.speed, rated: 'nominal 450 kg a set (a counterweight arbor of ~45 bricks)' },
    // fly line n (1-based, or its label) to pipe height y (clamped to its travel), at speed m/s → a Promise that resolves on arrival
    fly(n, y, speed) { const ln = lineOf(n); ln.target = clampY(y, ln); if (speed) ln.speed = speed; if (ln.y === ln.target) return Promise.resolve(ln.y); return new Promise(res => ln.wait.push(res)); },
    flyIn(n, speed) { const ln = lineOf(n); return FLY.fly(n, ln.in, speed); }, flyOut(n, speed) { const ln = lineOf(n); return FLY.fly(n, ln.out, speed); },
    set(n, y) { const ln = lineOf(n); ln.y = ln.target = clampY(y, ln); placeLine(ln); pipes.instanceMatrix.needsUpdate = ropes.instanceMatrix.needsUpdate = arbors.instanceMatrix.needsUpdate = true; const w = ln.wait; ln.wait = []; w.forEach(f => f(ln.y)); return ln.y; },
    // hang an Object3D on line n: its position is taken as offset from the pipe (x along the batten, y below it negative, z 0 at the pipe)
    hang(n, obj, inTrim) { const ln = lineOf(n); if (!ln.group) { ln.group = new THREE.Group(); ln.group.name = `cmh backstage: line ${ln.n}`; flies.add(ln.group); } ln.group.position.set(0, ln.y, 0); obj.position.z += ln.z; ln.group.add(obj); if (inTrim !== undefined) ln.in = clampY(inTrim, ln); if (ln.kind === 'empty') ln.kind = 'hung'; return ln; },
    state() { return lines.map(l => ({ n: l.n, z: l.z, label: l.label, kind: l.kind, y: +l.y.toFixed(3), in: l.in, out: l.out, low: l.low, moving: l.y !== l.target })); },
  };
  const CURTAIN = { open: s => FLY.flyOut(1, s || 1.5), close: s => FLY.flyIn(1, s || 1.5), get state() { const l = lines[0]; return l.y === l.out ? 'out' : l.y === l.in ? 'in' : 'moving'; } };
  const IRON = { drop: () => { ironS.target = 0.0; }, raise: () => { ironS.target = IR.stored; }, get y() { return ironS.y; }, get state() { return ironS.y === IR.stored ? 'stored' : ironS.y === 0 ? 'in' : 'moving'; } };

  /* ---------------------------------------------------------------- FOR THE PAGE: doors to hang, model cuts, views, routes, places */
  const doorsOut = DOORS.filter(d => d.leaf === 'swing').map(d => {
    const off = d.swing * d.T / 2, px = d.axis === 'z' ? d.c : d.at + off, pz = d.axis === 'z' ? d.at + off : d.c;
    const th = d.axis === 'z' ? (d.swing > 0 ? 0 : PI) : (d.swing > 0 ? PI / 2 : -PI / 2);
    return { key: d.key, name: d.name, px, pz, th, x0: -d.w / 2 + DOORF, x1: d.w / 2 - DOORF, floor: d.y, head: d.y + d.h - DOORH, zhi: d.zhi, pair: !!d.pair, axis: d.axis, at: d.at, c: d.c, w: d.w, T: d.T };
  });
  // what of the model is cut away (boxes in this frame): the side stage's opening, the back wall's, the corner doors, the pass doors, the passage
  const cuts = [
    ['side stage opening', 16.7, 17.3, 0.004, S.sideOpen.h, S.sideOpen.z0, S.sideOpen.z1],
    ['stage-left bay opening', -17.3, -16.7, 0.004, S.slOpen.h, S.slOpen.z0, S.slOpen.z1],
    ['back wall opening', -S.backOpen.half, S.backOpen.half, 0.004, S.backOpen.h, 16.1, 16.7],
    ...['cornerSL', 'cornerSR', 'passSL', 'passSR'].map(k => { const d = DOORS.find(q => q.key === k); return [k, d.c - d.w / 2, d.c + d.w / 2, 0.004, d.h, d.at - d.T / 2 - 0.02, d.at + d.T / 2 + 0.02]; }),
    (d => ['propsW', d.at - d.T / 2 - 0.02, d.at + d.T / 2 + 0.02, 0.004, d.h, d.c - d.w / 2, d.c + d.w / 2])(DOORS.find(q => q.key === 'propsW')),
    ['trap room passage, stage right', 13.6, 15.0, S.base, -1.62, 16.05, 16.75],
    ['trap room passage', -15.0, -13.6, S.base, -1.62, 16.05, 16.75],
    ['under the stage', -16.69, 16.69, S.base, -1.62, 2.26, 16.09],
    ['the model\'s cove end in the stage house', -16.7, 16.7, 0.004, 29.7, 2.25, 2.5],   // (a box of the lighting cove ran 0.17 m past the proscenium wall into the stage house, up by the grid)
  ];
  const views = {
    'v-cmstage': { label: 'CM Stage', title: "On Carol Morsani Hall's stage, stage right: the masking, the prompt desk and the fly rail across the stage", eye: [10.6, 1.65, 4.4], at: [-16.0, 4.5, 9.4] },
    'v-cmback': { label: 'CM Backstage', title: "Carol Morsani Hall's crossover behind the stage, from the stage door's end", eye: [28.4, 1.65, 17.7], at: [-12.0, 1.3, 17.6] },
    'v-cmdock': { label: 'CM Dock', title: "Carol Morsani Hall's rear stage and scene dock: dock 1 open onto the trailer, the cases, the pipe rack", eye: [9.2, 2.4, 30.4], at: [-2.0, 2.0, 18.5] },
    'v-cmdress': { label: 'CM Dressing rooms', title: "Carol Morsani Hall: dressing room 1, its mirrors, on the first floor", eye: [-26.7, S.L1 + 1.65, 4.3], at: [-29.2, S.L1 + 1.1, 2.9] },
  };
  // the routes the page's check walks (this frame; [x, y, z], y only for the first point): every room from the stage door, and the stage from the house
  const SD = [[27.4, S.lane, 32.6], [27.4, 0, 30.6], [27.4, 0, 29.3], [27.4, 0, 27.5], [27.4, 0, 19.6], [27.4, 0, 17.7]];
  const up = (s) => { const xa = s > 0 ? 10.95 : -10.95, xb = s > 0 ? 12.6 : -12.6; return [[xa, 0, 17.7], [xa, 0, 19.5], [xa, 0, 23.9], [xb, 0, 24.3], [xb, 0, 19.4], [xb, 0, 17.7]]; };
  const routes = [
    { to: 'green', via: ['green'], pts: [...SD, [19.4, 0, 17.7], [19.4, 0, 20.0], [19.4, 0, 21.2]] },
    { to: 'crew', via: ['crew'], pts: [...SD, [-19.6, 0, 17.7], [-19.6, 0, 20.0], [-19.6, 0, 22.4]] },
    { to: 'elec', via: ['elec'], pts: [...SD, [-25.9, 0, 17.7], [-25.9, 0, 20.0], [-25.0, 0, 23.6]] },
    { to: 'dock', via: [], pts: [...SD, [0.5, 0, 17.7], [0.5, 0, 29.4]] },
    { to: 'side', via: [], pts: [...SD, [23.0, 0, 17.7], [23.0, 0, 12.0]] },
    { to: 'stage', via: [], pts: [...SD, [0, 0, 17.7], [0, 0, 14.0], [0, 0, 8.0]] },
    { to: 'stage', via: ['cornerSR'], pts: [...SD, [15.0, 0, 17.7], [15.0, 0, 15.3], [13.0, 0, 13.0]] },
    { to: 'stage', via: ['cornerSL'], pts: [...SD, [-15.0, 0, 17.7], [-15.0, 0, 15.3], [-15.0, 0, 13.0], [-12.5, 0, 10.0]] },
    { to: 'slbay', via: ['cornerSL'], pts: [...SD, [-15.0, 0, 17.7], [-15.0, 0, 15.3], [-14.0, 0, 10.0], [-18.5, 0, 10.0], [-22.0, 0, 8.0]] },
    { to: 'quick', via: ['cornerSL', 'quick'], pts: [...SD, [-15.0, 0, 17.7], [-15.0, 0, 15.3], [-14.0, 0, 10.0], [-18.5, 0, 10.0], [-23.6, 0, 10.8], [-25.8, 0, 10.8]] },
    { to: 'props', via: ['cornerSL', 'propsW'], pts: [...SD, [-15.0, 0, 17.7], [-15.0, 0, 15.3], [-15.6, 0, 15.0], [-18.4, 0, 15.0], [-20.4, 0, 15.3]] },
    { to: 'crew', from: 'the stage door, under the stage (the rear stage full)', via: ['stairDnE'], pts: [...SD, [15.8, 0, 17.7], [15.8, 0, 19.5], [15.8, 0, 26.9], [14.3, 0, 27.4], [14.3, 0, 16.9], [14.3, 0, 15.2], [14.3, 0, 12.0], [0, 0, 10.0], [-14.3, 0, 12.0], [-14.3, 0, 15.2], [-14.3, 0, 16.9], [-14.3, 0, 27.4], [-15.8, 0, 26.9], [-15.8, 0, 19.5], [-15.8, 0, 17.7], [-19.6, 0, 17.7], [-19.6, 0, 20.0], [-19.6, 0, 22.4]] },
    { to: 'props', via: ['propsX'], pts: [...SD, [-24.3, 0, 17.7], [-24.3, 0, 15.6]] },
    { to: 'trap', via: ['stairDn'], pts: [...SD, [-15.8, 0, 17.7], [-15.8, 0, 19.5], [-15.8, 0, 26.9], [-14.3, 0, 27.4], [-14.3, 0, 16.9], [-14.3, 0, 15.2], [-8.0, 0, 10.0]] },
    ...['wardrobe', 'office', 'band'].map((k, j) => ({ to: k, via: ['stairE', 'stairE1', k], pts: [...SD, ...up(1), [[17.3, 23.2, 27.3][j], 0, 17.7], [[17.3, 23.2, 27.3][j], 0, 20.0], [[17.3, 23.2, 26.7][j], 0, [21.6, 21.6, 20.4][j]]] })),
    ...['chorusW', 'chorusM'].map((k, j) => ({ to: k, via: ['stairW', 'stairW1', k], pts: [...SD, ...up(-1), [[-25.4, -17.5][j], 0, 17.7], [[-25.4, -17.5][j], 0, 20.0], [[-25.4, -17.5][j], 0, 22.6]] })),
    ...['prin1', 'prin2', 'prin3', 'prin4'].map((k, j) => { const z = [4.2, 8.0, 11.8, 15.1][j]; return { to: k, via: ['stairW', 'stairW1', k], pts: [...SD, ...up(-1), [-25.38, 0, 17.7], [-25.38, 0, z], [-27.1, 0, z], [-27.9, 0, z + 0.2]] }; }),
    { to: 'wigs', via: ['stairW', 'stairW1', 'wigs'], pts: [...SD, ...up(-1), [-25.38, 0, 17.7], [-25.38, 0, 15.1], [-23.4, 0, 15.1], [-21.5, 0, 14.8]] },
    ...[-1, 1].map(s => ({ to: 'stage', from: 'house', via: [s > 0 ? 'passSR' : 'passSL'], pts: [[s * 14.0, -0.6, -1.9], [s * 14.0, 0, -1.2], [s * 14.0, 0, 0.9], [s * 14.0, 0, 2.9], [s * 12.6, 0, 3.6], [s * 6.0, 0, 6.0]] })),
  ];
  // the places (MIDTOWN.building's 'cm', the check's floors): every room, its floor level and box
  const places = Object.values(R).map(r => ({ key: r.key, name: r.name, box: r.box ? r.box.slice() : null, level: r.level, zone: r.zone }));
  places.find(p => p.key === 'lane').box = [-29.5, 29.5, S.lane, 30, 28.65, S.laneZ[1]];
  for (const [k, fb] of [['stairE', [10.2, 13.4, 18.85, 20.1]], ['stairW', [-13.4, -10.2, 18.85, 20.1]], ['shaft', [-16.6, -13.6, 26.4, 28.35]], ['shaftE', [13.6, 16.6, 26.4, 28.35]], ['lane', [-29.0, 29.0, 31.6, S.laneZ[1] - 0.5]]]) places.find(p => p.key === k).floorBox = fb;   // (a stair room's floor: its landing)
  // the volumes everything here may occupy (the check: nothing pokes outside them)
  const allowed = [
    ['the side and rear blocks', -29.51, 29.51, -4.65, S.roofTop + 0.65, -1.99, 28.66],
    ['the rear stage', -10.37, 10.37, S.lane - 0.31, S.rear.h + 1.2, 16.6, S.rear.z1 + 0.31],
    ['the stage house', -16.76, 16.76, -4.65, S.sh.top + 0.01, 1.15, 16.76],
    ['the lane', -29.86, 29.86, S.lane - 0.31, 10.5, 28.6, S.laneZ[1] + 0.36],
    ['the pass doors, stage left', -14.61, -13.39, -1.7, 2.6, -2.2, 2.3], ['the pass doors, stage right', 13.39, 14.61, -1.7, 2.6, -2.2, 2.3],
  ];
  ROOM = null; TARGET = null;
  const ms = performance.now() - t0;
  return {
    group, zones, spec: S, rooms: R, places, doors: doorsOut, doorSpecs: DOORS, cuts, views, routes, allowed, pass: PASS,
    flies: FLY, curtain: CURTAIN, iron: IRON, tick, materials: MAT,
    get texturesPending() { return pendingTex; }, warnings, stats: { draws, triangles: Math.round(tris), bulbs: BULBS.length, ms: Math.round(ms), lines: LN.n },
    dispose() { group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); disposables.forEach(d => d.dispose && d.dispose()); },
  };
}

root.CMH_BACKSTAGE = { build, version: '2026-12-22' };
})(window);
