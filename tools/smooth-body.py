#!/usr/bin/env python3
"""assets/understudy/body/smooth-body.json: ONE continuous, smoothly skinned human body on the game's fifteen-part skeleton.

    python -E -P tools/smooth-body.py assets/mannequin-woman-rig.glb assets/understudy/body/smooth-body.json [--cell 0.0135]

WHY (2026-12-21, the owner's queue: "replace the mannequin bodies with proper smooth human bodies ... so people stop looking like
jointed dolls"). The bodies were the mannequin scan (assets/mannequin-woman-rig.glb) cut into fifteen RIGID parts, each vertex on
one part with weight 1, a joint ball in every joint and a liner under every cut: a bend opened the cut, the ball showed, the
scan's ragged rims and baggy sweatshirt were everybody's shape. The free downloaded character (the Quaternius UAL mannequin in
assets/understudy/anim/ual-show-clips.glb) is itself a segmented mannequin with purple joint rings, so it does not fit; Quaternius'
smooth Universal Base Characters are a 122 MB zip, over this round's download limit. So the body is built here, in code:

THE SHAPE is a signed distance field — round cones and ellipsoids along the GAME'S OWN joints (read from the rig file, so every
pivot is where every pose, clip, prop, swing bone and face already expect it), joined by smooth unions (no seams anywhere) — for
two forms, a woman's and a man's, and a heavier version of the woman for a build axis. It is meshed in an A-POSE (arms 30 deg out,
legs 5 deg out: arms that hang against her side would fuse into her in a mesher) by SURFACE NETS on a CELL grid, each vertex
projected onto the surface (Newton steps on the field) and Taubin-smoothed.

THE SKIN: each vertex weighed to the bones whose SEGMENTS it is nearest (inverse distance, power 7, the pelvis a wide hip bar, the
spine a column with its collar bones), up to four, diffused over the mesh's own edges so every joint blends smoothly; then posed
from the A-pose to the game's rest (arms down, every part's rotation identity) by those same weights, so the engine binds it with
the translation-only inverses it already uses (cosSkin).

THE FORMS share one topology: the man's and the heavy body are the woman's vertices projected onto their own fields (and posed to
rest by the same weights), stored as offsets. A body is base + form x man + heavy x heavy (heavy may be negative: leaner).

THE FILE (JSON, arrays base64 little-endian): verts n, tris m; pos (Int16, 0.1 mm, rest frame, the woman), dMan / dHeavy (Int16,
0.1 mm offsets), skinIndex (Uint8 x4, RIG_NAMES order), skinWeight (Uint8 x4, /255), index (Uint16 or Uint32); joints (rest);
params (the primitives' sizes) for the record. Pure Python + numpy.
"""
import json, math, sys, base64, importlib.util, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ra', os.path.join(HERE, 'retarget-anim.py')); ra = importlib.util.module_from_spec(spec); spec.loader.exec_module(ra)
PARTS = ra.GAME_PARTS
ARM_OUT, LEG_OUT = math.radians(22), math.radians(5)

# ------------------------------------------------------------------ the field's pieces
def length(v): return np.sqrt(np.sum(v * v, axis=-1))
def sd_round_cone(p, a, b, r1, r2):
    """iq's round cone from a (radius r1) to b (radius r2)."""
    a = np.asarray(a, float); b = np.asarray(b, float)
    ba = b - a; l2 = float(ba @ ba); rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1.0 / l2
    pa = p - a; y = pa @ ba; z = y - l2
    x = pa * l2 - y[:, None] * ba[None, :]; x2 = np.sum(x * x, -1); y2 = y * y * l2; z2 = z * z * l2
    k = math.copysign(1, rr) * rr * rr * x2
    out = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    m1 = np.sign(z) * a2 * z2 > k; m2 = np.sign(y) * a2 * y2 < k
    out = np.where(m1, np.sqrt(x2 + z2) * il2 - r2, out)
    out = np.where(m2 & ~m1, np.sqrt(x2 + y2) * il2 - r1, out)
    return out
def sd_ellipsoid(p, c, r):
    q = (p - np.asarray(c, float)) / np.asarray(r, float)
    k0 = length(q); k1 = length(q / np.asarray(r, float))
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-9)
def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)

def rotz(p, c, ang):
    c = np.asarray(c, float); d = np.asarray(p, float) - c; ca, sa = math.cos(ang), math.sin(ang)
    return c + np.stack([d[..., 0] * ca - d[..., 1] * sa, d[..., 0] * sa + d[..., 1] * ca, d[..., 2]], -1)

# ------------------------------------------------------------------ the skeleton in the A-pose
def apose(J):
    """the joints with the arms 30 deg and the legs 5 deg out (about each chain's own root, round the body's front axis)"""
    A = {k: v.copy() for k, v in J.items()}
    for s, sx in (('L', 1), ('R', -1)):
        S = J['upperarm_' + s]
        for n in ('upperarm_', 'forearm_', 'hand_'): A[n + s] = rotz(J[n + s], S, sx * ARM_OUT)
        H = J['thigh_' + s]
        for n in ('thigh_', 'shin_', 'foot_'): A[n + s] = rotz(J[n + s], H, sx * LEG_OUT)
    return A
def tip(A, s, n):   # the chain's end points
    if n == 'hand':
        d = A['hand_' + s] - A['forearm_' + s]; return A['hand_' + s] + d / np.linalg.norm(d) * 0.17
    if n == 'toe':
        return A['foot_' + s] + np.array([0.012 if s == 'L' else -0.012, -0.06, 0.17])

# ------------------------------------------------------------------ the forms
FORMS = {
    'woman': dict(hip=(0.15, 0.12, 0.11), glute=(0.078, 0.088, 0.072), gluteZ=-0.054, waist=(0.115, 0.115, 0.086), rib=(0.13, 0.165, 0.097),
                  bust=(0.056, 0.05, 0.048), bustY=1.205, bustZ=0.06, pec=None, back=(0.125, 0.06, 0.068), trap=(0.036, 0.032), delt=0.052, neck=(0.05, 0.046),
                  thigh=(0.092, 0.054), calf=(0.054, 0.033), calfB=(0.046, 0.074, 0.044), uarm=(0.05, 0.04), farm=(0.041, 0.027), bicep=0.0,
                  jaw=(0.054, 0.05, 0.056), skull=(0.088, 0.097, 0.1)),
    'man': dict(hip=(0.142, 0.115, 0.106), glute=(0.07, 0.08, 0.066), gluteZ=-0.05, waist=(0.13, 0.122, 0.096), rib=(0.152, 0.175, 0.11),
                bust=None, pec=(0.072, 0.045, 0.026), back=(0.158, 0.07, 0.08), trap=(0.047, 0.04), delt=0.058, neck=(0.06, 0.056),
                thigh=(0.096, 0.058), calf=(0.057, 0.035), calfB=(0.05, 0.078, 0.048), uarm=(0.054, 0.043), farm=(0.045, 0.03), bicep=0.004,
                jaw=(0.059, 0.055, 0.058), skull=(0.092, 0.099, 0.102)),
}
def heavy_of(F, k=1.0):   # the trunk and limbs fuller (k 1: about a dress size or two)
    G = dict(F)
    sc = lambda t, f: tuple(x * f for x in t)
    G['hip'] = sc(F['hip'], 1 + 0.1 * k); G['glute'] = sc(F['glute'], 1 + 0.1 * k); G['waist'] = (F['waist'][0] * (1 + 0.22 * k), F['waist'][1], F['waist'][2] * (1 + 0.3 * k))
    G['rib'] = (F['rib'][0] * (1 + 0.08 * k), F['rib'][1], F['rib'][2] * (1 + 0.12 * k)); G['thigh'] = sc(F['thigh'], 1 + 0.14 * k); G['calf'] = sc(F['calf'], 1 + 0.1 * k)
    G['uarm'] = sc(F['uarm'], 1 + 0.14 * k); G['farm'] = sc(F['farm'], 1 + 0.08 * k); G['neck'] = sc(F['neck'], 1 + 0.08 * k)
    if F['bust']: G['bust'] = sc(F['bust'], 1 + 0.15 * k)
    return G

def body_sdf(P, A, F):
    """the whole body's field at points P (N,3), the joints A (A-pose), the form F"""
    pel, sp, hd = A['pelvis'], A['spine'], A['head']
    d = sd_ellipsoid(P, (0, pel[1] + 0.035, pel[2] - 0.006), F['hip'])
    for sx in (1, -1): d = smin(d, sd_ellipsoid(P, (sx * 0.06, pel[1] - 0.02, F['gluteZ']), F['glute']), 0.03)
    d = smin(d, sd_ellipsoid(P, (0, sp[1] + 0.03, -0.012), F['waist']), 0.06)
    d = smin(d, sd_ellipsoid(P, (0, 1.2, -0.012), F['rib']), 0.06)
    d = smin(d, sd_ellipsoid(P, (0, 1.325, -0.034), F['back']), 0.05)
    for s, sx in (('L', 1), ('R', -1)):                                                                            # the slope from the neck to the shoulder
        d = smin(d, sd_round_cone(P, (sx * 0.035, 1.405, -0.028), A['upperarm_' + s] + np.array([-sx * 0.02, 0.025, 0.0]), F['trap'][0], F['trap'][1]), 0.03)
    if F['bust']:
        for sx in (1, -1): d = smin(d, sd_ellipsoid(P, (sx * 0.056, F['bustY'], F['bustZ']), F['bust']), 0.025)
    if F['pec']:
        for sx in (1, -1): d = smin(d, sd_ellipsoid(P, (sx * 0.06, 1.27, 0.052), F['pec']), 0.04)
    # the neck and the head (the face's numbers: eyes 0.104 over the head joint, the front at z ~0.095 there — LIFE_FACE_FS)
    d = smin(d, sd_round_cone(P, (0, 1.36, -0.02), (0, hd[1] + 0.04, -0.004), F['neck'][0], F['neck'][1]), 0.03)
    sk = F['skull']; h = sd_ellipsoid(P, (0, hd[1] + 0.122, 0.004), sk)
    h = smin(h, sd_ellipsoid(P, (0, hd[1] + 0.05, 0.026), F['jaw']), 0.035)
    h = smin(h, sd_ellipsoid(P, (0, hd[1] + 0.022, 0.058), (0.022, 0.02, 0.018)), 0.02)                       # the chin
    for sx in (1, -1):
        h = smin(h, sd_ellipsoid(P, (sx * 0.04, hd[1] + 0.088, 0.058), (0.028, 0.022, 0.028)), 0.025)       # the cheekbones
        h = smin(h, sd_ellipsoid(P, (sx * (sk[0] + 0.002), hd[1] + 0.1, -0.01), (0.012, 0.03, 0.02)), 0.008)   # the ears
    h = smin(h, sd_round_cone(P, (0, hd[1] + 0.098, 0.094), (0, hd[1] + 0.078, 0.104), 0.0065, 0.0095), 0.01)       # the nose
    h = smin(h, sd_ellipsoid(P, (0, hd[1] + 0.126, 0.07), (0.055, 0.014, 0.018)), 0.025)                        # the brow
    d = smin(d, h, 0.025)
    for s, sx in (('L', 1), ('R', -1)):
        # the leg: thigh, knee, calf, the shoe flat on the floor
        H, K, An = A['thigh_' + s], A['shin_' + s], A['foot_' + s]
        g = sd_round_cone(P, H + np.array([sx * -0.008, 0.02, 0.0]), K, F['thigh'][0], F['thigh'][1])
        g = smin(g, sd_ellipsoid(P, K + np.array([0, 0.01, 0.018]), (0.04, 0.046, 0.034)), 0.03)
        g = smin(g, sd_round_cone(P, K, An + np.array([0, 0.03, 0]), F['calf'][0], F['calf'][1]), 0.045)
        g = smin(g, sd_ellipsoid(P, K + (An - K) * 0.3 + np.array([0, 0, -0.022]), F['calfB']), 0.04)
        T = tip(A, s, 'toe'); heel = np.array([An[0], 0.047, An[2] - 0.04])
        f = sd_round_cone(P, heel, np.array([T[0], 0.034, T[2] - 0.035]), 0.046, 0.036)
        f = smin(f, sd_round_cone(P, An + np.array([0, 0.02, 0]), heel + np.array([0, 0.02, 0.05]), 0.04, 0.045), 0.02)
        f = np.maximum(f, -(P[:, 1] - 0.001))                                                                  # the sole flat
        g = smin(g, f, 0.025)
        d = smin(d, g, 0.035)
        # the arm: a deltoid on the shoulder, the upper arm, the forearm to a rounded wrist (the hand is drawn by the fingers)
        S, E, W = A['upperarm_' + s], A['forearm_' + s], A['hand_' + s]
        a = sd_round_cone(P, S, E, F['uarm'][0], F['uarm'][1])
        a = smin(a, sd_ellipsoid(P, S + np.array([sx * 0.006, 0.005, 0]), (F['delt'], F['delt'] * 1.1, F['delt'] * 1.05)), 0.03)
        if F['bicep']: a = smin(a, sd_ellipsoid(P, S + (E - S) * 0.45 + np.array([0, 0, 0.018]), (0.04, 0.07, 0.04)), 0.03)
        a = smin(a, sd_round_cone(P, E, W + (W - E) / np.linalg.norm(W - E) * 0.01, F['farm'][0], F['farm'][1]), 0.025)
        a = smin(a, sd_ellipsoid(P, E + (W - E) * 0.25 + np.array([0, 0, 0.01]), (F['farm'][0] * 1.08, 0.07, F['farm'][0] * 1.0)), 0.03)
        d = smin(d, a, 0.03)
    return d

# ------------------------------------------------------------------ surface nets
def surface_nets(fn, lo, hi, h):
    nx, ny, nz = [int(math.ceil((hi[i] - lo[i]) / h)) + 1 for i in range(3)]
    xs = lo[0] + np.arange(nx) * h; ys = lo[1] + np.arange(ny) * h; zs = lo[2] + np.arange(nz) * h
    G = np.empty((nx, ny, nz), np.float32)
    for i in range(nx):                                    # (a slab at a time: memory)
        X, Y, Z = np.meshgrid([xs[i]], ys, zs, indexing='ij'); G[i] = fn(np.stack([X.ravel(), Y.ravel(), Z.ravel()], -1)).reshape(ny, nz)
    inside = G < 0
    # cells with a sign change: each a vertex at the mean of its edges' crossings
    c = [inside[i:nx - 1 + i, j:ny - 1 + j, k:nz - 1 + k] for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    anyin = np.logical_or.reduce(c); allin = np.logical_and.reduce(c); act = anyin & ~allin
    idx = -np.ones(act.shape, np.int64); cells = np.argwhere(act); idx[act] = np.arange(len(cells))
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    edges = [(a, b) for a in range(8) for b in range(a + 1, 8) if sum(abs(corners[a][t] - corners[b][t]) for t in range(3)) == 1]
    acc = np.zeros((len(cells), 3)); cnt = np.zeros(len(cells))
    ci, cj, ck = cells[:, 0], cells[:, 1], cells[:, 2]
    for a, b in edges:
        va = G[ci + corners[a][0], cj + corners[a][1], ck + corners[a][2]]; vb = G[ci + corners[b][0], cj + corners[b][1], ck + corners[b][2]]
        m = (va < 0) != (vb < 0); t = va / np.where(va - vb == 0, 1e-9, va - vb)
        pa = np.array(corners[a], float); pb = np.array(corners[b], float); p = pa[None] + (pb - pa)[None] * t[:, None]
        acc[m] += p[m]; cnt[m] += 1
    V = (cells + acc / cnt[:, None]) * h + np.array(lo)
    # quads: one per grid edge with a sign change, joining the four cells round it
    Q = []
    for ax in range(3):
        o1, o2 = [(1, 2), (0, 2), (0, 1)][ax]
        sl = [slice(1, None)] * 3; sl[ax] = slice(0, -1)
        a = inside[tuple(sl)]; sl2 = list(sl); sl2[ax] = slice(1, None); b = inside[tuple(sl2)]
        ch = a != b; pts = np.argwhere(ch)
        # pts are offsets in the sliced grid: the real grid point is pts + 1 on the two other axes
        g = pts.copy(); g[:, o1] += 1; g[:, o2] += 1
        def cell(d1, d2):
            q = g.copy(); q[:, o1] -= d1; q[:, o2] -= d2; return idx[q[:, 0], q[:, 1], q[:, 2]]
        c00, c10, c11, c01 = cell(1, 1), cell(0, 1), cell(0, 0), cell(1, 0)
        flip = a[tuple(pts.T)]                                 # inside at the lower end: the quad faces +axis
        quad = np.stack([c00, c10, c11, c01], -1)
        if ax == 1: flip = ~flip                               # (the axis order's handedness)
        quad[flip] = quad[flip][:, ::-1]
        Q.append(quad)
    Q = np.vstack(Q); Q = Q[(Q >= 0).all(1)]
    # each quad split along its shorter diagonal
    d1 = length(V[Q[:, 0]] - V[Q[:, 2]]); d2 = length(V[Q[:, 1]] - V[Q[:, 3]])
    T = np.where((d1 < d2)[:, None], np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]], 1), np.concatenate([Q[:, [0, 1, 3]], Q[:, [1, 2, 3]]], 1)).reshape(-1, 3)
    return V, T

def grad(fn, P, e=5e-4):
    g = np.zeros_like(P)
    for i in range(3):
        d = np.zeros(3); d[i] = e; g[:, i] = (fn(P + d) - fn(P - d)) / (2 * e)
    return g
def project(fn, P, it=4):
    for _ in range(it):
        v = fn(P); g = grad(fn, P); P = P - (v / np.maximum(np.sum(g * g, -1), 1e-6))[:, None] * g
    return P
def neighbours(T, n):
    E = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); E = np.vstack([E, E[:, ::-1]]); E = np.unique(E, axis=0)
    return E
def laplace(P, E, n, lam):
    S = np.zeros_like(P); c = np.zeros(n); np.add.at(S, E[:, 0], P[E[:, 1]]); np.add.at(c, E[:, 0], 1)
    return P + lam * (S / np.maximum(c, 1)[:, None] - P)

# ------------------------------------------------------------------ the skin
def seg_dist(P, a, b):
    ab = b - a; t = np.clip(((P - a) @ ab) / float(ab @ ab), 0, 1); return length(P - (a + t[:, None] * ab))
def weights(P, A, E, n):
    pel, sp, hd = A['pelvis'], A['spine'], A['head']
    segs = {
        'pelvis': [(np.array([-0.1, pel[1] + 0.03, -0.01]), np.array([0.1, pel[1] + 0.03, -0.01])), (pel + [0, -0.03, -0.01], sp + [0, -0.03, 0])],
        'spine': [(sp + [0, 0.06, 0], np.array([0, hd[1] - 0.05, -0.01])), (np.array([0, 1.33, -0.02]), A['upperarm_L'] + [-0.06, 0, 0]), (np.array([0, 1.33, -0.02]), A['upperarm_R'] + [0.06, 0, 0])],
        'head': [(hd + [0, 0.02, 0.0], hd + [0, 0.17, 0])],
    }
    for s in 'LR':
        segs['thigh_' + s] = [(A['thigh_' + s] + [0, -0.04, 0], A['shin_' + s])]
        segs['shin_' + s] = [(A['shin_' + s], A['foot_' + s])]
        segs['foot_' + s] = [(A['foot_' + s] + [0, -0.03, -0.03], tip(A, s, 'toe'))]
        segs['upperarm_' + s] = [(A['upperarm_' + s], A['forearm_' + s])]
        segs['forearm_' + s] = [(A['forearm_' + s], A['hand_' + s])]
        segs['hand_' + s] = [(A['hand_' + s], tip(A, s, 'hand'))]
    D = np.stack([np.min([seg_dist(P, a, b) for a, b in segs[p]], 0) for p in PARTS], 1)
    bias = {'pelvis': 0.85, 'spine': 1.0, 'head': 1.0}
    D = D * np.array([bias.get(p, 1.0) for p in PARTS])[None]
    # the head and the neck: nothing below the jaw goes with the head, nothing above the chin with the spine
    y = P[:, 1]; ih, isp = PARTS.index('head'), PARTS.index('spine')
    D[:, ih] = np.where(y < hd[1] - 0.035, 9, D[:, ih]); D[:, isp] = np.where((y > hd[1] + 0.03), 9, D[:, isp])
    # far bones out: only bones within 1.6x the nearest
    dmin = D.min(1, keepdims=True); W = np.where(D <= dmin * 1.6 + 0.01, 1.0 / np.maximum(D, 0.004) ** 7, 0.0)
    W /= W.sum(1, keepdims=True)
    for _ in range(6):                                     # diffused over the mesh's own edges: no step in any weight
        S = np.zeros_like(W); c = np.zeros(n); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(c, E[:, 0], 1)
        W = 0.5 * W + 0.5 * S / np.maximum(c, 1)[:, None]
    # the four strongest, renormalised
    o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w[w < 0.02] = 0; w /= w.sum(1, keepdims=True)
    return o, w
def to_rest(P, o, w, J):
    """the A-pose vertices posed to the rest (arms down, legs together) by their own weights"""
    out = np.zeros_like(P)
    for bi, p in enumerate(PARTS):
        m = (o == bi); wb = (w * m).sum(1)
        if not wb.any(): continue
        Q = P
        s = p[-1]; sx = 1 if s == 'L' else -1
        if p.startswith(('upperarm', 'forearm', 'hand')): Q = rotz(P, J['upperarm_' + s], -sx * ARM_OUT)
        elif p.startswith(('thigh', 'shin', 'foot')): Q = rotz(P, J['thigh_' + s], -sx * LEG_OUT)
        out += wb[:, None] * Q
    return out

def b64(a): return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

def main():
    rig, out = sys.argv[1], sys.argv[2]
    cell = float(sys.argv[sys.argv.index('--cell') + 1]) if '--cell' in sys.argv else 0.0135
    g = ra.Game(rig); J = {k: np.array(v, float) for k, v in g.rest.items()}
    A = apose(J)
    FW, FM = FORMS['woman'], FORMS['man']; FH = heavy_of(FW)
    fW = lambda P: body_sdf(P, A, FW); fM = lambda P: body_sdf(P, A, FM); fH = lambda P: body_sdf(P, A, FH)
    lo = (-0.75, -0.02, -0.25); hi = (0.75, 1.72, 0.26)
    V, T = surface_nets(fW, lo, hi, cell)
    fnrm = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])           # outward winding (three.js: counter-clockwise from outside)
    if float(np.sum(fnrm * (V[T].mean(1) - V.mean(0)))) < 0: T = T[:, ::-1].copy()
    n = len(V); E = neighbours(T, n)
    V = project(fW, V)
    for _ in range(3): V = laplace(V, E, n, 0.5); V = laplace(V, E, n, -0.52)     # Taubin: smooth without shrinking
    V = project(fW, V, 2)
    o, w = weights(V, A, E, n)
    VM = project(fM, V.copy(), 6); VH = project(fH, V.copy(), 6)
    R, RM, RH = to_rest(V, o, w, J), to_rest(VM, o, w, J), to_rest(VH, o, w, J)
    q = lambda X: np.round(X / 1e-4).astype(np.int16)
    assert np.abs(R).max() < 3.2 and np.abs(RM - R).max() < 3.2
    wq = np.round(w * 255).astype(np.int32); wq[:, 0] += 255 - wq.sum(1)
    idx = T.astype(np.uint16 if n < 65536 else np.uint32)
    doc = {'format': 'midtown-smooth-body/1', 'source': 'tools/smooth-body.py (signed distance field on the rig\'s joints, surface nets, Taubin)',
           'rig': os.path.basename(rig), 'parts': PARTS, 'cell': cell, 'verts': n, 'tris': len(T), 'indexType': idx.dtype.name,
           'joints': {k: [round(float(x), 4) for x in v] for k, v in J.items()},
           'forms': {'base': 'woman', 'dMan': 'man - woman', 'dHeavy': 'heavier woman - woman (negative: leaner)'},
           'pos': b64(q(R)), 'dMan': b64(q(RM) - q(R)), 'dHeavy': b64(q(RH) - q(R)),
           'skinIndex': b64(o.astype(np.uint8)), 'skinWeight': b64(wq.astype(np.uint8)), 'index': b64(idx),
           'params': {'woman': FW, 'man': FM, 'armOutDeg': math.degrees(ARM_OUT), 'legOutDeg': math.degrees(LEG_OUT)}}
    os.makedirs(os.path.dirname(out), exist_ok=True)
    json.dump(doc, open(out, 'w', newline='\n'), separators=(',', ':'))
    print(f'{out}: {n} vertices, {len(T)} triangles, {os.path.getsize(out) / 1024:.0f} KB; height {R[:, 1].max():.3f} m; '
          f'man moves up to {length(RM - R).max() * 100:.1f} cm, heavy {length(RH - R).max() * 100:.1f} cm')

if __name__ == '__main__': main()
