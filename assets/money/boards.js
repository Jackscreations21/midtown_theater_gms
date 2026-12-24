// THE MONEY, SEEN FROM THE STREET: the floors he owns dressed as he has them (assets/street/towers: setFloorState, which forgets at every load), and the lower
// half of each building's door board saying whose it is. Nothing here until the towers stand. Asked once a second at most, by the readout's own question to the books.
export function streetSide(own) {
  let tower = null, said = '', mesh = null, T3 = null, busy = false, last = 0;
  own.street = now => {
    const T = globalThis.MIDTOWN && MIDTOWN.street && MIDTOWN.street.towers; if (!T || !T.setFloorState || busy) return; if (performance.now() - last < 900 && T === tower) return; last = performance.now();
    if (T !== tower) { tower = T; said = ''; mesh = null; } const L = own.look(now), k = JSON.stringify(L); if (k === said) return; said = k;
    for (const b of T.buildings) { const q = L[b.id]; if (!q) continue; const was = T.floorStates(b.id); for (const f of new Set([...Object.keys(was), ...Object.keys(q.floors)])) if ((q.floors[f] || null) !== (was[f] || null)) T.setFloorState(b.id, +f, q.floors[f] || null); }
    if (T3) boards(T, L); else { busy = true; import('three').then(m => { T3 = m; busy = false; said = ''; }).catch(() => { /* the floors still show */ }); }
  };
  // one picture for all the boards, a small plane on each
  function boards(T, L) {
    const list = own.buildings.filter(b => b.street && L[b.id]), W = 256, H = 176, c = document.createElement('canvas'); c.width = W; c.height = H * list.length; const g = c.getContext('2d');
    list.forEach((b, i) => { const y = i * H, w = L[b.id].words.filter(Boolean), his = w[0] !== 'FLOORS'; g.fillStyle = his ? '#1d3a2c' : '#ece3cf'; g.fillRect(0, y, W, H); g.strokeStyle = his ? '#c9a24a' : '#7a2f28'; g.lineWidth = 6; g.strokeRect(7, y + 7, W - 14, H - 14); g.fillStyle = his ? '#f0dca4' : '#7a2f28'; g.textAlign = 'center'; g.textBaseline = 'middle'; w.forEach((t, n) => { g.font = `600 ${n === 0 && w.length < 3 || t === 'YOURS' ? 44 : 27}px "IBM Plex Sans", system-ui, sans-serif`; g.fillText(t, W / 2, y + H * (n + 1) / (w.length + 1), W - 40); }); });
    const tex = new T3.CanvasTexture(c); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 4; if (mesh) { mesh.material.map.dispose(); mesh.material.map = tex; return; }
    const p = [], uv = [], ix = []; list.forEach((b, i) => { const B = T.buildings.find(x => x.id === b.id), Q = B && B.board; if (!Q) return; const h = Q.h * 0.44, w = Math.min(Q.w * 0.9, h * W / H), o = Q.out + 0.018, cx = Q.wall[0] + Q.N[0] * o, cz = Q.wall[1] + Q.N[1] * o, cy = Q.y - Q.h * 0.25, n = p.length / 3, v1 = 1 - i / list.length, v0 = 1 - (i + 1) / list.length;
      for (const [a, e, u, v] of [[-1, -1, 0, v0], [1, -1, 1, v0], [1, 1, 1, v1], [-1, 1, 0, v1]]) { p.push(cx + Q.T[0] * a * w / 2, cy + e * h / 2, cz + Q.T[1] * a * w / 2); uv.push(u, v); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); });
    const G = new T3.BufferGeometry(); G.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); G.setIndex(ix); mesh = new T3.Mesh(G, new T3.MeshBasicMaterial({ map: tex, side: T3.DoubleSide, color: 0xc8c8c8 })); mesh.name = 'money: door boards'; mesh.userData.noCollide = mesh.userData.rig = true; T.group.add(mesh); mesh.updateMatrixWorld(true);
  }
}
