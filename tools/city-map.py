#!/usr/bin/env python3
"""THE CITY'S OUTLINE MAP: builds and checks assets/city/city-map.json (stdlib only).

  python tools/city-map.py            build the map, then check it (prints a pass/fail table; exit 1 on a failure)
  python tools/city-map.py --check    check the committed map only
  python tools/city-map.py --facts    print the existing street's figures as read from midtown.html

World frame: the game's own metres and axes (x, z; y is up and not used here). On the map x runs east and -z north
(north is up on a plan looking down from above, x to the right), so a position's "N" in km is -z / 1000.
Everything outside the downtown grid is written here in km (E = x / 1000, N = -z / 1000) and converted on output.

The fixed thing is the street the game already has (THE STREET in midtown.html): its frame is recomputed here from the
page's own constants plus the Van Wezel glass radius the page measures from the model at load (MEASURED below, taken
with tools/city-map-measure.js into assets/city/existing-street.json), and the downtown grid is laid round it.
Design: docs/city-map.md.
"""
import json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAGE = os.path.join(ROOT, 'midtown.html')
OUT = os.path.join(ROOT, 'assets', 'city', 'city-map.json')
SNAP = os.path.join(ROOT, 'assets', 'city', 'existing-street.json')

ZONES = ['downtown-tower', 'downtown-midrise', 'theatre-district', 'downtown-shopfront', 'fl-commercial-strip', 'fl-civic',
         'fl-waterfront', 'fl-resort', 'suburb-house', 'suburb-apartment', 'industrial', 'park', 'water']
BOUNDS = {'x0': -7000.0, 'x1': 6000.0, 'z0': -14000.0, 'z1': 11000.0}       # 13 km east-west, 25 km north-south

# ---------------------------------------------------------------------------------------------------- THE PAGE'S FACTS
def _num(pat, text, what, group=1):
    m = re.search(pat, text, re.S)
    if not m: raise SystemExit(f'city-map: could not find {what} in midtown.html (pattern {pat!r})')
    return [float(v) for v in m.groups()] if group == 'all' else float(m.group(group))

def page_facts():
    """The street's figures, read from midtown.html's own constants (THE STREET, THE BUILDING, THE FOURTH HOUSE)."""
    t = open(PAGE, encoding='utf-8').read()
    st = t[t.index('const STREET = {'):]; st = st[:st.index('\n};')]
    f = {}
    f['O'] = _num(r"O: \[(-?[\d.]+), (-?[\d.]+)\]", st, 'STREET.O', 'all')
    vc = _num(r"vw: \{ c: \[(-?[\d.]+), (-?[\d.]+)\], gap: ([\d.]+) \}", st, 'STREET.vw', 'all'); f['vwC'], f['gap'] = vc[:2], vc[2]
    f['u0'], f['u1'] = _num(r"u0: (-?\d+), u1: (-?\d+)", st, 'STREET.u0/u1', 'all')
    f['walk'], f['road'], f['south'] = _num(r"walk: ([\d.]+), road: ([\d.]+), south: ([\d.]+)", st, 'STREET walk/road/south', 'all')
    f['top'], f['kerb'] = _num(r"top: ([\d.]+), kerb: ([\d.]+)", st, 'STREET.top/kerb', 'all')
    f['block'] = _num(r"const BLD_BLOCK = \[(-?[\d.]+), (-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\]", t, 'BLD_BLOCK', 'all')
    f['h1x'] = _num(r"h1: \{ name: 'house 1', x: \[(-?[\d.]+), (-?[\d.]+)\] \}", t, "BLD.houses.h1", 'all')
    f['t2x'] = _num(r"t2: \{ name: 'Theatre 2', x: \[(-?[\d.]+), (-?[\d.]+)\] \}", t, "BLD.houses.t2", 'all')
    f['laneZ1'] = _num(r"const H1_LANE = \{[^}]*?z1: ([\d.]+)", t, 'H1_LANE.z1')
    cm = t[t.index('const CMH = {'):]; cm = cm[:cm.index('\n};')]
    for k in ('half', 'glassZ', 'back', 'setBack', 'gapU'):
        f['cm_' + k] = _num(k + r": (-?[\d.]+),", cm, 'CMH.' + k)
    f['cmb'] = _num(r"Math\.abs\(q\.x\) < ([\d.]+) && q\.z > (-?[\d.]+) && q\.z < ([\d.]+)", t, 'cmbIn', 'all')
    f['vwClipX'] = _num(r"clipX: ([\d.]+),", t, 'VW.clipX')
    f['store'] = _num(r"function vwStoreIn\(x, y, z, m = 0\) \{ return x > ([\d.]+) - m && x < ([\d.]+) \+ m && z > ([\d.]+) - m && z < ([\d.]+) \+ m", t, 'vwStoreIn', 'all')
    snap = json.load(open(SNAP, encoding='utf-8'))
    f['glassR'], f['terraceR'] = snap['glassR'], snap['terraceR']
    f['vwBox'] = snap['vanWezelBox']
    f['snap'] = snap
    return f

def street_frame(f):
    """THE STREET's stFrame: u along the north building line from O, w to its +z side (the theatres' side)."""
    ox, oz = f['O']; cx, cz = f['vwC']; dx, dz = cx - ox, cz - oz; d = math.hypot(dx, dz)
    phi = math.atan2(dz, dx) - math.asin((f['glassR'] + f['gap']) / d)
    U = (math.cos(phi), math.sin(phi)); N = (-math.sin(phi), math.cos(phi))
    P = lambda u, w: (ox + u * U[0] + w * N[0], oz + u * U[1] + w * N[1])
    uw = lambda x, z: ((x - ox) * U[0] + (z - oz) * U[1], (x - ox) * N[0] + (z - oz) * N[1])
    return {'phi': phi, 'U': U, 'N': N, 'P': P, 'uw': uw}

def existing(f):
    """The four theatres' footprints and Broadway's built stretch, in world metres."""
    F = street_frame(f); P = F['P']; uw = F['uw']
    wN, wS, wB = -f['walk'], -(f['walk'] + f['road']), -(f['walk'] + f['road'] + f['south'])
    x0, x1, z0, z1 = f['block']
    midtown = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
    h1 = [[f['h1x'][0], z0], [f['h1x'][1], z0], [f['h1x'][1], z1], [f['h1x'][0], z1]]
    t2 = [[f['t2x'][0], z0], [f['t2x'][1], z0], [f['t2x'][1], z1], [f['t2x'][0], z1]]
    # the Van Wezel: its terrace's circle (about the glass's centre) clipped where the page clips it (the line, x clipX) and
    # to the model's measured box; inside it the glass circle and the stage house (an outline, not the model's every wall)
    cx, cz = f['vwC']; R = f['terraceR']; B = f['vwBox']
    disc = [[cx + R * math.cos(a), cz + R * math.sin(a)] for a in [i * 2 * math.pi / 96 for i in range(96)]]
    vw = clip_convex(disc, [(1, 0, -f['vwClipX']), (-1, 0, B['max'][0]), (0, -1, B['max'][2]), ('w', F)])
    # Carol Morsani: placed as cmhSite places it, its plan the lobby and stage house (CMH) and the back of house (cmbIn)
    uNE = (f['snap']['uNE'])
    uS = uNE + f['cm_gapU']; th = math.atan2(F['N'][0], F['N'][1]); uC = uS + f['cm_half']
    fx, fz = P(uC, f['cm_setBack']); s, c = math.sin(th), math.cos(th)
    px, pz = fx - f['cm_glassZ'] * s, fz - f['cm_glassZ'] * c
    W = lambda x, z: [c * x + s * z + px, -s * x + c * z + pz]
    hx, bz0, bz1 = f['cmb']
    cm_hall = [W(-f['cm_half'], f['cm_glassZ']), W(f['cm_half'], f['cm_glassZ']), W(f['cm_half'], f['cm_back']), W(-f['cm_half'], f['cm_back'])]
    cm_all = [W(-hx, f['cm_glassZ']), W(hx, f['cm_glassZ']), W(hx, bz1), W(-hx, bz1)]
    broadway = {
        'frame': {'O': f['O'], 'phiDeg': round(math.degrees(F['phi']), 4), 'U': [round(v, 6) for v in F['U']], 'N': [round(v, 6) for v in F['N']]},
        'builtU': [f['u0'], f['u1']], 'w': {'northLine': 0.0, 'northKerb': wN, 'southKerb': wS, 'southLine': wB, 'roadCentre': (wN + wS) / 2},
        'widths': {'northWalk': f['walk'], 'road': f['road'], 'southWalk': f['south'], 'buildingLineToLine': -wB},
        'pavementTop': f['top'], 'kerbHeight': f['kerb'],
        'northLine': [rp(P(f['u0'], 0)), rp(P(f['u1'], 0))], 'southLine': [rp(P(f['u0'], wB)), rp(P(f['u1'], wB))],
        'centre': [rp(P(f['u0'], (wN + wS) / 2)), rp(P(f['u1'], (wN + wS) / 2))],
        'crossingsU': f['snap']['crossings'],
    }
    return F, {'midtown': midtown, 'h1': h1, 't2': t2, 'vw': vw, 'cmHall': cm_hall, 'cm': cm_all, 'cmAt': [px, pz], 'cmTh': th, 'uNE': uNE}, broadway

def rp(p, d=2): return [round(p[0], d), round(p[1], d)]

# ---------------------------------------------------------------------------------------------------- GEOMETRY
def clip_convex(poly, planes):
    """Clip a polygon by half-planes a*x + b*z + c >= 0 (or ('w', F): w >= 0, ('w-', F, w0): w <= w0 in the street frame)."""
    for pl in planes:
        if pl[0] == 'w': F = pl[1]; fn = lambda p: F['uw'](p[0], p[1])[1]
        elif pl[0] == 'w-': F, w0 = pl[1], pl[2]; fn = (lambda F, w0: (lambda p: w0 - F['uw'](p[0], p[1])[1]))(F, w0)
        else: a, b, cc = pl; fn = (lambda a, b, cc: (lambda p: a * p[0] + b * p[1] + cc))(a, b, cc)
        out = []
        n = len(poly)
        for i in range(n):
            A, B = poly[i], poly[(i + 1) % n]; fa, fb = fn(A), fn(B)
            if fa >= 0: out.append(A)
            if (fa >= 0) != (fb >= 0):
                t = fa / (fa - fb); out.append([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t])
        poly = out
        if len(poly) < 3: return []
    return poly

def area(poly):
    s = 0.0
    for i in range(len(poly)):
        x0, z0 = poly[i]; x1, z1 = poly[(i + 1) % len(poly)]; s += x0 * z1 - x1 * z0
    return s / 2

def centroid(poly):
    a = area(poly); cx = cz = 0.0
    if abs(a) < 1e-9: return [sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly)]
    for i in range(len(poly)):
        x0, z0 = poly[i]; x1, z1 = poly[(i + 1) % len(poly)]; k = x0 * z1 - x1 * z0; cx += (x0 + x1) * k; cz += (z0 + z1) * k
    return [cx / (6 * a), cz / (6 * a)]

def inside(pt, poly):
    x, z = pt; c = False; n = len(poly)
    for i in range(n):
        x0, z0 = poly[i]; x1, z1 = poly[(i + 1) % n]
        if (z0 > z) != (z1 > z) and x < x0 + (z - z0) * (x1 - x0) / (z1 - z0): c = not c
    return c

def seg_dist(p, a, b):
    ax, az = a; bx, bz = b; dx, dz = bx - ax, bz - az; L = dx * dx + dz * dz
    t = 0 if L == 0 else max(0, min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / L))
    return math.hypot(p[0] - ax - t * dx, p[1] - az - t * dz)

def edge_dist(pt, poly):
    return min(seg_dist(pt, poly[i], poly[(i + 1) % len(poly)]) for i in range(len(poly)))

def line_dist(pt, line):
    return min(seg_dist(pt, line[i], line[i + 1]) for i in range(len(line) - 1))

def segs_cross(a, b, c, d):
    def o(p, q, r): return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    d1, d2, d3, d4 = o(c, d, a), o(c, d, b), o(a, b, c), o(a, b, d)
    return ((d1 > 0) != (d2 > 0)) and ((d3 > 0) != (d4 > 0)) and min(abs(d1), abs(d2), abs(d3), abs(d4)) > 1e-9

def self_intersects(poly):
    n = len(poly)
    # a grid of buckets keeps it near-linear for the long coastlines
    cell = 200.0; buckets = {}
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        for gx in range(int(math.floor(min(a[0], b[0]) / cell)), int(math.floor(max(a[0], b[0]) / cell)) + 1):
            for gz in range(int(math.floor(min(a[1], b[1]) / cell)), int(math.floor(max(a[1], b[1]) / cell)) + 1):
                buckets.setdefault((gx, gz), []).append(i)
    seen = set()
    for idx in buckets.values():
        for ii in range(len(idx)):
            for jj in range(ii + 1, len(idx)):
                i, j = idx[ii], idx[jj]
                if abs(i - j) <= 1 or {i, j} == {0, n - 1} or (i, j) in seen: continue
                seen.add((i, j))
                if segs_cross(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n]): return (i, j)
    return None

# ---------------------------------------------------------------------------------------------------- NOISE (seeded, so the map is the same every build)
def _h(i, seed):
    x = (i * 374761393 + seed * 668265263) & 0xffffffff
    x = ((x ^ (x >> 13)) * 1274126177) & 0xffffffff
    return ((x ^ (x >> 16)) & 0xffffff) / 0xffffff * 2 - 1

def noise(t, seed, scale):
    """Smooth 1-D value noise in -1..1, features about `scale` long, two octaves."""
    def v(t, s):
        i = math.floor(t); f = t - i; f = f * f * (3 - 2 * f)
        return _h(i, s) * (1 - f) + _h(i + 1, s) * f
    return 0.7 * v(t / scale, seed) + 0.3 * v(t / scale * 2.7, seed + 17)

def lerp_pts(pts, t):
    """Piecewise-linear through (t, value) pairs, sorted by t; flat beyond the ends."""
    if t <= pts[0][0]: return pts[0][1]
    for (t0, v0), (t1, v1) in zip(pts, pts[1:]):
        if t <= t1: return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
    return pts[-1][1]

def smooth_pts(pts, t):
    """Catmull-Rom through (t, value) control points (a smooth coast, not a zig-zag)."""
    if t <= pts[0][0]: return pts[0][1]
    if t >= pts[-1][0]: return pts[-1][1]
    for i in range(len(pts) - 1):
        if pts[i][0] <= t <= pts[i + 1][0]: break
    p0 = pts[max(0, i - 1)][1]; p1 = pts[i][1]; p2 = pts[i + 1][1]; p3 = pts[min(len(pts) - 1, i + 2)][1]
    s = (t - pts[i][0]) / (pts[i + 1][0] - pts[i][0])
    return 0.5 * (2 * p1 + (-p0 + p2) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (-p0 + 3 * p1 - 3 * p2 + p3) * s ** 3)

def frange(a, b, step):
    n = max(1, int(math.ceil(abs(b - a) / step)))
    return [a + (b - a) * i / n for i in range(n + 1)]

def lattice(a, b, step):
    """a, then every whole multiple of step strictly between a and b, then b (either direction). Edges that two polygons share
    (a coast and the district on it, a key and its slices) are sampled at the same points, so they meet without slivers."""
    lo, hi = min(a, b), max(a, b)
    m = [i * step for i in range(int(math.floor(lo / step)) + 1, int(math.ceil(hi / step)))]
    m = [v for v in m if lo + 1e-9 < v < hi - 1e-9]
    return [a] + (m if b >= a else m[::-1]) + [b]

# ---------------------------------------------------------------------------------------------------- THE LAND AND THE WATER (km: E east, N north)
# the mainland's bay shore: E as a function of N (the coast never doubles back, so every district edge on it is a slice)
SHORE = [(-11.2, -4.30), (-10.0, -4.22), (-9.0, -4.12), (-8.0, -3.98), (-7.0, -3.82), (-6.3, -3.78), (-5.7, -3.86), (-5.2, -3.55),
         (-4.6, -3.20), (-4.0, -2.98), (-3.4, -2.72), (-2.7, -2.36), (-2.0, -2.02), (-1.4, -1.66), (-0.9, -1.47), (-0.4, -1.40),
         (0.4, -1.38), (1.2, -1.43), (2.0, -1.52), (2.8, -1.62), (3.6, -1.78), (4.3, -1.98), (4.9, -2.22), (5.6, -2.42), (6.4, -2.55),
         (7.2, -2.62), (8.0, -2.56), (8.6, -2.66), (9.0, -2.62), (9.6, -2.42), (10.4, -2.22), (10.9, -2.48), (11.3, -2.80),
         (11.9, -2.82), (12.3, -2.30), (12.8, -1.62), (13.4, -1.10), (14.2, -0.62)]
DT_N0, DT_N1 = -0.866, 1.246                                                    # the downtown grid's south and north avenues (km)

def shore(N):
    base = smooth_pts(SHORE, N)
    k = 0.035
    if DT_N0 - 0.3 < N < DT_N1 + 0.3: k = 0.012                                 # the downtown bayfront is a made seawall: straighter
    return base + k * noise(N * 1000, 11, 420) + 0.012 * noise(N * 1000, 12, 90)

# the Tamarind River: its middle N(E) and width (km)
RIVER_MID = [(-3.0, 5.12), (-2.2, 5.15), (-1.4, 5.18), (-0.6, 5.30), (0.2, 5.36), (1.0, 5.24), (1.8, 5.10), (2.6, 5.22),
             (3.4, 5.48), (4.2, 5.70), (5.0, 5.66), (6.1, 5.92)]
RIVER_W = [(-3.0, 1.05), (-2.0, 0.92), (-1.0, 0.70), (0.0, 0.56), (1.5, 0.44), (3.0, 0.36), (4.5, 0.30), (6.1, 0.24)]
def river_mid(E): return smooth_pts(RIVER_MID, E)
def river_s(E): return river_mid(E) - lerp_pts(RIVER_W, E) / 2 - 0.02 * noise(E * 1000, 21, 260)
def river_n(E): return river_mid(E) + lerp_pts(RIVER_W, E) / 2 + 0.02 * noise(E * 1000, 22, 260)

def shore_meets(bank):
    """The E where the mainland shore meets a river bank (bisection on shore(bank(E)) - E)."""
    lo, hi = -3.0, -1.6
    g = lambda E: shore(bank(E)) - E
    for _ in range(60):
        mid = (lo + hi) / 2
        if (g(lo) > 0) == (g(mid) > 0): lo = mid
        else: hi = mid
    return (lo + hi) / 2

# the keys: centre E(N), half-width (km), their N extents; the ends rounded
KEYS = [
    {'id': 'turtle-key', 'name': 'Turtle Key', 'n0': -11.25, 'n1': -5.10, 'open0': True,
     'c': [(-11.25, -4.98), (-9.5, -4.90), (-7.5, -4.72), (-6.0, -4.50), (-5.1, -4.30)], 'h': [(-11.25, 0.16), (-8.0, 0.19), (-6.0, 0.15), (-5.1, 0.12)]},
    {'id': 'coquina-key', 'name': 'Coquina Key', 'n0': -4.80, 'n1': 2.25,
     'c': [(-4.8, -4.30), (-3.2, -4.42), (-1.5, -4.55), (0.2, -4.52), (2.25, -4.62)], 'h': [(-4.8, 0.30), (-3.0, 0.42), (-0.6, 0.52), (1.0, 0.40), (2.25, 0.30)]},
    {'id': 'long-shoal-key', 'name': 'Long Shoal Key', 'n0': 2.58, 'n1': 7.85,
     'c': [(2.58, -4.62), (4.5, -4.35), (6.5, -4.05), (7.85, -3.92)], 'h': [(2.58, 0.26), (4.5, 0.34), (7.85, 0.26)]},
    {'id': 'northpoint-key', 'name': 'Northpoint Key', 'n0': 8.18, 'n1': 13.45,
     'c': [(8.18, -3.90), (10.0, -3.78), (11.8, -3.82), (13.45, -3.62)], 'h': [(8.18, 0.30), (10.5, 0.34), (12.6, 0.24), (13.45, 0.12)]},
]
def sid(s): return sum(ord(ch) * (i + 1) for i, ch in enumerate(s))           # a stable seed from a name (Python's hash() changes per run)
def key_c(k, N): return smooth_pts(k['c'], N) + 0.03 * noise(N * 1000, sid(k['id']) % 997, 380)
def key_h(k, N):
    h = lerp_pts(k['h'], N)
    for end, is_open in ((k['n0'], k.get('open0')), (k['n1'], False)):
        if is_open: continue
        d = abs(N - end)
        if d < h: h = math.sqrt(max(0.0, h * h - (h - d) ** 2))                  # a rounded end
    return max(0.0, h + 0.02 * noise(N * 1000, sid(k['id']) % 991 + 5, 150))
def key_slice(k, n0, n1, step=0.02):
    """A key's plan between n0 and n1 (km): its west shore up, its east shore down."""
    ns = lattice(n0, n1, step)
    west = [(key_c(k, N) - key_h(k, N), N) for N in ns]
    east = [(key_c(k, N) + key_h(k, N), N) for N in reversed(ns)]
    pts = west + east
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > 1e-4: out.append(p)
    return out

# Heron Island (a round island in the bay on the causeway)
def heron(step=24):
    cx, cn, rx, rn = -2.72, -0.60, 0.40, 0.26
    return [(cx + rx * math.cos(a) * (1 + 0.08 * noise(i, 31, 7)), cn + rn * math.sin(a) * (1 + 0.08 * noise(i, 31, 7)))
            for i, a in enumerate([j * 2 * math.pi / step / 3 for j in range(step * 3)])]

def km(pts, ring=True):
    """km (E, N) → world metres [x, z], to the decimetre; repeated points dropped (and a ring's closing repeat)."""
    out = []
    for E, N in pts:
        p = [round(E * 1000, 1), round(-N * 1000, 1)]
        if not out or p != out[-1]: out.append(p)
    if ring and len(out) > 1 and out[0] == out[-1]: out.pop()
    return out

# ---------------------------------------------------------------------------------------------------- THE DOWNTOWN GRID
GRID = {
    'streetX0': 5.55, 'streetPitch': 102.0, 'streetK': [-12, 16], 'streetWidth': 18.0,     # N-S streets at x = x0 + pitch*k
    'avenueZ0': -190.0, 'avenuePitch': 264.0, 'avenueJ': [-4, 4], 'avenueWidth': 30.0,    # E-W avenues at z = z0 + pitch*j
}
def gx(k): return GRID['streetX0'] + GRID['streetPitch'] * k
def gz(j): return GRID['avenueZ0'] + GRID['avenuePitch'] * j
SUPER_K = [-1, 0, 1, 2, 3]
def ordinal(n): return f"{n}{'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')}"
STREET_NAMES = {k: ('Bayfront Drive' if k == -12 else 'Orange Boulevard' if k == 16 else ordinal(k + 12) + ' Street') for k in range(-12, 17)}
AVENUE_NAMES = {-4: 'Tamarind Avenue', -3: 'Palmetto Avenue', -2: 'Exchange Avenue', -1: 'Commerce Avenue', 0: 'Marquee Avenue',
                1: 'Curtain Avenue', 2: 'Sabal Avenue', 3: 'Courthouse Avenue', 4: 'Hibiscus Avenue'}
SQUARE_NAMES = {-1: 'Exchange Square', 0: 'Marquee Square', 1: 'Curtain Square', 2: 'Sabal Square'}                       # the streets that stop at Broadway: the theatre side's superblock runs over them

def tower_core(cx, cz):
    """How far a point is into the tower core (1 at its heart, 0 at its edge): an ellipse north of Broadway."""
    return max(0.0, 1 - math.hypot((cx - 330) / 900, (cz + 700) / 520))

def cell_district(cx, cz, F):
    u, w = F['uw'](cx, cz)
    band = abs(w + 11)
    if -420 <= cx <= 730 and band <= 300: return 'theatre-district'
    if cx < -820: return 'bayside'
    if w < -11 and cx < 1240: return 'exchange'
    if w >= -11 and cx < 420: return 'old-town'
    return 'eastside'

DT_DISTRICTS = {
    'theatre-district': ('Theatre District', 'theatre-district', "Broadway's lit stretch: Jack's four houses and the street's twenty Broadway fronts, the two squares where Broadway crosses the avenues, hotels and restaurants on the side streets."),
    'exchange': ('The Exchange', 'downtown-tower', 'The tower core north of Broadway: offices, banks and hotels, glass and stone, 20 to 60 storeys; Founders Park in the middle of it.'),
    'old-town': ('Old Town', 'downtown-shopfront', 'The old commercial town south of the theatres: two- to five-storey brick and stucco shopfronts, City Hall, the courthouse, the library.'),
    'bayside': ('Bayside', 'downtown-midrise', 'Midrise apartments and offices between the grid and the bay, the bayfront hotels along Bayfront Drive.'),
    'eastside': ('Eastside', 'downtown-midrise', "Lofts, warehouses turned flats, the arts college and the produce market at the grid's east end, 6 to 16 storeys."),
}

def downtown(F, ex):
    """The grid's cells → blocks (clipped round Broadway, merged into the theatre superblock), district outlines, squares."""
    sw, aw = GRID['streetWidth'] / 2, GRID['avenueWidth'] / 2
    ks = list(range(GRID['streetK'][0], GRID['streetK'][1]))            # cell columns: between street k and k+1
    js = list(range(GRID['avenueJ'][0], GRID['avenueJ'][1]))            # cell rows: between avenue j and j+1
    wB = -22.0
    blocks, cell_of = [], {}
    sup_x0, sup_x1 = gx(SUPER_K[0] - 1) + sw, gx(SUPER_K[-1] + 1) - sw
    sup_z1 = gz(1) - aw                                                   # the avenue behind the theatres (z 74)
    parks = {(2, -3), (3, -3)}                                            # Founders Park: two cells in the Exchange
    for k in ks:
        for j in js:
            x0, x1, z0, z1 = gx(k), gx(k + 1), gz(j), gz(j + 1)
            cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
            dist = cell_district(cx, cz, F)
            cell_of[(k, j)] = dist
            rect = [[x0 + sw, z0 + aw], [x1 - sw, z0 + aw], [x1 - sw, z1 - aw], [x0 + sw, z1 - aw]]
            # the theatre side's cells within the superblock's columns, south of Broadway and north of avenue z 74: one block
            insup = SUPER_K[0] - 1 <= k <= SUPER_K[-1] and z1 <= gz(1) + 1e-6
            parts = []
            north = clip_convex(rect, [('w-', F, wB)])                    # the side away from the theatres (w <= the south building line)
            if north: parts.append(('n', north))
            south = clip_convex(rect, [('w', F)])                          # the theatres' side (w >= the north building line)
            if south and not insup: parts.append(('s', south))
            for side, poly in parts:
                a = abs(area(poly))
                if a < 400: continue                                       # a sliver at a square: plaza, not a block
                blocks.append({'k': k, 'j': j, 'side': side, 'poly': poly, 'district': dist, 'area': a})
    # the superblock (one block: the theatres, their yards and lanes)
    sup = clip_convex([[sup_x0, -400], [sup_x1, -400], [sup_x1, sup_z1], [sup_x0, sup_z1]], [('w', F)])
    blocks.append({'k': 'super', 'j': 'super', 'side': 's', 'poly': sup, 'district': 'theatre-district', 'area': abs(area(sup)), 'superblock': True})
    # zone and height band per block
    out = []
    sq = squares(F)
    for b in blocks:
        cx, cz = centroid(b['poly'])
        d = b['district']; zone = DT_DISTRICTS[d][1]; core = tower_core(cx, cz)
        u, w = F['uw'](cx, cz)
        near_sq = min(math.hypot(cx - s['at'][0], cz - s['at'][1]) for s in sq)
        if (b['k'], b['j']) in parks: zone, hb = 'park', [0, 0]
        elif b.get('superblock'): hb = [3, 13]
        elif zone == 'theatre-district': hb = [20, 45] if near_sq < 260 else ([4, 14] if abs(w + 11) < 140 else [6, 20])
        elif zone == 'downtown-tower': hb = [max(12, int(20 + 25 * core)), int(30 + 35 * core)]
        elif zone == 'downtown-midrise': hb = [6, 16] if d == 'eastside' else [6, 18]
        else: hb = [2, 5]
        faces = []
        for i in range(len(b['poly'])):
            p, q = b['poly'][i], b['poly'][(i + 1) % len(b['poly'])]; L = math.hypot(q[0] - p[0], q[1] - p[1])
            faces.append(round(L, 2))
        whole = all(abs(L / 6 - round(L / 6)) < 0.02 for L in faces)
        name = 'Theatre Row (the existing houses)' if b.get('superblock') else ('Founders Park' if zone == 'park' else None)
        bid = 'block-super' if b.get('superblock') else f"block-{b['k']}-{b['j']}{'' if b['side'] == 'n' else 's'}"
        rec = {'id': bid, 'district': 'dt-' + d, 'zone': zone, 'storeys': hb, 'poly': [rp(p, 2) for p in b['poly']],
               'faces': faces, 'bays': whole}
        if name: rec['name'] = name
        if b.get('superblock'): rec['note'] = ('One block from Broadway back to the avenue at z 74, x %.2f to %.2f: Midtown (house 1 and Theatre 2), '
                                                'the Van Wezel, Carol Morsani Hall and the street\'s north row of fronts stand in it as the game builds them; '
                                                'the rest is their yards, lanes and later infill.' % (sup_x0, sup_x1))
        out.append(rec)
    # the district outlines: each the union of its cells (traced on the grid: shared cell edges cancel)
    dists = []
    for d, (name, zone, char) in DT_DISTRICTS.items():
        loops = trace_cells([c for c, v in cell_of.items() if v == d])
        if len(loops) != 1: raise SystemExit(f'city-map: downtown district {d} is {len(loops)} pieces')
        dists.append({'id': 'dt-' + d, 'name': name, 'zone': zone, 'character': char, 'poly': [rp(p, 2) for p in loops[0]], 'downtown': True})
    return out, dists

def trace_cells(cells):
    """The outline(s) of a set of grid cells (k, j) as polygons in world metres (street and avenue centrelines)."""
    S = set(cells); edges = {}
    for (k, j) in S:
        # corners in index space: (k, j) bottom-left (x low, z low); walk round counter-clockwise in (x, z)
        for (a, b), nb in [(((k, j), (k + 1, j)), (k, j - 1)), (((k + 1, j), (k + 1, j + 1)), (k + 1, j)),
                           (((k + 1, j + 1), (k, j + 1)), (k, j + 1)), (((k, j + 1), (k, j)), (k - 1, j))]:
            if nb not in S: edges[a] = edges.get(a, []) + [b]
    loops = []
    while edges:
        start = next(iter(edges)); cur = start; loop = [start]
        while True:
            nxt = edges[cur].pop()
            if not edges[cur]: del edges[cur]
            if nxt == start: break
            loop.append(nxt); cur = nxt
        # drop the corners on straight runs
        L = []
        for i in range(len(loop)):
            p, c, n = loop[i - 1], loop[i], loop[(i + 1) % len(loop)]
            if (c[0] - p[0]) * (n[1] - c[1]) - (c[1] - p[1]) * (n[0] - c[0]) != 0: L.append(c)
        loops.append([[gx(k), gz(j)] for k, j in L])
    return loops

def squares(F):
    """Where Broadway's middle crosses the avenues inside the grid (the bow-tie squares)."""
    out = []
    for j in range(GRID['avenueJ'][0], GRID['avenueJ'][1] + 1):
        z = gz(j); P = F['P']
        # Broadway's middle: w = -11; z(u) = P(u, -11).z → solve for u
        base = P(0, -11); u = (z - base[1]) / F['U'][1]; x = base[0] + u * F['U'][0]
        if gx(GRID['streetK'][0]) < x < gx(GRID['streetK'][1]): out.append({'j': j, 'at': [x, z], 'u': u})
    return out

# ---------------------------------------------------------------------------------------------------- THE DISTRICTS OUTSIDE THE GRID
def mainland(E0, E1, N0, N1, step=0.025):
    """A mainland district: E0 may be 'shore'; N0 may be 'riverN', N1 'riverS'. Straight edges otherwise."""
    pts = []
    # the south edge, west to east
    if N0 == 'riverN':
        e0 = shore_meets(river_n) if E0 == 'shore' else E0
        pts += [(E, river_n(E)) for E in lattice(e0, E1, step)]
    else:
        e0 = shore(N0) if E0 == 'shore' else E0
        pts += [(e0, N0), (E1, N0)]
    # the east edge, up
    nA = pts[-1][1]
    nB = river_s(E1) if N1 == 'riverS' else N1
    pts.append((E1, nB))
    # the north edge, east to west
    if N1 == 'riverS':
        e1 = shore_meets(river_s) if E0 == 'shore' else E0
        pts += [(E, river_s(E)) for E in lattice(E1, e1, step)][1:]
    else:
        e1 = shore(N1) if E0 == 'shore' else E0
        pts += [(e1, N1)]
    # the west edge, down
    if E0 == 'shore':
        top = pts[-1][1]; bot = pts[0][1]
        pts += [(shore(N), N) for N in lattice(top, bot, step)][1:-1]
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > 1e-5: out.append(p)
    if math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) < 1e-5: out.pop()
    return out

DT_E0, DT_E1 = gx(GRID['streetK'][0]) / 1000, gx(GRID['streetK'][1]) / 1000
DISTRICTS = [
    # id, name, zone, (E0, E1, N0, N1) or ('key', key id, n0, n1) or ('heron',), character
    ('bayfront', 'Bayfront', 'fl-waterfront', ('shore', DT_E0, DT_N0, DT_N1), "Downtown's bay edge: Bayfront Park's lawns and banyans, the marina and its yacht club, Bayfront Drive's palms, where Broadway runs out onto the causeway."),
    ('sapphire-shores', 'Sapphire Shores', 'suburb-house', ('shore', -1.10, DT_N1, 'riverS'), 'Old bayside houses under live oaks between the Trail and the water, north of downtown up to the river mouth.'),
    ('northgate', 'Northgate', 'suburb-apartment', (-1.10, 0.90, DT_N1, 2.0), 'Garden apartments and a few condo towers between downtown and the airport.'),
    ('airport', 'Tamarind International Airport', 'fl-civic', (-1.10, 0.90, 2.0, 4.1), 'Two runways, a low white terminal, rental-car lots and palms.'),
    ('riverside-works', 'Riverside Works', 'industrial', (-1.10, 0.90, 4.1, 'riverS'), "Boatyards, a concrete plant and warehouses on the river's south bank."),
    ('rail-yards', 'Union Yards', 'industrial', (0.90, 2.20, DT_N1, 'riverS'), 'The freight railway, Union Station and the old packing houses, some turned into breweries.'),
    ('bayou-oaks-north', 'Myrtle Park', 'suburb-house', (2.20, 4.50, DT_N1, 'riverS'), '1950s ranch houses on curving streets, retention ponds, a school.'),
    ('cypress-lakes', 'Cypress Lakes', 'suburb-house', (4.50, 6.00, 1.0, 'riverS'), 'Gated subdivisions round lakes either side of the expressway.'),
    ('fairgrounds', 'Fairgrounds & Ballpark', 'fl-civic', (DT_E1, 2.90, DT_N0, 0.2), "The county fairgrounds, the spring-training ballpark and their parking fields, at downtown's east edge."),
    ('laurel-terrace', 'Laurel Terrace', 'suburb-apartment', (DT_E1, 2.90, 0.2, DT_N1), 'Low apartment courts and townhouses along Broadway East.'),
    ('eastgate', 'Eastgate', 'suburb-house', (2.90, 4.50, DT_N0, DT_N1), 'Block after block of stucco houses with carports and screened pools.'),
    ('expressway-center', 'Expressway Center', 'fl-commercial-strip', (4.50, 6.00, -3.0, 1.0), 'The big-box strip at the expressway: malls, car dealers, chain restaurants, huge parking lots.'),
    ('bayou-oaks', 'Bayou Oaks', 'suburb-house', ('shore', -1.25, -4.0, DT_N0), "Old money on the bay south of downtown: Spanish-style houses, a bayou with docks."),
    ('trail-south', 'The South Trail', 'fl-commercial-strip', (-1.25, -0.75, -11.0, DT_N0), 'The Gulf Trail as a strip: motels with neon, plazas, palm-lined medians, gas stations, for ten kilometres.'),
    ('southside', 'Southside Village', 'suburb-house', (-0.75, DT_E1, -3.0, DT_N0), 'Bungalows and small houses on a fine grid, a village main street.'),
    ('medical', 'Bay General & Tamarind College', 'fl-civic', (DT_E1, 2.90, -3.0, DT_N0), 'The hospital campus and the college beside it.'),
    ('pinecrest', 'Pinecrest', 'suburb-apartment', (2.90, 4.50, -3.0, DT_N0), 'Apartment complexes and duplexes round shared pools.'),
    ('osprey-point', 'Osprey Point', 'fl-waterfront', ('shore', -2.80, -7.0, -4.0), 'A point into the bay: marinas, seafood restaurants on stilts, boat ramps.'),
    ('palm-bayou', 'Palm Bayou', 'suburb-house', (-2.80, -1.25, -7.0, -4.0), 'Canal-front houses each with a boat dock.'),
    ('south-bay', 'South Bay Estates', 'suburb-house', ('shore', -1.25, -11.0, -7.0), 'Big houses on big lots along the southern bay.'),
    ('gulf-gate', 'Gulf Gate', 'suburb-apartment', (-0.75, DT_E1, -5.0, -3.0), 'Condominium villages round a shopping centre.'),
    ('royal-palm', 'Royal Palm Golf Club', 'park', (-0.75, DT_E1, -6.5, -5.0), 'An eighteen-hole course with its ponds and clubhouse.'),
    ('laurel-park', 'Laurel Park', 'suburb-house', (DT_E1, 4.50, -6.5, -3.0), 'Subdivisions from the 1980s and 90s: cul-de-sacs, lakes, a high school.'),
    ('southgate', 'Southgate Commons', 'fl-commercial-strip', (4.50, 6.00, -6.5, -3.0), "An outlet centre and a power centre at the expressway's south exit."),
    ('mill-creek', 'Mill Creek', 'suburb-house', (-0.75, 2.50, -11.0, -6.5), 'Newer subdivisions toward the city line, pines and a creek.'),
    ('sawgrass', 'Sawgrass Preserve', 'park', (2.50, 6.00, -11.0, -6.5), 'Pine flatwoods, a slough and a lake: trails, a canoe launch, no buildings but a ranger station.'),
    # north of the river: Riverton
    ('old-riverton', 'Old Riverton', 'fl-civic', (-1.60, 0.20, 'riverN', 6.5), "The river town's old centre: the courthouse square, a riverwalk, two- and three-storey brick."),
    ('west-riverton', 'West Riverton', 'suburb-house', ('shore', -1.60, 'riverN', 8.4), 'Houses between the river mouth and the bay, a bayside park.'),
    ('snapper-village', 'Snapper Village', 'fl-waterfront', ('shore', -1.60, 8.4, 9.6), 'An old fishing village: fish houses on piers, net sheds, a seafood market.'),
    ('bayshore-north', 'Bayshore North', 'suburb-apartment', ('shore', -1.60, 9.6, 10.4), 'Condos and mobile-home parks along the bay.'),
    ('palma-heights', 'Palma Heights', 'suburb-house', (-1.60, 0.20, 6.5, 10.4), "Riverton's main residential district, a grid of houses and churches."),
    ('port', 'Port Tamarind', 'industrial', ('shore', 0.20, 10.4, 12.4), 'The deep-water port: container cranes, tanks, a phosphate dock and the rail yard.'),
    ('north-bay', 'North Bay', 'suburb-house', ('shore', 0.20, 12.4, 14.0), "Houses along the upper bay, at the map's north edge."),
    ('riverton-east', 'Riverton East', 'suburb-apartment', (0.20, 2.50, 'riverN', 8.0), 'Apartment blocks and townhouses along the river.'),
    ('riverton-north', 'Riverton North', 'suburb-house', (0.20, 2.50, 8.0, 14.0), 'Post-war houses, schools and parks.'),
    ('river-outlets', 'Riverton Outlets', 'fl-commercial-strip', (2.50, 4.50, 'riverN', 7.0), 'An outlet mall, motels and restaurants by the river bridge.'),
    ('elm-grove', 'Elm Grove', 'suburb-house', (2.50, 4.50, 7.0, 14.0), 'Subdivisions and a few orange groves left.'),
    ('expressway-north', 'Expressway North', 'fl-commercial-strip', (4.50, 6.00, 'riverN', 8.5), 'Truck stops, a distribution centre, chain hotels.'),
    ('fox-run', 'Fox Run', 'suburb-house', (4.50, 6.00, 8.5, 14.0), 'New-build subdivisions at the edge of the ranches.'),
    # the keys and the island
    ('turtle-estates', 'Turtle Key Estates', 'suburb-house', ('key', 'turtle-key', -11.0, -7.6), 'Gulf-to-bay estates behind sea grape hedges.'),
    ('turtle-beach', 'Turtle Beach', 'fl-resort', ('key', 'turtle-key', -7.6, -5.10), 'Small motels and cottages on the beach.'),
    ('coquina-south', 'Coquina South', 'suburb-house', ('key', 'coquina-key', -4.80, -2.6), 'Canal houses at the quiet end of the key.'),
    ('coquina-beach', 'Coquina Beach', 'fl-resort', ('key', 'coquina-key', -2.6, -1.2), 'The famous white-sand beach: resort hotels, condos, the public beach park.'),
    ('bellamar', 'Bellamar', 'fl-resort', ('key', 'coquina-key', -1.2, 0.0), "Bellamar Circle's shops and restaurants round a palm-planted circle, where the causeway lands."),
    ('coquina-north', 'Coquina North', 'suburb-apartment', ('key', 'coquina-key', 0.0, 2.25), 'Mid-century condo towers and a bayside park.'),
    ('long-shoal', 'Long Shoal', 'fl-resort', ('key', 'long-shoal-key', 2.58, 5.5), 'Resorts, a golf course and the beach.'),
    ('long-shoal-village', 'Long Shoal Village', 'suburb-apartment', ('key', 'long-shoal-key', 5.5, 7.85), 'Condominiums and rentals.'),
    ('northpoint-village', 'Northpoint Village', 'suburb-house', ('key', 'northpoint-key', 8.18, 11.6), 'Old Florida cottages, a pier, a small main street.'),
    ('northpoint-park', 'Northpoint Park', 'park', ('key', 'northpoint-key', 11.6, 13.45), 'The beach park at the key\'s tip and its lighthouse.'),
    ('heron-island', 'Heron Island', 'suburb-house', ('heron',), 'A round island of big houses on the causeway.'),
]

def district_poly(spec):
    if spec[0] == 'key':
        k = next(k for k in KEYS if k['id'] == spec[1]); return key_slice(k, spec[2], spec[3])
    if spec[0] == 'heron': return heron()
    return mainland(*spec)

# ---------------------------------------------------------------------------------------------------- THE WATER
def water_bodies():
    n_lo, n_hi = BOUNDS['z1'] / -1000 - 0.3, BOUNDS['z0'] / -1000 + 0.3      # a margin past the map's south and north edges
    e_w = BOUNDS['x0'] / 1000 - 0.3
    ns = sorted(set(lattice(n_lo, n_hi, 0.025)) | {round(i * 0.02, 6) for i in range(int(n_lo / 0.02) + 1, int(n_hi / 0.02))})
    # the line between the gulf and the bay: the keys' middles, straight across the passes
    def divide(N):
        for k in KEYS:
            if k['n0'] <= N <= k['n1']: return key_c(k, N)
        prev = max((k for k in KEYS if k['n1'] < N), key=lambda k: k['n1'], default=None)
        nxt = min((k for k in KEYS if k['n0'] > N), key=lambda k: k['n0'], default=None)
        if prev and nxt:
            a, b = key_c(prev, prev['n1']), key_c(nxt, nxt['n0']); t = (N - prev['n1']) / (nxt['n0'] - prev['n1']); return a + (b - a) * t
        if prev: return key_c(prev, prev['n1']) + 0.0
        return key_c(nxt, nxt['n0'])
    gulf = [(e_w, n_lo)] + [(divide(N), N) for N in ns] + [(e_w, n_hi)]
    bay = [(divide(N), N) for N in ns] + [(shore(N), N) for N in reversed(ns)]
    # the river: its south bank east, its north bank back; it starts out in the bay
    es = lattice(-3.0, BOUNDS['x1'] / 1000 + 0.3, 0.025)
    river = [(E, river_s(E)) for E in es] + [(E, river_n(E)) for E in reversed(es)]
    return [
        {'id': 'gulf', 'name': 'The Gulf', 'kind': 'gulf', 'zone': 'water', 'poly': km(gulf)},
        {'id': 'bay', 'name': 'Palmetto Bay', 'kind': 'bay', 'zone': 'water', 'poly': km(bay)},
        {'id': 'river', 'name': 'Tamarind River', 'kind': 'river', 'zone': 'water', 'poly': km(river)},
    ]

CREEKS = [
    ('cedar-creek', 'Cedar Creek', 22, [(3.05, -1.35), (2.6, -1.9), (2.1, -2.35), (1.5, -2.6), (0.9, -3.15), (0.3, -3.35), (-0.4, -3.85), (-1.0, -4.05), (-1.7, -4.3), (-2.4, -4.25), (-3.0, -4.35), (-3.35, -4.42)]),
    ('bayou-rosa', 'Bayou Rosa', 16, [(-0.45, -1.55), (-0.8, -1.42), (-1.15, -1.5), (-1.55, -1.38), (-1.78, -1.33)]),
    ('mill-creek', 'Mill Creek', 20, [(4.0, -8.35), (3.3, -8.1), (2.6, -8.45), (1.9, -8.2), (1.2, -8.5), (0.5, -8.3), (-0.3, -8.55), (-1.0, -8.4), (-1.8, -8.6), (-2.6, -8.35), (-3.3, -8.5), (-4.1, -8.4)]),
    ('ware-creek', 'Ware Creek', 14, [(-0.6, 4.25), (-0.4, 4.6), (-0.1, 4.85), (0.25, 5.15)]),
    ('gator-creek', 'Gator Creek', 16, [(3.8, 9.6), (3.4, 8.8), (3.6, 7.9), (3.2, 7.0), (2.9, 6.2), (2.75, 5.35)]),
]
def creeks():
    """Creeks and bayous: lines with a width, meandering (seeded) between their control points, into the bay or the river."""
    out = []
    for i, (id, name, w, P) in enumerate(CREEKS):
        L = []
        for (a, b), (c, d) in zip(P, P[1:]):
            n = max(2, int(math.hypot(c - a, d - b) / 0.06))
            for t in range(n):
                f = t / n; e, nn = a + (c - a) * f, b + (d - b) * f
                L.append((e - 0.025 * noise((i * 9 + f) * 300 + len(L) * 40, 90 + i, 120) * (d - b) / max(1e-6, math.hypot(c - a, d - b)),
                          nn + 0.025 * noise((i * 9 + f) * 300 + len(L) * 40, 90 + i, 120) * (c - a) / max(1e-6, math.hypot(c - a, d - b))))
        L.append(P[-1])
        out.append({'id': id, 'name': name, 'kind': 'creek', 'zone': 'water', 'width': w, 'line': km(L, ring=False)})
    return out

def coastline():
    """The mainland's water edge as one line: the bay shore north to the river mouth, up the south bank, down the north bank,
    the bay shore on north. (For drawing; the water polygons are the truth.)"""
    eS, eN = shore_meets(river_s), shore_meets(river_n)
    nS, nN = river_s(eS), river_n(eN)
    e_end = BOUNDS['x1'] / 1000 + 0.3
    L = [(shore(N), N) for N in lattice(BOUNDS['z1'] / -1000 - 0.3, nS, 0.025)]
    L += [(E, river_s(E)) for E in lattice(eS, e_end, 0.025)][1:]
    L2 = [(E, river_n(E)) for E in lattice(e_end, eN, 0.025)]
    L2 += [(shore(N), N) for N in lattice(nN, BOUNDS['z0'] / -1000 + 0.3, 0.025)][1:]
    return [{'id': 'mainland-south', 'name': 'The mainland shore, south of the river', 'line': km(L, ring=False)},
            {'id': 'mainland-north', 'name': 'The mainland shore, north of the river', 'line': km(L2, ring=False)}]

def ponds():
    """Florida's retention ponds and lakes, inside their districts (drawn over the land; not counted as open water)."""
    P = [('cypress-lakes', 5.0, 2.6, 0.22, 0.14, 'Lake Cypress'), ('cypress-lakes', 5.55, 3.7, 0.16, 0.20, 'Heron Lake'),
         ('cypress-lakes', 5.2, 4.5, 0.12, 0.09, None), ('laurel-park', 2.3, -4.2, 0.13, 0.09, None), ('laurel-park', 3.6, -5.6, 0.2, 0.13, 'Laurel Lake'),
         ('royal-palm', -0.2, -5.6, 0.14, 0.08, None), ('royal-palm', 0.9, -5.85, 0.1, 0.07, None), ('sawgrass', 4.0, -8.6, 0.55, 0.32, 'Upper Sawgrass Lake'),
         ('sawgrass', 3.0, -10.1, 0.18, 0.12, None), ('mill-creek', 1.0, -8.8, 0.12, 0.08, None), ('elm-grove', 3.4, 10.2, 0.16, 0.1, None),
         ('fox-run', 5.3, 11.3, 0.2, 0.12, 'Fox Lake'), ('eastgate', 3.6, 0.3, 0.09, 0.06, None), ('palm-bayou', -1.9, -5.4, 0.1, 0.06, None)]
    out = []
    for i, (d, E, N, rx, rn, name) in enumerate(P):
        pts = [(E + rx * math.cos(a) * (1 + 0.18 * noise(t, 70 + i, 7)), N + rn * math.sin(a) * (1 + 0.18 * noise(t, 70 + i, 7)))
               for t, a in enumerate([j * 2 * math.pi / 48 for j in range(48)])]
        out.append({'id': f'pond-{i + 1}', 'name': name, 'kind': 'pond' if not name else 'lake', 'zone': 'water', 'district': d, 'poly': km(pts)})
    return out

# ---------------------------------------------------------------------------------------------------- THE ROADS (outline: arterials, main roads, causeways)
ROAD_W = {'expressway': 40, 'arterial': 30, 'avenue': 30, 'street': 18, 'broadway': 22, 'main': 20, 'causeway': 24}

def broadway_pt(F, x):
    """Broadway's middle at world x."""
    base = F['P'](0, -11); u = (x - base[0]) / F['U'][0]; return F['P'](u, -11)

def roads(F):
    R = []
    def add(id, name, cls, pts_km=None, pts=None, bridges=None, ends=None, note=None):
        line = pts if pts is not None else km(pts_km)
        r = {'id': id, 'name': name, 'class': cls, 'width': ROAD_W[cls], 'line': [rp(p, 1) for p in line]}
        if bridges: r['bridgeNames'] = bridges
        if ends: r['ends'] = ends
        if note: r['note'] = note
        R.append(r)
    pts = []
    for k in KEYS:
        for N in frange(max(k['n0'] + 0.05, -11.25), k['n1'] - 0.05, 0.25): pts.append((key_c(k, N), N))
    def drive_at(N):
        for (e0, n0), (e1, n1) in zip(pts, pts[1:]):
            if n0 <= N <= n1: return (e0 + (e1 - e0) * (N - n0) / (n1 - n0), N)
        raise ValueError(N)
    xW, xE = gx(GRID['streetK'][0]), gx(GRID['streetK'][1])
    zN, zS = gz(GRID['avenueJ'][0]), gz(GRID['avenueJ'][1])
    # Broadway through the grid (its built stretch inside: u -130 … 320, the game's), then out each way
    bW, bE = broadway_pt(F, xW), broadway_pt(F, xE)
    sh = shore(-bW[1] / 1000)
    shoreW = broadway_pt(F, sh * 1000 + 25)
    add('broadway', 'Broadway', 'broadway', pts=[shoreW, bW, bE],
        note='Its middle is THE STREET\'s (w -11 in the street frame); u -130 to 320 is the stretch the game builds; the rest continues the same line across the grid.')
    bwE = (bE[0] / 1000, -bE[1] / 1000)
    add('broadway-east', 'Broadway East', 'arterial', [bwE, (2.3, bwE[1] + 0.12), (3.1, 0.88), (3.9, 1.12), (4.8, 1.30), (6.1, 1.42)])
    swk = (shoreW[0] / 1000, -shoreW[1] / 1000)
    ck = next(k for k in KEYS if k['id'] == 'coquina-key'); bell = drive_at(-0.6)
    add('bellamar-causeway', 'Bellamar Causeway', 'causeway', [swk, (-1.75, -0.56), (-2.25, -0.62), (-2.72, -0.62), (-3.20, -0.62), (-3.70, -0.60), bell],
        bridges=['Bayfront Bridge', 'Heron Bridge'], note='Broadway carries on as the causeway: across the bay to Heron Island and on to Bellamar Circle.')
    # the Gulf Trail: the coast's old highway, through downtown as Bayfront Drive (the grid's west street)
    add('gulf-trail-south', 'Gulf Trail', 'arterial', [(-1.0, -11.25), (-1.0, -6.0), (-1.02, -3.0), (-1.05, -2.0), (-1.12, -1.4), (xW / 1000, -zS / 1000)])
    add('gulf-trail-north', 'Gulf Trail', 'arterial', [(xW / 1000, -zN / 1000), (-1.21, 2.0), (-1.26, 3.0), (-1.38, 4.0), (-1.55, 4.55), (-1.70, 5.2), (-1.78, 5.9),
        (-1.74, 7.0), (-1.70, 8.4), (-1.66, 10.4), (-1.40, 12.4), (-0.40, 14.25)], bridges=['Tamarind Bridge'])
    # the expressway
    add('expressway-9', 'Expressway 9', 'expressway', [(4.86, -11.25), (4.80, -6.5), (4.74, -3.0), (4.80, 1.30), (4.86, 4.6), (4.92, 6.6), (4.82, 10.0), (4.76, 14.25)],
        bridges=['Expressway River Bridge'])
    # north-south arterials
    add('ranch-road', 'Ranch Road', 'arterial', [(3.3, -11.25), (3.3, -6.5), (3.28, -3.0), (3.3, 1.12), (3.32, 5.0), (3.3, 7.0), (3.3, 14.25)], bridges=['Ranch Road Bridge'])
    add('orange-boulevard', 'Orange Boulevard', 'arterial', [(xE / 1000, -11.25), (xE / 1000, -zS / 1000)])
    add('orange-boulevard-north', 'Orange Boulevard', 'arterial', [(xE / 1000, -zN / 1000), (xE / 1000, 2.0)])
    add('beneva-road', 'Beneva Road', 'arterial', [(gx(3) / 1000, -zS / 1000), (gx(3) / 1000, -3.0), (0.32, -6.5), (0.31, -11.25)],
        note='The grid\'s %s carried south.' % STREET_NAMES[3])
    cb = gx(9) / 1000
    add('center-boulevard', 'Center Boulevard', 'arterial', [(cb, -zN / 1000), (cb, 2.0), (0.95, 4.1), (0.95, 5.0), (0.92, 6.0), (0.90, 8.0), (0.90, 14.25)],
        bridges=['Center Street Bridge'], note='The grid\'s street at x %.2f carried north past the airport and over the river into Riverton.' % gx(9))
    add('old-main-street', 'Old Main Street', 'main', [(-0.70, river_n(-0.70) + 0.03), (-0.70, 6.2), (-0.70, 8.4), (-0.70, 10.4), (-0.70, 11.4)], ends=['dead-end', None],
        note='Riverton\'s main street; its south end is the riverwalk.')
    # east-west arterials
    add('palmetto-avenue', 'Palmetto Avenue', 'arterial', [(xE / 1000, -gz(-3) / 1000), (3.3, 0.92), (4.8, 0.95), (6.1, 0.98)],
        note='The grid\'s avenue at z %.0f carried east.' % gz(-3))
    add('sabal-road', 'Sabal Road', 'arterial', [(xE / 1000, -gz(2) / 1000), (2.9, -0.33), (4.8, -0.30), (6.1, -0.30)],
        note='The grid\'s avenue at z %.0f carried east.' % gz(2))
    add('airport-road', 'Airport Road', 'arterial', [(-1.21, 2.0), (-1.10, 2.0), (0.95, 2.0), (xE / 1000, 2.0), (3.3, 2.0), (4.8, 2.0), (6.1, 2.0)])
    add('mill-road', 'Mill Road', 'arterial', [(-1.05, -2.0), (1.6, -2.0), (3.28, -2.0), (4.76, -2.0), (6.1, -2.0)])
    cq = drive_at(-3.6)
    add('coquina-road', 'Coquina Road', 'arterial', [cq, (-3.6, -3.62), (shore(-3.6) + 0.02, -3.6), (-1.02, -3.6), (1.6375, -3.6), (3.28, -3.6), (4.75, -3.6), (6.1, -3.6)],
        bridges=['Coquina Bridge'])
    tk = next(k for k in KEYS if k['id'] == 'turtle-key')
    add('bayou-road', 'Bayou Road', 'arterial', [drive_at(-7.0), (-4.2, -7.0), (-1.0, -7.0), (1.6375, -7.0), (3.3, -7.0), (4.8, -7.0), (6.1, -7.0)],
        bridges=['Turtle Key Bridge'])
    add('laurel-road', 'Laurel Road', 'arterial', [drive_at(-9.6), (-4.5, -9.6), (-1.0, -9.6), (1.6375, -9.6), (3.3, -9.6), (4.85, -9.6), (6.1, -9.6)],
        bridges=['South Pass Bridge'])
    lk = next(k for k in KEYS if k['id'] == 'long-shoal-key')
    add('riverton-main', 'Riverton Avenue', 'arterial', [drive_at(6.2), (-3.4, 6.2), (-1.74, 6.2), (-0.70, 6.2), (0.91, 6.2), (3.3, 6.2), (4.9, 6.2), (6.1, 6.2)],
        bridges=['Long Shoal Bridge'])
    nk = next(k for k in KEYS if k['id'] == 'northpoint-key')
    add('snapper-road', 'Snapper Road', 'arterial', [drive_at(9.0), (-3.1, 9.0), (-1.70, 9.0), (-0.70, 9.0), (0.90, 9.0), (3.3, 9.0), (4.8, 9.0), (6.1, 9.0)],
        bridges=['Snapper Bridge'])
    add('port-road', 'Port Road', 'arterial', [(-2.45, 11.4), (-1.55, 11.4), (0.90, 11.4), (3.3, 11.4), (4.78, 11.4), (6.1, 11.4)], ends=['dead-end', None],
        note='Its west end is the port\'s gate.')
    # Gulf Shore Drive: down the keys, over the passes (its points made first: the bridges to the keys land on it)
    add('gulf-shore-drive', 'Gulf Shore Drive', 'main', pts, bridges=['Coquina Pass Bridge', 'Long Shoal Pass Bridge', 'Northpoint Pass Bridge'],
        ends=[None, 'dead-end'], note='The keys\' own road, end to end; its north end is Northpoint Park.')
    return R

def rail():
    return [{'id': 'freight-rail', 'name': 'Seaboard freight line', 'line': km([(-1.9, 11.8), (-0.5, 11.2), (0.6, 10.0), (1.4, 8.0), (1.62, 6.0),
             (1.62, 4.5), (1.70, 2.6), (1.72, DT_N1), (1.70, -3.0), (1.95, -6.5), (2.1, -11.25)]),
             'note': 'Freight only: from the port over the river (a swing bridge) to Union Yards, then south along downtown\'s east edge.'}]

# ---------------------------------------------------------------------------------------------------- THE SITES
def sites(F, ex, sq):
    S = []
    def pt(id, name, kind, at, zone=None, note=None, poly=None, line=None):
        r = {'id': id, 'name': name, 'kind': kind}
        if at is not None: r['at'] = rp(at, 1)
        if poly is not None: r['poly'] = [rp(p, 1) for p in poly]
        if line is not None: r['line'] = [rp(p, 1) for p in line]
        if zone: r['zone'] = zone
        if note: r['note'] = note
        S.append(r)
    k = lambda E, N: [E * 1000, -N * 1000]
    for s in sq:
        nm = SQUARE_NAMES.get(s['j'], 'Broadway and ' + AVENUE_NAMES[s['j']])
        big = s['j'] in (0, 1)
        pt('square-' + nm.split()[0].lower(), nm, 'square', s['at'], 'theatre-district' if big else None,
           ('Where Broadway crosses %s: a bow-tie of open paving, the biggest signs in the city.' if big else 'A smaller bow-tie square where Broadway crosses %s.') % AVENUE_NAMES[s['j']])
    # downtown's civic sites by block
    def block_c(kk, jj): return [(gx(kk) + gx(kk + 1)) / 2, (gz(jj) + gz(jj + 1)) / 2]
    pt('city-hall', 'City Hall', 'civic', block_c(-4, 2), 'downtown-shopfront', 'A domed Mediterranean-revival hall on its own square.')
    pt('courthouse', 'County Courthouse', 'civic', block_c(-2, 2), 'downtown-shopfront')
    pt('library', 'Central Library', 'civic', block_c(-6, 1), 'downtown-midrise')
    pt('founders-park', 'Founders Park', 'park', [(gx(2) + gx(4)) / 2, (gz(-3) + gz(-2)) / 2], 'park', 'Two blocks of lawn, fountains and plane trees in the tower core (the city\'s Bryant Park).')
    pt('market', 'Eastside Market', 'market', block_c(12, 0), 'downtown-midrise')
    pt('arts-college', 'Gulf School of Art', 'civic', block_c(13, -2), 'downtown-midrise')
    # waterfront and beyond
    pt('bayfront-park', 'Bayfront Park', 'park', k(-1.33, 0.75), 'park')
    pt('bayfront-marina', 'Bayfront Marina', 'marina', k(-1.47, 0.05), 'fl-waterfront', 'Moorings in the bay off the park, the yacht club on its jetty.')
    pt('bellamar-circle', 'Bellamar Circle', 'circle', k(key_c(next(x for x in KEYS if x['id'] == 'coquina-key'), -0.6), -0.6), 'fl-resort',
       'A roundabout ringed with shops; the causeway arrives on it.')
    pt('coquina-beach-park', 'Coquina Beach Park', 'beach', k(-4.98, -1.9), 'fl-resort')
    pt('turtle-beach-park', 'Turtle Beach Park', 'beach', k(-4.85, -6.6), 'fl-resort')
    pt('northpoint-lighthouse', 'Northpoint Light', 'landmark', k(-3.66, 13.3), 'park')
    pt('airport-terminal', 'Airport terminal', 'airport', k(-0.05, 3.0), 'fl-civic')
    pt('runway-1', 'Runway 14/32', 'runway', None, 'fl-civic', line=[k(-0.85, 3.85), k(0.55, 2.25)])
    pt('runway-2', 'Runway 4/22', 'runway', None, 'fl-civic', line=[k(-0.75, 2.4), k(0.35, 3.55)])
    pt('union-station', 'Union Station', 'station', k(1.55, 1.9), 'industrial')
    pt('ballpark', 'Tamarind Ballpark', 'stadium', k(2.25, -0.55), 'fl-civic', 'Spring training and a minor-league club.')
    pt('fairgrounds', 'County Fairgrounds', 'fair', k(2.45, -0.05), 'fl-civic')
    pt('hospital', 'Bay General Hospital', 'hospital', k(2.05, -1.4), 'fl-civic')
    pt('college', 'Tamarind College', 'college', k(2.45, -2.4), 'fl-civic')
    pt('riverwalk', 'Riverwalk', 'promenade', None, 'fl-waterfront', line=km([(E, river_n(E) + 0.03) for E in frange(-1.55, 0.15, 0.1)]))
    pt('riverton-courthouse', 'Old Riverton Courthouse', 'civic', k(-0.70, 6.0), 'fl-civic')
    pt('snapper-docks', 'Snapper Village fish docks', 'marina', k(-2.55, 9.0), 'fl-waterfront')
    pt('port-terminal', 'Port Tamarind container terminal', 'port', k(-2.1, 11.6), 'industrial')
    pt('outlets', 'Riverton Outlets mall', 'mall', k(3.9, 6.35), 'fl-commercial-strip')
    pt('expressway-mall', 'Expressway Center mall', 'mall', k(5.3, -1.2), 'fl-commercial-strip')
    pt('golf-clubhouse', 'Royal Palm clubhouse', 'clubhouse', k(0.45, -5.2), 'park')
    pt('osprey-marina', 'Osprey Point marina', 'marina', k(-3.6, -5.6), 'fl-waterfront')
    pt('ranger-station', 'Sawgrass ranger station', 'park', k(3.4, -7.2), 'park')
    # the passes' names (labels in the water)
    for kk in range(len(KEYS) - 1):
        a, b = KEYS[kk], KEYS[kk + 1]; N = (a['n1'] + b['n0']) / 2; E = (key_c(a, a['n1']) + key_c(b, b['n0'])) / 2
        pt('pass-' + b['id'].replace('-key', ''), b['name'].replace(' Key', '') + ' Pass', 'pass', k(E, N), 'water')
    return S

# ---------------------------------------------------------------------------------------------------- BUILD
def build():
    f = page_facts()
    F, ex, broadway = existing(f)
    sq = squares(F)
    blocks, dt_dists = downtown(F, ex)
    dists = []
    for id, name, zone, spec, char in DISTRICTS:
        dists.append({'id': id, 'name': name, 'zone': zone, 'character': char, 'poly': km(district_poly(spec))})
    dists += dt_dists
    islands = [{'id': k['id'], 'name': k['name'], 'poly': km(key_slice(k, k['n0'], k['n1']))} for k in KEYS]
    islands.append({'id': 'heron-island', 'name': 'Heron Island', 'poly': km(heron())})
    snap = f['snap']
    theatres = [
        {'id': 'midtown', 'name': 'The Midtown (house 1 and Theatre 2)', 'enterable': True, 'poly': [rp(p) for p in ex['midtown']],
         'houses': [{'id': 'house-1', 'name': 'House 1', 'enterable': True, 'poly': [rp(p) for p in ex['h1']]},
                    {'id': 'theatre-2', 'name': 'Theatre 2', 'enterable': True, 'poly': [rp(p) for p in ex['t2']]}],
         'source': 'BLD_BLOCK (= STREET.skin) and BLD.houses in midtown.html; the back lane runs on to z %.1f (H1_LANE)' % f['laneZ1']},
        {'id': 'van-wezel', 'name': 'Van Wezel Hall', 'enterable': True, 'poly': [rp(p) for p in ex['vw']],
         'glass': {'centre': f['vwC'], 'radius': f['glassR']}, 'terraceRadius': f['terraceR'],
         'source': 'STREET.vw.c (the glass circle\'s centre), the glass and terrace radii and the model\'s world box as the page measures them at load '
                   '(assets/city/existing-street.json); clipped at VW.clipX and at Broadway\'s north building line as THE STREET clips it'},
        {'id': 'carol-morsani', 'name': 'Carol Morsani Hall', 'enterable': True, 'poly': [rp(p) for p in ex['cm']], 'hall': [rp(p) for p in ex['cmHall']],
         'at': rp(ex['cmAt'], 3), 'turnDeg': round(math.degrees(ex['cmTh']), 4),
         'source': 'cmhSite (CMH.half, glassZ, back, setBack, gapU) for the hall; cmbIn\'s box for the back of house behind it'},
    ]
    data = {
        'version': 1,
        'title': 'The city: outline map',
        'cityName': None,
        'cityNameIdeas': ['Port Tamarind', 'Bellamar', 'Gulfhaven'],
        'status': 'Design data. Not loaded by midtown.html yet.',
        'units': 'metres',
        'axes': {'x': 'east', 'z': 'south (north is -z)', 'y': 'up (not used here)',
                 'note': "The game's own world frame. THE STREET's code calls Broadway's theatre side its 'north' row (+w, toward +z): on this map, with north up, that side is the south side of Broadway."},
        'bounds': BOUNDS,
        'sizeKm': {'eastWest': (BOUNDS['x1'] - BOUNDS['x0']) / 1000, 'northSouth': (BOUNDS['z1'] - BOUNDS['z0']) / 1000},
        'buildingGrid': {'bay': 6.0, 'groundStorey': 5.0, 'upperStorey': 4.0, 'note': 'Downtown lots are whole bays (6 m) on their street faces where the grid allows: the plain blocks are 84 x 234 m (14 x 39 bays).'},
        'zoneTypes': ZONES,
        'existing': {'measured': snap['measured'], 'broadway': broadway, 'theatres': theatres,
                     'fronts': snap['fronts'], 'note': "The street's other fronts as the page builds them (prisms, exterior only), from assets/city/existing-street.json."},
        'water': water_bodies() + ponds() + creeks(),
        'islands': islands,
        'coastlines': coastline(),
        'districts': dists,
        'downtownGrid': {
            **GRID,
            'rule': ('Numbered N-S streets (18 m; Bayfront Drive the first, Orange Boulevard the last) at x = %.2f + 102 k for k = -12 … 16; E-W avenues (30 m) at z = -190 + 264 j for j = -4 … 4. '
                     'Blocks are the cells between them less half a road each side: 84 x 234 m. Broadway (22 m building line to building line) runs '
                     'through on the game\'s own slant, %.3f° off x, and cuts the blocks it crosses.' % (GRID['streetX0'], math.degrees(F['phi']))),
            'exceptions': [
                {'id': 'theatre-superblock', 'what': 'Streets k = -1 … 3 (x %s) do not run on Broadway\'s theatre side between Broadway and the avenue at z 74: '
                 'the four theatres and the street\'s north row stand in one superblock there.' % ', '.join('%.2f' % gx(k) for k in SUPER_K), 'streetsK': SUPER_K},
                {'id': 'side-streets-at-crossings', 'what': 'On the other side those five streets end at Broadway. Two meet it at the street\'s own zebra crossings: '
                 'x %.2f opposite the Midtown\'s doors (crossing u %.1f) and x %.2f at u -85; x %.2f, %.2f and %.2f have no crossing yet.' % (gx(0), snap['uMid'], gx(-1), gx(1), gx(2), gx(3))},
                {'id': 'broadway-squares', 'what': 'Where Broadway crosses an avenue the cut corners are left as paving (slivers under 400 m² are not blocks): Marquee Square (avenue z -190) and Curtain Square (z 74) are named.'},
                {'id': 'end-blocks', 'what': 'The game closes its street with a tall block across each end (u -160 … -130 and 320 … 350). In the city Broadway runs on through both: those two blocks are backdrops to be taken away when the city is built.'},
                {'id': 'bayfront', 'what': 'West of the grid\'s first street (Bayfront Drive, part of the Gulf Trail) the land to the seawall is the Bayfront district, not blocks.'},
            ],
            'squares': [{'j': s['j'], 'at': rp(s['at'], 1), 'name': SQUARE_NAMES.get(s['j'])} for s in sq],
            'streetNames': {str(k): v for k, v in STREET_NAMES.items()},
            'avenueNames': {str(j): v for j, v in AVENUE_NAMES.items()},
        },
        'blocks': blocks,
        'roads': roads(F),
        'rail': rail(),
        'sites': sites(F, ex, sq),
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, separators=(',', ':'), ensure_ascii=False)
    return data

# ---------------------------------------------------------------------------------------------------- CHECK
def grid_roads(d):
    """The downtown grid expanded from its rule: every street and avenue as world polylines, the exceptions applied."""
    G = d['downtownGrid']; F = frame_from(d)
    x0, p, (k0, k1) = G['streetX0'], G['streetPitch'], G['streetK']; z0, q, (j0, j1) = G['avenueZ0'], G['avenuePitch'], G['avenueJ']
    xs = {k: x0 + p * k for k in range(k0, k1 + 1)}; zs = {j: z0 + q * j for j in range(j0, j1 + 1)}
    out = []
    zN, zS = zs[j0], zs[j1]
    for k, x in xs.items():
        if k in G['exceptions'][0]['streetsK']:
            # down from the north edge to Broadway's middle; then on from the avenue at z 74 to the south edge
            u = (x - F['P'](0, -11)[0]) / F['U'][0]; zb = F['P'](u, -11)[1]
            out.append({'id': f'street-{k}a', 'class': 'street', 'width': G['streetWidth'], 'line': [[x, zN], [x, zb]]})
            out.append({'id': f'street-{k}b', 'class': 'street', 'width': G['streetWidth'], 'line': [[x, zs[1]], [x, zS]]})
        else:
            out.append({'id': f'street-{k}', 'class': 'street', 'width': G['streetWidth'], 'line': [[x, zN], [x, zS]]})
    for j, z in zs.items():
        out.append({'id': f'avenue-{j}', 'class': 'avenue', 'width': G['avenueWidth'], 'line': [[xs[k0], z], [xs[k1], z]]})
    return out

def frame_from(d):
    B = d['existing']['broadway']['frame']; ox, oz = B['O']; U, N = B['U'], B['N']
    return {'U': U, 'N': N, 'P': lambda u, w: (ox + u * U[0] + w * N[0], oz + u * U[1] + w * N[1]),
            'uw': lambda x, z: ((x - ox) * U[0] + (z - oz) * U[1], (x - ox) * N[0] + (z - oz) * N[1])}

def check(d):
    rows = []
    def row(name, ok, detail): rows.append((name, ok, detail))
    # 1. the schema
    need = ['version', 'units', 'axes', 'bounds', 'zoneTypes', 'existing', 'water', 'islands', 'districts', 'downtownGrid', 'blocks', 'roads', 'sites']
    miss = [k for k in need if k not in d]
    row('schema: top-level keys and version', not miss and d.get('version') == 1, 'missing ' + ', '.join(miss) if miss else f"version {d['version']}, {len(need)} keys")
    zones_ok = d['zoneTypes'] == ZONES
    bad_z = [x['id'] for x in d['districts'] + d['blocks'] if x['zone'] not in ZONES]
    row('zones: the shared vocabulary only', zones_ok and not bad_z, f"{len(ZONES)} zone types" + (f"; unknown on {bad_z[:5]}" if bad_z else ''))
    # 2. polygons: at least three points, area, no self-intersection
    polys = [('water ' + w['id'], w['poly']) for w in d['water'] if 'poly' in w] + [('island ' + i['id'], i['poly']) for i in d['islands']] + \
            [('district ' + x['id'], x['poly']) for x in d['districts']] + [('block ' + b['id'], b['poly']) for b in d['blocks']] + \
            [('theatre ' + t['id'], t['poly']) for t in d['existing']['theatres']] + [('site ' + s['id'], s['poly']) for s in d['sites'] if 'poly' in s]
    bad = []
    for name, P in polys:
        if len(P) < 3 or abs(area(P)) < 1: bad.append(name + ' (degenerate)'); continue
        if P[0] == P[-1]: bad.append(name + ' (first point repeated: rings are closed implicitly)'); continue
        si = self_intersects(P)
        if si: bad.append(f'{name} (edges {si[0]} and {si[1]} cross)')
    row('polygons: closed rings, no self-intersection', not bad, f'{len(polys)} polygons' + (f'; {len(bad)} bad: ' + '; '.join(bad[:4]) if bad else ''))
    # 3. inside the bounds (the water runs a little past them on purpose)
    B = d['bounds']; out_b = []
    for x in d['districts'] + d['blocks']:
        for p in x['poly']:
            if not (B['x0'] - 1 <= p[0] <= B['x1'] + 1 and B['z0'] - 1 <= p[1] <= B['z1'] + 1): out_b.append(x['id']); break
    row('everything on land inside the bounds', not out_b, f"{(B['x1'] - B['x0']) / 1000:.0f} x {(B['z1'] - B['z0']) / 1000:.0f} km" + (f'; outside: {out_b[:5]}' if out_b else ''))
    # 4. districts do not overlap (sampled), and they are on land (not open water, ponds excepted)
    D = d['districts']
    def bbox(P): xs = [p[0] for p in P]; zs = [p[1] for p in P]; return min(xs), max(xs), min(zs), max(zs)
    bbs = [bbox(x['poly']) for x in D]
    def samples(P, step):
        x0, x1, z0, z1 = bbox(P); pts = []
        x = x0 + step / 2
        while x < x1:
            z = z0 + step / 2
            while z < z1:
                if inside((x, z), P): pts.append((x, z))
                z += step
            x += step
        return pts
    S = {}
    for i, x in enumerate(D):
        a = abs(area(x['poly'])); step = max(4.0, math.sqrt(a / 1500))
        S[i] = (samples(x['poly'], step), step)
    over = []
    for i in range(len(D)):
        for j in range(i + 1, len(D)):
            a, b = bbs[i], bbs[j]
            if a[1] < b[0] or b[1] < a[0] or a[3] < b[2] or b[3] < a[2]: continue
            pts, step = S[i]
            n = sum(1 for p in pts if inside(p, D[j]['poly']) and edge_dist(p, D[j]['poly']) > step)
            if n: over.append(f"{D[i]['id']}/{D[j]['id']} ~{n * step * step / 1e4:.1f} ha")
    row('districts: none overlap', not over, f'{len(D)} districts' + ('; ' + '; '.join(over[:5]) if over else ''))
    open_w = [w for w in d['water'] if w['kind'] in ('gulf', 'bay', 'river')]
    def wet(p):
        if not any(inside(p, w['poly']) for w in open_w): return False
        return not any(inside(p, i['poly']) for i in d['islands'])
    wet_d = []
    for i, x in enumerate(D):
        pts, step = S[i]
        n = sum(1 for p in pts if wet(p) and min(edge_dist(p, w['poly']) for w in open_w) > max(step, 15))
        if n: wet_d.append(f"{x['id']} {n * step * step / 1e4:.1f} ha")
    row('districts: on land', not wet_d, 'no district on open water' if not wet_d else '; '.join(wet_d[:5]))
    # land covered: a coarse sample of the land inside the bounds, each point in some district
    loose = 0; tot = 0
    for xx in range(int(B['x0']) + 125, int(B['x1']), 250):
        for zz in range(int(B['z0']) + 125, int(B['z1']), 250):
            p = (xx, zz)
            if wet(p): continue
            tot += 1
            if not any(inside(p, x['poly']) for x in D): loose += 1
    row('districts: cover the land', loose <= tot * 0.005, f'{tot - loose} of {tot} land samples (250 m) in a district')
    # ponds inside their districts
    byid = {x['id']: x for x in D}
    bad_p = [w['id'] for w in d['water'] if w['kind'] in ('pond', 'lake') and not all(inside(p, byid[w['district']]['poly']) for p in w['poly'])]
    row('ponds and lakes: inside their districts', not bad_p, f"{sum(1 for w in d['water'] if w['kind'] in ('pond', 'lake'))} ponds and lakes" + (f'; outside: {bad_p}' if bad_p else ''))
    cr = [w for w in d['water'] if w['kind'] == 'creek']
    dry = [w['id'] for w in cr if not (wet(tuple(w['line'][-1])) or min(edge_dist(w['line'][-1], o['poly']) for o in open_w) < 60)]
    row('creeks: each runs out into the bay or the river', not dry, f'{len(cr)} creeks' + (f'; ending dry: {dry}' if dry else ''))
    # 5. blocks inside their districts
    bad_b = []
    for b in d['blocks']:
        P = byid.get(b['district'])
        if not P or not all(inside(p, P['poly']) or edge_dist(p, P['poly']) < 0.05 for p in b['poly']): bad_b.append(b['id'])
    nb = len(d['blocks']); bays = sum(1 for b in d['blocks'] if b['bays'])
    row('blocks: each inside its district', not bad_b, f'{nb} blocks' + (f'; outside: {bad_b[:5]}' if bad_b else ''))
    row('blocks: street faces whole 6 m bays', bays >= nb * 0.6, f'{bays} of {nb} blocks all-whole-bay (the rest are cut by Broadway or its squares)')
    hb = [b['id'] for b in d['blocks'] if not (isinstance(b['storeys'], list) and len(b['storeys']) == 2 and 0 <= b['storeys'][0] <= b['storeys'][1])]
    row('blocks: height bands in storeys', not hb, 'every block [min, max]' if not hb else f'bad: {hb[:5]}')
    # 6. roads: connected, bridges where they cross water
    allr = d['roads'] + grid_roads(d)
    n = len(allr); parent = list(range(n))
    def find(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    def touch(a, b):
        A, Bl = a['line'], b['line']
        for p in A:
            if line_dist(p, Bl) < 3: return True
        for p in Bl:
            if line_dist(p, A) < 3: return True
        for i in range(len(A) - 1):
            for j in range(len(Bl) - 1):
                if segs_cross(A[i], A[i + 1], Bl[j], Bl[j + 1]): return True
        return False
    for i in range(n):
        for j in range(i + 1, n):
            if touch(allr[i], allr[j]): parent[find(i)] = find(j)
    comps = {}
    for i in range(n): comps.setdefault(find(i), []).append(allr[i]['id'])
    row('roads: one connected network', len(comps) == 1, f"{len(d['roads'])} outline roads + {n - len(d['roads'])} grid streets and avenues, {len(comps)} network(s)" +
        ('' if len(comps) == 1 else ': ' + ' | '.join(', '.join(v[:3]) for v in comps.values())))
    dangling = []
    for r in d['roads']:
        ends = r.get('ends', [None, None])
        for e, p in zip(ends, (r['line'][0], r['line'][-1])):
            if e == 'dead-end': continue
            if p[0] <= B['x0'] + 1 or p[0] >= B['x1'] - 1 or p[1] <= B['z0'] + 1 or p[1] >= B['z1'] - 1: continue
            if not any(line_dist(p, o['line']) < 3 for o in allr if o is not r): dangling.append(r['id'])
    row('roads: every end meets a road, the map edge or is a marked dead end', not dangling, 'none loose' if not dangling else 'loose: ' + ', '.join(dangling))
    wet_roads = []
    for r in d['roads']:
        L = r['line']; spans = 0; on = False
        for i in range(len(L) - 1):
            a, b = L[i], L[i + 1]; m = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 25))
            for t in range(m):
                p = (a[0] + (b[0] - a[0]) * t / m, a[1] + (b[1] - a[1]) * t / m); w = wet(p)
                if w and not on: spans += 1
                on = w
        want = len(r.get('bridgeNames', []))
        if spans != want: wet_roads.append(f"{r['id']} crosses water {spans}x, names {want} bridge(s)")
    row('roads: a named bridge wherever a road crosses water', not wet_roads, 'every crossing named' if not wet_roads else '; '.join(wet_roads[:4]))
    # 7. the existing street: as the page has it
    try:
        f = page_facts(); F, ex, bw = existing(f)
    except SystemExit as e:
        row('existing street: read from midtown.html', False, str(e)); return rows
    have = d['existing']['broadway']
    diffs = []
    for key in ('northLine', 'southLine', 'centre'):
        for a, b in zip(have[key], bw[key]):
            if math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02: diffs.append(key)
    if abs(have['frame']['phiDeg'] - bw['frame']['phiDeg']) > 1e-3: diffs.append('angle')
    if have['widths'] != bw['widths']: diffs.append('widths')
    snap = f['snap']
    phi_snap = abs(snap['frame']['phiDeg'] - bw['frame']['phiDeg']) < 0.002
    row("existing street: Broadway where the page builds it", not diffs and phi_snap,
        f"line {bw['frame']['phiDeg']:.3f}° off x from {bw['frame']['O']}, {bw['widths']['buildingLineToLine']:.0f} m building line to line (page constants; the page's own run says {snap['frame']['phiDeg']:.3f}°)"
        + (f'; differs: {diffs}' if diffs else ''))
    th = {t['id']: t for t in d['existing']['theatres']}
    tdiff = []
    for id, poly in (('midtown', ex['midtown']), ('van-wezel', ex['vw']), ('carol-morsani', ex['cm'])):
        P = th[id]['poly']
        if len(P) != len(poly) or any(math.hypot(a[0] - b[0], a[1] - b[1]) > 0.02 for a, b in zip(P, poly)): tdiff.append(id)
    cm = snap['carolMorsani']
    cm_ok = math.hypot(cm['at'][0] - ex['cmAt'][0], cm['at'][2] - ex['cmAt'][1]) < 0.01 and abs(cm['rotY'] - ex['cmTh']) < 1e-4
    hall = ex['cmHall']; bx = cm['box']           # its glass front's two corners on the model's measured box; the outline round the whole model
    hall_in = all(bx['min'][0] - 0.5 <= p[0] <= bx['max'][0] + 0.5 and bx['min'][2] - 0.5 <= p[1] <= bx['max'][2] + 0.5 for p in hall[:2]) and \
        min(p[0] for p in hall) <= bx['min'][0] + 0.5 and max(p[0] for p in hall) >= bx['max'][0] - 0.5 and min(p[1] for p in hall) <= bx['min'][2] + 0.5 and max(p[1] for p in hall) >= bx['max'][2] - 0.5
    ent = all(t.get('enterable') for t in d['existing']['theatres']) and all(h['enterable'] for h in th['midtown']['houses'])
    row('existing theatres: footprints as the page places them, enterable', not tdiff and cm_ok and hall_in and ent,
        f"Midtown x {f['block'][0]}…{f['block'][1]}, z {f['block'][2]}…{f['block'][3]}; Van Wezel about ({f['vwC'][0]}, {f['vwC'][1]}) r {f['terraceR']:.1f}; "
        f"Carol Morsani at ({ex['cmAt'][0]:.2f}, {ex['cmAt'][1]:.2f}) turned {math.degrees(ex['cmTh']):.2f}° (the page's run: {cm['at'][0]}, {cm['at'][2]})"
        + (f'; differs: {tdiff}' if tdiff else '') + ('' if cm_ok else '; Carol Morsani placement differs from the page\'s run') + ('' if hall_in else '; hall outside its measured box'))
    # nothing of the new map runs through them
    fronts = d['existing']['fronts']
    hits = []
    ex_polys = [('Midtown', ex['midtown']), ('Van Wezel', ex['vw']), ('Carol Morsani', ex['cm'])] + [(fr['name'], fr['poly']) for fr in fronts if 'end' not in fr['name']]
    for r in grid_roads(d) + d['roads']:
        if r['id'] == 'broadway': continue
        hw = r['width'] / 2
        for name, P in ex_polys:
            L = r['line']
            for i in range(len(L) - 1):
                a, b = L[i], L[i + 1]; m = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / 3))
                hit = False
                for t in range(m + 1):
                    p = (a[0] + (b[0] - a[0]) * t / m, a[1] + (b[1] - a[1]) * t / m)
                    if inside(p, P) or edge_dist(p, P) < hw - 0.01:
                        # a side street ending at Broadway's middle passes through the far row's front: that is the planned exception
                        hit = True; break
                if hit: hits.append(f"{r['id']} through {name}"); break
    far = {fr['name'] for fr in fronts if F['uw'](*centroid(fr['poly']))[1] < -11}      # the fronts across Broadway from the theatres
    allowed = [h for h in hits if h.split(' through ')[0].endswith('a') and h.split(' through ')[1] in far]
    real = [h for h in hits if h not in allowed]
    row('existing theatres: no new road runs through them', not real,
        f"clear; {len(allowed)} side streets end at Broadway through the far row's fronts (the planned exception: " + ', '.join(h.split(' through ')[1] for h in allowed) + ')' if not real else '; '.join(real[:5]))
    blk_hit = []
    for b in d['blocks']:
        if b.get('id') == 'block-super': continue
        for name, P in [('Midtown', ex['midtown']), ('Van Wezel', ex['vw']), ('Carol Morsani', ex['cm'])]:
            if any(inside(p, P) for p in b['poly']) or any(inside(p, b['poly']) for p in P): blk_hit.append(f"{b['id']}/{name}")
    sup = next(b for b in d['blocks'] if b['id'] == 'block-super')
    in_sup = all(inside(p, sup['poly']) or edge_dist(p, sup['poly']) < 0.05 for P in (ex['midtown'], ex['vw'], ex['cm']) for p in P)
    row('existing theatres: inside the theatre superblock, no other block on them', not blk_hit and in_sup,
        'all three buildings in block-super' if in_sup and not blk_hit else f"{blk_hit[:4]}; in superblock: {in_sup}")
    return rows

def table(rows):
    w = max(len(r[0]) for r in rows)
    print(f"{'check'.ljust(w)}  result  detail")
    for name, ok, det in rows: print(f"{name.ljust(w)}  {'PASS' if ok else 'FAIL'}    {det}")
    nf = sum(1 for r in rows if not r[1])
    print(f"\n{len(rows) - nf} pass, {nf} fail")
    return nf

if __name__ == '__main__':
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    if '--facts' in sys.argv:
        f = page_facts(); F, ex, bw = existing(f)
        print(json.dumps({'broadway': bw, 'midtown': ex['midtown'], 'carolMorsaniAt': ex['cmAt'], 'carolMorsaniTurnDeg': math.degrees(ex['cmTh'])}, indent=1)); sys.exit()
    if '--check' not in sys.argv:
        d = build(); print(f'city-map: wrote {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) / 1024:.0f} KB)\n')
    d = json.load(open(OUT, encoding='utf-8'))
    sys.exit(1 if table(check(d)) else 0)
