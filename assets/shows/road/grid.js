// THE WALK THROUGH THE GATE: while the wall is out of the picture its triangles are out of the walk's grid too. The grid is the page's (col in midtown.html): 9 numbers a triangle (a corner, two edges), its lowest and
// highest y. A triangle whose lowest y is nowhere is never asked about, by any ray; the two numbers are put back as they were. A grid built again while the gate is open (the page does so when scenery changes) is a new
// one, with the wall in it or not as it is drawn then: it is looked through again.
export function makeWay({ grid, boxes, matrix, V }) {
  const inv = matrix ? matrix.clone().invert() : null, v = new V(); let done = null;
  const inside = (x, y, z) => { if (inv) { v.set(x, y, z).applyMatrix4(inv); x = v.x; y = v.y; z = v.z; } return boxes.some(b => x >= b[0] && x <= b[1] && y >= b[2] && y <= b[3] && z >= b[4] && z <= b[5]); };
  return { get count() { return done ? done.L.length : 0; }, set(on) { const g = grid(); if (done && (!on || done.T !== g.T)) { if (done.T === g.T) for (const [t, a, b] of done.L) { g.Y0[t] = a; g.Y1[t] = b; } done = null; } if (!on || done || !g || !g.n || !g.T) return; const T = g.T, L = []; for (let t = 0; t < g.n; t++) { const o = t * 9; if (inside(T[o], T[o + 1], T[o + 2]) && inside(T[o] + T[o + 3], T[o + 1] + T[o + 4], T[o + 2] + T[o + 5]) && inside(T[o] + T[o + 6], T[o + 1] + T[o + 7], T[o + 2] + T[o + 8])) L.push([t, g.Y0[t], g.Y1[t]]); } for (const [t] of L) { g.Y0[t] = Infinity; g.Y1[t] = -Infinity; } done = { T, L }; } };
}
