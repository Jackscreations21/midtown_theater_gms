// THE WALK SWEEP (2026-12-21, the load pass; the owner: "there are still some placses that if you walk to laag really bad").
// Evaluated in the page (tools/perf-walk.py runs it): every walkable spot on a grid (`step` m) through the whole building, at eye
// height, four facings; at each, the frames the page really draws there (the animation loop, everything that ticks), uncapped:
//   arrive  the first two frames after the camera lands there (programs compiled, textures sent, something built on arrival)
//   ms      the median of the steady frames after (the frame's cost there), calls / tris the draws of a steady frame
// → { pts: [[x, y, z, facing, ms, arrive, calls, tris]], n, ms }.  window.__walk.progress while it runs.
(async (opt) => {
  const M = MIDTOWN, R = M.renderer, W = M.walk, col = W.col, cam = M.camera, orbit = M.orbit;
  const step = opt.step || 3, steady = opt.steady || 4, eye = 1.6;
  const pts = [];
  // the spots: a floor under each grid point, found from several heights; indoors (a roof or a ceiling over it within 40 m)
  // or at street level; headroom for a body
  const C = W.WALK.cell, x0 = col.x0, z0 = col.z0, x1 = col.x0 + col.nx * C, z1 = col.z0 + col.nz * C;
  const spots = [];
  for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) for (let z = Math.ceil(z0 / step) * step; z < z1; z += step) {
    const fl = [];
    for (const yf of opt.from || [-4, -1, 1.5, 4, 7, 10, 14]) { const g = W.groundAt(x, z, yf); if (g === null || g === undefined || !isFinite(g)) continue; if (fl.some(f => Math.abs(f - g) < 1.2)) continue; fl.push(g); }
    for (const g of fl) {
      const up = W.rayUp(x, g + 0.1, z, 40);
      const head = up === null || up === undefined ? Infinity : up;
      if (head < 1.9) continue;                                   // no room for a body (inside a wall, under a stair)
      if (head === Infinity && g > 1.5) continue;                 // a roof: nothing over it
      spots.push([x, g, z]);
    }
  }
  if (opt.limit) spots.length = Math.min(spots.length, opt.limit);
  const S = window.__walk = { n: spots.length, i: 0, t0: performance.now() };
  const frame = () => new Promise(r => requestAnimationFrame(r));
  R.info.autoReset = false;
  const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  let last = performance.now();
  const one = async () => { R.info.reset(); M.requestRender(); await frame(); const now = performance.now(), dt = now - last; last = now; return [dt, R.info.render.calls, R.info.render.triangles]; };
  if (M.walk.setMode) try { M.walk.setMode(false); } catch (e) {}
  for (const [x, g, z] of spots) {
    S.i++;
    for (let d = 0; d < 4; d++) {
      const [dx, dz] = dirs[d];
      cam.position.set(x, g + eye, z); orbit.target.set(x + dx * 3, g + eye, z + dz * 3); orbit.update();
      await one(); const a1 = await one(); const a2 = await one();    // (the first: the frame that was already coming)
      const st = []; let calls = 0, tris = 0;
      for (let k = 0; k < steady; k++) { const f = await one(); st.push(f[0]); calls = f[1]; tris = f[2]; }
      st.sort((p, q) => p - q);
      pts.push([+x.toFixed(1), +g.toFixed(2), +z.toFixed(1), d, +st[st.length >> 1].toFixed(1), +Math.max(a1[0], a2[0]).toFixed(0), calls, tris]);
    }
  }
  R.info.autoReset = true;
  return { n: spots.length, pts, ms: Math.round(performance.now() - S.t0) };
})(window.__walkOpt || {})
