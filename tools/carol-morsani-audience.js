/* Carol Morsani Hall's audience: its seats and its ways, measured in the page (midtown.html, THE FOURTH HOUSE: THE AUDIENCE).

     python -I tools/carol-morsani-audience.py <port>      (a headless Chrome on midtown.html, the hall built; ~1–2 min)

   writes assets/carol-morsani-audience.json. Everything is measured with the walk's own rays (MIDTOWN.walk: rayDown, rayUp,
   rayH, its collision grid), in the hall's own frame (CMH.root's: the turned file frame, metres, the stage toward +z, the glass
   front at z −72, the lobby floor y 3.2), with the hall's three pairs of street doors standing open.

   THE WALKABLE FLOOR, ALL ITS LEVELS. A 0.1 m grid over the hall and its lobby and the pavement in front (x ±29.45, z −76.5…0.5).
   In every column, straight down from under the lobby's ceiling, every surface with 1.9 m clear over it is a floor (a NODE): the
   orchestra, the lobby, the three landings, the tiers' rows and aisles, each tread of the three spiral stairs (a turn over
   another). Two nodes in neighbouring columns are JOINED when they are within RISE of each other and nothing stands between them
   at 0.5, 1.0 and 1.6 m over the higher (rayH): the chairs (the file's 1 m blocks), the walls, the rails, the edges of the tiers
   are the gaps. A node is WALKABLE when nothing unjoined is within ROOM of it (0.1 m among the seats — people squeeze along a
   row —, 0.3 m everywhere else).
   THE WAYS: shortest ways over the walkable nodes (Dijkstra, 8 neighbours, never cutting a corner) from each HUB — the three
   street doors (just inside the glass), each auditorium doorway's lobby side (the orchestra's two at the lobby floor; the
   mezzanine's, the balcony's and the gallery's six each on their landings), the foot of each spiral stair — and each way pulled
   straight where the floor allows (every column under the straight line joined and walkable), then given points wherever the
   floor leaves a straight line between two points by more than 0.15 m (the steps of an aisle, the treads of a stair).
   THE SEATS (the file's table, CMH.root.userData.seats): each one's way along its row from the middle of the gap in front of it;
   the doorway it comes in by (of its own level: the shortest way in from the middle street door through it); its level (the
   doorway's tier; the side boxes, |x| > 14.3 forward of the hall's side doors, named apart); a seat with no way to it, or whose
   seated eye does not see the stage's middle, is listed and never sold.
   THE SPOTS where people stand and wait (the lobby before the house opens, the landings at the interval): a loose lattice on
   walkable floor clear of every way, each with its way to the hubs of its floor.
   Nothing here is game timing: it runs once, by hand, and its result is data. */
window.CMA_NAV = async function CMA_NAV(opts = {}) {
  const M = MIDTOWN, T = M.THREE, R = M.carolMorsani.root, W = M.walk, Q = M.carolMorsani.spec;
  const t0 = performance.now(), log = [], say = s => { log.push(`${((performance.now() - t0) / 1000).toFixed(1)} s ${s}`); window.__cmaProg = log[log.length - 1]; };
  if (W.col.stale) M.carolMorsani.check();                                 // (its check rebuilds the walk's grid first, and puts back all it moved)
  R.updateMatrixWorld(true);
  const e = R.matrixWorld.elements, OY = e[13];
  const wx = (x, z) => e[0] * x + e[8] * z + e[12], wz = (x, z) => e[2] * x + e[10] * z + e[14];
  const DOORS = M.doors.spec, keep = DOORS.list.map(d => [d, d.u, d.want, d.angle]);
  const snap = (d, u) => { d.u = d.want = u; d.angle = u * u * (3 - 2 * u) * DOORS.swing; for (const l of d.leaves) { l.rotation.y = -l.userData.s * d.angle; l.updateMatrixWorld(true); } };
  for (const d of DOORS.list) if (/^Carol Morsani street doors/.test(d.name)) snap(d, 1);
  const RISE = 0.34, HEAD = 1.76, TOP = 26.0, BOT = -2.6, WALLH = [0.46, 0.8, 1.2, 1.7];   // (the walk's own: its step 0.40 and the rise here under it, its head 1.75, its wall rays)
  const G = { x0: -29.45, z0: -76.5, cell: 0.1 }; G.nx = Math.round((29.45 - G.x0) / G.cell) + 1; G.nz = Math.round((0.5 - G.z0) / G.cell) + 1;
  const NC = G.nx * G.nz, CX = i => G.x0 + i * G.cell, CZ = j => G.z0 + j * G.cell;
  const inHall = (x, z) => z > Q.hall.z1 || (Math.abs(x) < Q.hall.x && z > Q.hall.z0);
  const yieldNow = () => new Promise(r => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });   // (a tool's pause for the page to breathe, not game timing; a timer is throttled in a hidden tab)
  try {
    // 1. THE NODES: every floor with headroom in every column
    const colStart = new Int32Array(NC + 1), ys = [];
    for (let j = 0; j < G.nz; j++) {
      for (let i = 0; i < G.nx; i++) {
        const c = j * G.nx + i, x = CX(i), z = CZ(j), X = wx(x, z), Z = wz(x, z);
        colStart[c] = ys.length;
        let y = OY + TOP;
        for (let k = 0; k < 80; k++) {
          const h = W.rayDown(X, y, Z); if (h === null || h - OY < BOT) break;
          if (W.rayUp(X, h + 0.02, Z, HEAD + 0.05) > HEAD) ys.push(h - OY);
          y = h - 0.03;
        }
      }
      if (j % 40 === 0) await yieldNow();
    }
    colStart[NC] = ys.length;
    const N = ys.length, Y = Float32Array.from(ys), COL = new Int32Array(N);
    for (let c = 0; c < NC; c++) for (let n = colStart[c]; n < colStart[c + 1]; n++) COL[n] = c;
    say(`${G.nx} × ${G.nz} columns, ${N} floors with headroom`);
    // 2. THE JOINS: +x (0), −x (1), +z (2), −z (3)
    const J = new Int32Array(N * 4).fill(-1);
    const near = (c, y) => { let best = -1, bd = RISE + 1e-6; for (let n = colStart[c]; n < colStart[c + 1]; n++) { const d = Math.abs(Y[n] - y); if (d <= bd) { bd = d; best = n; } } return best; };
    let walls = 0;
    for (let n = 0; n < N; n++) {
      const c = COL[n], i = c % G.nx, j = (c - i) / G.nx, x = CX(i), z = CZ(j);
      for (const [dir, di, dj] of [[0, 1, 0], [2, 0, 1]]) {
        if (i + di >= G.nx || j + dj >= G.nz) continue;
        const b = near(c + di + dj * G.nx, Y[n]); if (b < 0) continue;
        const ldx = di, ldz = dj, Wdx = e[0] * ldx + e[8] * ldz, Wdz = e[2] * ldx + e[10] * ldz, y0 = Math.max(Y[n], Y[b]) + OY;
        if (WALLH.some(hh => W.rayH(wx(x, z), y0 + hh, wz(x, z), Wdx, Wdz, G.cell) < G.cell)) { walls++; continue; }
        J[n * 4 + dir] = b; J[b * 4 + dir + 1] = n;
      }
      if (n % 60000 === 0) await yieldNow();
    }
    say(`joined (rise ${RISE} m; ${walls} joins stopped by something standing)`);
    // 3. WALKABLE: the distance (in joins) to the nearest node short of a join, against ROOM
    const dist = new Uint8Array(N).fill(255), qu = new Int32Array(N); let qh = 0, qt = 0;
    for (let n = 0; n < N; n++) if (J[n * 4] < 0 || J[n * 4 + 1] < 0 || J[n * 4 + 2] < 0 || J[n * 4 + 3] < 0) { dist[n] = 0; qu[qt++] = n; }
    // (the hall's passages away from the seats: a node with anything within 0.11 m of a body's shoulders and head — a thin door jamb
    // between two columns that the joins' rays pass — counts as an edge too)
    const jamb = new Uint8Array(N);
    { const ns = new Uint8Array(NC), STs = R.userData.seats; for (let k = 0; k < STs.length; k += 9) { const ci = Math.round((STs[k] - G.x0) / G.cell), cj = Math.round((STs[k + 2] - G.z0) / G.cell); for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { if (a * a + b * b > 36) continue; const ii = ci + a, jj = cj + b; if (ii >= 0 && jj >= 0 && ii < G.nx && jj < G.nz) ns[jj * G.nx + ii] = 1; } }
      for (let n = 0; n < N; n++) { const c = COL[n], i = c % G.nx, j = (c - i) / G.nx, x = CX(i), z = CZ(j); if (z < Q.glassZ - 0.5 || (inHall(x, z) && ns[c] && Math.abs(Y[n] - Q.lobby) > 0.1)) continue;   /* (the lobby, its stairs and landings too: a newel post or a rail's end) */   // (every passage and doorway of the hall at every level; among the seats only at the lobby's floor — a row's riser stands within reach of the row behind's legroom)
        const X = wx(x, z), Z = wz(x, z), rj = inHall(x, z) ? 0.11 : 0.16; let hit = false; for (const hh of [1.2, 1.6]) for (let a = 0; a < 8 && !hit; a++) if (W.rayH(X, Y[n] + OY + hh, Z, Math.sin(a * Math.PI / 4), Math.cos(a * Math.PI / 4), rj) < rj) hit = true;
        if (hit) jamb[n] = 1; } }   /* (not walkable itself; its neighbours keep their own room) */
    while (qh < qt) { const n = qu[qh++], dn = dist[n]; if (dn >= 4) continue; for (let k = 0; k < 4; k++) { const b = J[n * 4 + k]; if (b >= 0 && dist[b] > dn + 1) { dist[b] = dn + 1; qu[qt++] = b; } } }
    // the seating (a metre round any seat of the table): room 0 — people squeeze along a row; the hall's passages and doorways 0.2 m (a body clear of the jambs)
    const nearSeat = new Uint8Array(NC), ST = R.userData.seats; for (let k = 0; k < ST.length; k += 9) { const ci = Math.round((ST[k] - G.x0) / G.cell), cj = Math.round((ST[k + 2] - G.z0) / G.cell); for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) { if (a * a + b * b > 100) continue; const ii = ci + a, jj = cj + b; if (ii >= 0 && jj >= 0 && ii < G.nx && jj < G.nz) nearSeat[jj * G.nx + ii] = 1; } }
    const ROOM = n => { const c = COL[n], i = c % G.nx, j = (c - i) / G.nx; if (inHall(CX(i), CZ(j))) return nearSeat[c] ? 0 : 2; const y = Y[n]; return [Q.lobby, 10.15, 16.16, 22.32].some(f => Math.abs(y - f) < 0.06) || CZ(j) < Q.glassZ ? 2 : 1; };   // (the hall 0, a stair 1: their treads are narrow wedges; a floor 2 — the landings' way past a glass balustrade's end onto the gallery's side stair is a metre wide)
    const P = new Uint8Array(N); let np = 0; for (let n = 0; n < N; n++) if (dist[n] >= ROOM(n) && !jamb[n]) { P[n] = 1; np++; }
    say(`${np} walkable`);
    const xyz = n => { const c = COL[n], i = c % G.nx; return [CX(i), Y[n], CZ((c - i) / G.nx)]; };
    // the node a column holds nearest y (walkable only, within tol)
    const colOf = (x, z) => { const i = Math.round((x - G.x0) / G.cell), j = Math.round((z - G.z0) / G.cell); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : j * G.nx + i; };
    const nodeAt = (x, y, z, tol = 0.2, walk = true) => { const c = colOf(x, z); if (c < 0) return -1; let best = -1, bd = tol; for (let n = colStart[c]; n < colStart[c + 1]; n++) { if (walk && !P[n]) continue; const d = Math.abs(Y[n] - y); if (d <= bd) { bd = d; best = n; } } return best; };
    const snapTo = (x, y, z, m = 0.6, tol = 0.35) => { let best = -1, bd = Infinity; const r = Math.ceil(m / G.cell); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const n = nodeAt(x + a * G.cell, y, z + b * G.cell, tol); if (n >= 0) { const d = a * a + b * b + (Math.abs(Y[n] - y) / G.cell) ** 2; if (d < bd) { bd = d; best = n; } } } return best; };
    // the diagonal join: both ways round the corner reach the same node, all walkable
    const diag = (n, kx, kz) => { const a = J[n * 4 + kx], b = J[n * 4 + kz]; if (a < 0 || b < 0 || !P[a] || !P[b]) return -1; const p = J[a * 4 + kz], q = J[b * 4 + kx]; return p >= 0 && p === q && P[p] ? p : -1; };
    // 4. THE FIELDS (a step onto a node near something costs more: the ways keep to the middle of an aisle where they can)
    const PEN = [1.5, 0.6, 0.2, 0];
    const field = (src, ok) => {
      const d = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), hk0 = new Float32Array(N * 4 + 16), hv0 = new Int32Array(N * 4 + 16); let hn = 0, hk = hk0, hv = hv0;
      const push = (k, v) => { if (hn >= hk.length) { const a = new Float32Array(hk.length * 2), b = new Int32Array(hv.length * 2); a.set(hk); b.set(hv); hk = a; hv = b; } let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; };
      const pop = () => { const v = hv[0], k = hk[--hn], w = hv[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = k; hv[i] = w; return v; };
      if (src < 0) return { d, prev };
      d[src] = 0; push(0, src);
      while (hn) {
        const n = pop(), dn = d[n];
        if (dn > d[n]) continue;
        for (let k = 0; k < 4; k++) { const b = J[n * 4 + k]; if (b < 0 || !P[b] || (ok && !ok(b))) continue; const nd = dn + Math.hypot(1, (Y[b] - Y[n]) / G.cell * 0.5) + PEN[Math.min(3, dist[b])]; if (Math.fround(nd) < d[b]) { d[b] = nd; prev[b] = n; push(d[b], b); } }
        for (const [kx, kz] of [[0, 2], [0, 3], [1, 2], [1, 3]]) { const b = diag(n, kx, kz); if (b < 0 || (ok && !ok(b))) continue; const nd = dn + Math.SQRT2 + PEN[Math.min(3, dist[b])]; if (Math.fround(nd) < d[b]) { d[b] = nd; prev[b] = n; push(d[b], b); } }
      }
      return { d, prev };
    };
    // straight from node a to node b: every column under the line joined to the last and walkable → true
    const los = (a, b) => {
      const [ax, , az] = xyz(a), [bx, , bz] = xyz(b), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (G.cell * 0.34)));
      let cur = a, ci = COL[a]; const need = Math.min(dist[a], dist[b], 3);   // (no nearer to anything than both ends are)
      for (let k = 1; k <= n; k++) {
        const c = colOf(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (c === ci) continue;
        const di = (c % G.nx) - (ci % G.nx), dj = Math.floor(c / G.nx) - Math.floor(ci / G.nx);
        let nx_ = -1;
        if (di && dj) nx_ = diag(cur, di > 0 ? 0 : 1, dj > 0 ? 2 : 3);
        else if (di) nx_ = J[cur * 4 + (di > 0 ? 0 : 1)]; else nx_ = J[cur * 4 + (dj > 0 ? 2 : 3)];
        if (Math.abs(di) > 1 || Math.abs(dj) > 1 || nx_ < 0 || !P[nx_] || dist[nx_] < need) return null;
        cur = nx_; ci = c;
      }
      if (cur !== b) return null;
      // and the walk's own wall rays along the straight line itself, from the higher end (as the page's check tests a way)
      const X0 = wx(ax, az), Z0 = wz(ax, az), X1 = wx(bx, bz), Z1 = wz(bx, bz), L2 = Math.hypot(X1 - X0, Z1 - Z0), y0 = Math.max(Y[a], Y[b]) + OY;
      if (L2 > 1e-3 && [0.46, 0.5, 0.8, 0.9, 1.2, 1.3, 1.7].some(h => W.rayH(X0, y0 + h, Z0, (X1 - X0) / L2, (Z1 - Z0) / L2, L2) < L2)) return null;
      if (L2 > 1e-3 && !wide(X0, Z0, X1, Z1, y0)) return null;
      return true;
    };
    // a body's shoulders and head clear the whole way: two more rays 0.1 m either side of the line at 1.2 and 1.6 m (a corner the line
    // cuts between two walkable columns, a door jamb)
    const wide = (X0, Z0, X1, Z1, y0) => { const L = Math.hypot(X1 - X0, Z1 - Z0); if (L < 1e-3) return true; const ux = (X1 - X0) / L, uz = (Z1 - Z0) / L; for (const off of [-0.1, 0.1]) for (const h of [1.2, 1.6]) if (W.rayH(X0 - uz * off, y0 + h, Z0 + ux * off, ux, uz, L) < L) return false; return true; };
    // the floor under the straight line a → b (the nodes walked), as [s, y]
    const along = (a, b) => {
      const [ax, , az] = xyz(a), [bx, , bz] = xyz(b), L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (G.cell * 0.34))), out = [[0, Y[a]]];
      let cur = a, ci = COL[a];
      for (let k = 1; k <= n; k++) {
        const c = colOf(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (c === ci) continue;
        const di = (c % G.nx) - (ci % G.nx), dj = Math.floor(c / G.nx) - Math.floor(ci / G.nx);
        cur = di && dj ? diag(cur, di > 0 ? 0 : 1, dj > 0 ? 2 : 3) : di ? J[cur * 4 + (di > 0 ? 0 : 1)] : J[cur * 4 + (dj > 0 ? 2 : 3)]; ci = c;
        out.push([L * k / n, Y[cur]]);
      }
      return out;
    };
    // the way from node n down field F to its source, pulled straight, then given points where the floor leaves the line by > 0.15
    const way = (F, n) => {
      if (n < 0 || !(F.d[n] < Infinity)) return null;
      const cells = []; for (let q = n, k = 0; q >= 0 && k < 200000; q = F.prev[q], k++) cells.push(q);
      const keepN = [cells[0]]; let a = 0; const L = cells.length;
      while (a < L - 1) {
        let ok = a + 1, st = 2;
        while (a + st < L && los(cells[a], cells[a + st])) { ok = a + st; st *= 2; }
        let lo = ok, hi = Math.min(L - 1, a + st); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (los(cells[a], cells[m])) lo = m; else hi = m; }
        if (hi > lo && hi === L - 1 && los(cells[a], cells[hi])) lo = hi;
        keepN.push(cells[lo]); a = lo;
      }
      const out = [];
      for (let k = 0; k < keepN.length; k++) {
        const [x, y, z] = xyz(keepN[k]);
        if (k) {
          const [px, py, pz] = xyz(keepN[k - 1]), A = along(keepN[k - 1], keepN[k]), Ls = A[A.length - 1][0] || 1;
          const split = (s0, y0, s1, y1) => { let worst = 0, ws = -1, wy = 0; for (const [s, yy] of A) if (s > s0 + 1e-6 && s < s1 - 1e-6) { const dv = Math.abs(yy - (y0 + (y1 - y0) * (s - s0) / (s1 - s0))); if (dv > worst) { worst = dv; ws = s; wy = yy; } } if (worst > 0.15) { split(s0, y0, ws, wy); out.push([px + (x - px) * ws / Ls, wy, pz + (z - pz) * ws / Ls]); split(ws, wy, s1, y1); } };
          split(0, py, Ls, y);
        }
        out.push([x, y, z]);
      }
      return refine(out);
    };
    // the way as the page walks it (straight between its points, y between theirs) against the walk's own floor every 0.1 m: a point
    // added where the floor leaves that line by more than 0.2 m (a row's edge, a step's nosing); null if any straight run, so walked,
    // meets something standing (the page's check's own test: 0.5, 0.9 and 1.3 m over its higher end)
    const refine = pts => {
      const out = [pts[0]];
      for (let k = 1; k < pts.length; k++) {
        let a = out[out.length - 1]; const b = pts[k];
        for (let guard = 0; guard < 400; guard++) {
          const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(L / 0.1)); let hit = null;
          for (let s = 1; s < n; s++) { const u = s / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, yl = a[1] + (b[1] - a[1]) * u, fl = (dx, dz) => { const f = W.rayDown(wx(x, z) + dx, yl + 0.4 + OY, wz(x, z) + dz); return f === null ? null : f - OY; }, fy = fl(0, 0);
            // (a crack in the scanned floor, a few centimetres wide, shows what is under it, a slab or the lobby: no step down when the floor 12 cm to a side is where the line has it — the page's check has the same rule)
            if ((fy === null || yl - fy > 0.2) && [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]].some(([dx, dz]) => { const g = fl(dx, dz); return g !== null && Math.abs(g - yl) <= 0.2; })) continue;
            if (fy === null || Math.abs(fy - yl) > 0.2) { hit = [x, fy === null ? yl : fy, z]; break; } }
          if (!hit) break;
          out.push(hit); a = hit;
        }
        out.push(b);
      }
      for (let k = 1; k < out.length; k++) { const a = out[k - 1], b = out[k], X0 = wx(a[0], a[2]), Z0 = wz(a[0], a[2]), X1 = wx(b[0], b[2]), Z1 = wz(b[0], b[2]), L = Math.hypot(X1 - X0, Z1 - Z0); if (L < 1e-3) continue; const y0 = Math.max(a[1], b[1]) + OY; if ([0.5, 0.9, 1.3].some(h => W.rayH(X0, y0 + h, Z0, (X1 - X0) / L, (Z1 - Z0) / L, L) < L)) return null; if (!wide(X0, Z0, X1, Z1, y0)) return null; }
      return out;
    };
    // a body's room along a way as the page's check measures it: every 0.1 m, nothing within 0.1 m round at 1.2 and 1.6 m over the floor
    const roomy = pts => { for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(L / 0.1));
      for (let j = 0; j <= n; j++) { const u = j / n, x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u + OY, X = wx(x, z), Z = wz(x, z);
        for (const hh of [1.2, 1.6]) for (let q = 0; q < 8; q++) if (W.rayH(X, y + hh, Z, Math.sin(q * Math.PI / 4), Math.cos(q * Math.PI / 4), 0.1) < 0.1) return false; } } return true; };
    const rnd = p => p.map(q => [+q[0].toFixed(2), +q[1].toFixed(2), +q[2].toFixed(2)]);
    const wlen = p => { let s = 0; for (let k = 1; k < p.length; k++) s += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1], p[k][2] - p[k - 1][2]); return s; };
    if (opts.keep) window.__cmaNav = { G, Y, COL, colStart, J, P, dist, xyz, nodeAt, snapTo, field, way, los };
    if (opts.stop === 'grid') return { log, N, np };
    // 5. THE HUBS (the file frame's numbers, as THE FOURTH HOUSE's check walks its doorways; cmhF turns them: x → −x, z → −z)
    const F2R = (x, y, z) => [-x, y, -z];
    const hubs = [];
    for (const d of Q.doors) hubs.push({ id: 'street:' + d.name, kind: 'street', level: 'lobby', name: d.name, at: [d.x, Q.lobby, Q.glassZ + 1.2], out: [d.x, Q.lobby, Q.glassZ - 1.3] });
    const DW = [['orchestra', 'outer', 10.15, 3.2, 43.43, 0.78, 0.62]];
    for (const [t, y] of [['mezzanine', 10.15], ['balcony', 16.16], ['gallery', 22.32]]) DW.push([t, 'outer', 10.15, y, 43.43, 0.78, 0.62], [t, 'inner', 6.11, y, 47.2, 0.55, 0.83]);
    for (const [t, ys] of [['mezzanine', 7.9], ['balcony', 13.36], ['gallery', 19.22]]) DW.push([t, 'side', 17.77, ys, 19.01, 1, 0.03]);
    for (const [tier, kind, ax, y, az, nx, nz] of DW) for (const s of [-1, 1]) {
      const h = s < 0 ? 'house right' : 'house left', fx = s * ax, fnx = s * nx;
      hubs.push({ id: `door:${tier} ${kind}, ${h}`, kind: 'door', level: tier, side: s, name: `${tier} ${kind} doorway, ${h}`, at: F2R(fx + fnx * 1.4, y, az + nz * 1.4), mouth: F2R(fx, y, az), inner: F2R(fx - fnx * 1.0, y, az - nz * 1.0) });
    }
    for (const h of hubs) { h.node = snapTo(h.at[0], h.at[1], h.at[2], 0.8, 0.45); if (h.node >= 0) h.at = xyz(h.node); }
    say(`hubs: ${hubs.map(h => `${h.id} ${h.node >= 0 ? 'ok' : 'NOT ON THE FLOOR'}`).join('; ')}`);
    // the fields from the street doors first: which stair each upper doorway is reached by (the middle door's way), its foot a hub
    const Fs = {}; let fieldMs = 0;
    const getF = h => { if (!Fs[h.id]) { const a = performance.now(); Fs[h.id] = field(h.node); fieldMs += performance.now() - a; } return Fs[h.id]; };
    const mid = hubs.find(h => h.kind === 'street' && Math.abs(h.at[0]) < 1);
    const Fm = getF(mid); await yieldNow();
    const stairs = [];
    for (const h of hubs.filter(q => q.kind === 'door' && q.level !== 'orchestra')) {
      if (h.node < 0 || !(Fm.d[h.node] < Infinity)) { h.unreached = true; continue; }
      const path = []; for (let q = h.node; q >= 0; q = Fm.prev[q]) path.push(q);   // the doorway back to the street door
      path.reverse();                                                                  // street door → doorway
      let foot = -1; for (let k = 0; k < path.length; k++) if (Y[path[k]] > Q.lobby + 0.12) { foot = path[Math.max(0, k - 3)]; break; }
      if (foot < 0) { h.unreached = true; continue; }
      { const [x0, y0, z0] = xyz(foot), s2 = snapTo(x0, y0, z0, 0.6, 0.15); if (s2 >= 0) foot = s2; }   // (a walkable node: clear of the newel and the rail's end)
      const [fx, fy, fz] = xyz(foot);
      let st = stairs.find(s => Math.hypot(s.at[0] - fx, s.at[2] - fz) < 3.0);
      if (!st) { st = { id: `stair:${stairs.length}`, kind: 'stair', level: 'lobby', node: foot, at: [fx, fy, fz] }; stairs.push(st); }
      h.stair = st.id;
    }
    for (const s of stairs) { const [x, , z] = s.at; s.name = Math.abs(x) < 6 ? 'the middle spiral stair' : x < 0 ? 'the house right spiral stair' : 'the house left spiral stair'; hubs.push(s); }
    say(`stairs: ${stairs.map(s => `${s.name} foot (${s.at.map(v => v.toFixed(2)).join(', ')})`).join('; ')}`);
    // 6. THE SEATS
    const S = R.userData.seats, ns = S.length / 9, doors = hubs.filter(h => h.kind === 'door' && h.node >= 0 && !h.unreached);
    // each doorway's own field INTO the hall (from its lobby side, never back out into the lobby: a seat's doorway is the one it is reached through)
    const Fin = {}; for (const h of doors) { const [hx, , hz] = h.at; Fin[h.id] = field(h.node, b => { const [x, , z] = xyz(b); return inHall(x, z) || Math.hypot(x - hx, z - hz) < 3.0; }); await yieldNow(); }
    const lobbyCost = h => Fm.d[h.node] * G.cell;
    const seats = [], unsold = { noWay: [], view: [], legroom: [] };
    // a general ray through the walk's grid (its triangles, both faces): blocked before far?
    const Tt = W.col.T, cellI = x => Math.min(W.col.nx - 1, Math.max(0, Math.floor((x - W.col.x0) / W.WALK.cell))), cellJ = z => Math.min(W.col.nz - 1, Math.max(0, Math.floor((z - W.col.z0) / W.WALK.cell)));
    const tri = (t, ox, oy, oz, dx, dy, dz, far) => { const o = t * 9, e1x = Tt[o + 3], e1y = Tt[o + 4], e1z = Tt[o + 5], e2x = Tt[o + 6], e2y = Tt[o + 7], e2z = Tt[o + 8], px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) return false; const inv = 1 / det, tx = ox - Tt[o], ty = oy - Tt[o + 1], tz = oz - Tt[o + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) return false; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) return false; const d = (e2x * qx + e2y * qy + e2z * qz) * inv; return d > 1e-3 && d < far; };
    const blocked = (a, b) => { const C = W.col, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz), ux = dx / L, uy = dy / L, uz = dz / L, n = Math.ceil(L / (W.WALK.cell * 0.5));
      if (++C.query > 0xfffffff0) { C.stamp.fill(0); C.query = 1; } const qq = C.query;
      for (let k = 0; k <= n; k++) { const ci = cellJ(a[2] + dz * k / n) * C.nx + cellI(a[0] + dx * k / n), yk = a[1] + dy * k / n; for (let q = C.start[ci]; q < C.start[ci + 1]; q++) { const t = C.list[q]; if (C.stamp[t] === qq) continue; if (C.Y1[t] < yk - 1.5 || C.Y0[t] > yk + 1.5) continue; C.stamp[t] = qq; if (tri(t, a[0], a[1], a[2], ux, uy, uz, L)) return true; } }
      return false; };
    const toW = (x, y, z) => [wx(x, z), y + OY, wz(x, z)];
    const stageAt = [[0, 1.2, 4.0], [-4, 1.2, 4.0], [4, 1.2, 4.0]];
    const boxSide = 14.3, boxZ = -20.5;
    for (let i = 0; i < ns; i++) {
      const o = 9 * i, x = S[o], y = S[o + 1], z = S[o + 2], fx = S[o + 3], fz = S[o + 4];
      // the gap in front: the walkable nodes at the seat's floor along its facing, the one furthest from anything
      let leg = -1, bestD = -1;
      for (let dd = 0.25; dd <= 0.9; dd += 0.05) { const n = nodeAt(x + fx * dd, y, z + fz * dd, 0.12); if (n >= 0 && dist[n] > bestD) { bestD = dist[n]; leg = n; } }
      const seat = { i, level: null };
      seats.push(seat);
      if (leg < 0) { unsold.legroom.push(i); continue; }
      let bh = null, bc = Infinity;
      for (const h of doors) { const d = Fin[h.id].d[leg]; if (!(d < Infinity)) continue; const cost = d * G.cell + lobbyCost(h); if (cost < bc) { bc = cost; bh = h; } }
      if (!bh) { unsold.noWay.push(i); continue; }
      const eye = toW(x - fx * 0.1, y + 1.24, z - fz * 0.1), seen = stageAt.filter(p => !blocked(eye, toW(...p))).length;
      if (!seen) { unsold.view.push(i); continue; }
      const p = way(Fin[bh.id], leg);
      if (!p) { unsold.noWay.push(i); continue; }
      if (!roomy(p)) { (unsold.noRoom = unsold.noRoom || []).push(i); continue; }   // (its way brushes a rail's end or a riser at a body's shoulders: not sold)
      seat.door = bh.id; seat.way = rnd(p); seat.seen = seen; seat.leg = rnd([xyz(leg)])[0];
      seat.level = Math.abs(x) > boxSide && z > boxZ && bh.level !== 'orchestra' ? bh.level + ' boxes' : bh.level;
      if (i % 100 === 0) { window.__cmaProg = `seat ${i}`; await yieldNow(); }
    }
    say(`seats: ${seats.filter(s => s.way).length} with a way; not sold: ${unsold.legroom.length} with no floor in front, ${unsold.noWay.length} with no way, ${unsold.view.length} not seeing the stage`);
    // THE GALLERY DESK's crew (midtown.html, THE GALLERY DESK): each chair's way in from the doorway of its tier that reaches it shortest
    const crew = [], dk = M.carolMorsani.built && M.carolMorsani.built.desk;
    if (dk) for (const post of dk.posts) {
      const n = snapTo(post.x, post.y, post.z, 0.35, 0.15); if (n < 0) { crew.push({ role: post.role, post: [post.x, post.y, post.z], why: 'no floor at the chair' }); continue; }
      let bh = null, bc = Infinity; for (const h of doors) { const d = Fin[h.id].d[n]; if (d < Infinity && d * G.cell + lobbyCost(h) < bc) { bc = d * G.cell + lobbyCost(h); bh = h; } }
      const p = bh ? way(Fin[bh.id], n) : null;
      crew.push(p ? { role: post.role, post: [post.x, post.y, post.z], door: bh.id, way: rnd(p) } : { role: post.role, post: [post.x, post.y, post.z], why: 'no way to the chair' });
    }
    say(`the desk's crew: ${crew.map(c => `${c.role} ${c.way ? 'by ' + c.door : c.why}`).join(', ') || 'no desk'}`);
    if (opts.keep) Object.assign(window.__cmaNav, { Fs, hubs, seats, unsold });
    if (opts.stop === 'seats') return { log };
    // 7. THE LOBBY'S WAYS: street door → the orchestra doorways and the stairs' feet; stair foot → its doorways
    for (const h of hubs.filter(q => q.kind === 'stair')) { getF(h); await yieldNow(); }
    const ways = {};
    const put = (from, to) => { const F = getF(to), p = way(F, from.node); if (p) ways[`${from.id}>${to.id}`] = rnd(p); return p; };
    const streets = hubs.filter(h => h.kind === 'street'), gates = [...doors.filter(h => h.level === 'orchestra'), ...hubs.filter(h => h.kind === 'stair')];
    for (const s of streets) for (const g of gates) put(s, g);
    for (const d of doors.filter(h => h.stair)) put(hubs.find(h => h.id === d.stair), d);
    say(`lobby ways: ${Object.keys(ways).length}`);
    // 8. THE SPOTS: a loose lattice on the lobby floor (and each landing), clear of the ways, each with its ways to its floor's hubs
    const onWay = []; for (const k of Object.keys(ways)) onWay.push(ways[k]);
    for (const s of seats) if (s.way) onWay.push(s.way.slice(-6));   // (the doorways' mouths)
    const segH = new Map(), HB = 2.0;   // every way's straight runs, by the 2 m squares they cross (so a spot asks only its own neighbourhood)
    for (const p of onWay) for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k], n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / HB) + 1; const seen = new Set(); for (let s = 0; s <= n; s++) { const key = `${Math.floor((a[0] + (b[0] - a[0]) * s / n) / HB)},${Math.floor((a[2] + (b[2] - a[2]) * s / n) / HB)}`; if (seen.has(key)) continue; seen.add(key); (segH.get(key) || segH.set(key, []).get(key)).push([a, b]); } }
    const nearWay = (x, y, z, m) => { const gx = Math.floor(x / HB), gz = Math.floor(z / HB); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [a, b] of segH.get(`${gx + i},${gz + j}`) || []) { if (Math.abs(a[1] - y) > 1.5 && Math.abs(b[1] - y) > 1.5) continue; const vx = b[0] - a[0], vz = b[2] - a[2], L2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[2]) * vz) / L2)); if (Math.hypot(a[0] + vx * t - x, a[2] + vz * t - z) < m) return true; } return false; };
    const spots = [], rng = (() => { let a = 1736; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    const levelsY = [['lobby', Q.lobby], ['mezzanine', 10.15], ['balcony', 16.16], ['gallery', 22.32]], step = 0.66;
    const CAP = { lobby: 520, mezzanine: 200, balcony: 200, gallery: 200 }, REACH = 20;   // spots a floor; a spot's ways only to the hubs within REACH m of it
    for (const [lv, ly] of levelsY) {
      const its = lv === 'lobby' ? gates : doors.filter(h => h.level === lv && h.kind === 'door');
      if (!its.length) continue;
      const cand = [];
      for (let z = -71.0, row = 0; z < -1; z += step * 0.87, row++) for (let x = -29 + (row % 2) * step / 2; x < 29; x += step) {
        const xx = x + (rng() - 0.5) * 0.14, zz = z + (rng() - 0.5) * 0.14;
        if (inHall(xx, zz)) continue;
        const n = nodeAt(xx, ly, zz, 0.06); if (n < 0 || dist[n] < 5) continue;                   // (0.5 m clear of anything)
        if (nearWay(xx, ly, zz, lv === 'lobby' ? 1.3 : 0.9)) continue;
        cand.push(n);
      }
      // the nearest to the hubs first (a crowd stands near where it is going), a little shuffled
      const nearH = () => rng();   // (spread over the whole floor in reach of its hubs, not bunched by them: the interval's crowd stands about the lobby and the landings)
      const keyed = cand.map(n => [n, nearH(n)]).sort((a, b) => a[1] - b[1]);
      let made = 0;
      for (const [n] of keyed) {
        if (made >= CAP[lv]) break;
        if (made % 40 === 0) { window.__cmaProg = `spots ${lv} ${made}`; await yieldNow(); }
        const sp = { id: `spot:${spots.length}`, level: lv, at: rnd([xyz(n)])[0], node: n, to: {} }, [sx, , sz] = xyz(n);
        let any = false;
        for (const h of [...its, ...(lv === 'lobby' ? streets : [])]) {
          if (Math.hypot(h.at[0] - sx, h.at[2] - sz) > REACH) continue;
          const F = getF(h); if (!(F.d[n] < Infinity)) continue; const p = way(F, n); if (!p) continue;
          sp.to[h.id] = rnd(p); if (h.kind !== 'street') any = true;
        }
        if (any) { spots.push(sp); made++; }
      }
      await yieldNow();
    }
    say(`spots: ${levelsY.map(([lv]) => `${lv} ${spots.filter(s => s.level === lv).length}`).join(', ')}; ${Object.keys(Fs).length} fields in ${(fieldMs / 1000).toFixed(1)} s`);
    const out = {
      format: 'carol-morsani-audience 1', generated_by: 'tools/carol-morsani-audience.js (python -I tools/carol-morsani-audience.py <port>) — re-run it when the hall changes; MIDTOWN.carolMorsani.audience.check() says when it must',
      frame: "CMH.root's (the hall's turned file frame): metres, the stage toward +z, the glass front at z -72, the lobby floor y 3.2",
      grid: { cell: G.cell, rise: RISE, head: HEAD, room: { seats: 0, stairs: 0.1, floors: 0.2 }, nodes: N, walkable: np },
      hubs: hubs.map(h => ({ id: h.id, kind: h.kind, level: h.level, name: h.name, side: h.side, at: h.at && rnd([h.at])[0], mouth: h.mouth, out: h.out, stair: h.stair, unreached: h.unreached || undefined })),
      seats: seats.map(s => s.way ? { i: s.i, level: s.level, door: s.door, seen: s.seen, leg: s.leg, way: s.way } : { i: s.i }),
      unsold, crew, ways, spots: spots.map(s => ({ id: s.id, level: s.level, at: s.at, to: s.to })), log,
    };
    say('done');
    return out;
  } finally {
    for (const [d, u, w] of keep) { snap(d, u); d.want = w; }
  }
};
'loaded';
