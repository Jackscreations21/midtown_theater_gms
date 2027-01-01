/* THE MAGIC SHOW: HOW TWO PEOPLE LIE IN THE HALF-TABLES  (assets/magic-show/fold.js)  BUILDERS ONLY. Two poses for the bodies of worst-kept-secret/figures.js, measured with a 1.70 m and a 1.68 m one in the built boxes.
   Their frame: x from the outside of the end with the openings into the box, y up from the floor of the well (0.432 over the deck), z across. fold(B, pose) sets the bones of a Body B; its group is then put at
   inBox(half-table, as pieceAt gives it). Both wait folded: nothing here moves. hips: where the pelvis is; aim: which way each limb goes from its first joint to its second. */
export const FLOOR = .432, W = 1.15;
export const POSES = {
  /* in halfA: on the back, knees up, head and hands out */
  head: { up: [-1, .35, 0], front: [.35, 1, 0], hips: [.538, .262, 0], bend: [['Spine', .10], ['Spine1', .08], ['Spine2', .06], ['Neck', -.30], ['Head', -.40]], sides: [['Thigh', 'Calf', [.02, 1, .12]], ['Calf', 'Foot', [.62, -.80, -.05]], ['Foot', 'Toe0', [.9, .2, 0]], ['UpperArm', 'Forearm', [.30, -.34, .07]], ['Forearm', 'Hand', [-1, .68, -.03]], ['Hand', 'Finger2', [-1, .1, 0]]] },
  /* in halfB: sitting in the well, bent forward over the knees, feet out */
  feet: { up: [.16, 1, 0], front: [-1, .16, 0], hips: [.71, .17, 0], bend: [['Spine', .25], ['Spine1', .34], ['Spine2', .30], ['Neck', .35], ['Head', .35]], sides: [['Thigh', 'Calf', [-.84, .62, .14]], ['Calf', 'Foot', [-1, .18, -.05]], ['Foot', 'Toe0', [-.9, .75, .06]], ['UpperArm', 'Forearm', [-.5, -.7, .2]], ['Forearm', 'Hand', [-.7, -.3, -.05]]] },
  /* as `feet`, before they are put out: the shins drawn up, inside the box */
  in: { up: [.16, 1, 0], front: [-1, .16, 0], hips: [.71, .17, 0], bend: [['Spine', .25], ['Spine1', .34], ['Spine2', .30], ['Neck', .35], ['Head', .35]], sides: [['Thigh', 'Calf', [-.80, .62, .14]], ['Calf', 'Foot', [-.64, .74, -.05]], ['Foot', 'Toe0', [-.8, .55, .06]], ['UpperArm', 'Forearm', [-.5, -.7, .2]], ['Forearm', 'Hand', [-.7, -.3, -.05]]] },
};
export function fold(B, M, P) {
  const F = B.F, ix = F.ix, nrm = M.nrm, up = nrm(P.up), f = nrm(P.front), x = M.cross(up, f); for (let i = 0; i < B.n; i++) B.q[i] = F.restQ[i].slice(); B.rp = F.restP[0].slice(); B.q[0] = M.qm([0, 0, 0, 1], M.basis(x, up, f), F.restQ[0]); B._fk();
  for (const [b, a] of P.bend) B._turn(ix[b], M.axq(x, a)); for (const [a, b, d] of P.sides) for (const s of ['L', 'R']) { const i = ix[s + '_' + a], j = ix[s + '_' + b], side = Math.sign(M.sub(B.p[ix[s + '_UpperArm']], B.p[ix.Neck])[2]) || 1; B._turn(i, M.fromTo(nrm(M.sub(B.p[j], B.p[i])), nrm([d[0], d[1], d[2] * side]))); }
  B.rp = M.add(B.rp, M.sub(M.mul(P.hips, 1 / B.scale), B.p[ix.Pelvis] || B.p[0])); B._fk(); for (let i = 0; i < B.n; i++) B.bones[i].quaternion.set(...B.q[i]); B.bones[0].position.set(...B.rp);
}
/* q: where the half-table is (contract frame) -> the body's place and turn there, contract frame, yaw in degrees. end: -1 halfA, 1 halfB */
export const inBox = (q, end) => { const a = (q.yaw || 0) * Math.PI / 180, r = end * W / 2; return { x: q.x - Math.cos(a) * r, y: (q.y || 0) + FLOOR, z: q.z + Math.sin(a) * r, yaw: (q.yaw || 0) + (end < 0 ? 180 : 0) }; };
