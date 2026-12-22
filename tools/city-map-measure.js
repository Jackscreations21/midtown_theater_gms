// The existing street, as the page builds it, for the city map (tools/city-map.py reads the result).
// Run in the page (any side; the plain URL is fine) once it has loaded, e.g. headless:
//   python -I tools/cdp-eval.py 9331 tools/city-map-measure.js > assets/city/existing-street.json
// It reads THE STREET's own built record (MIDTOWN.street.built: the frame, the measured Van Wezel glass and terrace, every
// front's prism), Carol Morsani Hall's placed root, and the Van Wezel model's world box. Nothing in the page is changed.
(async () => {
  const t0 = Date.now();
  while (!(window.MIDTOWN && MIDTOWN.street && MIDTOWN.street.built && MIDTOWN.carolMorsani && MIDTOWN.vanWezel)) {
    if (Date.now() - t0 > 240000) return { error: 'the page did not finish loading in 4 minutes' };
    await new Promise(r => setTimeout(r, 500));   // (a measuring script's wait for the load, not game timing)
  }
  const S = MIDTOWN.street.built, F = S.F, Q = MIDTOWN.street.spec, r3 = v => Math.round(v * 1000) / 1000;
  const box = o => {
    if (!o) return null; o.updateMatrixWorld(true);
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity], v = o.position.clone();
    o.traverse(m => { if (!m.isMesh || !m.geometry) return; const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); [v.x, v.y, v.z].forEach((c, k) => { mn[k] = Math.min(mn[k], c); mx[k] = Math.max(mx[k], c); }); } });
    return { min: mn.map(r3), max: mx.map(r3) };
  };
  const cm = MIDTOWN.carolMorsani.root;
  return {
    measured: new Date().toISOString().slice(0, 10), page: location.pathname + location.search,
    frame: { phiDeg: r3(F.phi * 180 / Math.PI), U: F.U.map(v => +v.toFixed(6)), N: F.N.map(v => +v.toFixed(6)), O: Q.O },
    glassR: r3(S.glassR), terraceR: r3(S.terraceR), vwDoorZ: r3(S.vwDoorZ), uNE: r3(S.uNE), uMid: r3(S.uMid), uVW: r3(S.uVW),
    crossings: S.crossings.map(r3), wN: S.wN, wS: S.wS, wB: S.wB, u0: Q.u0, u1: Q.u1,
    carolMorsani: cm ? { at: [r3(cm.position.x), r3(cm.position.y), r3(cm.position.z)], rotY: +cm.rotation.y.toFixed(6), box: box(cm), slot: S.cmh ? { uB0: r3(S.cmh.uB0), uB1: r3(S.cmh.uB1), uNext: r3(S.cmh.uNext) } : null } : null,
    vanWezelBox: box(MIDTOWN.vanWezel.root),
    houses: S.houses.filter(h => h.u !== undefined).map(h => ({ name: h.name, u: r3(h.u), side: h.side })),
    fronts: S.regions.map(r => ({ name: r.name, top: r3(r.y1), poly: r.poly.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]) })),
  };
})()
