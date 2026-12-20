#!/usr/bin/env python3
"""retarget-anim.py - bake Quaternius Universal Animation Library clips onto the game's 15-part rigid mannequin.

Offline tool (pure Python 3 + numpy; matplotlib only for --sheets). It never runs anything from the packs: it reads
the GLB's JSON and binary chunks as data.

    python -I tools/retarget-anim.py subset  OUT.glb  SRC1.glb Clip,Clip,...  [SRC2.glb Clip,...]
        One lean GLB: SRC1's skeleton + mesh, with only the named clips of every source (all sources must share
        SRC1's node list - UAL1 and UAL2 do). Buffers are compacted.

    python -I tools/retarget-anim.py bake  CLIPS.glb  GAME_RIG.glb  OUT.json  [--rm RM1.glb RM2.glb ...]
                                     [--sheets DIR] [--report REPORT.json]
        Samples every clip of CLIPS.glb at 30 fps and retargets it to the game rig's parts (assets/mannequin-woman-rig.glb:
        15 nodes, identity rotation at rest, arms down, facing +Z, metres). Writes clips.json (format below), validates
        the result numerically and, with --sheets, draws a stick-figure contact sheet per clip.
        --rm: the same library's root-motion GLBs; a walk's stride (m per loop) is measured there from the root's travel.

THE RETARGET (world-space deltas from a matched rest):
  For each game part p driven by library bone b:
      F        the facing fix (a turn about Y so the library faces +Z with its left on +X; identity for UAL)
      A_p      the swing that takes the library bone's rest direction (F-applied) onto the game part's rest direction
               (arms: from the library's A/T pose down to the game's arms-at-sides; legs, spine: near identity)
      G_p(t) = F Q_b(t) Q_b(rest)^-1 F^-1 A_p^-1          the part's world rotation (the game's rest is identity)
      L_p(t) = G_parent(t)^-1 G_p(t)                       its local rotation -> Euler 'XYZ' (three.js default order)
  so each game bone points where the library bone points (checked numerically below). The pelvis offset is the
  library pelvis's world travel from rest, scaled by gameLeg / libraryLeg (hip to ankle).

clips.json:
  { "format": "understudy-anim-clips/1", "fps": 30, "parts": [15 names, RIG_NAMES order], "euler": "XYZ",
    "pelvisRest": [x, y, z],
    "clips": { "<Name>": { "src": "UAL1"|"UAL2", "length": s, "loop": bool, "frames": n,
                            "stride": m per loop (locomotion loops only: the planted foot's backward speed in the
                                      in-place clip x length, i.e. the travel that keeps the feet from sliding),
                            "speed": m/s, "strideRM": the root-motion file's travel per loop (cross-check),
                            "strideDir": that travel's direction (+Z = forward),
                            "rot": [[45 numbers per frame: rx, ry, rz per part]], "pelvis": [[dx, dy, dz] per frame],
                            "pelvisY": [absolute pelvis height per frame] } } }
  Looping clips hold frames 0 .. n-1 with n = round(length * 30) (frame n would equal frame 0); one-shots n + 1.
"""
import json, math, struct, sys, os
import numpy as np

FPS = 30
GAME_PARTS = ['pelvis', 'spine', 'head', 'thigh_L', 'shin_L', 'foot_L', 'thigh_R', 'shin_R', 'foot_R',
              'upperarm_L', 'forearm_L', 'hand_L', 'upperarm_R', 'forearm_R', 'hand_R']
GAME_PARENT = {'pelvis': None, 'spine': 'pelvis', 'head': 'spine', 'thigh_L': 'pelvis', 'shin_L': 'thigh_L',
               'foot_L': 'shin_L', 'thigh_R': 'pelvis', 'shin_R': 'thigh_R', 'foot_R': 'shin_R',
               'upperarm_L': 'spine', 'forearm_L': 'upperarm_L', 'hand_L': 'forearm_L',
               'upperarm_R': 'spine', 'forearm_R': 'upperarm_R', 'hand_R': 'forearm_R'}
# game part -> (library bone whose world rotation drives it, library direction from-joint, to-joint or None,
#               game direction from-part, to-part or None). None: no swing alignment (pelvis, head, foot).
MAP = {
    'pelvis':     ('pelvis',      None, None, None, None),
    'spine':      ('spine_03',    'spine_01', 'neck_01', 'spine', 'head'),
    'head':       ('Head',        None, None, None, None),
    'upperarm_L': ('upperarm_l',  'upperarm_l', 'lowerarm_l', 'upperarm_L', 'forearm_L'),
    'forearm_L':  ('lowerarm_l',  'lowerarm_l', 'hand_l', 'forearm_L', 'hand_L'),
    'hand_L':     ('hand_l',      'hand_l', 'middle_01_l', 'forearm_L', 'hand_L'),
    'upperarm_R': ('upperarm_r',  'upperarm_r', 'lowerarm_r', 'upperarm_R', 'forearm_R'),
    'forearm_R':  ('lowerarm_r',  'lowerarm_r', 'hand_r', 'forearm_R', 'hand_R'),
    'hand_R':     ('hand_r',      'hand_r', 'middle_01_r', 'forearm_R', 'hand_R'),
    'thigh_L':    ('thigh_l',     'thigh_l', 'calf_l', 'thigh_L', 'shin_L'),
    'shin_L':     ('calf_l',      'calf_l', 'foot_l', 'shin_L', 'foot_L'),
    'foot_L':     ('foot_l',      None, None, None, None),
    'thigh_R':    ('thigh_r',     'thigh_r', 'calf_r', 'thigh_R', 'shin_R'),
    'shin_R':     ('calf_r',      'calf_r', 'foot_r', 'shin_R', 'foot_R'),
    'foot_R':     ('foot_r',      None, None, None, None),
}
# the library joint at each game part's joint (for the direction checks and the sheets)
LIB_JOINT = {'pelvis': 'pelvis', 'spine': 'spine_01', 'head': 'neck_01', 'upperarm_L': 'upperarm_l',
             'forearm_L': 'lowerarm_l', 'hand_L': 'hand_l', 'upperarm_R': 'upperarm_r', 'forearm_R': 'lowerarm_r',
             'hand_R': 'hand_r', 'thigh_L': 'thigh_l', 'shin_L': 'calf_l', 'foot_L': 'foot_l',
             'thigh_R': 'thigh_r', 'shin_R': 'calf_r', 'foot_R': 'foot_r'}
# local rotation limits (rad, total angle of the part's local rotation) - generous human ranges
LIMIT = {'pelvis': 1.75, 'spine': 1.4, 'head': 1.3, 'thigh_L': 2.4, 'thigh_R': 2.4, 'shin_L': 2.7, 'shin_R': 2.7,
         'foot_L': 1.3, 'foot_R': 1.3, 'upperarm_L': 3.0, 'upperarm_R': 3.0, 'forearm_L': 2.75, 'forearm_R': 2.75,
         'hand_L': 1.75, 'hand_R': 1.75}

# ---------------------------------------------------------------- quaternions (x, y, z, w), numpy
def qmul(a, b):
    ax, ay, az, aw = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    bx, by, bz, bw = b[..., 0], b[..., 1], b[..., 2], b[..., 3]
    return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def qinv(q): return q * np.array([-1, -1, -1, 1.0])
def qrot(q, v):
    p = np.concatenate([v, np.zeros(v.shape[:-1] + (1,))], -1)
    return qmul(qmul(q, p), qinv(q))[..., :3]
def qnorm(q): return q / np.linalg.norm(q, axis=-1, keepdims=True)
def qslerp(a, b, t):
    d = float(np.dot(a, b))
    if d < 0: b, d = -b, -d
    if d > 0.9995: return qnorm(a + (b - a) * t)
    th = math.acos(min(1.0, d)); s = math.sin(th)
    return (math.sin((1 - t) * th) * a + math.sin(t * th) * b) / s
def qfromto(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); d = float(np.dot(u, v))
    if d < -0.999999:
        ax = np.cross(u, [1, 0, 0]) if abs(u[0]) < 0.9 else np.cross(u, [0, 1, 0])
        ax /= np.linalg.norm(ax); return np.array([ax[0], ax[1], ax[2], 0.0])
    c = np.cross(u, v); return qnorm(np.array([c[0], c[1], c[2], 1 + d]))
def qmat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def euler_xyz(q):                       # three.js Euler.setFromRotationMatrix, order 'XYZ'
    m = qmat(q); y = math.asin(max(-1.0, min(1.0, m[0, 2])))
    if abs(m[0, 2]) < 0.9999999: x = math.atan2(-m[1, 2], m[2, 2]); z = math.atan2(-m[0, 1], m[0, 0])
    else: x = math.atan2(m[2, 1], m[1, 1]); z = 0.0
    return x, y, z
def mat_euler_xyz(e):
    x, y, z = e
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    Rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Rx @ Ry @ Rz

# ---------------------------------------------------------------- GLB
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def read_glb(path):
    b = open(path, 'rb').read()
    assert b[:4] == b'glTF', path
    jl = struct.unpack('<I', b[12:16])[0]; js = json.loads(b[20:20 + jl])
    o = 20 + jl; bl = struct.unpack('<I', b[o:o + 4])[0]; binc = b[o + 8:o + 8 + bl]
    return js, binc
def accessor(js, binc, i):
    a = js['accessors'][i]; bv = js['bufferViews'][a['bufferView']]; dt = np.dtype(CT[a['componentType']]); n = NC[a['type']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0) or dt.itemsize * n
    raw = np.frombuffer(binc, dtype=np.uint8, count=stride * (a['count'] - 1) + dt.itemsize * n, offset=off)
    out = np.lib.stride_tricks.as_strided(raw, (a['count'], dt.itemsize * n), (stride, 1)).copy().view(dt).reshape(a['count'], n)
    out = out.astype(np.float64)
    if a.get('normalized'):
        out = np.maximum(out / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']], -1)
    return out

class Lib:
    """A skinned GLB: its node hierarchy, rest TRS, and animation sampling."""
    def __init__(self, path):
        self.js, self.bin = read_glb(path); js = self.js
        self.names = [n.get('name', str(i)) for i, n in enumerate(js['nodes'])]
        self.idx = {n: i for i, n in enumerate(self.names)}
        self.parent = [None] * len(js['nodes'])
        for i, n in enumerate(js['nodes']):
            for c in n.get('children', []): self.parent[c] = i
        self.restT = np.array([n.get('translation', [0, 0, 0]) for n in js['nodes']], float)
        self.restR = np.array([n.get('rotation', [0, 0, 0, 1]) for n in js['nodes']], float)
        self.restS = np.array([n.get('scale', [1, 1, 1]) for n in js['nodes']], float)
        self.order = []; seen = set()
        def visit(i):
            if i in seen: return
            if self.parent[i] is not None: visit(self.parent[i])
            seen.add(i); self.order.append(i)
        for i in range(len(self.names)): visit(i)
        self.clips = {}
        for a in js.get('animations', []):
            ch = []
            for c in a['channels']:
                s = a['samplers'][c['sampler']]
                ch.append((c['target']['node'], c['target']['path'], accessor(js, self.bin, s['input'])[:, 0],
                           accessor(js, self.bin, s['output']), s.get('interpolation', 'LINEAR')))
            self.clips[a['name']] = {'channels': ch, 'length': max(c[2][-1] for c in ch)}
    def pose(self, clip=None, t=0.0):
        T, R, S = self.restT.copy(), self.restR.copy(), self.restS.copy()
        if clip is not None:
            for node, path, ts, vals, interp in self.clips[clip]['channels']:
                if interp == 'CUBICSPLINE': vals = vals[1::3]
                if t <= ts[0]: v = vals[0]
                elif t >= ts[-1]: v = vals[-1]
                else:
                    k = int(np.searchsorted(ts, t, 'right')) - 1; u = (t - ts[k]) / (ts[k + 1] - ts[k])
                    if interp == 'STEP': v = vals[k]
                    elif path == 'rotation': v = qslerp(vals[k], vals[k + 1], u)
                    else: v = vals[k] + (vals[k + 1] - vals[k]) * u
                {'translation': T, 'rotation': R, 'scale': S}[path][node] = v
        return self.world(T, qnorm(R), S)
    def world(self, T, R, S):
        n = len(self.names); WR = np.zeros((n, 4)); WP = np.zeros((n, 3)); WS = np.ones((n, 3))
        for i in self.order:
            p = self.parent[i]
            if p is None: WR[i], WP[i], WS[i] = R[i], T[i], S[i]
            else:   # (uniform-ish scales here: the parent's scale applied to the child's offset)
                WR[i] = qmul(WR[p], R[i]); WP[i] = WP[p] + qrot(WR[p], T[i] * WS[p]); WS[i] = WS[p] * S[i]
        return WR, WP

# ---------------------------------------------------------------- the game rig
class Game:
    def __init__(self, path):
        js, _ = read_glb(path); nodes = js['nodes']; by = {n.get('name'): n for n in nodes}
        self.off = {p: np.array(by[p].get('translation', [0, 0, 0]), float) for p in GAME_PARTS}
        for p in GAME_PARTS:
            assert by[p].get('rotation') in (None, [0, 0, 0, 1]), p + ': the game rest is expected to be identity'
        self.rest = self.fk({p: (0, 0, 0) for p in GAME_PARTS}, np.zeros(3))[1]
    def fk(self, eul, pel_off):
        W, P = {}, {}
        for p in GAME_PARTS:
            M = mat_euler_xyz(eul[p]); par = GAME_PARENT[p]
            if par is None:
                W[p] = M; P[p] = self.off[p] + pel_off
            else:
                W[p] = W[par] @ M; P[p] = P[par] + W[par] @ self.off[p]
        return W, P

def rot_from_mat(M):
    m = M; tr = m[0, 0] + m[1, 1] + m[2, 2]
    if tr > 0:
        s = math.sqrt(tr + 1) * 2; return np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4])
    i = int(np.argmax([m[0, 0], m[1, 1], m[2, 2]])); j, k = (i + 1) % 3, (i + 2) % 3
    s = math.sqrt(1 + m[i, i] - m[j, j] - m[k, k]) * 2; q = np.zeros(4)
    q[i] = s / 4; q[j] = (m[j, i] + m[i, j]) / s; q[k] = (m[k, i] + m[i, k]) / s; q[3] = (m[k, j] - m[j, k]) / s
    return q

# ---------------------------------------------------------------- the retarget
class Retarget:
    def __init__(self, lib, game):
        self.lib, self.game = lib, game; L = lib.idx
        WR, WP = lib.pose()                                  # the library's rest (its nodes' own transforms)
        self.restWR, self.restWP = WR, WP
        # facing: the toes ahead of the ankles, the left thigh on +X  ->  F (a turn about Y)
        fwd = (WP[L['ball_l']] + WP[L['ball_r']] - WP[L['foot_l']] - WP[L['foot_r']]); fwd[1] = 0
        yaw = math.atan2(fwd[0], fwd[2]); self.F = np.array([0, math.sin(-yaw / 2), 0, math.cos(-yaw / 2)])
        left = qrot(self.F, WP[L['thigh_l']] - WP[L['thigh_r']])
        assert left[0] > 0, 'the library left thigh is not on +X after the facing fix: mirror needed'
        self.yaw = yaw
        legL = lambda s: (np.linalg.norm(WP[L['thigh_' + s]] - WP[L['calf_' + s]]) + np.linalg.norm(WP[L['calf_' + s]] - WP[L['foot_' + s]]))
        g = game.rest; glen = lambda s: np.linalg.norm(g['thigh_' + s] - g['shin_' + s]) + np.linalg.norm(g['shin_' + s] - g['foot_' + s])
        self.libLeg = (legL('l') + legL('r')) / 2; self.gameLeg = (glen('L') + glen('R')) / 2
        self.scale = self.gameLeg / self.libLeg
        self.A = {}
        for p, (b, la, lb, ga, gb) in MAP.items():
            if la is None: self.A[p] = np.array([0, 0, 0, 1.0]); continue
            dl = qrot(self.F, WP[L[lb]] - WP[L[la]])
            dg = (g[gb] - g[ga]) if gb != ga else None
            if p.startswith('hand'): dg = g['hand_' + p[-1]] - g['forearm_' + p[-1]]   # the game hand continues the forearm
            self.A[p] = qfromto(dl, dg)
        self.pelRest = WP[L['pelvis']]
    def frame(self, clip, t):
        L = self.lib.idx; WR, WP = self.lib.pose(clip, t); F = self.F
        G = {}
        for p, (b, *_r) in MAP.items():
            G[p] = qnorm(qmul(qmul(qmul(qmul(F, WR[L[b]]), qinv(self.restWR[L[b]])), qinv(F)), qinv(self.A[p])))
        eul = {}
        for p in GAME_PARTS:
            par = GAME_PARENT[p]; loc = G[p] if par is None else qmul(qinv(G[par]), G[p])
            eul[p] = euler_xyz(qnorm(loc))
        pel = qrot(F, WP[L['pelvis']] - self.pelRest) * self.scale
        return eul, pel, WP

def is_loop(name): return name.endswith('_Loop')

def euler_continuous(frames):
    """Pick, frame by frame, the Euler triple closest to the previous one: (x, y, z) or its twin (x+pi, pi-y, z+pi),
    each angle unwrapped by 2 pi. Same rotations, no 2 pi jumps or branch flips between frames (interpolating the raw
    triples near y = +-pi/2 would still swing x and z: slerp quaternions built from them, see anim/README.md)."""
    prev = {}
    for eul, _ in frames:
        for p in GAME_PARTS:
            x, y, z = eul[p]
            if p not in prev: prev[p] = (x, y, z); continue
            best = None
            for c in ((x, y, z), (x + math.pi, math.pi - y, z + math.pi)):
                c = tuple(v + 2 * math.pi * round((q - v) / (2 * math.pi)) for v, q in zip(c, prev[p]))
                d = sum((v - q) ** 2 for v, q in zip(c, prev[p]))
                if best is None or d < best[0]: best = (d, c)
            eul[p] = prev[p] = best[1]
    return frames

def stride_from_rm(rm, name, scale, F):
    if rm is None or name not in rm.clips: return None
    L = rm.idx; n = rm.clips[name]['length']
    a = rm.pose(name, 0.0)[1]; b = rm.pose(name, n)[1]
    d = qrot(F, b[L['pelvis']] - a[L['pelvis']]); d[1] = 0
    return float(np.linalg.norm(d) * scale), [float(x) for x in d * scale]

# ---------------------------------------------------------------- validation
def validate(rt, name, frames, lib_wp):
    game = rt.game; L = rt.lib.idx; F = rt.F
    worst = {'dirCos': 1.0, 'feetBelowHips': True, 'nan': False, 'limits': [], 'minFootY': 9.0}
    pairs = [(a, b) for a, b in [('upperarm_L', 'forearm_L'), ('forearm_L', 'hand_L'), ('upperarm_R', 'forearm_R'),
                                 ('forearm_R', 'hand_R'), ('thigh_L', 'shin_L'), ('shin_L', 'foot_L'), ('thigh_R', 'shin_R'),
                                 ('shin_R', 'foot_R'), ('spine', 'head')]]
    for fi, (eul, pel) in enumerate(frames):
        flat = [v for p in GAME_PARTS for v in eul[p]] + list(pel)
        if any(not math.isfinite(v) for v in flat): worst['nan'] = True
        W, P = game.fk(eul, pel)
        for a, b in pairs:
            dg = P[b] - P[a]; dl = qrot(F, lib_wp[fi][L[LIB_JOINT[b]]] - lib_wp[fi][L[LIB_JOINT[a]]])
            if a == 'spine': dl = qrot(F, lib_wp[fi][L['neck_01']] - lib_wp[fi][L['spine_01']])
            c = float(np.dot(dg, dl) / (np.linalg.norm(dg) * np.linalg.norm(dl)))
            if a == 'spine':            # one game part for three library spine bones: reported on its own
                worst['spineCos'] = min(worst.get('spineCos', 1.0), c); continue
            if c < worst['dirCos']: worst['dirCos'] = c; worst['dirWorst'] = [a, b, fi]
        for s in 'LR':
            if not P['foot_' + s][1] < P['thigh_' + s][1]: worst['feetBelowHips'] = False
            worst['minFootY'] = min(worst['minFootY'], float(P['foot_' + s][1]))
        for p in GAME_PARTS:
            ang = 2 * math.acos(min(1.0, abs(rot_from_mat(mat_euler_xyz(eul[p]))[3] / np.linalg.norm(rot_from_mat(mat_euler_xyz(eul[p]))))))
            if ang > LIMIT[p] and (p, ) not in [tuple(x[:1]) for x in worst['limits']]: worst['limits'].append([p, round(ang, 2), fi])
        # the knees bend backwards only, the elbows forwards only (rotation.x signs of the game's own rig: knee rx >= 0, elbow rx <= 0)
        for s in 'LR':
            if eul['shin_' + s][0] < -0.25: worst.setdefault('kneeHyper', []).append([s, round(eul['shin_' + s][0], 2), fi])
            if eul['forearm_' + s][0] > 0.35: worst.setdefault('elbowHyper', []).append([s, round(eul['forearm_' + s][0], 2), fi])
    for k in ('kneeHyper', 'elbowHyper'):
        if k in worst: worst[k] = worst[k][:3]
    return worst

# ---------------------------------------------------------------- contact sheets
BONES = [('pelvis', 'spine'), ('spine', 'head'), ('pelvis', 'thigh_L'), ('thigh_L', 'shin_L'), ('shin_L', 'foot_L'),
         ('pelvis', 'thigh_R'), ('thigh_R', 'shin_R'), ('shin_R', 'foot_R'), ('spine', 'upperarm_L'),
         ('upperarm_L', 'forearm_L'), ('forearm_L', 'hand_L'), ('spine', 'upperarm_R'), ('upperarm_R', 'forearm_R'),
         ('forearm_R', 'hand_R')]
def sheet(path, name, rt, frames, lib_wp, n=8):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    L = rt.lib.idx; F = rt.F; game = rt.game
    picks = sorted(set(int(round(i * (len(frames) - 1) / max(1, n - 1))) for i in range(n)))
    fig, axs = plt.subplots(2, len(picks), figsize=(1.9 * len(picks), 5.6))
    if len(picks) == 1: axs = axs.reshape(2, 1)
    for col, fi in enumerate(picks):
        eul, pel = frames[fi]; W, P = game.fk(eul, pel)
        head_top = P['head'] + W['head'] @ np.array([0, 0.2, 0]); toeL = P['foot_L'] + W['foot_L'] @ np.array([0, -0.07, 0.15]); toeR = P['foot_R'] + W['foot_R'] @ np.array([0, -0.07, 0.15])
        handL = P['hand_L'] + W['hand_L'] @ np.array([0, -0.16, 0]); handR = P['hand_R'] + W['hand_R'] @ np.array([0, -0.16, 0])
        extra = [('head', head_top), ('foot_L', toeL), ('foot_R', toeR), ('hand_L', handL), ('hand_R', handR)]
        # the library skeleton, F-applied and scaled, its pelvis on the game's pelvis (grey, behind)
        wp = lib_wp[fi]; lp = {k: qrot(F, wp[L[v]] - wp[L['pelvis']]) * rt.scale + P['pelvis'] for k, v in LIB_JOINT.items()}
        for k, v in (('ball_L', 'ball_l'), ('ball_R', 'ball_r'), ('mid_L', 'middle_01_l'), ('mid_R', 'middle_01_r')):
            lp[k] = qrot(F, wp[L[v]] - wp[L['pelvis']]) * rt.scale + P['pelvis']
        LB = BONES + [('foot_L', 'ball_L'), ('foot_R', 'ball_R'), ('hand_L', 'mid_L'), ('hand_R', 'mid_R')]
        for row, (ix, lab) in enumerate([((0, 1), 'front (facing us: her left on screen-right)'), ((2, 1), 'side (z forward -> right)')]):
            ax = axs[row, col]; sgn = 1          # front: seen from +Z looking back at her, +X (her left) is screen-right
            for a, b in LB:
                ax.plot([sgn * lp[a][ix[0]], sgn * lp[b][ix[0]]], [lp[a][1], lp[b][1]], color='0.75', lw=3, zorder=1)
            for a, b in BONES + [(e, None) for e, _ in extra]:
                if b is None: pa, pb = P[a], dict(extra)[a]; side = a[-1]
                else: pa, pb = P[a], P[b]; side = b[-1] if b[-1] in 'LR' else 'C'
                c = {'L': 'tab:blue', 'R': 'tab:red'}.get(side, 'k')
                ax.plot([sgn * pa[ix[0]], sgn * pb[ix[0]]], [pa[1], pb[1]], color=c, lw=1.8, zorder=2)
            ax.axhline(0, color='0.5', lw=0.6); ax.set_xlim(-1.0, 1.0); ax.set_ylim(-0.1, 2.0); ax.set_aspect('equal')
            ax.set_xticks([]); ax.set_yticks([])
            if row == 0: ax.set_title('f%d  %.2fs' % (fi, fi / FPS), fontsize=8)
            if col == 0: ax.set_ylabel(lab, fontsize=7)
    fig.suptitle('%s  (blue = her left, red = her right, grey = library skeleton scaled)' % name, fontsize=9)
    fig.tight_layout(); fig.savefig(path, dpi=80); plt.close(fig)

# ---------------------------------------------------------------- commands
def cmd_bake(args):
    clips_glb, game_glb, out = args[0], args[1], args[2]
    rms, sheets, report = [], None, None; i = 3
    while i < len(args):
        if args[i] == '--rm':
            i += 1
            while i < len(args) and not args[i].startswith('--'): rms.append(Lib(args[i])); i += 1
        elif args[i] == '--sheets': sheets = args[i + 1]; i += 2
        elif args[i] == '--report': report = args[i + 1]; i += 2
        else: raise SystemExit('unknown option ' + args[i])
    lib = Lib(clips_glb); game = Game(game_glb); rt = Retarget(lib, game)
    src = lib.js.get('asset', {}).get('extras', {}).get('understudy_src', {})
    res = {'format': 'understudy-anim-clips/1', 'fps': FPS, 'parts': GAME_PARTS, 'euler': 'XYZ',
           'pelvisRest': [round(float(v), 4) for v in game.off['pelvis']],
           'source': 'Quaternius Universal Animation Library 1 + 2 (Standard, CC0 1.0), retargeted by tools/retarget-anim.py',
           'retarget': {'libLeg_m': round(rt.libLeg, 4), 'gameLeg_m': round(rt.gameLeg, 4), 'scale': round(rt.scale, 4),
                        'facingYawFix_deg': round(math.degrees(-rt.yaw), 2)},
           'clips': {}}
    rep = {}
    if sheets: os.makedirs(sheets, exist_ok=True)
    for name, c in lib.clips.items():
        if name == 'A_TPose': continue
        length = c['length']; loop = is_loop(name); n = max(1, int(round(length * FPS)))
        count = n if loop else n + 1
        frames, wps = [], []
        for f in range(count):
            t = min(length, f / FPS * (length * FPS / n))      # n frames spread exactly over the clip's length
            eul, pel, wp = rt.frame(name, t); frames.append((eul, pel)); wps.append(wp)
        euler_continuous(frames)
        rec = {'src': src.get(name, ''), 'length': round(length, 4), 'loop': loop, 'frames': count,
               'rot': [[round(float(v), 3) for p in GAME_PARTS for v in e[p]] for e, _ in frames],
               'pelvis': [[round(float(v), 4) for v in pl] for _, pl in frames],
               'pelvisY': [round(float(game.off['pelvis'][1] + pl[1]), 4) for _, pl in frames]}
        moving = any(k in name for k in ('Walk', 'Jog', 'Sprint', 'Push', 'Crouch_Fwd'))
        if moving and loop:     # cross-check: the planted (lower) foot's backward speed under her in the in-place clip
            L = lib.idx; vs = []
            for f in range(count):
                a, b = wps[f], wps[(f + 1) % count]
                for s in 'lr':
                    other = 'r' if s == 'l' else 'l'
                    if a[L['foot_' + s]][1] < a[L['foot_' + other]][1] - 0.01:
                        vs.append(float(qrot(rt.F, b[L['foot_' + s]] - a[L['foot_' + s]])[2]) * rt.scale * FPS)
            if vs:
                rec['strideFromFeet'] = round(-float(np.median(vs)) * length, 4)
                rec['stride'] = rec['strideFromFeet']; rec['speed'] = round(rec['stride'] / length, 4)   # what keeps the planted foot still
        for rm in (rms if moving else []):
            st = stride_from_rm(rm, name, rt.scale, rt.F)
            if st and st[0] > 0.05:
                rec['strideRM'] = round(st[0], 4); rec['strideDir'] = [round(v, 3) for v in st[1]]
                if 'stride' not in rec: rec['stride'] = rec['strideRM']; rec['speed'] = round(st[0] / length, 4)
                break
        res['clips'][name] = rec
        v = validate(rt, name, frames, wps); v['frames'] = count; v['length'] = round(length, 3)
        for k in ('stride', 'speed', 'strideRM', 'strideDir', 'strideFromFeet'):
            if k in rec: v[k] = rec[k]
        rep[name] = v
        if sheets: sheet(os.path.join(sheets, name + '.png'), name, rt, frames, wps)
        print('%-24s %5.2fs %4d fr loop=%-5s limbCos=%.4f spineCos=%.3f feet<hips=%s minFootY=%.3f nan=%s limits=%s%s%s' % (
            name, length, count, loop, v['dirCos'], v.get('spineCos', 1.0), v['feetBelowHips'], v['minFootY'], v['nan'], v['limits'] or '-',
            ' knee:%s' % v['kneeHyper'] if 'kneeHyper' in v else '', ' elbow:%s' % v['elbowHyper'] if 'elbowHyper' in v else ''))
    with open(out, 'w') as fh: json.dump(res, fh, separators=(',', ':'))
    if report:
        with open(report, 'w') as fh: json.dump({'retarget': res['retarget'], 'clips': rep}, fh, indent=1)
    print('wrote', out, os.path.getsize(out), 'bytes; scale', round(rt.scale, 4), 'facing fix', round(math.degrees(-rt.yaw), 2), 'deg')

def cmd_subset(args):
    out, rest = args[0], args[1:]
    if len(rest) % 2: raise SystemExit('subset OUT.glb SRC1.glb Clip,Clip,... [SRC2.glb Clip,...]')
    srcs = [(rest[i], [n for n in rest[i + 1].split(',') if n]) for i in range(0, len(rest), 2)]
    base_js, base_bin = read_glb(srcs[0][0])
    names0 = [n.get('name') for n in base_js['nodes']]
    out_js = {k: v for k, v in base_js.items() if k not in ('animations', 'accessors', 'bufferViews', 'buffers')}
    out_js['accessors'] = []; out_js['bufferViews'] = []; out_js['animations'] = []
    blob = bytearray()
    def copy_acc(js, binc, ai, cache):
        if ai in cache: return cache[ai]
        a = dict(js['accessors'][ai]); bv = js['bufferViews'][a['bufferView']]
        data = binc[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']]
        while len(blob) % 4: blob.append(0)
        nbv = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
        for k in ('byteStride', 'target'):
            if k in bv: nbv[k] = bv[k]
        blob.extend(data); out_js['bufferViews'].append(nbv); a['bufferView'] = len(out_js['bufferViews']) - 1
        out_js['accessors'].append(a); cache[ai] = len(out_js['accessors']) - 1; return cache[ai]
    cache0 = {}
    # the mesh, the skin
    for m in out_js.get('meshes', []):
        for pr in m['primitives']:
            pr['attributes'] = {k: copy_acc(base_js, base_bin, v, cache0) for k, v in pr['attributes'].items()}
            if 'indices' in pr: pr['indices'] = copy_acc(base_js, base_bin, pr['indices'], cache0)
    for sk in out_js.get('skins', []):
        if 'inverseBindMatrices' in sk: sk['inverseBindMatrices'] = copy_acc(base_js, base_bin, sk['inverseBindMatrices'], cache0)
    srcmap = {}
    for k, (path, want) in enumerate(srcs):
        js, binc = (base_js, base_bin) if k == 0 else read_glb(path)
        assert [n.get('name') for n in js['nodes']] == names0, path + ': a different node list'
        cache = cache0 if k == 0 else {}
        have = {a['name']: a for a in js.get('animations', [])}
        for nm in want:
            if nm not in have: raise SystemExit('%s: no clip %s' % (path, nm))
            a = have[nm]; samplers = []
            for s in a['samplers']:
                samplers.append({'input': copy_acc(js, binc, s['input'], cache), 'output': copy_acc(js, binc, s['output'], cache),
                                 'interpolation': s.get('interpolation', 'LINEAR')})
            out_js['animations'].append({'name': nm, 'channels': a['channels'], 'samplers': samplers})
            srcmap[nm] = os.path.basename(path)
    while len(blob) % 4: blob.append(0)
    out_js['buffers'] = [{'byteLength': len(blob)}]
    out_js.setdefault('asset', {})['extras'] = {'understudy_src': srcmap}
    j = json.dumps(out_js, separators=(',', ':')).encode()
    while len(j) % 4: j += b' '
    with open(out, 'wb') as fh:
        fh.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(j) + 8 + len(blob)))
        fh.write(struct.pack('<II', len(j), 0x4E4F534A)); fh.write(j)
        fh.write(struct.pack('<II', len(blob), 0x004E4942)); fh.write(bytes(blob))
    print('wrote', out, os.path.getsize(out), 'bytes,', len(out_js['animations']), 'clips')

if __name__ == '__main__':
    if len(sys.argv) < 3 or sys.argv[1] not in ('bake', 'subset'): raise SystemExit(__doc__)
    {'bake': cmd_bake, 'subset': cmd_subset}[sys.argv[1]](sys.argv[2:])
