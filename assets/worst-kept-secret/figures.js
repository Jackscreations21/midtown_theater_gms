/* THE WORST-KEPT SECRET: THE BODIES  (assets/worst-kept-secret/figures.js; docs/worst-kept-secret-company.md)
   Real-looking people: Microsoft Rocketbox avatars (MIT; people/*.glb, made by tools/worst-kept-secret/), moved by the motion-captured clips of the same
   library (people/clips.*), with this show's gestures laid over them by reaching the hands to places (two-bone IK), its own steps for the feet, faces
   (jaw, lids, brows, eyes) and grips for what they hold. company.js decides who does what; nothing here knows the story.

   A body stands on its own origin, faces +z, x is ITS left, metres. A POSE is asked for as plain data, so another body could answer it:
     { base: { clip, t } | mix of two, seat: h | null, legs: steps (below), up, arms: { L, R: reach }, spine: [pitch, turn, roll], head: [pitch, turn, roll], face }
   reach: { at: [x, y, z] in a 1.65 m body's metres, from the chest as it stands at rest; pole; palm; fingers; k: how much } . */
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = u => (u = cl(u), u * u * (3 - 2 * u));
export const HEIGHT = 1.65;                                   // the body the reaches are written for
// ---- quaternions and vectors on plain arrays
const qm = (o, a, b) => { const [ax, ay, az, aw] = a, [bx, by, bz, bw] = b; o[0] = ax * bw + aw * bx + ay * bz - az * by; o[1] = ay * bw + aw * by + az * bx - ax * bz; o[2] = az * bw + aw * bz + ax * by - ay * bx; o[3] = aw * bw - ax * bx - ay * by - az * bz; return o; };
const qi = a => [-a[0], -a[1], -a[2], a[3]], qv = (q, v) => { const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2]; return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x]; };
const nl = (o, a, b, k) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -k : k, u = 1 - k, x = a[0] * u + b[0] * s, y = a[1] * u + b[1] * s, z = a[2] * u + b[2] * s, w = a[3] * u + b[3] * s, n = 1 / (Math.hypot(x, y, z, w) || 1); o[0] = x * n; o[1] = y * n; o[2] = z * n; o[3] = w * n; return o; };
const eul = (x, y, z) => { const c1 = Math.cos(x / 2), c2 = Math.cos(y / 2), c3 = Math.cos(z / 2), s1 = Math.sin(x / 2), s2 = Math.sin(y / 2), s3 = Math.sin(z / 2); return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3]; };
const axq = (a, t) => { const s = Math.sin(t / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(t / 2)]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => mul(a, 1 / (len(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const fromTo = (a, b) => { const d = dot(a, b); if (d > 0.999999) return [0, 0, 0, 1]; if (d < -0.99999) { const p = nrm(cross(a, Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])); return [p[0], p[1], p[2], 0]; } const c = cross(a, b), q = [c[0], c[1], c[2], 1 + d], n = 1 / Math.hypot(...q); return q.map(v => v * n); };
const basis = (x, y, z) => { const m00 = x[0], m10 = x[1], m20 = x[2], m01 = y[0], m11 = y[1], m21 = y[2], m02 = z[0], m12 = z[1], m22 = z[2], t = m00 + m11 + m22; let q; if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); q = [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]; } else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); q = [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; } else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); q = [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]; } else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); q = [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]; } return q; };

// ---------------------------------------------------------------- THE CLIPS
export async function loadClips(base) {
  const get = async (u, k) => { const r = await fetch(new URL(u, base)); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r[k](); }, [J, B] = await Promise.all([get('people/clips.json', 'json'), get('people/clips.bin', 'arrayBuffer')]); return { bones: J.bones, clips: J.clips, data: new Int16Array(B) };
}

// ---------------------------------------------------------------- A FIGURE: one GLB, measured once; bodies are made from it
const FACE = ['MJaw', 'LEyeBlinkTop', 'REyeBlinkTop', 'LEyeBlinkBottom', 'REyeBlinkBottom', 'LEye', 'REye', 'LInnerEyebrow', 'RInnerEyebrow', 'LOuterEyebrow', 'ROuterEyebrow', 'MMiddleEyebrow', 'LMouthCorner', 'RMouthCorner', 'LCheek', 'RCheek', 'LUpperlip', 'RUpperlip', 'MUpperLip', 'MBottomLip'];
export function measure(gltf, C) {
  const root = gltf.scene, meshes = []; let top = null; root.updateMatrixWorld(true); root.traverse(o => { if (o.isSkinnedMesh) meshes.push(o); if (o.isBone && !top && !(o.parent && o.parent.isBone)) top = o; });
  const bones = []; (function walk(b, p) { const i = bones.length; bones.push({ name: b.name, p, pos: b.position.toArray(), q: b.quaternion.toArray() }); for (const c of b.children) if (c.isBone) walk(c, i); })(top, -1);
  const ix = Object.fromEntries(bones.map((b, i) => [b.name, i])), n = bones.length, F = { top, meshes, bones, ix, n, map: C.bones.map(k => ix[k] ?? -1) };
  F.restQ = bones.map(b => b.q); F.restP = bones.map(b => b.pos); F.wq = []; F.wp = []; for (let i = 0; i < n; i++) { const b = bones[i]; F.wq[i] = b.p < 0 ? b.q.slice() : qm([0, 0, 0, 1], F.wq[b.p], b.q); F.wp[i] = b.p < 0 ? b.pos.slice() : add(F.wp[b.p], qv(F.wq[b.p], b.pos)); }
  const W = k => F.wp[ix[k]], L = (a, b) => len(sub(W(a), W(b))); F.hips = W('root')[1]; F.ankle = W('L_Foot')[1]; F.toe = W('L_Toe0')[1]; F.arm = [L('L_UpperArm', 'L_Forearm'), L('L_Forearm', 'L_Hand')]; F.leg = [L('L_Thigh', 'L_Calf'), L('L_Calf', 'L_Foot')]; F.head = W('Head')[1]; F.eye = (W('LEye')[1] + W('REye')[1]) / 2;
  let hi = 0; for (const m of meshes) { m.geometry.computeBoundingBox(); hi = Math.max(hi, m.geometry.boundingBox.max.y); } F.height = hi; F.k = hi / HEIGHT; F.chest0 = W('Spine2').slice(); F.shY = W('L_UpperArm')[1];
  // the hands' own axes: along the fingers, across to the thumb, out of the palm; the grip's place in the palm
  F.hand = {}; for (const s of 'LR') { const w = W(s + '_Hand'), m = W(s + '_Finger2'), d = nrm(sub(m, w)), a0 = sub(W(s + '_Finger1'), W(s + '_Finger4')), a = nrm(sub(a0, mul(d, dot(a0, d)))), palm = mul(cross(d, a), s === 'L' ? 1 : -1), qw = qi(F.wq[ix[s + '_Hand']]); F.hand[s] = { d: qv(qw, d), a: qv(qw, a), palm: qv(qw, palm), at: qv(qw, add(mul(d, 0.075), mul(palm, 0.028))) }; }
  F.fore = {}; for (const s of 'LR') F.fore[s] = qv(qi(F.wq[ix[s + '_Forearm']]), nrm(sub(W(s + '_Hand'), W(s + '_Forearm'))));
  F.tris = meshes.reduce((a, m) => a + m.geometry.index.count / 3, 0); return F;
}

// ---------------------------------------------------------------- A BODY
export class Body {
  constructor(THREE, F, C, o = {}) {
    this.THREE = THREE; this.F = F; this.C = C; this.scale = (o.height || F.height) / F.height; this.group = new THREE.Group(); this.group.scale.setScalar(this.scale); this.group.userData.rig = true; const n = F.n;
    this.bones = F.bones.map(b => { const x = new THREE.Bone(); x.name = b.name; x.position.fromArray(b.pos); x.quaternion.fromArray(b.q); return x; }); F.bones.forEach((b, i) => b.p < 0 ? this.group.add(this.bones[i]) : this.bones[b.p].add(this.bones[i]));
    this.meshes = []; this.mats = {}; let sk = null;
    for (const m of F.meshes) { if (!sk) { const by = Object.fromEntries(this.bones.map(b => [b.name, b])); sk = this.skeleton = new THREE.Skeleton(m.skeleton.bones.map(b => by[b.name]), m.skeleton.boneInverses.map(q => q.clone())); } const mt = this.mats[m.name] = m.material.clone(); const s = new THREE.SkinnedMesh(m.geometry, mt); s.name = m.name; s.bind(sk, m.bindMatrix); s.userData.rig = s.userData.body = true; s.frustumCulled = false; this.group.add(s); this.meshes.push(s); }
    this.q = F.restQ.map(q => q.slice()); this.w = F.wq.map(q => q.slice()); this.p = F.wp.map(p => p.slice()); this.rp = F.restP[0].slice(); this.fp = F.restP.map(p => p.slice()); this.tmpq = F.restQ.map(q => q.slice()); this.grips = {}; this.n = n; this.face0 = {};
    for (const s of 'LR') { const h = F.hand[s], g = this.grips[s] = new THREE.Group(), x = h.a, y = mul(h.d, -1), z = cross(x, y); g.quaternion.fromArray(basis(x, y, z)); g.position.fromArray(h.at); g.name = 'grip ' + s; g.userData.palm = s === 'L' ? 1 : -1; this.bones[F.ix[s + '_Hand']].add(g); }
    // places on the head, the chest and the hips whose axes are the body's own (for what is worn)
    for (const [k, b] of [['head', 'Head'], ['chest', 'Spine2'], ['hips', 'Pelvis']]) { const g = this.grips[k] = new THREE.Group(); g.quaternion.fromArray(qi(F.wq[F.ix[b]])); g.name = 'on the ' + k; this.bones[F.ix[b]].add(g); }
  }
  _fk(from = 0) { const { F, q, w, p } = this, B = F.bones; for (let i = from; i < this.n; i++) { const a = B[i].p; if (a < 0) { w[i][0] = q[i][0]; w[i][1] = q[i][1]; w[i][2] = q[i][2]; w[i][3] = q[i][3]; p[i] = this.rp.slice(); } else { qm(w[i], w[a], q[i]); const v = qv(w[a], B[i].pos); p[i][0] = p[a][0] + v[0]; p[i][1] = p[a][1] + v[1]; p[i][2] = p[a][2] + v[2]; } } }
  _setW(i, qw) { const a = this.F.bones[i].p; if (a < 0) this.q[i] = qw.slice(); else qm(this.q[i], qi(this.w[a]), qw); this._fk(i); }
  _turn(i, dq) { this._setW(i, qm([0, 0, 0, 1], dq, this.w[i])); }
  _clip(name, t, out, root) {                                // a clip at t seconds → the bones' turns, the hips' place
    const { C, F } = this, c = C.clips[name]; if (!c) throw new Error('no clip ' + name); const nb = C.bones.length, W = 3 + nb * 4, D = C.data; let f = c.loop ? ((t % c.dur) + c.dur) % c.dur * c.fps : cl(t, 0, c.dur) * c.fps; f = Math.min(f, c.n - 1.0001); const i = Math.floor(f), u = f - i, a = c.at / 2 + i * W, b = a + W, A = [0, 0, 0, 1], Q = [0, 0, 0, 1];
    for (let j = 0; j < nb; j++) { const o = F.map[j]; if (o < 0) continue; for (let k = 0; k < 4; k++) { A[k] = D[a + 3 + j * 4 + k]; Q[k] = D[b + 3 + j * 4 + k]; } nl(out[o], A, Q, u); }
    const s = F.hips / c.base; root[0] = (D[a] * (1 - u) + D[b] * u) / 1000 * s; root[1] = (D[a + 1] * (1 - u) + D[b + 1] * u) / 1000 * s; root[2] = (D[a + 2] * (1 - u) + D[b + 2] * u) / 1000 * s;
  }
  stride(name) { const c = this.C.clips[name]; return c.stride * this.F.hips / c.base * this.scale; }
  /* two bones reach a place: the upper, the lower, the end, the end's place, the way the joint between bends */
  _ik(iu, il, ie, T, pole, la, lb) {
    const U = this.p[iu], d0 = sub(T, U), D = cl(len(d0), Math.abs(la - lb) + 1e-3, la + lb - 2e-3), d = nrm(d0), ca = cl((la * la + D * D - lb * lb) / (2 * la * D), -1, 1), pn0 = sub(pole, mul(d, dot(pole, d))), pn = len(pn0) < 1e-4 ? [0, 0, 1] : nrm(pn0), K = add(U, add(mul(d, la * ca), mul(pn, la * Math.sqrt(1 - ca * ca)))), E = add(U, mul(d, D));
    this._turn(iu, fromTo(nrm(sub(this.p[il], U)), nrm(sub(K, U)))); this._turn(il, fromTo(nrm(sub(this.p[ie], this.p[il])), nrm(sub(E, this.p[il])))); return len(d0) - D;
  }
  pose(P) {
    const { F, q } = this, ix = F.ix, k = F.k; for (let i = 0; i < this.n; i++) { const r = F.restQ[i]; q[i][0] = r[0]; q[i][1] = r[1]; q[i][2] = r[2]; q[i][3] = r[3]; }
    // the clip, or two of them mixed
    if (P.mix) { let sum = 0; const r2 = [0, 0, 0], T = this.tmpq; for (const m of P.mix) { if (!sum) { this._clip(m.clip, m.t, q, this.rp); sum = m.k; continue; } sum += m.k; const u = m.k / sum; for (let i = 0; i < this.n; i++) for (let j = 0; j < 4; j++) T[i][j] = F.restQ[i][j]; this._clip(m.clip, m.t, T, r2); for (let i = 0; i < this.n; i++) nl(q[i], q[i], T[i], u); for (let j = 0; j < 3; j++) this.rp[j] += (r2[j] - this.rp[j]) * u; } }   // (any number of clips, each with its share)
    else this._clip(P.base.clip, P.base.t, q, this.rp); if (P.base2 && P.base2.k > 0.001) { const r2 = [0, 0, 0], T = this.tmpq; for (let i = 0; i < this.n; i++) for (let j = 0; j < 4; j++) T[i][j] = q[i][j]; this._clip(P.base2.clip, P.base2.t, T, r2); for (let i = 0; i < this.n; i++) nl(q[i], q[i], T[i], P.base2.k); for (let j = 0; j < 3; j++) this.rp[j] += (r2[j] - this.rp[j]) * P.base2.k; }
    const s = this.scale; let foot = null; this._fk();
    // the hips moved (a seat's height, a step, a crouch): the feet kept where they were, or put where the step has them
    const L = P.legs, seat = P.seat, mv = L && L.hips ? mul(L.hips, k) : [0, 0, 0]; if (seat != null) { const d = (seat + 0.125) / s - this.rp[1]; mv[1] += d * (P.seatK ?? 1); }
    if (L || Math.abs(mv[1]) > 0.004) { foot = {}; for (const c of 'LR') { const f = this.p[ix[c + '_Foot']].slice(), w = this.w[ix[c + '_Foot']].slice(), l = L && L[c]; if (l) { const m = L.k ?? 1, x = (c === 'L' ? 1 : -1) * (l[2] ?? 0.1) * k, y = F.ankle + (l[1] || 0) * k, z = -0.03 * k + (l[0] || 0) * k; f[0] += (x - f[0]) * m; f[1] += (y - f[1]) * m; f[2] += (z - f[2]) * m; const qr = qm([0, 0, 0, 1], eul(l[3] || 0, (c === 'L' ? 1 : -1) * (l[4] ?? 0.12), 0), F.wq[ix[c + '_Foot']]); nl(w, w, qr, m); } foot[c] = [f, w]; } this.rp = add(this.rp, mv); if (L && L.pelvis) { const Q = eul(...L.pelvis); q[0] = qm([0, 0, 0, 1], Q, q[0]); } this._fk(); }
    if (foot) for (const c of 'LR') { const [f, w] = foot[c], h = this.p[ix[c + '_Thigh']], out = (L && L.knee) || 0.12; this._ik(ix[c + '_Thigh'], ix[c + '_Calf'], ix[c + '_Foot'], f, [(c === 'L' ? 1 : -1) * out, 0.1, 1], F.leg[0], F.leg[1]); void h; this._setW(ix[c + '_Foot'], w); }
    // the spine and the head: added on top of what the clip does, shared along the back
    if (P.spine) for (const [b, w] of [['Spine', 0.3], ['Spine1', 0.35], ['Spine2', 0.35]]) this._spread(ix[b], P.spine, w, ix);
    // the arms: each hand to its place, seen from the chest as it now is
    const cq = qm([0, 0, 0, 1], this.w[ix.Spine2], qi(F.wq[ix.Spine2])), cp = this.p[ix.Spine2]; this.short = 0;
    for (const [c, r] of [['L', P.arms && P.arms.L], ['L', P.reach && P.reach.L], ['R', P.arms && P.arms.R], ['R', P.reach && P.reach.R]]) { if (!r || r.k <= 0.001) continue;   /* (reach: a second place for a hand, laid over the first by its own k: so letting go of it leads back to the gesture) */ const sx = c === 'L' ? 1 : -1, iu = ix[c + '_UpperArm'], il = ix[c + '_Forearm'], ih = ix[c + '_Hand'], free = r.free ? [0, 0, 0, 1] : cq, to = v => qv(free, v), at = r.free ? mul(r.at, k) : add(cp, to(sub(mul(r.at, k), F.chest0))), H = F.hand[c], was = [iu, il, ih].map(i => q[i].slice()), wc = c + '_Clavicle';
      this.q[ix[wc]] = nl([0, 0, 0, 1], this.q[ix[wc]], F.restQ[ix[wc]], 0.6 * r.k); this._fk(ix[wc]); const pole = to([sx * (r.pole ? r.pole[0] : 0.7), r.pole ? r.pole[1] : -1, r.pole ? r.pole[2] : -0.35]);
      // `at` is where the PALM goes: the wrist is found by the way the hand will lie (twice, so the forearm's own way is counted)
      let T = at; const fd = () => r.fingers ? nrm(to([sx * r.fingers[0], r.fingers[1], r.fingers[2]])) : nrm(sub(this.p[ih], this.p[il])), pd = f => { let p = r.palm ? to([sx * r.palm[0], r.palm[1], r.palm[2]]) : qv(this.w[ih], H.palm); p = sub(p, mul(f, dot(p, f))); return len(p) < 0.05 ? qv(this.w[ih], H.palm) : nrm(p); };
      let hq = null; for (let it = 0; it < 2; it++) { const over = this._ik(iu, il, ih, T, pole, F.arm[0], F.arm[1]); this.short = Math.max(this.short, over); const f = fd(), p = pd(f), a = mul(cross(p, f), sx); const B0 = basis(H.a, H.d, mul(cross(H.a, H.d), 1)), B1 = basis(a, f, cross(a, f)); hq = qm([0, 0, 0, 1], B1, qi(B0)); T = sub(at, qv(hq, H.at)); }
      this._ik(iu, il, ih, T, pole, F.arm[0], F.arm[1]);
      if (r.palm || r.fingers) { // half of the hand's roll is the forearm's
        const ax = nrm(sub(this.p[ih], this.p[il])), rel = qm([0, 0, 0, 1], hq, qi(this.w[ih])), tw = 2 * Math.atan2(dot([rel[0], rel[1], rel[2]], ax), rel[3]), a = ((tw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; this._turn(il, axq(ax, cl(a, -2.2, 2.2) * 0.55)); this._setW(ih, hq); }
      if (r.k < 0.999) { [iu, il, ih].forEach((i, j) => { nl(q[i], was[j], q[i], r.k); }); this._fk(iu); } }
    if (P.head) { this._spread(ix.Neck, P.head, 0.4, ix); this._spread(ix.Head, P.head, 0.6, ix); }
    for (const c of 'LR') { const g = P.grip && P.grip[c]; if (g) this._fingers(c, g); }
    this._face(P.face || {});
    if (P.tip) { const Q = eul(...P.tip.turn), c = mul(P.tip.about || [0, 0.5, 0], k); this.rp = add(c, qv(Q, sub(this.rp, c))); this.rp = add(this.rp, mul(P.tip.move || [0, 0, 0], k)); q[0] = qm([0, 0, 0, 1], Q, q[0]); }
    const B = this.bones; for (let i = 0; i < this.n; i++) B[i].quaternion.set(q[i][0], q[i][1], q[i][2], q[i][3]); B[0].position.set(this.rp[0], this.rp[1], this.rp[2]);
  }
  _spread(i, e, w) { if (Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) < 1e-4) return; this._turn(i, eul(e[0] * w, e[1] * w, e[2] * w)); }
  // the fingers: 'grip' round something, 'point', 'flat', 'mitt' (loosely shut), by curling each about the hand's own axis
  _fingers(c, g) { const [kind, k = 1] = Array.isArray(g) ? g : [g], { F, q } = this, ix = F.ix, H = F.hand[c], C = { grip: [0.5, 1.05, 1.1, 1.1, 1.15], point: [0.55, 0.02, 1.35, 1.4, 1.4], flat: [0.05, 0.03, 0.02, 0.03, 0.05], mitt: [0.3, 0.55, 0.6, 0.65, 0.7], pinch: [0.45, 0.75, 0.75, 0.5, 0.45] }[kind] || [0, 0, 0, 0, 0], ih = ix[c + '_Hand'];
    for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { const i = ix[`${c}_Finger${f}${j || ''}`]; if (i === undefined) continue; const r = F.restQ[i], p = F.bones[i].p; const axis = f ? H.a : nrm(add(mul(H.d, 0.8), mul(H.a, 0.35))), aw = qv(qm([0, 0, 0, 1], qi(F.wq[p]), F.wq[ih]), axis), Q = axq(aw, (c === 'L' ? -1 : 1) * C[f] * (j ? 1 : 0.8) * (f ? 1 : -0.6)), t = qm([0, 0, 0, 1], Q, r); nl(q[i], q[i], t, k); } }
  /* the face: { open 0..1, blink 0..1, brow -1..1, worry 0..1, smile -1..1, look: [turn, pitch] } */
  _face(f) {
    const { F, q } = this, ix = F.ix, B = this.bones, hq = F.wq[ix.Head], loc = v => qv(qi(hq), v), put = (k, v) => { const i = ix[k]; if (i === undefined) return; const p = F.restP[i], d = loc(v); B[i].position.set(p[0] + d[0], p[1] + d[1], p[2] + d[2]); };
    const open = f.open || 0, sml = f.smile || 0, br = f.brow || 0, wo = f.worry || 0, bl = f.blink || 0; const J = ix.MJaw; if (J !== undefined) { const p = F.bones[J].p, ax = qv(qi(F.wq[p]), [1, 0, 0]); qm(q[J], axq(ax, 0.24 * open), F.restQ[J]); }
    for (const [c, sx] of [['L', 1], ['R', -1]]) { put(c + 'EyeBlinkTop', [0, -0.0105 * bl, 0.001 * bl]); put(c + 'EyeBlinkBottom', [0, 0.0015 * bl + 0.0012 * Math.max(0, sml), 0]); put(c + 'InnerEyebrow', [0, 0.005 * br + 0.0045 * wo, 0]); put(c + 'OuterEyebrow', [0, 0.005 * br - 0.0025 * wo, 0]); put(c + 'MouthCorner', [sx * (0.004 * sml - 0.002 * open), 0.0055 * sml - 0.003 * open, -0.002 * sml]); put(c + 'Cheek', [0, 0.003 * Math.max(0, sml), 0.001 * sml]);
      const e = ix[c + 'Eye']; if (e !== undefined && f.look) { const p = F.bones[e].p, W = qi(F.wq[p]); qm(q[e], qm([0, 0, 0, 1], axq(qv(W, [0, 1, 0]), cl(f.look[0], -0.5, 0.5)), axq(qv(W, [1, 0, 0]), cl(f.look[1] || 0, -0.3, 0.3))), F.restQ[e]); } }
    put('MMiddleEyebrow', [0, 0.004 * br + 0.003 * wo, 0]);
  }
  dispose() { this.group.removeFromParent(); for (const m of Object.values(this.mats)) m.dispose(); this.skeleton.dispose(); }
}
export const M = { qm, qi, qv, eul, axq, add, sub, mul, dot, len, nrm, cross, fromTo, basis, sm, cl };
