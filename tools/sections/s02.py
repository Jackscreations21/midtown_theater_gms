"""SECTION 2: THE EXCHANGE, SOUTH (2026-12-22). Writes assets/city/sections/s02-the-exchange-south.json from the map
(assets/city/city-map.json) and the design tables below. Stdlib only, deterministic: the same tables always write the same
file. The format and what a section hands in: docs/city-sections.md; the kit: docs/city-segments.md.

  python -I tools/sections/s02.py            write the section, then run the section checker on it
  python -I tools/sections/s02.py --quiet    write it, print the summary only

The design, in words. The Exchange is the tower district north of the theatres. Its southern half runs from Exchange
Avenue (z -718, across from Founders Park) down to Commerce Avenue, plus the western blocks that wrap the theatre district
down to Curtain Square, plus the six pieces Broadway cuts east of Marquee Square. Every whole block is laid out the New
York way: a tower on each avenue corner (fronting the 30 m avenue, its side on the street, its corner chamfered or
rounded), and between them two rows of narrower buildings facing the numbered streets, back to back or round a light
court. The tallest towers stand on the north corners of the blocks round 14th to 16th Streets, facing the park; heights
fall off east and west with the map's height bands, and within each block from the north end to the south end, so the
canyons step down toward the theatre district. Palmetto Trust Tower (the landmarks kit, assets/city/landmarks.js) stands
in the middle of the block between 15th and 16th Streets; that block's rows stop short of it and leave it a forecourt.
Along Broadway's slant the buildings turn square to Broadway, the street rows meeting them; the corner wedges are paved.
"""
import importlib.util, json, math, os, random, re, sys, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', 's02-the-exchange-south.json')
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's02-the-exchange-south'; PRE = 's02-'
BAY = 6.0
PI = math.pi
BW_ANG = math.radians(16.2335)            # Broadway's slant off the grid
N = (math.sin(BW_ANG), math.cos(BW_ANG))   # Broadway's normal toward +z (south-ish)

# ------------------------------------------------------------------ the design tables
# style limits the checker allows (half the style's minimum .. its maximum plus a quarter)
STYLE_N = {'prewar': (4, 27), 'deco': (8, 60), 'glass': (10, 87), 'castiron': (4, 10)}
PALETTES = {'prewar': 5, 'deco': 4, 'glass': 5, 'castiron': 5}
# the two tallest kit towers, on the park corners either side of 15th Street (Founders Park is across Exchange Avenue)
FEATURE = {
    ('block-2--2', 'NE'): {'name': 'Gulf Life Tower', 'style': 'glass', 'n': 66, 'crown': 'crown/glass-mast', 'w': 8, 'd': 9, 'corner': 'round'},
    ('block-3--2', 'NW'): {'name': 'The Commerce Building', 'style': 'deco', 'n': 60, 'crown': 'crown/deco-spire', 'w': 8, 'd': 9, 'corner': 'chamfer'},
    ('block-1--2', 'NW'): {'name': 'Tamarind Trust', 'style': 'deco', 'n': 54, 'crown': 'crown/deco-spire', 'w': 7, 'd': 8, 'corner': 'chamfer'},
    ('block-4--2', 'NE'): {'name': 'One Exchange Plaza', 'style': 'glass', 'n': 58, 'crown': 'crown/glass-slope', 'w': 7, 'd': 8, 'corner': 'round'},
}
# landmarks from the landmarks kit inside this section (assets/city/landmarks.js PLACEMENTS): the block's rows stop short
# of a band of whole bays (from, to, counted from the block's north end) and leave it as the landmark's lot
LANDMARK_CUTS = {'block-3--2': {'kit': 'palmetto-trust', 'name': 'Palmetto Trust Tower', 'at': [363.0, -586.0], 'rot': 0, 'size': 66.0,
                                'height': 222.0, 'bays': (13, 26)}}
# blocks with a corporate plaza on one avenue corner (block -> corner): the tower beside it stands free
PLAZAS = {'block-1--2': 'SW', 'block-4--2': 'SE', 'block-6--2': 'SW', 'block--3--2': 'SE', 'block-9--2': 'SW', 'block--6--1': 'NE'}
PLAZA_NAMES = {'block-1--2': 'Mercantile Plaza', 'block-4--2': 'Seaboard Plaza', 'block-6--2': 'Citrus Plaza', 'block--3--2': 'Pelican Plaza',
               'block-9--2': 'Harbor Plaza', 'block--6--1': 'Cordova Plaza'}
# pocket parks: (block, row side 'W'|'E', index in the row)
POCKETS = {('block--1--2', 'E', 2): 'Greenacre Pocket Park', ('block-5--2', 'W', 1): 'Paley Pocket Park',
           ('block--4--1', 'W', 2): 'Jasmine Pocket Park', ('block-10--2', 'E', 1): 'Seagrape Pocket Park'}
# parking garages: (block, row side, index)
GARAGES = {('block--7--2', 'W', 1), ('block-8--2', 'E', 2), ('block--2--1', 'W', 1), ('block--7-0', 'E', 1)}

NAMES_TOWER = ['The Palmetto Building', 'Bayshore Bank Tower', 'Pelican Mutual', 'The Mercantile', 'Sabal Tower',
               'Union Gulf Building', 'Citrus Exchange', 'The Cordova', 'Harbor National', 'The Seaboard', 'Two Exchange Plaza',
               'Atlantic Coast Line Building', 'Manatee Federal', 'The Ponce Building', 'Royal Poinciana Hotel', 'The Gasparilla',
               'Kingfisher Tower', 'The Halcyon', 'Coral Gables Trust', 'The Bellamar Hotel', 'Osprey Insurance',
               'The Tarpon Building', 'Mangrove Capital', 'The Sandpiper', 'Southern Bell Building']
NAMES_BANK = ['Palmetto Savings Bank', 'First Gulf National Bank', 'Tamarind Dime Savings', 'Exchange Bank & Trust',
              'Seminole Savings', 'Bay County Bank', 'Citizens Trust', 'Gulf Coast Savings']
NAMES_IRON = ['The Gilsey Building', 'The Haughwout Loft', 'The Ironclad', 'The Cary Building', 'The Bennett Loft']

# ------------------------------------------------------------------ helpers
def R(*key): return random.Random(zlib.crc32('|'.join(map(str, key)).encode()))
def seed_of(*key): return zlib.crc32(('s02|' + '|'.join(map(str, key))).encode()) % 100000
def r3(v): return round(v, 3)
def pt(p): return [r3(p[0]), r3(p[1])]

def place_axis(x0, z0, x1, z1, facing):
    """An axis-aligned building rect (x0..x1, z0..z1) with its front on the given world side: the kit's at, rot, w, d."""
    W, D = (x1 - x0, z1 - z0) if facing in 'NS' else (z1 - z0, x1 - x0)
    at, rot = {'N': ((x0, z0), 0.0), 'S': ((x1, z1), PI), 'W': ((x0, z1), PI / 2), 'E': ((x1, z0), -PI / 2)}[facing]
    return list(at), rot, int(round(W / BAY)), int(round(D / BAY))

def corners_of(at, rot, W, D):
    c, s = math.cos(rot), math.sin(rot); x, z = at
    P = lambda px, pz: [x + c * px + s * pz, z - s * px + c * pz]
    return [P(0, 0), P(W, 0), P(W, D), P(0, D)]

def rot_for_out(o): return math.atan2(-o[0], -o[1])   # the kit's rot for a front facing out along o

def overlap_any(R4, others):
    bb = cs.bbox(R4)
    return any(cs.bb_overlap(bb, qb, -0.05) and cs.polys_overlap(R4, Q) for Q, qb in others)

def inside_poly(R4, poly, tol=0.06): return all(cs.inside_tol(p, poly, tol) for p in R4)

# ------------------------------------------------------------------ the map
d = cs.load_map()
IDX = cs.load_index(); SEC = next(s for s in IDX['sections'] if s['id'] == SID)
BLOCKS = [b for b in d['blocks'] if b['district'] in SEC['districts'] and cs.centroid(b['poly'])[1] >= SEC['clip']['z0']]
BLK = {b['id']: b for b in BLOCKS}

def kj(bid):
    m = re.match(r'block-(-?\d+)-(-?\d+)(s?)$', bid); return int(m.group(1)), int(m.group(2)), m.group(3)

def band(b):
    lo, hi = b['storeys']; return lo, hi, int(math.ceil(lo * 0.5)), int(math.floor(hi * 1.25))
def clampn(n, style, b):
    lo, hi, nmin, nmax = band(b); smin, smax = STYLE_N[style]
    return int(max(nmin, smin, min(nmax, smax, round(n))))

def tiers_for(style, n, w, d_, role, rng):
    """Setbacks: slender shafts over a street wall. role: 'tower' | 'low' (a south-end tower) | 'mid' | 'bank' | 'iron'."""
    if role in ('bank', 'iron') or min(w, d_) < 4: return [[n, 0]]
    m = min(w, d_)
    if style == 'glass':
        if role == 'mid': return [[n, 0]]
        p = rng.choice([3, 4, 5, 6, 8])
        if n >= 45 and m >= 6: a = round((n - p) * 0.62); return [[p, 0], [a, 1], [n - p - a, 2]]
        return [[p, 0], [n - p, 1]]
    if style == 'deco':
        if role == 'mid' or role == 'low':
            a = round(n * 0.65); return [[a, 0], [n - a, 1]] if n >= 14 else [[n, 0]]
        a = round(n * rng.uniform(0.34, 0.42)); b = round(n * rng.uniform(0.26, 0.32))
        if m >= 6 and n >= 24: return [[a, 0], [b, 1], [n - a - b, 2]]
        return [[a, 0], [n - a, 1]]
    if style == 'prewar':
        if n < 14: return [[n, 0]]
        a = round(n * (0.72 if role in ('mid', 'low') else rng.uniform(0.55, 0.68))); return [[a, 0], [n - a, 1]]
    return [[n, 0]]

# ------------------------------------------------------------------ the lots
LOTS = []; OPEN = []
GROUND, FURN, PLANT, PLACES, PARK, COLL, LANDMARKS = [], [], [], [], [], [], []

def add_lot(block, rect, facing, role, info=None):
    at, rot, w, d_ = place_axis(*rect, facing)
    lot = {'block': block['id'], 'rect': rect, 'facing': facing, 'at': at, 'rot': rot, 'w': w, 'd': d_, 'role': role,
           'R4': corners_of(at, rot, w * BAY, d_ * BAY)}
    lot.update(info or {}); LOTS.append(lot); return lot

def add_rot_lot(block, at, rot, w, d_, role, info=None):
    lot = {'block': block['id'], 'rect': None, 'facing': None, 'at': list(at), 'rot': rot, 'w': w, 'd': d_, 'role': role,
           'R4': corners_of(at, rot, w * BAY, d_ * BAY)}
    lot.update(info or {}); LOTS.append(lot); return lot

def split_run(n, rng, lo=3, hi=8, pref=(4, 5, 3, 5, 6, 4, 3, 7, 4)):
    """Split n bays into lot widths lo..hi, varied, no two equal neighbours where it can be helped."""
    out = []; left = n
    while left > 0:
        if left <= hi and (left >= lo or not out): out.append(left); break
        w = rng.choice(pref)
        if out and w == out[-1]: w = rng.choice([x for x in pref if x != out[-1]])
        if 0 < left - w < lo: w = left - lo if left - lo >= lo else left
        w = max(min(lo, left), min(hi, w)); out.append(w); left -= w
    if len(out) > 1 and out[-1] < 2: out[-2] += out[-1]; out.pop()
    return out

def grid_block(b):
    """A whole 84 x 234 m block (14 x 39 bays): towers on the four avenue corners, rows on the two streets."""
    rng = R('grid', b['id'])
    xs = [p[0] for p in b['poly']]; zs = [p[1] for p in b['poly']]
    X0, X1, Z0, Z1 = min(xs), max(xs), min(zs), max(zs)
    nx = int(round((X1 - X0) / BAY))
    lo, hi, nmin, nmax = band(b)
    core = max(0.0, min(1.0, (hi - 30) / 27.0))
    dW, dE = rng.choice([(7, 7), (6, 7), (7, 6), (6, 6), (6, 6), (5, 6), (6, 5), (7, 5)])
    aN = rng.randint(dW, nx - dE); aS = rng.randint(dW, nx - dE)
    dNW, dNE, dSW, dSE = [rng.choice([6, 7, 8, 8, 9]) for _ in range(4)]
    f = FEATURE.get((b['id'], 'NE'))
    if f: aN = nx - f['w']; dNE = f['d']; dE = min(dE, f['w']); dW = min(dW, aN)
    f = FEATURE.get((b['id'], 'NW'))
    if f: aN = f['w']; dNW = f['d']; dW = min(dW, f['w']); dE = min(dE, nx - aN)
    C = {'NW': ((X0, X0 + aN * BAY), (Z0, Z0 + dNW * BAY), 'N'), 'NE': ((X0 + aN * BAY, X1), (Z0, Z0 + dNE * BAY), 'N'),
         'SW': ((X0, X0 + aS * BAY), (Z1 - dSW * BAY, Z1), 'S'), 'SE': ((X0 + aS * BAY, X1), (Z1 - dSE * BAY, Z1), 'S')}
    major = 'NE' if rng.random() < 0.5 else 'NW'
    if FEATURE.get((b['id'], 'NE')): major = 'NE'
    if FEATURE.get((b['id'], 'NW')): major = 'NW'
    for c, ((x0, x1), (z0, z1), fc) in C.items():
        rect = (x0, z0, x1, z1)
        if PLAZAS.get(b['id']) == c:
            OPEN.append({'block': b['id'], 'rect': rect, 'kind': 'plaza', 'facing': fc}); continue
        north = c[0] == 'N'
        if north:
            t = rng.uniform(0.78, 1.0) if c == major else rng.uniform(0.3, 0.6)
            if core < 0.3: t *= 0.8
            n = lo + t * (hi - lo)
        else:
            t = rng.uniform(0.25, 0.95); n = nmin + t * (lo - nmin) + (2 if core > 0.5 else 0)
        add_lot(b, rect, fc, 'tower', {'corner': c, 'n0': n, 'north': north, 'major': c == major, 'core': core,
                                       'feature': FEATURE.get((b['id'], c))})
    cut = LANDMARK_CUTS.get(b['id'])
    for side, dep in (('W', dW), ('E', dE)):
        za = Z0 + (dNW if side == 'W' else dNE) * BAY; zb = Z1 - (dSW if side == 'W' else dSE) * BAY
        runs = [(za, zb)]
        if cut: runs = [(za, Z0 + cut['bays'][0] * BAY), (Z0 + cut['bays'][1] * BAY, zb)]
        idx = 0
        for ra, rb in runs:
            nb = int(round((rb - ra) / BAY))
            if nb <= 0: continue
            z = ra
            for w in split_run(nb, R('run', b['id'], side, ra)):
                rect = (X0, z, X0 + dep * BAY, z + w * BAY) if side == 'W' else (X1 - dep * BAY, z, X1, z + w * BAY)
                frac = (z + w * BAY / 2 - Z0) / (Z1 - Z0)
                if (b['id'], side, idx) in POCKETS:
                    OPEN.append({'block': b['id'], 'rect': rect, 'kind': 'pocket', 'facing': side, 'name': POCKETS[(b['id'], side, idx)]})
                else:
                    n = nmin + (1 - frac) * rng.uniform(0.3, 1.0) * max(0, min(lo, 27) - nmin) + rng.uniform(-1, 2)
                    if core < 0.3: n = 0.75 * lo + (0.85 * hi - 0.75 * lo) * rng.uniform(0.0, 1.0) * (1.1 - 0.4 * frac)
                    add_lot(b, rect, side, 'mid', {'n0': n, 'frac': frac, 'core': core, 'garage': (b['id'], side, idx) in GARAGES})
                z += w * BAY; idx += 1
    if cut:
        OPEN.append({'block': b['id'], 'rect': (X0, Z0 + cut['bays'][0] * BAY, X1, Z0 + cut['bays'][1] * BAY), 'kind': 'landmark', 'facing': 'W', 'cut': cut})
    if dW + dE < nx:   # the light court between the rows
        za = Z0 + max(dNW, dNE) * BAY; zb = Z1 - max(dSW, dSE) * BAY
        spans = [(za, zb)] if not cut else [(za, Z0 + cut['bays'][0] * BAY), (Z0 + cut['bays'][1] * BAY, zb)]
        for a_, b_ in spans:
            if b_ - a_ > 12:
                GROUND.append({'kind': 'pavement', 'poly': [pt((X0 + dW * BAY, a_)), pt((X1 - dE * BAY, a_)), pt((X1 - dE * BAY, b_)), pt((X0 + dW * BAY, b_))]})

def broadway_block(b):
    """A block Broadway cuts: a row square to Broadway on the slanted edge, towers on the avenue corners, the street rows
    between them as far as they fit."""
    k, j, south = kj(b['id']); rng = R('bway', b['id'])
    P = b['poly']; lo, hi, nmin, nmax = band(b)
    xs = [p[0] for p in P]; zs = [p[1] for p in P]; X0, X1 = min(xs), max(xs)
    E = None
    for i in range(len(P)):
        a, c = P[i], P[(i + 1) % len(P)]
        if abs(a[0] - c[0]) > 1 and abs(a[1] - c[1]) > 1: E = (a, c)
    a, c = E
    if a[0] > c[0]: a, c = c, a
    L = math.hypot(c[0] - a[0], c[1] - a[1])
    out = N if not south else (-N[0], -N[1])
    rot = rot_for_out(out); lx = (math.cos(rot), -math.sin(rot))
    zline = lambda x: a[1] + (x - a[0]) * (c[1] - a[1]) / (c[0] - a[0])
    zAve = min(zs) if not south else max(zs)
    depthMin = min(abs(zAve - zline(X0)), abs(zAve - zline(X1)))
    Db = 5 if depthMin > 110 else 4 if depthMin > 70 else 3 if depthMin > 40 else 2
    placed = []
    def try_place(at, rot_, w, d_):
        R4 = corners_of(at, rot_, w * BAY, d_ * BAY)
        if not inside_poly(R4, P) or overlap_any(R4, placed): return None
        return R4
    # 1. the Broadway row
    s = 0.0; i = 0; brow = []
    while s < L and i < 14:
        w = rng.choice([4, 5, 6, 4, 7, 3]); ok = None
        for ww in (w, w - 1, w - 2, 3, 2):
            if ww < 2: continue
            p0 = (a[0] + (c[0] - a[0]) * s / L, a[1] + (c[1] - a[1]) * s / L)
            p1 = (a[0] + (c[0] - a[0]) * (s + ww * BAY) / L, a[1] + (c[1] - a[1]) * (s + ww * BAY) / L)
            at = p0 if (lx[0] * (p1[0] - p0[0]) + lx[1] * (p1[1] - p0[1])) > 0 else p1
            R4 = try_place(at, rot, ww, Db)
            if R4: ok = (at, ww, R4); break
        if ok:
            at, ww, R4 = ok
            n = nmin + rng.uniform(0.2, 0.9) * (lo - nmin)
            brow.append(add_rot_lot(b, at, rot, ww, Db, 'bway', {'n0': n, 'core': 0.0, 'frac': s / L}))
            placed.append((R4, cs.bbox(R4))); s += ww * BAY; i += 1
        else:
            s += 1.0
    # 2. the avenue corners (the avenue on the side away from Broadway)
    face = 'N' if not south else 'S'
    aW = rng.randint(6, 8)
    dep = rng.choice([6, 7, 8]) if not south else (5 if depthMin > 80 else 4 if depthMin > 50 else 3)
    for cname, x0, x1 in (('W', X0, X0 + aW * BAY), ('E', X0 + aW * BAY, X1)):
        for dd in (dep, dep - 1, dep - 2, 3, 2):
            if dd < 2: continue
            z0, z1 = (zAve, zAve + dd * BAY) if face == 'N' else (zAve - dd * BAY, zAve)
            at, rt, w, d_ = place_axis(x0, z0, x1, z1, face)
            R4 = try_place(at, rt, w, d_)
            if R4:
                n = (lo + rng.uniform(0.3, 0.9) * (hi - lo)) if face == 'N' else (nmin + rng.uniform(0.4, 1.0) * (lo - nmin))
                add_lot(b, (x0, z0, x1, z1), face, 'tower', {'corner': face + cname, 'n0': n, 'north': face == 'N', 'major': cname == 'W', 'core': 0.2})
                placed.append((R4, cs.bbox(R4))); break
    # 3. the street rows, from the avenue toward Broadway, as far as they fit
    for side in ('W', 'E'):
        dep = rng.choice([5, 6, 7])
        x0, x1 = (X0, X0 + dep * BAY) if side == 'W' else (X1 - dep * BAY, X1)
        mine = [l for l in LOTS if l['block'] == b['id'] and l['role'] == 'tower' and l['rect'] and l['rect'][0] < x1 - 0.1 and l['rect'][2] > x0 + 0.1]
        z = max([l['rect'][3] for l in mine] + [zAve]) if face == 'N' else min([l['rect'][1] for l in mine] + [zAve])
        rr = R('row', b['id'], side)
        for _ in range(12):
            okw = None
            for w in (rr.choice([4, 5, 6, 3, 5]), 4, 3, 2):
                z0, z1 = (z, z + w * BAY) if face == 'N' else (z - w * BAY, z)
                at, rt, ww, d_ = place_axis(x0, z0, x1, z1, side)
                R4 = try_place(at, rt, ww, d_)
                if R4: okw = (w, z0, z1, R4); break
            if not okw: break
            w, z0, z1, R4 = okw
            add_lot(b, (x0, z0, x1, z1), side, 'mid', {'n0': nmin + rr.uniform(0.1, 0.8) * (lo - nmin), 'core': 0.0, 'frac': 0.5, 'garage': False})
            placed.append((R4, cs.bbox(R4)))
            z = z1 if face == 'N' else z0

for b in sorted(BLOCKS, key=lambda b: b['id']):
    if b['bays'] and len(b['poly']) == 4: grid_block(b)
    else: broadway_block(b)

# ------------------------------------------------------------------ the faces (street / party / side / back) from the neighbours
def side_segs(R4): return [(R4[i], R4[(i + 1) % 4]) for i in range(4)]
def contact(seg, other_segs):
    """How much of seg (a fraction) lies along other segments (collinear within 0.06 m)."""
    (a, b) = seg; L = math.hypot(b[0] - a[0], b[1] - a[1]); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    tot = 0.0
    for c, e in other_segs:
        if abs((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) > 0.06 or abs((e[0] - a[0]) * uz - (e[1] - a[1]) * ux) > 0.06: continue
        t0 = (c[0] - a[0]) * ux + (c[1] - a[1]) * uz; t1 = (e[0] - a[0]) * ux + (e[1] - a[1]) * uz
        lo_, hi_ = max(0, min(t0, t1)), min(L, max(t0, t1))
        if hi_ > lo_: tot += hi_ - lo_
    return tot / L

def faces_of(lot, others):
    """[front, the local x = 0 side, back, the local x = W side], as the kit numbers them."""
    R4 = lot['R4']   # (0,0) (W,0) (W,D) (0,D)
    segs = {'front': (R4[0], R4[1]), 'east': (R4[1], R4[2]), 'back': (R4[2], R4[3]), 'west': (R4[3], R4[0])}
    oth = [s for o in others for s in side_segs(o['R4'])]
    cen = cs.centroid(R4); out = {}
    for k, (a, b) in segs.items():
        if k == 'front': out[k] = 'street'; continue
        cov = contact((a, b), oth)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); L = math.hypot(b[0] - a[0], b[1] - a[1])
        nx_, nz_ = (b[1] - a[1]) / L, -(b[0] - a[0]) / L
        if (mid[0] - cen[0]) * nx_ + (mid[1] - cen[1]) * nz_ < 0: nx_, nz_ = -nx_, -nz_
        onroad = any(cs.road_hit(d, [mid[0] + nx_ * t, mid[1] + nz_ * t], 0) for t in (2, 5, 9))
        out[k] = 'party' if cov >= 0.5 else 'street' if onroad else ('back' if k == 'back' else 'side')
    return [out['front'], out['west'], out['back'], out['east']]

byblock = {}
for l in LOTS: byblock.setdefault(l['block'], []).append(l)
for l in LOTS: l['faces'] = faces_of(l, [o for o in byblock[l['block']] if o is not l])

def touching(A, B): sb = side_segs(B['R4']); return any(contact(s, sb) > 0.05 for s in side_segs(A['R4']))
def across(A, B):
    """Facing each other across a street (fronts or street sides within 32 m, overlapping along it)."""
    if A['block'] == B['block']: return False
    ca, cb = cs.centroid(A['R4']), cs.centroid(B['R4'])
    ba, bb_ = cs.bbox(A['R4']), cs.bbox(B['R4'])
    return cs.bb_overlap(ba, bb_, 32) and math.hypot(ca[0] - cb[0], ca[1] - cb[1]) < 110
NB = {}
for l in LOTS:
    NB[id(l)] = [o for o in byblock[l['block']] if o is not l and touching(l, o)]
ACROSS = {id(l): [o for o in LOTS if o is not l and across(l, o)] for l in LOTS}

# ------------------------------------------------------------------ styles and heights
for l in sorted(LOTS, key=lambda l: -(l.get('n0') or 0)):
    b = BLK[l['block']]; lo, hi, nmin, nmax = band(b)
    rng = R('style', l['block'], l['at'][0], l['at'][1]); role = l['role']; core = l.get('core', 0)
    f = l.get('feature')
    if f:
        l['style'] = f['style']; l['n'] = clampn(f['n'], f['style'], b); continue
    if role == 'tower':
        if (not l.get('north')) and nmin <= 11 and rng.random() < 0.4:
            style, role = ('castiron', 'iron') if (nmin <= 10 and rng.random() < 0.45) else ('prewar', 'bank')
        else:
            wts = [('glass', 0.42 + 0.1 * core), ('deco', 0.36), ('prewar', 0.22 - 0.1 * core)]
            x = rng.random() * sum(w for _, w in wts)
            for style, w in wts:
                x -= w
                if x <= 0: break
    elif role == 'bway':
        style = rng.choice(['prewar', 'prewar', 'deco', 'glass'])
    else:
        x = rng.random(); style = 'prewar' if x < 0.56 else 'deco' if x < 0.8 else 'glass'
        if l.get('garage'): style = 'prewar'
    l['role'] = role; l['style'] = style
    n = l['n0']
    if role == 'bank': n = rng.randint(max(nmin, 10), max(nmin, 12))
    if role == 'iron': n = 10
    if l.get('garage'): n = nmin
    l['n'] = clampn(n, style, b)

# no two touching neighbours the same style: if a mid-block lot has the same style as both its row neighbours, swap it
for l in LOTS:
    if l['role'] != 'mid' or l.get('garage'): continue
    same = [o for o in NB[id(l)] if o['style'] == l['style'] and o['role'] == 'mid']
    if len(same) >= 2:
        alt = [s for s in ('prewar', 'deco', 'glass') if s != l['style'] and all(o['style'] != s for o in NB[id(l)])]
        if alt: l['style'] = alt[seed_of('alt', l['at'][0], l['at'][1]) % len(alt)]; l['n'] = clampn(l['n'], l['style'], BLK[l['block']])

# palettes: greedy, the tallest first; never a touching neighbour's (style, palette), and avoid the one across the street
for l in sorted(LOTS, key=lambda l: -l['n']):
    used = {(o['style'], o.get('variant')) for o in NB[id(l)] if 'variant' in o}
    soft = {(o['style'], o.get('variant')) for o in ACROSS[id(l)] if 'variant' in o}
    pal = PALETTES[l['style']]; start = seed_of('pal', l['block'], l['at'][0], l['at'][1]) % pal
    cands = [(start + k_) % pal for k_ in range(pal)]
    choice = next((v for v in cands if (l['style'], v) not in used and (l['style'], v) not in soft), None)
    if choice is None: choice = next((v for v in cands if (l['style'], v) not in used), None)
    if choice is None:
        for st in ('prewar', 'deco', 'glass'):
            v = next((v for v in range(PALETTES[st]) if st != l['style'] and (st, v) not in used), None)
            if v is not None: l['style'] = st; choice = v; l['n'] = clampn(l['n'], st, BLK[l['block']]); break
    l['variant'] = choice

spires = [0]
def build_spec(l):
    rng = R('spec', l['block'], l['at'][0], l['at'][1])
    st, n, w, d_ = l['style'], l['n'], l['w'], l['d']; role = l['role']; f = l.get('feature')
    spec = {'style': st, 'w': w, 'd': d_, 'storeys': n, 'seed': seed_of('b', l['block'], round(l['at'][0], 2), round(l['at'][1], 2)),
            'faces': l['faces'], 'lettering': False, 'variant': l['variant']}
    trole = role
    if role == 'tower': trole = 'tower' if l.get('north') else 'low'
    if role == 'bway': trole = 'low'
    spec['tiers'] = tiers_for(st, n, w, d_, trole, rng)
    if role in ('tower', 'bank', 'iron'):
        spec['corner'] = f['corner'] if f else {'glass': rng.choice(['round', 'round', 'chamfer']), 'deco': 'chamfer',
                                                'prewar': rng.choice(['chamfer', 'round', 'square']), 'castiron': 'square'}[st]
    else:
        spec['corner'] = 'square'
    if f: spec['crown'] = f['crown']; spec['top'] = 'screen' if st == 'glass' else 'stepped'; return spec
    if st == 'glass':
        spec['top'] = 'screen'
        if role == 'tower' and n >= 40: spec['crown'] = rng.choice(['crown/glass-mast', 'crown/glass-slope', 'crown/glass-slope'])
        elif role == 'tower' and n >= 26 and rng.random() < 0.5: spec['crown'] = 'crown/glass-slope'
        else: spec['crown'] = False
    elif st == 'deco':
        spec['top'] = 'stepped'
        if role == 'tower' and n >= 44 and spires[0] < 3: spec['crown'] = 'crown/deco-spire'; spires[0] += 1
        elif role == 'tower' and n >= 24: spec['crown'] = 'crown/deco-ziggurat'
        else: spec['crown'] = False
    elif st == 'prewar':
        spec['top'] = 'balustrade' if role == 'bank' else rng.choice(['cornice', 'cornice', 'balustrade'])
        if role == 'bank': spec['crown'] = False
        elif role == 'tower' and n >= 18 and rng.random() < 0.7: spec['crown'] = 'crown/prewar-penthouse'
        elif role in ('mid', 'bway') and n >= 18 and rng.random() < 0.35: spec['crown'] = 'crown/prewar-penthouse'
        else: spec['crown'] = False
    else:
        spec['crown'] = False
    return spec

def tidy_tiers(spec):
    """The tiers' storeys add up to the building's, and no tier the kit would skip (under 2 bays across)."""
    T = []
    for n_, ins in spec['tiers']:
        if n_ <= 0: continue
        if spec['w'] - 2 * ins < 2 or spec['d'] - 2 * ins < 2: break
        T.append([int(n_), int(ins)])
    T[-1][0] += spec['storeys'] - sum(t[0] for t in T)
    spec['tiers'] = T

USE_T = ['office', 'office', 'office', 'office', 'hotel', 'mixed']
names_t, names_b, names_i = list(NAMES_TOWER), list(NAMES_BANK), list(NAMES_IRON)
tall = sorted(LOTS, key=lambda l: -l['n'])
named = {id(l) for l in tall[:26] if l['role'] == 'tower'}
lots_out = []
for i, l in enumerate(sorted(LOTS, key=lambda l: (l['block'], l['at'][1], l['at'][0]))):
    spec = build_spec(l); tidy_tiers(spec)
    rng = R('use', l['block'], l['at'][0])
    if l['role'] == 'bank': use = 'office'
    elif l['role'] == 'iron': use = 'mixed'
    elif l.get('garage'): use = 'garage'
    elif l['role'] == 'tower': use = rng.choice(USE_T)
    elif l['style'] == 'prewar': use = rng.choice(['apartments', 'apartments', 'office', 'mixed'])
    else: use = rng.choice(['office', 'office', 'hotel'])
    o = {'id': 'tmp%d' % i, 'block': l['block'], 'poly': [pt(p) for p in l['R4']], 'use': use}
    if l.get('feature'): o['name'] = l['feature']['name']
    elif l['role'] == 'bank' and names_b: o['name'] = names_b.pop(0)
    elif l['role'] == 'iron' and names_i: o['name'] = names_i.pop(0)
    elif id(l) in named and names_t: o['name'] = names_t.pop(0)
    if l['style'] == 'castiron': o['styleOverride'] = True
    o['building'] = {'spec': spec, 'at': pt(l['at']), 'rot': round(l['rot'], 6)}
    l['out'] = o; lots_out.append(o)

# ------------------------------------------------------------------ open lots: the landmark's lot, plazas, pocket parks
n_place = [0]
def pid(): n_place[0] += 1; return '%sP%03d' % (PRE, n_place[0])
def front_point(rect, facing, off):
    x0, z0, x1, z1 = rect
    return {'N': ((x0 + x1) / 2, z0 - off), 'S': ((x0 + x1) / 2, z1 + off), 'W': (x0 - off, (z0 + z1) / 2), 'E': (x1 + off, (z0 + z1) / 2)}[facing]
def facing_angle(dx, dz): return round(math.atan2(dx, dz), 4)
INTO = {'N': (0, 1), 'S': (0, -1), 'W': (1, 0), 'E': (-1, 0)}

for o in sorted(OPEN, key=lambda o: (o['block'], o['rect'][1], o['rect'][0])):
    x0, z0, x1, z1 = o['rect']; poly = [pt((x0, z0)), pt((x1, z0)), pt((x1, z1)), pt((x0, z1))]
    lid = 'tmpo%d' % len(lots_out); cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    if o['kind'] == 'landmark':
        c = o['cut']; h = c['size'] / 2; ax, az = c['at']
        fp = [pt((ax - h, az - h)), pt((ax + h, az - h)), pt((ax + h, az + h)), pt((ax - h, az + h))]
        mid = '%sM%03d' % (PRE, len(LANDMARKS) + 1)
        LANDMARKS.append({'id': mid, 'name': c['name'], 'kind': 'tower', 'lot': lid, 'at': pt(c['at']), 'rot': c['rot'], 'footprint': fp,
                          'height': c['height'], 'model': 'assets/city/landmarks.js#' + c['kit'], 'landmarkId': c['kit'],
                          'note': 'Built by the landmarks kit: build(\'%s\') from assets/city/landmarks.js (PLACEMENTS: at (363, -586), 66 x 66 m, 222 m). Its lot is the whole width of the block, a forecourt on both streets.' % c['kit']})
        lots_out.append({'id': lid, 'block': o['block'], 'poly': poly, 'use': 'office', 'name': c['name'], 'landmark': mid, 'building': None})
        # the forecourt round it: paving, with palms on the two street sides
        GROUND.append({'kind': 'plaza', 'poly': poly})
        for zz in (z0 + 6, cz, z1 - 6):
            for xx in (x0 + 4, x1 - 4): PLANT.append({'kind': 'royal-palm', 'at': pt((xx, zz)), 'scale': 1.15})
        PLACES.append({'id': pid(), 'name': c['name'], 'kind': 'landmark', 'at': pt((x0 - 3, cz)), 'facing': facing_angle(1, 0)})
        PLACES.append({'id': pid(), 'name': c['name'] + ' (16th Street)', 'kind': 'landmark', 'at': pt((x1 + 3, cz)), 'facing': facing_angle(-1, 0)})
    elif o['kind'] == 'plaza':
        nm = PLAZA_NAMES.get(o['block'], 'Plaza')
        lots_out.append({'id': lid, 'block': o['block'], 'poly': poly, 'name': nm, 'building': None})
        GROUND.append({'kind': 'plaza', 'poly': poly})
        FURN.append({'kind': 'fountain', 'at': pt((cx, cz)), 'rot': 0})
        for fx in (0.2, 0.8):
            for fz in (0.2, 0.8):
                PLANT.append({'kind': 'live-oak' if fx == fz else 'royal-palm', 'at': pt((x0 + (x1 - x0) * fx, z0 + (z1 - z0) * fz)), 'scale': 1.0})
        for fx in (0.35, 0.65): FURN.append({'kind': 'bench', 'at': pt((x0 + (x1 - x0) * fx, cz + 6)), 'rot': 0})
        FURN.append({'kind': 'bin', 'at': pt((cx + 4, cz - 6))})
        FURN.append({'kind': 'planter', 'at': pt((cx - 8, cz - 8))}); FURN.append({'kind': 'planter', 'at': pt((cx + 8, cz + 8))})
        COLL.append({'kind': 'wall', 'line': [pt((cx - 5, cz - 5)), pt((cx + 5, cz - 5)), pt((cx + 5, cz + 5)), pt((cx - 5, cz + 5)), pt((cx - 5, cz - 5))], 'height': 0.5})
        PLACES.append({'id': pid(), 'name': nm, 'kind': 'square', 'at': pt((cx + 8, cz)), 'facing': facing_angle(-1, 0)})
    else:
        nm = o['name']
        lots_out.append({'id': lid, 'block': o['block'], 'poly': poly, 'name': nm, 'building': None})
        GROUND.append({'kind': 'park', 'poly': poly})
        for fz in (0.25, 0.5, 0.75): PLANT.append({'kind': 'street-tree', 'at': pt((cx, z0 + (z1 - z0) * fz)), 'scale': 0.9})
        back = front_point(o['rect'], o['facing'], -(abs(x1 - x0) - 3))
        FURN.append({'kind': 'fountain', 'at': pt(back), 'rot': 0})
        FURN.append({'kind': 'bench', 'at': pt((cx - 3, cz)), 'rot': round(PI / 2, 4)}); FURN.append({'kind': 'bench', 'at': pt((cx + 3, cz)), 'rot': round(-PI / 2, 4)})
        PLACES.append({'id': pid(), 'name': nm, 'kind': 'park', 'at': pt(front_point(o['rect'], o['facing'], -5)), 'facing': facing_angle(*INTO[o['facing']])})

# ------------------------------------------------------------------ the streets: lights, trees, signals, hydrants, stops
AVE = d['downtownGrid']['avenueNames']; STN = d['downtownGrid']['streetNames']
light_n = 0
for b in sorted(BLOCKS, key=lambda b: b['id']):
    P = b['poly']; cen = cs.centroid(P); k, j, _ = kj(b['id'])
    for i in range(len(P)):
        a, c = P[i], P[(i + 1) % len(P)]; L = math.hypot(c[0] - a[0], c[1] - a[1])
        if L < 20: continue
        ux, uz = (c[0] - a[0]) / L, (c[1] - a[1]) / L; nx_, nz_ = uz, -ux
        mid = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)
        if (mid[0] - cen[0]) * nx_ + (mid[1] - cen[1]) * nz_ < 0: nx_, nz_ = -nx_, -nz_
        r = cs.road_hit(d, [mid[0] + nx_ * 6, mid[1] + nz_ * 6], 0)
        if not r: continue
        cls = 'avenue' if r['width'] >= 30 else 'broadway' if r['width'] >= 22 else 'street'
        off = 2.6 if cls == 'street' else 4.4
        step = 34.0 if cls == 'street' else 30.0
        nL = max(1, int((L - 10) // step)); rot_ = round(math.atan2(-nx_, -nz_), 4)
        for q in range(nL + 1):
            s = 5 + (L - 10) * q / nL
            FURN.append({'kind': 'streetlight', 'at': pt((a[0] + ux * s + nx_ * off, a[1] + uz * s + nz_ * off)), 'rot': rot_}); light_n += 1
            if cls != 'street' and q < nL:
                s2 = s + (L - 10) / nL / 2
                kind = 'royal-palm' if (cls == 'avenue' and abs(mid[1] - (-703)) < 2) else 'street-tree'
                PLANT.append({'kind': kind, 'at': pt((a[0] + ux * s2 + nx_ * (off - 0.4), a[1] + uz * s2 + nz_ * (off - 0.4))), 'scale': 1.0})
        hp = (a[0] + ux * (L * 0.5 + 7) + nx_ * (off - 0.6), a[1] + uz * (L * 0.5 + 7) + nz_ * (off - 0.6))
        FURN.append({'kind': 'hydrant', 'at': pt(hp), 'rot': rot_})
        if cls == 'avenue' and (k + j) % 2 == 0:
            bp = (a[0] + ux * (L * 0.3) + nx_ * (off - 1.4), a[1] + uz * (L * 0.3) + nz_ * (off - 1.4))
            FURN.append({'kind': 'bus-stop', 'at': pt(bp), 'rot': rot_})
            jj = round((mid[1] + nz_ * 15 + 190) / 264)
            PLACES.append({'id': pid(), 'name': '%s at %s' % (AVE.get(str(jj), 'the avenue'), STN.get(str(k), 'the street')), 'kind': 'stop',
                           'at': pt((bp[0] - nx_ * 1.2, bp[1] - nz_ * 1.2)), 'facing': facing_angle(nx_, nz_)})
        if cls == 'avenue' and seed_of('news', b['id'], i) % 3 == 0:
            FURN.append({'kind': 'newsstand', 'at': pt((a[0] + ux * 9 + nx_ * (off - 1.5), a[1] + uz * 9 + nz_ * (off - 1.5))), 'rot': rot_})
    if b['bays'] and len(P) == 4:
        for p in P:
            sx = 1 if p[0] > cen[0] else -1; sz = 1 if p[1] > cen[1] else -1
            FURN.append({'kind': 'traffic-light', 'at': pt((p[0] + sx * 2.4, p[1] + sz * 3.6)), 'rot': 0})

# the Broadway wedges: what the rows leave at Broadway's corners, paved (as cells), a royal palm and a bench in each
for b in BLOCKS:
    if b['bays'] and len(b['poly']) == 4: continue
    mine = [l for l in LOTS if l['block'] == b['id']]; P = b['poly']
    xs = [p[0] for p in P]; zs = [p[1] for p in P]; xm = (min(xs) + max(xs)) / 2
    cells = {'W': [], 'E': []}
    zz = min(zs) + 1.5
    while zz < max(zs):
        xx = min(xs) + 1.5
        while xx < max(xs):
            q = [xx, zz]
            if cs.inside(q, P) and not any(cs.inside(q, l['R4']) or cs.ring_dist(q, l['R4']) < 1.6 for l in mine):
                rh = cs.road_hit(d, q, 16)
                if rh and rh['width'] == 22: cells['W' if xx < xm else 'E'].append(q)
            xx += 3
        zz += 3
    for side, grp in cells.items():
        if len(grp) < 6: continue
        gx = sum(q[0] for q in grp) / len(grp); gz = sum(q[1] for q in grp) / len(grp)
        best = min(grp, key=lambda q: (q[0] - gx) ** 2 + (q[1] - gz) ** 2)
        ring = cs.bbox(grp)
        # the paved wedge: the free cells' outline as the block's corner clipped by the nearest building (a convex hull)
        hull = convex_hull = None
        pts = sorted(set((round(q[0], 2), round(q[1], 2)) for q in grp))
        def cross(o, a_, b_): return (a_[0] - o[0]) * (b_[1] - o[1]) - (a_[1] - o[1]) * (b_[0] - o[0])
        lower, upper = [], []
        for p in pts:
            while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0: lower.pop()
            lower.append(p)
        for p in reversed(pts):
            while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0: upper.pop()
            upper.append(p)
        hull = lower[:-1] + upper[:-1]
        if len(hull) >= 3 and cs.area(hull) > 30:
            GROUND.append({'kind': 'plaza', 'poly': [list(p) for p in hull]})
        PLANT.append({'kind': 'royal-palm', 'at': pt(best), 'scale': 1.1})
        FURN.append({'kind': 'bench', 'at': pt((best[0] + 1.5, best[1] + 1.5)), 'rot': 0})

# ------------------------------------------------------------------ places at the named buildings; garages
n_park = 0
for l in LOTS:
    o = l['out']; R4 = l['R4']; a, c = R4[0], R4[1]; mid = ((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)
    outv = (-math.sin(l['rot']), -math.cos(l['rot'])); door = (mid[0] + outv[0] * 3.0, mid[1] + outv[1] * 3.0)
    if o['use'] == 'garage':
        n_park += 1; sp = o['building']['spec']; o['name'] = 'Exchange Garage %s' % 'ABCDEFGH'[n_park - 1]
        PARK.append({'id': '%sK%03d' % (PRE, n_park), 'kind': 'garage', 'poly': o['poly'], 'spaces': int(sp['w'] * sp['d'] * 36 * sp['storeys'] / 30),
                     'entrance': pt((mid[0] + outv[0] * 1.5, mid[1] + outv[1] * 1.5)), 'levels': sp['storeys']})
        PLACES.append({'id': pid(), 'name': o['name'], 'kind': 'parking', 'at': pt(door), 'facing': facing_angle(-outv[0], -outv[1])})
    elif o.get('name'):
        PLACES.append({'id': pid(), 'name': o['name'], 'kind': 'work' if o['use'] in ('office', 'mixed') else 'landmark', 'at': pt(door), 'facing': facing_angle(-outv[0], -outv[1])})

# ------------------------------------------------------------------ the file
lots_out.sort(key=lambda o: (o['block'], cs.centroid(o['poly'])[1], cs.centroid(o['poly'])[0]))
ren = {}
for i, o in enumerate(lots_out): ren[o['id']] = '%sL%03d' % (PRE, i + 1); o['id'] = ren[o['id']]
for m in LANDMARKS: m['lot'] = ren[m['lot']]

S = {'format': 'midtown-city-section', 'version': 1, 'id': SID, 'name': 'The Exchange South (Exchange Avenue to Broadway)',
     'author': 'section 2 helper (tools/sections/s02.py)', 'made': '2026-12-22', 'status': 'in-progress',
     'districts': SEC['districts'],
     'note': 'Written by tools/sections/s02.py (deterministic: change the tables there and run it again; do not edit this file by hand). '
             'The tallest towers stand on the blocks facing Founders Park (14th to 16th Streets); heights fall east, west and south '
             'toward the theatre district within the map\'s bands. Palmetto Trust Tower is the landmarks kit\'s, on a lot left for it.',
     'lots': lots_out, 'rules': [], 'landmarks': LANDMARKS, 'ground': GROUND, 'furniture': FURN, 'planting': PLANT,
     'places': PLACES, 'parking': PARK, 'collision': COLL}
with open(OUT, 'w', encoding='utf-8') as fh: json.dump(S, fh, indent=1)

# ------------------------------------------------------------------ the summary
built = [o for o in lots_out if o['building']]
bys = {}
for o in built: bys[o['building']['spec']['style']] = bys.get(o['building']['spec']['style'], 0) + 1
est = lambda sp: 2 * (sp['w'] + sp['d']) * sp['storeys'] + sp['w'] * sp['d']
inst = sum(est(o['building']['spec']) for o in built)
top = max(built, key=lambda o: o['building']['spec']['storeys'])
hist = {}
for o in built:
    n = o['building']['spec']['storeys']; k_ = '%02d-%02d' % (n // 10 * 10, n // 10 * 10 + 9); hist[k_] = hist.get(k_, 0) + 1
print('wrote', os.path.relpath(OUT, ROOT))
print('blocks %d; lots %d: %d buildings, %d open (%d landmark lot)' % (len(BLOCKS), len(lots_out), len(built), len(lots_out) - len(built), len(LANDMARKS)))
print('styles %s; storeys %s' % (dict(sorted(bys.items())), dict(sorted(hist.items()))))
print('tallest kit building: %s %s, %s, %d storeys' % (top['id'], top.get('name', ''), top['building']['spec']['style'], top['building']['spec']['storeys']))
print("kit instances (the checker's estimate) %d; furniture %d (streetlights %d), planting %d, places %d, parking %d, ground %d" % (inst, len(FURN), light_n, len(PLANT), len(PLACES), len(PARK), len(GROUND)))
if '--quiet' not in sys.argv:
    ok = cs.table(OUT, cs.check(OUT, d, IDX))
    sys.exit(0 if ok else 1)
