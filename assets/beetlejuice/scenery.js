/* BEETLEJUICE: SCENERY  (assets/beetlejuice/scenery.js)
   The whole scenic arc of Beetlejuice (the Palace's production, gms-theater, carried to Carol Morsani Hall): Jack's seven
   models (assets/beetlejuice/models/, shrunk by tools/beetlejuice-optimise.py) and everything that is not a set, built here
   as the Palace built it in code (RULING AW: "make anything that isnt a set like curtain and drops") plus the sets the Palace
   never had a model for (the graveyard, the closet, the bedroom, the netherworld: "just use what you are currently using").
   One plain (classic) script, no imports, three.js handed in (the pattern of assets/pembertons/scenery.js).

     var api = window.BEETLEJUICE_SCENERY.build(THREE, { gltfLoader: new GLTFLoader(), base: 'assets/beetlejuice/' });
     scene.add(api.group);          // the scenery frame: place it at Carol Morsani's proscenium (see FRAME)
     await api.ready;               // the models are in (a missing one: its piece is an empty group, one warning)
     api.apply(state);              // { pieces: {name: k}, dress, portal: {col, lvl}, signCol, neon, confetti }
     api.tick(dt);                  // the confetti and the neon's flicker; nothing else moves by itself

   THE FRAME: metres, x STAGE RIGHT +, y up from the deck, z UPSTAGE +; origin the middle of Carol Morsani Hall's proscenium on
   the deck = assets/carol-morsani-hall.glb's own origin as midtown.html loads it, so api.group goes where CMH.root is, with
   CMH.root's rotation. Measured there: the opening x +-9.15, 12.2 high, its plane z 1.2; the deck x +-17.0, z -2.2 ... 16.2.

   A PIECE is a group whose offset is a pure function of its `k` (0 = playing, 1 = parked: flown, tracked off or slid back),
   eased by the caller's clock: the show owns time (assets/beetlejuice-show.json's setCues), nothing here keeps any.  Where a
   piece goes is assets/beetlejuice-show.json `pieces` (copied below, PIECES; the check compares them). */
(function (root) {
'use strict';
// (2026-12-22, the wiring into the hall — docs/carol-morsani-backstage.md: the proscenium wall is 1.0 m thick (z 1.2 ... 2.2) and
// the first line set is at z 2.75, so the sign flies on line 1 (2.75), the show curtain on line 2 (3.0), and every set plays
// 0.6 m further upstage (face 3.6); the attic only 0.25 (face 3.25: at 3.6 its 10 m depth would run past the stage-left bay's
// opening, z 2.8 ... 13.3). The cloths on lines 45 and 47 fly out to their pipes' top (26.0: bottoms 14.4 over the deck, clear of
// the houses' 12.76 roofline); the rear stage's black on line 52 (15.5), 13.2 tall so its bottom flown out (12.8) clears the
// house wagon passing under it; the masking legs stage right on lines 24 (8.5) and 4 (3.5); the bedroom parks 5.25 upstage
// (face 8.85) so the leg stands clear of both lanes. The three flown sets each fly in a band of the stage's depth of their own
// — the roof 3.6 ... 6.65, the Netherworld (1.6 m deep now) 6.7 ... 8.3, the exterior 8.4 ... 10.86 — since two stored out over
// the same strip would stand in each other; the sign hangs 5.1 m under line 1's pipe (the house curtain's line: its pipe goes
// no lower than 13.02).)
var PIECES = {   // axis, offset at k = 1 (m), the downstage face (z) it plays at
  sign:        { axis: 'y', off: 9.0 },
  showCurtain: { axis: 'y', off: 12.6 },
  backdrop:    { axis: 'y', off: 14.35 },
  sky:         { axis: 'y', off: 14.35 },
  hillL:       { axis: 'x', off: -6.1 },
  hillR:       { axis: 'x', off: 6.1 },
  graves:      { axis: 'x', off: 9.5 },
  house:       { axis: 'z', off: 14.0, face: 3.6 },
  exterior:    { axis: 'y', off: 16.55, face: 8.4 },
  attic:       { axis: 'x', off: -17.53, face: 3.25 },
  closet:      { axis: 'x', off: 15.81, face: 3.6 },
  bedroom:     { axis: 'xz', off: 15.61, offZ: 5.25, face: 3.6 },
  roof:        { axis: 'y', off: 16.8, face: 3.6 },
  netherworld: { axis: 'y', off: 16.55, face: 6.7 },
  usBlack:     { axis: 'y', off: 12.78 },
};
var STAGE = { opening: { x: [-9.15, 9.15], top: 12.2, z: 1.2 }, deck: { x: [-17.0, 17.0], z: [-2.2, 16.2] },
  portal: { w: 13.6, h: 9.2, z0: 0.55, z1: 1.1 }, lines: { sign: 2.75, showCurtain: 3.0, setFace: 3.6, sky: 13.75, backdrop: 14.25, usBlack: 15.5 },
  // THE WINGS' MASKING (2026-12-21, Jack: "add wings to the stage"): nine pairs of black legs, x 6.9 ... 10.9 each side (the
  // houses fill the picture to 6.8; the attic parks from -11.0, the closet and the bedroom now from 11.3), on line sets 1.25 m
  // apart, each flown out by the page only while a piece passes through its place; two TRAVELLER borders (12.8 up to the stored set over each, 16.76 and 16.56) over the flown sets'
  // bands (tracked open to the walls while one flies) and two fixed borders upstage of them, under the flown sets stored out
  // (16.55 ... 16.8, as high as their lines go) and over the houses (12.76); a black RETURN each side from the show portal's leg back to the proscenium wall's upstage
  // face, and a TORMENTOR just upstage of the iron's line: nothing of the wings downstage of the sets is seen from the side seats;
  // and a flat border on two spot lines in the 13 cm between the stored roof and the stored Netherworld (the front row, the roof in).
  masking: { legs: [[5, 3.75], [10, 5.0], [15, 6.25], [20, 7.5], [27, 9.25], [31, 10.25], [36, 11.5], [40, 12.5], [44, 13.5]], legX: [6.9, 10.9], legH: 12.2,
    borders: [[12, 5.5, true, 16.76], [19, 7.25, true, 16.56], [34, 11.0, false], [42, 13.0, false], ['S', 6.715, false, 25.0, true]], borderY: [12.8, 16.85, 25.0], borderHalf: 9.95, openX: 6.73,
    returns: { x: 6.85, z: [1.15, 2.2], h: 12.15 }, torms: { x: [6.85, 9.6], z: [2.25, 2.7], h: 12.6 } },
  // the hall's line sets each flown piece rides (docs/carol-morsani-backstage.md: line n at z 2.75 + 0.25 (n - 1)); a flown set on
  // two in tandem; `pipe`: the pipe's height over the piece's own top at k 0 (its pick-up)
  flown: { sign: { lines: [1], pipe: 5.1 }, showCurtain: { lines: [2], pipe: 0.03 }, backdrop: { lines: [47], pipe: 0.02 }, sky: { lines: [45], pipe: 0.02 },
    roof: { lines: [6, 14], pipe: 0.5 }, exterior: { lines: [25, 33], pipe: 0.5 }, netherworld: { lines: [17, 23], pipe: 0.5 }, usBlack: { lines: [52], pipe: 0.0 } } };

function build(THREE, opts) {
  opts = opts || {};
  var BASE = opts.base || 'assets/beetlejuice/';
  var warnings = [];
  function warn(s) { warnings.push(s); console.warn('beetlejuice scenery: ' + s); }
  var seed = 31986;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var group = new THREE.Group(); group.name = 'beetlejuice';
  var pieces = {}, movers = {};
  function piece(name) { var g = new THREE.Group(); g.name = 'bj: ' + name; var m = new THREE.Group(); m.name = 'bj mover: ' + name; m.add(g); group.add(m); pieces[name] = g; movers[name] = m; return g; }

  /* ---------------------------------------------------------------- materials and painted textures */
  function canvasTex(w, h, draw, repeat) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); draw(g, w, h);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
  }
  function std(col, rough, extra) { var m = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: rough == null ? 0.8 : rough, metalness: 0 }, extra || {})); return m; }
  function noiseTex(base, spots, n, size) {   // a painted flat: a base colour and soft dabs (scenic paint, not a flat colour)
    return canvasTex(size || 512, size || 512, function (g, w, h) {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (var i = 0; i < (n || 900); i++) { var c = spots[i % spots.length]; g.globalAlpha = 0.05 + rnd() * 0.08; g.fillStyle = c;
        g.beginPath(); g.arc(rnd() * w, rnd() * h, 4 + rnd() * 26, 0, 7); g.fill(); }
      g.globalAlpha = 1;
    }, [1, 1]);
  }
  function rounded(w, h, d, r, mat) {   // a bevelled box (a real flat has a moulded edge, not a knife edge)
    var s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001);
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    var bv = Math.min(0.03, d / 3);
    var geo = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 2, curveSegments: 6 });
    geo.translate(0, 0, -d / 2 + bv); geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }
  function tube(points, r, mat, closed) {   // straight runs with round joints (the Palace's lesson: CatmullRom overshoots corners)
    var g = new THREE.Group();
    for (var i = 0; i < points.length - (closed ? 0 : 1); i++) {
      var a = points[i], b = points[(i + 1) % points.length];
      var va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
      var len = va.distanceTo(vb); if (len < 1e-4) continue;
      var c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
      c.position.copy(va).add(vb).multiplyScalar(0.5);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(c);
    }
    points.forEach(function (p) { var s = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); s.position.set(p[0], p[1], p[2]); g.add(s); });
    return g;
  }

  /* ---------------------------------------------------------------- THE SHOW PORTAL and its neon (RULINGS AX, CH, DG)
     A black false portal closes Carol Morsani's 18.3 x 12.2 opening to the Palace's 13.6 x 9.2 picture, standing on the apron
     just downstage of the arch (z 0.55 ... 1.1). The tube frame traces it: legs at +-7.11, a flat top at 9.51 (DG). */
  var portal = piece('portal');
  (function () {
    var P = STAGE.portal, d = P.z1 - P.z0, zc = (P.z0 + P.z1) / 2;
    var black = std(0x0b0b0e, 0.92);
    var trim = std(0x1d1a22, 0.55);
    var legW = 9.55 - P.w / 2;
    [-1, 1].forEach(function (s) {
      var leg = rounded(legW, 12.6, d, 0.06, black); leg.position.set(s * (P.w / 2 + legW / 2), 6.3, zc); portal.add(leg);
      var mould = rounded(0.22, P.h + 0.2, d + 0.08, 0.05, trim); mould.position.set(s * (P.w / 2 + 0.11), (P.h + 0.2) / 2, zc); portal.add(mould);
    });
    var head = rounded(P.w + 0.01, 12.6 - P.h, d, 0.06, black); head.position.set(0, P.h + (12.6 - P.h) / 2, zc); portal.add(head);
    var hm = rounded(P.w + 0.44, 0.22, d + 0.08, 0.05, trim); hm.position.set(0, P.h + 0.11, zc); portal.add(hm);
    var neonMat = new THREE.MeshStandardMaterial({ color: 0x0d1116, emissive: 0x4fa8ff, emissiveIntensity: 0, roughness: 0.3 });
    var y0 = 0.05, yt = P.h + 0.31, xl = P.w / 2 + 0.31;
    var fr = tube([[-xl, y0, P.z0 - 0.06], [-xl, yt, P.z0 - 0.06], [xl, yt, P.z0 - 0.06], [xl, y0, P.z0 - 0.06]], 0.17, neonMat, false);
    portal.add(fr);
    portal.userData.neon = neonMat;
  })();

  /* ---------------------------------------------------------------- THE WINGS' MASKING (STAGE.masking): black velour in folds.
     Each leg pair and each border is a group of its own (api.masking): the page sets a leg's height and a traveller's opening from
     the show's clock (a pure function of it, from the set plot); the returns and the tormentors stand. */
  var masking = { legs: [], borders: [] };
  (function () {
    var M = STAGE.masking, velour = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 1, side: THREE.DoubleSide });
    function drape(w, h, folds, amp) { var geo = new THREE.PlaneGeometry(w, h, Math.max(8, Math.round(w * folds)), 1), pos = geo.attributes.position; for (var i = 0; i < pos.count; i++) pos.setZ(i, amp * Math.sin(pos.getX(i) * 9.0)); geo.computeVertexNormals(); return geo; }
    var lw = M.legX[1] - M.legX[0], legGeo = drape(lw, M.legH, 10, 0.05);
    M.legs.forEach(function (L) {   // each leg on a spot line of its own (a chain motor on the grid): the two sides fly apart
      var sides = [-1, 1].map(function (s) { var g = new THREE.Group(); g.name = 'bj: leg ' + (s < 0 ? 'SL' : 'SR') + ' at line ' + L[0]; var m = new THREE.Mesh(legGeo, velour); m.position.set(s * (M.legX[0] + lw / 2), M.legH / 2 + 0.02, L[1]); g.add(m);
        var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, lw + 0.2, 8), new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.6 })); pipe.rotation.z = Math.PI / 2; pipe.position.set(s * (M.legX[0] + lw / 2), M.legH + 0.06, L[1]); g.add(pipe);
        // a blue running light clipped to the leg's offstage edge, low, on its upstage face (the wing's way through in the dark)
        var clip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.05), new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.5 })); clip.position.set(s * (M.legX[1] - 0.12), 0.32, L[1] + 0.09); g.add(clip);
        var led = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.012, 0.035), new THREE.MeshBasicMaterial({ color: 0x3a5cff })); led.position.set(s * (M.legX[1] - 0.12), 0.28, L[1] + 0.1); led.userData.glow = true; g.add(led);
        group.add(g); return g; });
      masking.legs.push({ line: L[0], z: L[1], sides: sides });
    });
    M.borders.forEach(function (B) {
      var h = (B[3] || (B[2] ? M.borderY[1] : M.borderY[2])) - M.borderY[0], geo = drape(M.borderHalf + 0.1, h, 6, B[4] ? 0.004 : 0.04), g = new THREE.Group(); g.name = B[0] === 'S' ? 'bj: border on spot lines (between the roof and the Netherworld stored)' : 'bj: border, line ' + B[0];
      var halves = [-1, 1].map(function (s) { var hg = new THREE.Group(), m = new THREE.Mesh(geo, velour); m.position.set(s * (M.borderHalf / 2 - 0.05), M.borderY[0] + h / 2, B[1]); hg.add(m); g.add(hg); return hg; });
      group.add(g); masking.borders.push({ line: B[0], z: B[1], travel: B[2], group: g, halves: halves, top: M.borderY[0] + h });
    });
    var st = piece('returns'), flat = new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.92 });
    [-1, 1].forEach(function (s) {
      var R = M.returns, r = rounded(R.z[1] - R.z[0], R.h, 0.08, 0.03, flat); r.rotation.y = Math.PI / 2; r.position.set(s * R.x, R.h / 2, (R.z[0] + R.z[1]) / 2); st.add(r);
      var Tm = M.torms, w = Tm.x[1] - Tm.x[0], tm = rounded(w, Tm.h, Tm.z[1] - Tm.z[0], 0.03, flat); tm.position.set(s * (Tm.x[0] + w / 2), Tm.h / 2, (Tm.z[0] + Tm.z[1]) / 2); st.add(tm);
    });
  })();
  // a leg pair's height over its in-trim (0 in, + up), a traveller's opening (0 closed, 1 tracked open to the walls)
  function maskLeg(i, side, dy) { var L = masking.legs[i]; if (L) L.sides[side].position.y = dy; }   // (side 0 stage left, 1 stage right)
  function maskBorder(i, u) { var B = masking.borders[i]; if (!B) return; var dx = u * (STAGE.masking.openX + 0.05); B.halves[0].position.x = -dx; B.halves[1].position.x = dx; }   // (open: each half from x 0 ... 9.95 to 6.78 ... 16.73)

  /* the rear stage's black (line 52, z 15.5): across the back wall's opening the house wagon parks through, flown out while it
     travels or plays; 13.2 m tall (the opening is 13.15) so that flown out to the pipe's top its bottom (12.8) clears the house */
  (function () {
    var p = piece('usBlack');
    var geo = new THREE.PlaneGeometry(15.0, 13.2, 60, 1), pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) pos.setZ(i, 0.06 * Math.sin(pos.getX(i) * 7.0));
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 1, side: THREE.DoubleSide }));
    m.position.set(0, 6.6 + 0.02, STAGE.lines.usBlack); p.add(m);
  })();

  /* ---------------------------------------------------------------- THE SHOW CURTAIN: purple-blue cloth, black scrollwork */
  var curtainTex = canvasTex(1024, 1536, function (g, w, h) {
    var grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#2b2a6e'); grd.addColorStop(0.5, '#3a2f86'); grd.addColorStop(1, '#231f58');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#08070f'; g.lineCap = 'round';
    for (var i = 0; i < 46; i++) {      // swirls: spirals with tails, the cloth's scrollwork
      var cx = rnd() * w, cy = rnd() * h, R = 30 + rnd() * 90, turns = 2 + rnd() * 1.5, dir = rnd() < 0.5 ? -1 : 1;
      g.lineWidth = 5 + rnd() * 8; g.beginPath();
      for (var a = 0; a < turns * 6.283; a += 0.08) { var r = R * (1 - a / (turns * 6.283)); var x = cx + dir * r * Math.cos(a), y = cy + r * Math.sin(a); if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
      g.beginPath(); g.moveTo(cx + dir * R, cy); g.bezierCurveTo(cx + dir * R * 1.6, cy + R * 0.4, cx + dir * R * 1.2, cy + R * 1.6, cx + dir * R * 2.2, cy + R * 1.9); g.stroke();
    }
    g.fillStyle = '#c9a24a'; g.fillRect(0, h - 26, w, 18);
  });
  var showCurtain = piece('showCurtain');
  (function () {
    var mat = new THREE.MeshStandardMaterial({ map: curtainTex, roughness: 0.95, side: THREE.DoubleSide });
    [-1, 1].forEach(function (s) {
      var W = 8.7, H = 13.0, geo = new THREE.PlaneGeometry(W, H, 90, 2), p = geo.attributes.position;
      for (var i = 0; i < p.count; i++) { var x = p.getX(i); p.setZ(i, 0.11 * Math.sin((x / W) * Math.PI * 18) + 0.04 * Math.sin((x / W) * Math.PI * 41)); }
      geo.computeVertexNormals();
      var m = new THREE.Mesh(geo, mat); m.position.set(s * (W / 2 - 0.05), H / 2, STAGE.lines.showCurtain); showCurtain.add(m);
    });
  })();

  /* ---------------------------------------------------------------- THE CLOTHS: the graveyard's moon, act two's sky */
  var moonTex = canvasTex(2048, 1200, function (g, w, h) {
    var grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0a1430'); grd.addColorStop(0.6, '#1c3460'); grd.addColorStop(1, '#2c4e78');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 60; i++) {   // cloud banks, painted
      var cx = rnd() * w, cy = h * (0.15 + rnd() * 0.75), cw = 140 + rnd() * 360;
      g.fillStyle = 'rgba(' + (110 + rnd() * 40 | 0) + ',' + (130 + rnd() * 40 | 0) + ',' + (170 + rnd() * 40 | 0) + ',' + (0.12 + rnd() * 0.18) + ')';
      for (var k = 0; k < 7; k++) { g.beginPath(); g.ellipse(cx + (rnd() - 0.5) * cw, cy + (rnd() - 0.5) * 40, cw * (0.2 + rnd() * 0.3), 22 + rnd() * 40, 0, 0, 7); g.fill(); }
    }
    var mx = w * 0.62, my = h * 0.36, mr = h * 0.27;   // the enormous cratered moon
    var mg = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr); mg.addColorStop(0, '#fffbe6'); mg.addColorStop(0.8, '#e6dcb8'); mg.addColorStop(1, '#bfb390');
    g.shadowColor = 'rgba(255,250,220,0.7)'; g.shadowBlur = 80; g.fillStyle = mg; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.shadowBlur = 0;
    for (var c = 0; c < 26; c++) { var a = rnd() * 6.28, rr = rnd() * mr * 0.85, cr = 6 + rnd() * mr * 0.16;
      g.fillStyle = 'rgba(150,140,110,' + (0.25 + rnd() * 0.3) + ')'; g.beginPath(); g.arc(mx + rr * Math.cos(a), my + rr * Math.sin(a), cr, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,240,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(mx + rr * Math.cos(a) - 1, my + rr * Math.sin(a) - 1, cr, 3.6, 5.6); g.stroke(); }
    g.fillStyle = 'rgba(40,60,100,0.35)';
    for (var j = 0; j < 8; j++) { g.beginPath(); g.ellipse(mx + (rnd() - 0.5) * mr * 2.6, my + mr * (0.2 + rnd() * 0.9), 160 + rnd() * 200, 18 + rnd() * 20, 0, 0, 7); g.fill(); }
  });
  var skyTex = canvasTex(2048, 1200, function (g, w, h) {
    var grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#3f6fb0'); grd.addColorStop(0.7, '#8fb7de'); grd.addColorStop(1, '#d7e6f2');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (var i = 0; i < 40; i++) { var cx = rnd() * w, cy = h * (0.1 + rnd() * 0.6), cw = 160 + rnd() * 300;
      g.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.35) + ')';
      for (var k = 0; k < 8; k++) { g.beginPath(); g.ellipse(cx + (rnd() - 0.5) * cw, cy + (rnd() - 0.5) * 50, cw * (0.15 + rnd() * 0.25), 30 + rnd() * 40, 0, 0, 7); g.fill(); } }
  });
  function cloth(name, tex, z) {
    var p = piece(name);
    var geo = new THREE.PlaneGeometry(19.6, 11.5, 60, 1), pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) pos.setZ(i, 0.04 * Math.sin(pos.getX(i) * 1.7));
    geo.computeVertexNormals();
    var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide }));
    m.rotation.y = Math.PI; m.position.set(0, 5.75 + 0.02, z); p.add(m);
    var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 19.8, 8), std(0x222222, 0.4, { metalness: 0.6 })); pipe.rotation.z = Math.PI / 2; pipe.position.set(0, 11.55, z); p.add(pipe);
    return p;
  }
  cloth('backdrop', moonTex, STAGE.lines.backdrop);
  cloth('sky', skyTex, STAGE.lines.sky);

  /* ---------------------------------------------------------------- THE GRAVEYARD: two cut-out hills that part to the wings, the
     bare black tree, crooked crosses, a small mausoleum each side, the open grave and the coffin downstage centre */
  var hillPaint = noiseTex('#141a2a', ['#26324a', '#0a0d16', '#1f2a40', '#33405c'], 1400, 512);
  var stonePaint = noiseTex('#6f7380', ['#8a8f9a', '#4c4f58', '#9a9aa0', '#5d6470'], 1200, 256);
  function hillShape(w, h, sgn) {
    var s = new THREE.Shape(); s.moveTo(-w / 2, 0);
    var n = 14; for (var i = 0; i <= n; i++) { var u = i / n, x = -w / 2 + u * w; var y = h * Math.pow(Math.sin(Math.PI * Math.min(1, (sgn > 0 ? (1 - u) : u) * 0.9 + 0.1)), 0.8) * (0.85 + 0.15 * Math.sin(u * 17)); s.lineTo(x, Math.max(0.15, y)); }
    s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); return s;
  }
  function extrudeShape(shape, d, mat) { var g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 8 }); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
  function cross(h, mat) { var g = new THREE.Group(); var a = rounded(0.16, h, 0.12, 0.03, mat); a.position.y = h / 2; g.add(a); var b = rounded(h * 0.55, 0.15, 0.12, 0.03, mat); b.position.y = h * 0.7; g.add(b); return g; }
  function headstone(w, h, mat) { var s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true); s.lineTo(w / 2, 0); s.lineTo(-w / 2, 0); var m = extrudeShape(s, 0.12, mat); m.position.z = -0.06; return m; }
  function tree(mat) {
    var g = new THREE.Group();
    function branch(p, dir, len, r, depth) {
      var end = p.clone().add(dir.clone().multiplyScalar(len));
      var c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r, len, 8), mat); c.position.copy(p).add(end).multiplyScalar(0.5);
      c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(c);
      var k = new THREE.Mesh(new THREE.SphereGeometry(r * 0.64, 8, 6), mat); k.position.copy(end); g.add(k);
      if (depth <= 0) return;
      var nb = depth > 2 ? 2 : 3;
      for (var i = 0; i < nb; i++) { var d2 = dir.clone().add(new THREE.Vector3((rnd() - 0.5) * 1.6, 0.25 + rnd() * 0.5, (rnd() - 0.5) * 0.5)).normalize(); branch(end, d2, len * (0.6 + rnd() * 0.2), r * 0.62, depth - 1); }
    }
    branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 1, 0).normalize(), 2.4, 0.26, 4);
    return g;
  }
  function mausoleum(mat, dark) {
    var g = new THREE.Group();
    var body = rounded(1.9, 2.0, 1.4, 0.05, mat); body.position.y = 1.0; g.add(body);
    var ped = new THREE.Shape(); ped.moveTo(-1.15, 0); ped.lineTo(0, 0.7); ped.lineTo(1.15, 0); ped.lineTo(-1.15, 0);
    var pm = extrudeShape(ped, 1.5, mat); pm.position.set(0, 2.0, -0.75); g.add(pm);
    [-0.7, 0.7].forEach(function (x) { var c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.9, 14), mat); c.position.set(x, 0.98, -0.78); g.add(c); });
    var door = rounded(0.7, 1.3, 0.05, 0.08, dark); door.position.set(0, 0.65, -0.71); g.add(door);
    return g;
  }
  (function () {
    var black = std(0x07080c, 0.9);
    [['hillL', -1], ['hillR', 1]].forEach(function (hs) {
      var p = piece(hs[0]), s = hs[1];
      // (2026-12-21, the wings: the graveyard fitted inside the show portal's 13.6 m picture, x <= 6.8, so the legs at 6.9 stand clear)
      var back = extrudeShape(hillShape(6.0, 4.2, s), 0.3, new THREE.MeshStandardMaterial({ map: hillPaint, roughness: 0.95 }));
      back.position.set(s * 3.8, 0, 9.2); p.add(back);
      var front = extrudeShape(hillShape(5.2, 2.3, s), 0.3, new THREE.MeshStandardMaterial({ map: hillPaint, roughness: 0.95, color: 0x8890a0 }));
      front.position.set(s * 4.0, 0, 6.2); p.add(front);
      for (var i = 0; i < 5; i++) { var c = cross(0.9 + rnd() * 0.7, stonePaint ? std(0x2a2d36, 0.85) : black); c.position.set(s * (2.4 + i * 0.95), 0.8 + 1.2 * Math.sin(i * 0.9) * 0.5, 6.0 - 0.1 * i); c.rotation.z = (rnd() - 0.5) * 0.5; c.rotation.y = (rnd() - 0.5) * 0.6; p.add(c); }
      for (var j = 0; j < 4; j++) { var hst = headstone(0.6 + rnd() * 0.3, 0.8 + rnd() * 0.5, new THREE.MeshStandardMaterial({ map: stonePaint, roughness: 0.9 })); hst.position.set(s * (2.6 + j * 1.1), 0, 5.2 + rnd() * 0.6); hst.rotation.z = (rnd() - 0.5) * 0.25; hst.rotation.y = Math.PI + (rnd() - 0.5) * 0.4; p.add(hst); }
      var mz = mausoleum(new THREE.MeshStandardMaterial({ map: stonePaint, roughness: 0.85 }), std(0x101014, 0.9)); mz.position.set(s * 5.5, 0, 7.4); mz.rotation.y = Math.PI - s * 0.25; p.add(mz);
      if (s > 0) { var t = tree(std(0x050506, 0.95)); t.position.set(2.9, 1.6, 9.9); t.scale.setScalar(1.05); p.add(t); }
    });
    var gv = piece('graves');
    var mound = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: hillPaint, roughness: 1, color: 0x6a6070 }));
    mound.scale.set(1.5, 0.35, 0.9); mound.position.set(0.4, 0, 4.7); gv.add(mound);
    var cs = new THREE.Shape(); cs.moveTo(-0.28, -1.0); cs.lineTo(0.28, -1.0); cs.lineTo(0.38, 0.55); cs.lineTo(0.22, 1.0); cs.lineTo(-0.22, 1.0); cs.lineTo(-0.38, 0.55); cs.lineTo(-0.28, -1.0);
    var wood = noiseTex('#3b2417', ['#4e3020', '#2a180f', '#5a3a26'], 800, 256);
    var coffin = extrudeShape(cs, 0.5, new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55 })); coffin.rotation.x = -Math.PI / 2; coffin.rotation.z = Math.PI / 2 + 0.08; coffin.position.set(-1.0, 0.02, 4.2); gv.add(coffin);
    var lilies = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), std(0xf2f2ea, 0.6)); lilies.position.set(-1.0, 0.62, 4.2); gv.add(lilies);
    var hs2 = headstone(0.9, 1.4, new THREE.MeshStandardMaterial({ map: stonePaint, roughness: 0.9 })); hs2.position.set(0.6, 0, 5.4); hs2.rotation.y = Math.PI; gv.add(hs2);
  })();

  /* ---------------------------------------------------------------- A BOX ROOM (the closet, the bedroom): three walls raked in,
     a floor, a cornice and a skirting, panelled */
  function room(p, W, D, H, wallTex, floorTex, trimCol) {
    var face = STAGE.lines.setFace;
    var wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
    var trimM = std(trimCol, 0.5);
    var back = rounded(W, H, 0.18, 0.04, wall); back.position.set(0, H / 2, face + D); p.add(back);
    [-1, 1].forEach(function (s) { var sw = rounded(D, H, 0.18, 0.04, wall); sw.rotation.y = Math.PI / 2 + s * 0.1; sw.position.set(s * (W / 2 - 0.25), H / 2, face + D / 2); p.add(sw); });
    var fl = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.6 })); fl.position.set(0, 0.06, face + D / 2); p.add(fl);
    var cor = rounded(W + 0.1, 0.24, 0.26, 0.06, trimM); cor.position.set(0, H - 0.12, face + D - 0.06); p.add(cor);
    var sk = rounded(W, 0.2, 0.24, 0.04, trimM); sk.position.set(0, 0.22, face + D - 0.1); p.add(sk);
    return { face: face, back: face + D };
  }
  function door(w, h, mat, frameMat) {
    var g = new THREE.Group(), lf = rounded(w, h, 0.07, 0.03, mat); lf.position.y = h / 2; g.add(lf);
    [-1, 1].forEach(function (s) { var f = rounded(0.14, h + 0.1, 0.14, 0.03, frameMat); f.position.set(s * (w / 2 + 0.07), (h + 0.1) / 2, 0); g.add(f); });
    var hd = rounded(w + 0.42, 0.16, 0.16, 0.03, frameMat); hd.position.y = h + 0.12; g.add(hd);
    var kn = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), std(0xc9a24a, 0.3, { metalness: 0.8 })); kn.position.set(w / 2 - 0.12, h * 0.48, -0.06); g.add(kn);
    for (var i = 0; i < 2; i++) { var pnl = rounded(w * 0.62, h * 0.34, 0.03, 0.04, frameMat); pnl.position.set(0, h * (0.28 + i * 0.42), -0.045); g.add(pnl); }
    return g;
  }
  // the closet: bright pink, the spiral door centre back, a rail of clothes, shelves
  (function () {
    var p = piece('closet');
    var pink = canvasTex(512, 512, function (g, w, h) { g.fillStyle = '#ff5fb4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,190,225,0.55)'; g.lineWidth = 6;
      for (var x = 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, [4, 2]);
    var fl = noiseTex('#d8c4b0', ['#c4ab94', '#e6d6c6'], 600, 256);
    var R = room(p, 9.02, 4.61, 5.6, pink, fl, 0xffd6ea);
    var spiral = canvasTex(1024, 1024, function (g, w, h) { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#101010'; g.lineWidth = 46;
      g.beginPath(); for (var a = 0; a < 6.283 * 5.5; a += 0.03) { var r = 14 + a * 14.2; var x = w / 2 + r * Math.cos(a), y = h / 2 + r * Math.sin(a); if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); });
    var dd = new THREE.Mesh(new THREE.CircleGeometry(1.35, 64), new THREE.MeshStandardMaterial({ map: spiral, roughness: 0.6, emissive: 0x222222, emissiveMap: spiral }));
    dd.rotation.y = Math.PI; dd.position.set(0, 1.75, R.back - 0.1); p.add(dd);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 12, 64), std(0x2a1a22, 0.4)); ring.position.set(0, 1.75, R.back - 0.12); p.add(ring);
    var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.0, 10), std(0xb8b8c0, 0.3, { metalness: 0.9 })); rail.rotation.z = Math.PI / 2; rail.position.set(-2.9, 2.05, R.back - 0.45); p.add(rail);
    var cols = [0x1a1a1a, 0x7a2a8a, 0xf0e8d8, 0x2a4a8a, 0x111111, 0x9a1a2a, 0x444444];
    for (var i = 0; i < 9; i++) { var gm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.26, 1.05, 10, 1, true), std(cols[i % cols.length], 0.85, { side: THREE.DoubleSide })); gm.scale.z = 0.35; gm.position.set(-4.2 + i * 0.32, 1.45, R.back - 0.45); p.add(gm); }
    for (var k = 0; k < 3; k++) { var sh = rounded(2.0, 0.06, 0.45, 0.02, std(0xffffff, 0.5)); sh.position.set(3.0, 0.8 + k * 0.7, R.back - 0.3); p.add(sh);
      for (var b = 0; b < 4; b++) { var bx = rounded(0.32, 0.26 + rnd() * 0.12, 0.3, 0.03, std([0xffa0d0, 0x3a2a4a, 0xf4e0a0, 0x60c0d0][b], 0.7)); bx.position.set(2.3 + b * 0.45, 0.8 + k * 0.7 + 0.18, R.back - 0.32); p.add(bx); } }
    p.userData.openings = [{ name: 'closet SL door gap', x: 4.25, z: [R.face + 1.0, R.face + 2.2] }, { name: 'closet SR gap', x: -4.25, z: [R.face + 1.0, R.face + 2.2] }];
  })();
  // the bedroom: Lydia's room, purple, the bed, two doors, picture frames, a window, a hanging lamp
  (function () {
    var p = piece('bedroom');
    var paper = canvasTex(512, 512, function (g, w, h) { g.fillStyle = '#4a2466'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(20,6,30,0.55)';
      for (var y = 0; y < h; y += 64) for (var x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y + 8); g.bezierCurveTo(x + 22, y + 20, x + 22, y + 44, x, y + 56); g.bezierCurveTo(x - 22, y + 44, x - 22, y + 20, x, y + 8); g.fill(); } }, [5, 3]);
    var fl = noiseTex('#2c1a14', ['#3c241a', '#1f120d'], 600, 256);
    var R = room(p, 8.62, 4.61, 5.6, paper, fl, 0x1d1024);
    var dm = std(0x1b0f22, 0.6), fm = std(0x0e0812, 0.5);
    var d1 = door(1.1, 2.3, dm, fm); d1.rotation.y = Math.PI; d1.position.set(2.2, 0.12, R.back - 0.12); p.add(d1);
    var d2 = door(1.0, 2.3, dm, fm); d2.rotation.y = Math.PI / 2 + 0.1; d2.position.set(-4.0, 0.12, R.face + 2.6); p.add(d2);
    // the bed, its headboard to stage right, end on to the house
    var bedG = new THREE.Group();
    var frame = rounded(1.7, 0.42, 2.2, 0.08, std(0x120a16, 0.5)); frame.position.y = 0.33; bedG.add(frame);
    var mat = rounded(1.62, 0.25, 2.1, 0.1, std(0xe8e0f0, 0.9)); mat.position.y = 0.66; bedG.add(mat);
    var duvet = rounded(1.7, 0.16, 1.5, 0.08, std(0x1a1020, 0.95)); duvet.position.set(0, 0.8, -0.3); bedG.add(duvet);
    var pil = rounded(0.6, 0.16, 0.38, 0.08, std(0xd8cce8, 0.9)); pil.position.set(-0.4, 0.85, 0.82); bedG.add(pil); var pil2 = pil.clone(); pil2.position.x = 0.4; bedG.add(pil2);
    var hb = new THREE.Shape(); hb.moveTo(-0.9, 0); hb.lineTo(-0.9, 1.1); hb.absarc(0, 1.1, 0.9, Math.PI, 0, true); hb.lineTo(0.9, 0); hb.lineTo(-0.9, 0);
    var hbm = extrudeShape(hb, 0.1, std(0x120a16, 0.45)); hbm.position.set(0, 0.12, 1.05); bedG.add(hbm);
    bedG.position.set(-2.4, 0.12, R.face + 2.9); bedG.rotation.y = -0.15; p.add(bedG);
    // picture frames on the back wall, a window with its moon
    for (var i = 0; i < 4; i++) { var pf = rounded(0.6 + 0.2 * (i % 2), 0.8, 0.06, 0.03, std(0xb89a4a, 0.35, { metalness: 0.5 })); pf.position.set(-3.2 + i * 0.9, 2.9 + (i % 2) * 0.4, R.back - 0.13); p.add(pf);
      var pic = new THREE.Mesh(new THREE.PlaneGeometry(0.45 + 0.2 * (i % 2), 0.62), std([0x2a2a3a, 0x5a1a2a, 0x1a3a3a, 0x3a1a4a][i], 0.9)); pic.rotation.y = Math.PI; pic.position.set(-3.2 + i * 0.9, 2.9 + (i % 2) * 0.4, R.back - 0.17); p.add(pic); }
    var win = rounded(1.5, 2.0, 0.1, 0.06, std(0x0e0812, 0.5)); win.position.set(-1.0, 2.6, R.back - 0.12); p.add(win);
    var glass = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.75), new THREE.MeshStandardMaterial({ color: 0x24305a, emissive: 0x1a2a5a, emissiveIntensity: 0.6, roughness: 0.2 })); glass.rotation.y = Math.PI; glass.position.set(-1.0, 2.6, R.back - 0.18); p.add(glass);
    var lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.6, 6), std(0x111111)); lampCord.position.set(0, 4.8, R.face + 2.3); p.add(lampCord);
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.4, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x5a2a7a, emissive: 0xffb070, emissiveIntensity: 0.5, side: THREE.DoubleSide })); shade.position.set(0, 3.9, R.face + 2.3); p.add(shade);
    var desk = rounded(1.4, 0.75, 0.6, 0.04, std(0x1b0f22, 0.55)); desk.position.set(3.0, 0.5, R.back - 0.55); p.add(desk);
  })();

  /* ---------------------------------------------------------------- THE NETHERWORLD (RULINGS BV, DD): nested blue trapezoid
     frames receding upstage, tilted, bright-edged, over black. (2026-12-22, the wiring: Carol Morsani's fly space over the acting
     area holds three flown sets, and the roof, the exterior and the Netherworld cannot all be stored out over the same strip of
     stage — so each flies in a band of its own: the roof 3.6 ... 6.65, the Netherworld 6.7 ... 8.3, the exterior 8.4 ... 10.86.
     The frames are 1.6 m deep instead of DD's 4.34, the black behind them and the floor under them dropped: the stage is black
     there, the rear stage's black in.) */
  var nwMats = [];
  (function () {
    var p = piece('netherworld'), F = PIECES.netherworld.face;
    var n = 5;
    for (var i = 0; i < n; i++) {
      var u = i / (n - 1), z = F + 0.2 + u * 1.4, sc = 1 - 0.55 * u, tilt = (i % 2 ? 1 : -1) * 0.06 * (1 - u);
      var w0 = 12.6 * sc, w1 = 10.4 * sc, h = 8.6 * sc, y0 = 0.15 + u * 0.9;
      var m = new THREE.MeshStandardMaterial({ color: 0x0a1a40, emissive: 0x2a6bff, emissiveIntensity: 1.2, roughness: 0.4 }); nwMats.push(m);
      var pts = [[-w0 / 2, y0, z], [-w1 / 2, y0 + h, z], [w1 / 2, y0 + h + tilt * 10, z], [w0 / 2, y0, z]];   // (the tilt in the head only: a leg tilted down ran 0.45 m under the deck)
      var tt = tube(pts, 0.075 + 0.04 * (1 - u), m, false); p.add(tt);
    }
    var chev = new THREE.MeshStandardMaterial({ color: 0x0a1a40, emissive: 0x7aa8ff, emissiveIntensity: 1.4 }); nwMats.push(chev);
    p.add(tube([[-1.6, 3.4, F + 1.5], [0, 4.4, F + 1.5], [1.6, 3.4, F + 1.5]], 0.06, chev, false));
  })();

  /* ---------------------------------------------------------------- THE MODELS (Jack's, shrunk; tools/beetlejuice-optimise.py).
     Each file's anchor is its downstage face on the deck (the sign: its centre); placed at its piece's face. */
  var MODELS = { attic: 'models/attic.glb', roof: 'models/roof.glb', exterior: 'models/house-exterior.glb', sign: 'models/sign.glb',
    'house-maitland': 'models/house-maitland.glb', 'house-deetz': 'models/house-deetz.glb', 'house-bj': 'models/house-beetlejuice.glb' };
  var dressings = {}, signMats = [], loaded = {};
  ['attic', 'roof', 'exterior', 'sign', 'house'].forEach(function (k) { if (!pieces[k]) piece(k); });
  function place(key, sceneObj) {
    var target = key.indexOf('house-') === 0 ? 'house' : key;
    var o = sceneObj;
    if (key === 'sign') { o.position.set(0, 6.0, STAGE.lines.sign); }
    else { o.position.set(0, 0, (PIECES[target].face || 3.0)); }
    o.traverse(function (m) { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; if (key === 'sign') { m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.9; signMats.push(m.material); } } });
    if (target === 'house') { var g = new THREE.Group(); g.add(o); dressings[key.slice(6)] = g; pieces.house.add(g); g.visible = false; }
    else pieces[target].add(o);
    loaded[key] = true;
  }
  var ready = Promise.all(Object.keys(MODELS).map(function (k) {
    if (!opts.gltfLoader) { warn('no gltfLoader: ' + k + ' not loaded'); return null; }
    return new Promise(function (res) { opts.gltfLoader.load(BASE + MODELS[k], function (gl) { place(k, gl.scene); res(k); }, undefined, function (e) { warn(MODELS[k] + ' not loaded (' + (e && e.message || e) + ')'); res(null); }); });
  }));

  /* ---------------------------------------------------------------- CONFETTI over the house (2:14:52), off the caller's dt */
  var CONF = 1400, confGeo = new THREE.BufferGeometry(), confPos = new Float32Array(CONF * 3), confVel = new Float32Array(CONF * 3), confCol = new Float32Array(CONF * 3);
  var palette = [[1, 0.2, 0.2], [0.2, 1, 0.4], [0.3, 0.5, 1], [1, 0.9, 0.2], [0.9, 0.3, 1], [1, 1, 1]];
  for (var i = 0; i < CONF; i++) { var c = palette[i % palette.length]; confCol.set(c, i * 3); }
  confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3)); confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
  var confetti = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.95 }));
  confetti.visible = false; confetti.frustumCulled = false; group.add(confetti);
  var confT = -1;
  function confettiAt(t) {   // a pure function of seconds since the burst: cannons at the portal throw it out over the stalls
    if (t < 0 || t > 14) { confetti.visible = false; return; }
    confetti.visible = true; seed = 4242;
    for (var i = 0; i < CONF; i++) {
      var side = i % 2 ? 1 : -1, vx = side * (-1.5 - rnd() * 4), vy = 9 + rnd() * 6, vz = -(6 + rnd() * 10), t0 = rnd() * 1.2, tt = Math.max(0, t - t0);
      var drag = 1 - Math.exp(-tt * 0.9), fall = Math.max(0, tt - 1.6);
      var x = side * 6.8 + vx * drag / 0.9, z = 0.5 + vz * drag / 0.9 + Math.sin(tt * 3 + i) * 0.3, y = 9.2 + vy * drag / 0.9 - 1.6 * fall - 0.6 * fall * fall * 0.15;
      y = Math.max(y, z < -2.2 ? -1.6 : 0.02);
      confPos[i * 3] = x + Math.sin(tt * 2.1 + i) * 0.4; confPos[i * 3 + 1] = tt > 0 ? y : -50; confPos[i * 3 + 2] = z;
    }
    confGeo.attributes.position.needsUpdate = true;
  }

  /* ---------------------------------------------------------------- THE STATE */
  var cur = { dress: null };
  function offset(name, k) {
    var P = PIECES[name], m = movers[name]; if (!m) return;
    m.position.set(0, 0, 0);
    if (P.axis === 'xz') {   // the bedroom: in along x on its upstage lane, then down to its face (RULING CS, re-cut for Morsani)
      var dx = P.off, dz = P.offZ, tot = Math.abs(dx) + Math.abs(dz), s = k * tot;
      var zpart = Math.min(s, Math.abs(dz)), xpart = Math.max(0, s - Math.abs(dz));
      m.position.z = Math.sign(dz) * zpart; m.position.x = Math.sign(dx) * xpart;
    } else m.position[P.axis] = P.off * k;
    m.visible = !(k >= 0.999 && (P.axis === 'y' || name === 'house') && api.hideParked);
  }
  function apply(S) {
    S = S || {};
    var P = S.pieces || {};
    Object.keys(PIECES).forEach(function (n) { if (n in P) offset(n, P[n]); });
    if (S.dress && S.dress !== cur.dress) { Object.keys(dressings).forEach(function (d) { dressings[d].visible = d === S.dress; }); cur.dress = S.dress; }
    if (S.portal) { var nm = portal.userData.neon; nm.emissive.set(S.portal.col || nm.emissive.getStyle()); nm.emissiveIntensity = 1.4 * (S.portal.lvl || 0); }
    if ('signCol' in S) signMats.forEach(function (m) { if (S.signCol) { m.emissive.set(S.signCol); m.emissiveIntensity = 2.1; } else { m.emissive.set(0xffffff); m.emissiveIntensity = 0.9; } });
    if (S.signDark) signMats.forEach(function (m) { m.emissiveIntensity = 0.05; });   // RULING CU: dark as it flies
    if ('neon' in S) nwMats.forEach(function (m, i) { m.emissiveIntensity = (S.neon == null ? 1 : S.neon) * (i === nwMats.length - 1 ? 1.4 : 1.2); });
    if ('confettiT' in S) confettiAt(S.confettiT);
  }
  function tick(dt) { /* everything above is a function of the state; nothing ambient yet */ }
  function check() {
    var out = { pieces: Object.keys(pieces).length, models: Object.keys(loaded), warnings: warnings.slice() };
    out.missingModels = Object.keys(MODELS).filter(function (k) { return !loaded[k]; });
    return out;
  }
  var api = { hideParked: false };
  return Object.assign(api, { masking: masking, maskLeg: maskLeg, maskBorder: maskBorder, group: group, pieces: pieces, movers: movers, dressings: dressings, PIECES: PIECES, STAGE: STAGE, ready: ready, apply: apply, tick: tick, check: check, warnings: warnings });
}
root.BEETLEJUICE_SCENERY = { build: build, PIECES: PIECES, STAGE: STAGE };
})(typeof window !== 'undefined' ? window : globalThis);
