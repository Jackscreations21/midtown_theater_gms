"""SECTION 6, EASTSIDE NORTH (2026-12-22): writes assets/city/sections/s06-eastside-north.json from the approved map and
the design tables below. Stdlib only, deterministic: the same tables always write the same file.

  python -I tools/sections/s06.py
  python -I tools/city-section.py check assets/city/sections/s06-eastside-north.json

Eastside north (dt-eastside, z < 74; zone downtown-midrise, every block's band 6-16 storeys) is downtown's working,
artistic side, New York at loft scale: cast-iron and brick lofts and converted warehouses with big windows and water
towers on the garment blocks next to The Exchange and the theatre district, tenements over shops round the Eastside
Market, studios, galleries and brownstone rows round the Gulf School of Art, a few pre-war apartment houses on the avenue
corners, grander fronts round Exchange Square (Broadway at Commerce Avenue), and toward the freight railway beyond Orange
Boulevard on the east edge, low brick works, steel sheds, sawtooth factories, tank yards (the kit's industrial style and
pieces, by styleOverride). Heights fall from The Exchange in the west to the railway in the east.

The market and the art school are the landmarks kit's (assets/city/landmarks.js ids market and arts-college): their lots
are left open (building null) with the landmark entry carrying model, footprint, height and a kit stand-in spec.

How a block is built (the same scheme as tools/sections/s04.py; docs/city-sections.md for the format):
  * every block edge on a road is a RUN: a front line with an outward normal. Avenue runs go first and take the corners,
    then the Broadway runs (the diagonal cut), then the street runs. A run is cut into lots of whole 6 m bays; a lot is a
    slot (frontage x lot depth) inside the block, clear of every lot already placed and of the reserved ground (the two
    landmarks, the four corners of Exchange Square). Its building stands on the front of the lot.
  * each run has a THEME from where it is (theme()): garment lofts, the market streets, the studio streets, the works on
    the railway edge, the square, the avenues. Neighbours never share a style and palette.
  * the faces come afterwards from the geometry: a side a neighbour covers is a party wall, a side on a road is a street
    front (so corners get shopfronts both ways and a corner piece), else a plain side.
"""
import importlib.util, json, math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's06-eastside-north'
PRE = 's06'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
BAY = 6.0
PI = math.pi
CLIP_Z = 74.0

# ------------------------------------------------------------------ the design tables
def street_name(k):
    if k == 16: return 'Orange Boulevard'
    n = 12 + k
    return '%d%s Street' % (n, 'st' if n % 10 == 1 and n != 11 else 'nd' if n % 10 == 2 and n != 12 else 'rd' if n % 10 == 3 and n != 13 else 'th')
AVENUE_NAME = {-1246: 'Tamarind Avenue', -982: 'Palmetto Avenue', -718: 'Exchange Avenue', -454: 'Commerce Avenue',
               -190: 'Marquee Avenue', 74: 'Curtain Avenue'}
# the block's own base height by its column k (x = 5.55 + 102 k): high next to The Exchange and the theatres, low by the railway
K_BASE = {7: 11, 8: 10, 9: 10, 10: 9, 11: 8, 12: 8, 13: 7, 14: 6, 15: 4}
SQUARE = (1430.5, -454.0)            # Exchange Square: Broadway crosses Commerce Avenue (the map's site square-exchange)
SQUARE_R = 125.0

LANDMARKS = {
    'market': {'name': 'Eastside Market', 'block': 'block-12-0s', 'at': (1281.0, -58.0), 'rot': 0, 'h': 36, 'use': 'shop',
               'lot': [(1238.5, -137.0), (1322.5, -137.0), (1322.5, 59.0), (1238.5, 59.0)],
               'foot': [(1251, -133), (1311, -133), (1311, 17), (1288, 17), (1288, 27), (1274, 27), (1274, 17), (1251, 17)],
               'note': "The landmarks kit's iron-and-glass market shed between brick end gables (assets/city/landmarks.js, id market), "
                       "its clock tower on the forecourt to Curtain Avenue. Its lot runs the block's width from the forecourt to the "
                       "lofts on Marquee Avenue; the side strips are its loading pavements.",
               'standIn': {'style': 'castiron', 'w': 10, 'd': 25, 'storeys': 3, 'variant': 1, 'top': 'pediment', 'corner': 'square'},
               'standAt': (1311.0, 17.0), 'standFront': (0.0, 1.0)},
    'arts-college': {'name': 'Gulf School of Art', 'block': 'block-13--2', 'at': (1383.0, -586.0), 'rot': -90, 'h': 21, 'use': 'school',
                     'lot': [(1340.5, -655.0), (1424.5, -655.0), (1424.5, -517.0), (1340.5, -517.0)],
                     'foot': [(1361, -646), (1405, -646), (1405, -641), (1418, -641), (1418, -591), (1405, -591), (1405, -526),
                              (1361, -526), (1361, -554), (1357.8, -554), (1357.8, -578), (1361, -578)],
                     'note': "The landmarks kit's modernist studios (assets/city/landmarks.js, id arts-college): a sawtooth north-light "
                             "roof and a cantilevered coloured gallery box, its entrance porch west to 25th Street over a lawn.",
                     'standIn': {'style': 'castiron', 'w': 20, 'd': 7, 'storeys': 4, 'variant': 3, 'top': 'cornice', 'corner': 'square'},
                     'standAt': (1361.0, -526.0), 'standFront': (-1.0, 0.0)},
}

STYLE_CORNERS = {'tenement': ['chamfer', 'round', 'square', 'chamfer'], 'castiron': ['square', 'chamfer'], 'medrev': ['round', 'chamfer'],
                 'prewar': ['round', 'chamfer', 'square'], 'brownstone': ['square'], 'industrial': ['square'], 'deco': ['chamfer', 'square']}
STYLE_TOPS = {'tenement': ['cornice', 'cornice', 'plaque', 'parapet'], 'castiron': ['cornice', 'pediment', 'cornice'],
              'medrev': ['eave', 'mission', 'coping'], 'prewar': ['cornice', 'balustrade', 'terrace'],
              'brownstone': ['cornice', 'cornice', 'mansard'], 'industrial': ['parapet', 'eave', 'parapet'], 'deco': ['stepped', 'setback']}
PALETTES = {'tenement': 5, 'castiron': 5, 'medrev': 5, 'prewar': 5, 'brownstone': 4, 'industrial': 4, 'deco': 4}
STOREY_RANGE = {'tenement': (4, 7), 'castiron': (5, 9), 'medrev': (3, 6), 'prewar': (8, 16), 'brownstone': (3, 5),
                'industrial': (3, 4), 'deco': (16, 20)}
OVERRIDE_NOTE = {
    'medrev': 'A Florida boom-time stucco front among the lofts: the city is on the Gulf, and the market streets keep a few.',
    'industrial': 'The railway edge: brick works and warehouses on Orange Boulevard, across from the freight line.',
    'deco': 'The grand front of Exchange Square: one setback deco office block where Broadway meets Commerce Avenue.',
    'piece': 'A steel shed, sawtooth factory or tank yard on the railway edge (the kit\'s industrial pieces).',
}
PIECES = {'shed': ('industrial/shed', 5, 4), 'sawtooth': ('industrial/sawtooth', 5, 4), 'tanks': ('industrial/tanks', 2, 2)}

# per theme: (style, weight, width range in bays, depth range in bays); 'piece:<key>' is a whole industrial piece
MIX = {
    'loft-tall': [('castiron', 5, (4, 7), (5, 7)), ('prewar', 3, (5, 7), (5, 7)), ('tenement', 2, (3, 4), (4, 6))],
    'garment':   [('castiron', 6, (4, 8), (5, 7)), ('prewar', 2, (5, 7), (6, 7)), ('tenement', 2, (3, 5), (4, 6)), ('industrial', 1, (5, 7), (5, 7))],
    'market':    [('tenement', 6, (2, 4), (4, 5)), ('castiron', 2, (3, 4), (5, 6)), ('medrev', 2, (2, 3), (3, 5)), ('brownstone', 1, (2, 3), (3, 4))],
    'studio':    [('castiron', 4, (3, 6), (5, 6)), ('tenement', 3, (3, 4), (4, 5)), ('brownstone', 2, (2, 3), (3, 4)), ('industrial', 1, (4, 6), (4, 6))],
    'mixed':     [('tenement', 5, (3, 4), (4, 5)), ('brownstone', 3, (2, 3), (3, 4)), ('castiron', 2, (3, 5), (5, 6)), ('prewar', 1, (5, 6), (5, 6))],
    'loft':      [('castiron', 5, (4, 6), (5, 7)), ('tenement', 3, (3, 4), (4, 6)), ('industrial', 1, (4, 6), (5, 6))],
    'works':     [('industrial', 5, (4, 8), (4, 7)), ('piece:shed', 3, (5, 5), (4, 4)), ('piece:sawtooth', 3, (5, 5), (4, 4)),
                  ('castiron', 2, (5, 7), (6, 7)), ('piece:tanks', 1, (2, 2), (2, 2))],
    'yard-edge': [('castiron', 4, (4, 7), (5, 7)), ('industrial', 3, (4, 7), (4, 6)), ('tenement', 2, (3, 4), (4, 5))],
    'broadway':  [('tenement', 3, (3, 5), (4, 5)), ('castiron', 4, (4, 6), (4, 5)), ('prewar', 2, (5, 6), (4, 5))],
    'square':    [('prewar', 5, (5, 8), (5, 7)), ('castiron', 2, (5, 7), (5, 7)), ('tenement', 1, (4, 5), (4, 6))],
}
AVENUE_CORNER = {
    'avenue-tall':  [('prewar', 4, (5, 7), (5, 7)), ('castiron', 3, (5, 7), (5, 7)), ('tenement', 1, (4, 5), (5, 6))],
    'avenue':       [('prewar', 2, (5, 6), (5, 6)), ('castiron', 3, (4, 6), (5, 6)), ('tenement', 3, (4, 5), (4, 6))],
    'avenue-market':[('tenement', 4, (3, 5), (4, 6)), ('medrev', 2, (3, 4), (4, 5)), ('castiron', 2, (4, 5), (5, 6))],
    'avenue-works': [('industrial', 4, (5, 7), (5, 7)), ('castiron', 3, (5, 7), (5, 7)), ('piece:shed', 1, (5, 5), (4, 4))],
    'square':       [('prewar', 4, (5, 7), (5, 7)), ('deco', 1, (6, 7), (6, 7)), ('castiron', 2, (5, 7), (5, 7))],
}
AVENUE_MID = {
    'avenue-tall':  [('castiron', 3, (3, 5), (5, 6)), ('tenement', 2, (3, 4), (4, 6)), ('prewar', 2, (4, 6), (5, 6))],
    'avenue':       [('tenement', 3, (3, 4), (4, 5)), ('castiron', 3, (3, 5), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
    'avenue-market':[('tenement', 4, (2, 4), (4, 5)), ('medrev', 2, (2, 3), (3, 5)), ('castiron', 1, (3, 4), (5, 6))],
    'avenue-works': [('industrial', 3, (4, 7), (4, 6)), ('piece:sawtooth', 2, (5, 5), (4, 4)), ('castiron', 2, (4, 6), (5, 6))],
    'square':       [('prewar', 3, (4, 6), (5, 6)), ('castiron', 2, (4, 6), (5, 6))],
}
USES = {'tenement': ['mixed', 'mixed', 'apartments', 'shop', 'restaurant'], 'castiron': ['mixed', 'office', 'warehouse', 'apartments', 'shop'],
        'medrev': ['shop', 'restaurant', 'mixed', 'hotel'], 'prewar': ['apartments', 'apartments', 'office', 'hotel'],
        'brownstone': ['townhouse'], 'industrial': ['warehouse', 'factory', 'warehouse'], 'deco': ['office'],
        'piece:shed': ['warehouse'], 'piece:sawtooth': ['factory'], 'piece:tanks': ['factory']}
NAMES = [('hotel', 'Hotel Commerce'), ('hotel', 'The Market Inn'), ('office', 'The Rialto Building'), ('office', 'Commerce Exchange Building'),
         ('office', 'Seaboard Paper Box Building'), ('warehouse', 'The Foundry Lofts'), ('warehouse', 'Gulf Cigar Company Lofts'),
         ('warehouse', 'Hendry Garment Building'), ('warehouse', 'Pelican Button Works'), ('warehouse', 'Tamarind Ice & Cold Storage'),
         ('factory', 'Orange Blossom Packing House'), ('factory', 'Atlantic Coffee Roasters'), ('factory', 'Seaboard Ironworks'),
         ('apartments', 'The Marlowe'), ('apartments', 'The Corsair'), ('apartments', 'The Wexford'), ('apartments', 'Mercantile Lofts'),
         ('restaurant', 'Market Street Diner'), ('restaurant', "Fishmonger's Oyster Bar"), ('restaurant', 'Café Sargasso'),
         ('restaurant', 'The Sawtooth Tavern'), ('shop', 'Pelican Gallery'), ('shop', 'Gallery Twenty-Five'), ('shop', 'Turpentine Art Supply'),
         ('shop', 'Eastside Hardware'), ('mixed', 'Printmakers Building'), ('mixed', 'The Kiln Studios')]
OPEN_P = 0.30
STREET_TREE_THEMES = {'studio', 'mixed', 'market'}

# ------------------------------------------------------------------ geometry
def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def mul(a, s): return (a[0] * s, a[1] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def norm(a): l = math.hypot(*a); return (a[0] / l, a[1] / l)
def r4(p): return [round(p[0], 3), round(p[1], 3)]
def rect(O, u, n, W, D): return [O, add(O, mul(u, W)), add(add(O, mul(u, W)), mul(n, -D)), add(O, mul(n, -D))]
def inside_tol(p, P, tol=0.05): return cs.inside(list(p), P) or cs.ring_dist(list(p), P) <= tol
def poly_overlap(A, B): return cs.polys_overlap([list(p) for p in A], [list(p) for p in B])
def rot_of(n): return math.atan2(-n[0], -n[1])
def arect(x0, z0, x1, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def clip_convex(P, C):
    """P clipped by the convex ring C (Sutherland-Hodgman)."""
    cc = cs.centroid([list(p) for p in C])
    for i in range(len(C)):
        a, b = C[i], C[(i + 1) % len(C)]
        e = sub(b, a); n = (e[1], -e[0])
        if dot(sub(cc, a), n) > 0: n = (-n[0], -n[1])          # n points out of C
        f = lambda p: dot(sub(p, a), n)
        out = []
        for j in range(len(P)):
            p, q = P[j], P[(j + 1) % len(P)]; fp, fq = f(p), f(q)
            if fp <= 0: out.append(p)
            if (fp < 0 < fq) or (fq < 0 < fp):
                t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        P = out
        if not P: break
    return P
def hash_str(s):
    h = 2166136261
    for ch in s.encode(): h = ((h ^ ch) * 16777619) & 0xffffffff
    return h
def block_k(blk):
    s = blk['id'][len('block-'):].rstrip('s')
    k = s.split('-')[0] if not s.startswith('-') else '-' + s[1:].split('-')[0]
    return int(k)

# ------------------------------------------------------------------ the builder
class Section:
    def __init__(self):
        self.d = cs.load_map()
        self.lots, self.landmarks, self.ground, self.furniture, self.planting = [], [], [], [], []
        self.places, self.parking, self.collision = [], [], []
        self.reserved, self.placed, self.bld = [], [], []
        self.nseed = 6001; self.open_i = 0

    def seed(self): self.nseed += 37; return self.nseed
    def lot_id(self): return '%s-L%03d' % (PRE, len(self.lots) + 1)
    def place_id(self): return '%s-P%03d' % (PRE, len(self.places) + 1)
    def place(self, name, kind, at, facing):
        self.places.append({'id': self.place_id(), 'name': name, 'kind': kind, 'at': r4(at), 'facing': round(facing, 4)})

    def runs_of(self, blk):
        P = [tuple(p) for p in blk['poly']]; c = cs.centroid(blk['poly']); out = []
        for i in range(len(P)):
            a, b = P[i], P[(i + 1) % len(P)]
            e = norm(sub(b, a)); n = (e[1], -e[0])
            if dot(sub(mul(add(a, b), 0.5), c), n) < 0: n = (-n[0], -n[1])
            u = (-n[1], n[0])
            if dot(sub(b, a), u) < 0: a, b = b, a
            L = math.hypot(*sub(b, a))
            if L < 6: continue
            if abs(e[0]) < 1e-6: kind, key = 'street', round((a[0] + n[0] * 9 - 5.55) / 102.0)
            elif abs(e[1]) < 1e-6: kind, key = 'avenue', round(a[1] + n[1] * 15)
            else: kind, key = 'broadway', 'broadway'
            out.append({'A': a, 'B': b, 'n': n, 'u': u, 'L': L, 'kind': kind, 'key': key, 'mid': mul(add(a, b), 0.5)})
        order = {'avenue': 0, 'broadway': 1, 'street': 2}
        return sorted(out, key=lambda r: order[r['kind']])

    def slot_ok(self, blk, R):
        if not all(inside_tol(p, blk['poly']) for p in R): return False
        if any(poly_overlap(R, Q) for Q in self.reserved): return False
        bb = cs.bbox([list(p) for p in R])
        return not any(cs.bb_overlap(bb, qb, -0.05) and poly_overlap(R, Q) for Q, qb in self.placed)

    def near_square(self, run):
        return math.hypot(run['mid'][0] - SQUARE[0], run['mid'][1] - SQUARE[1]) < SQUARE_R and (run['kind'] == 'broadway' or run['key'] == -454)

    def theme(self, blk, run):
        kb = block_k(blk); cz = cs.centroid(blk['poly'])[1]
        if self.near_square(run): return 'square'
        if run['kind'] == 'avenue':
            if kb >= 15 or (run['key'] == -1246 and kb >= 14): return 'avenue-works'
            if run['key'] == -190 and kb in (11, 12, 13) and (blk['id'] == 'block-12--1s' or cz > -190): return 'avenue-market'
            if kb <= 9 or (kb == 12 and cz < -454): return 'avenue-tall'
            return 'avenue'
        if run['kind'] == 'broadway': return 'broadway'
        k = run['key']
        if k == 16: return 'works'
        if k == 15: return 'works' if kb == 15 else 'yard-edge'
        if cz > -190 and ((kb == 11 and k == 12) or (kb == 13 and k == 13) or kb == 12): return 'market'
        if kb in (13, 14) and -980 < cz < -454: return 'studio'
        if kb <= 9: return 'loft-tall'
        if kb <= 12: return 'garment' if (hash_str(blk['id'] + str(k)) % 4) else 'loft'
        return 'mixed' if (cz < -980 or (hash_str(blk['id'] + str(k)) % 3 == 0)) else 'loft'

    def base_storeys(self, blk, run, theme):
        kb = block_k(blk); b = K_BASE.get(kb, 7); cz = cs.centroid(blk['poly'])[1]
        if kb == 12 and cz < -454: b += 1                    # across 24th Street from The Exchange
        if run['kind'] == 'avenue' and run['key'] in (-190, -454): b += 1
        if theme == 'square': b = max(b, 8) + 4
        if theme in ('market', 'avenue-market'): b = min(b, 7) - 1
        if theme in ('works', 'avenue-works'): b = 4
        if theme == 'yard-edge': b = min(b, 6)
        return b

    def pick(self, rng, mix, base, avoid=None):
        ok = [m for m in mix if m[0].startswith('piece:') or STOREY_RANGE[m[0]][0] <= base + (4 if m[0] == 'deco' else 2)] or mix
        tot = sum(m[1] for m in ok)
        for _ in range(8):
            r = rng.random() * tot
            for m in ok:
                r -= m[1]
                if r <= 0: break
            if m[0] != avoid or len(ok) == 1: return m
        return m

    def variant(self, style, rng, prev):
        if style.startswith('piece:'): return None
        for _ in range(12):
            v = rng.randrange(PALETTES[style])
            if not prev or (style, v) != tuple(prev): return v
        return v

    def design(self, rng, st, base, corner, prev):
        style, _, _, (d0, d1) = st
        if style.startswith('piece:'):
            return {'style': style, 'd': d0, 'storeys': None, 'variant': None, 'cornerLot': corner}
        lo, hi = STOREY_RANGE[style]
        n = max(lo, min(hi, base + rng.randint(-1, 1), 20))
        des = {'style': style, 'd': rng.randint(d0, d1), 'storeys': n,
               'variant': self.variant(style, rng, prev), 'top': rng.choice(STYLE_TOPS[style]),
               'corner': rng.choice(STYLE_CORNERS[style]), 'cornerLot': corner}
        if style == 'medrev': des['crown'] = 'tile-hip' if (n >= 4 and rng.random() < 0.3) else False
        if style == 'prewar' and n < 14: des['crown'] = False
        return des

    def fit(self, w, rem, cap):
        w = max(2, min(w, rem))
        if rem - w == 1: w = w + 1 if w + 1 <= max(cap, 3) else w - 1
        if w < 2 or rem - w == 1: w = rem
        return w

    def take(self, rng, mix, base, rem, prev):
        """One (width, design) from the mix for a remainder of rem bays; pieces only where their width fits exactly."""
        for _ in range(10):
            st = self.pick(rng, mix, base, avoid=prev[0] if prev and rng.random() < 0.5 else None)
            if st[0].startswith('piece:'):
                pw = st[2][0]
                if rem == pw or rem - pw >= 2: return pw, self.design(rng, st, base, False, prev)
                continue
            return self.fit(rng.randint(*st[2]), rem, st[2][1]), self.design(rng, st, base, False, prev)
        st = next(m for m in mix if not m[0].startswith('piece:'))
        return self.fit(rng.randint(*st[2]), rem, st[2][1]), self.design(rng, st, base, False, prev)

    def plan_interval(self, rng, theme, m, base, prev):
        out = []
        if theme in AVENUE_CORNER and (theme.startswith('avenue') or theme == 'square'):
            cm, mm = AVENUE_CORNER[theme], AVENUE_MID[theme]
            cm_np = [c for c in cm if not c[0].startswith('piece:')]
            if m <= 7:
                st = self.pick(rng, cm_np, base); return [(m, self.design(rng, st, base + 1, True, prev))]
            a, b = self.pick(rng, cm_np, base), self.pick(rng, cm_np, base)
            if b[0] == a[0] and rng.random() < 0.6: b = self.pick(rng, cm_np, base, avoid=a[0])
            if a[0] == 'deco' and b[0] == 'deco': b = cm_np[0]
            wa = min(rng.randint(*a[2]), m - 2); wb = min(rng.randint(*b[2]), m - wa)
            mid = m - wa - wb
            if mid == 1: wa += 1; mid = 0
            seq = [(wa, self.design(rng, a, base + 1, True, prev))]
            p2 = (seq[-1][1]['style'], seq[-1][1]['variant'])
            while mid > 0:
                w, des = self.take(rng, mm, base, mid, p2); seq.append((w, des)); mid -= w; p2 = (des['style'], des['variant'])
            if wb >= 2: seq.append((wb, self.design(rng, b, base + 1, True, p2)))
            elif wb == 1: seq[-1] = (seq[-1][0] + 1, seq[-1][1]) if not seq[-1][1]['style'].startswith('piece:') else seq[-1]
            # one deco front at most on the square
            return [(w, des) for w, des in seq if w >= 2]
        rem, mix = m, MIX[theme]
        while rem > 0:
            if theme in ('mixed', 'studio') and rng.random() < (0.25 if theme == 'mixed' else 0.15) and base <= 8:
                n = rng.randint(3, 6); w = 2 if rng.random() < 0.7 else 3
                n = min(n, rem // w)
                if n >= 2 and rem - n * w != 1:
                    var = self.variant('brownstone', rng, prev); top = rng.choice(STYLE_TOPS['brownstone'])
                    st = rng.choice([3, 4, 4, 5]); dd = rng.choice([3, 4, 4])
                    for _ in range(n):
                        out.append((w, {'style': 'brownstone', 'd': dd, 'storeys': st, 'variant': var, 'top': top, 'corner': 'square', 'row': True}))
                    rem -= n * w; prev = ('brownstone', var)
                    if rem <= 0: break
                    w2, des = self.take(rng, [x for x in mix if x[0] != 'brownstone'], base + 1, rem, prev)
                    out.append((w2, des)); rem -= w2; prev = (des['style'], des['variant'])
                    continue
            w, des = self.take(rng, mix, base, rem, prev)
            if des['style'].startswith('piece:') and w > rem: continue
            out.append((w, des)); rem -= w
            prev = (des['style'], des['variant'])
        return out

    def place_run(self, blk, run, rng):
        theme = self.theme(blk, run); base = self.base_storeys(blk, run, theme)
        nb = int(math.floor(run['L'] / BAY + 1e-6))
        if run['kind'] == 'street': depths = [42.0, 36.0, 30.0, 24.0, 18.0, 12.0]
        elif run['kind'] == 'avenue': depths = [rng.choice([36.0, 42.0]), 30.0, 24.0, 18.0, 12.0]
        else: depths = [30.0, 24.0, 18.0, 12.0]
        covered, prev = set(), None
        gap = 0.0 if run['kind'] != 'broadway' else 0.06
        for D in depths:
            free = [i for i in range(nb) if i not in covered and self.slot_ok(blk, rect(add(run['A'], mul(run['u'], i * (BAY + gap))), run['u'], run['n'], BAY, D))]
            ivs, cur = [], []
            for i in free:
                if cur and i == cur[-1] + 1: cur.append(i)
                else:
                    if len(cur) >= 2: ivs.append(cur)
                    cur = [i]
            if len(cur) >= 2: ivs.append(cur)
            for iv in ivs:
                plan = self.plan_interval(rng, theme, len(iv), base, prev)
                plan = [(w, des) for w, des in plan if not (des['style'].startswith('piece:') and des['d'] * BAY > D)] if D < 24 else plan
                open_at = -1
                if run['kind'] == 'street' and theme in ('mixed', 'loft', 'works', 'yard-edge', 'garment') and len(iv) >= 16 and rng.random() < OPEN_P:
                    cand = [j for j in range(1, len(plan) - 1) if not plan[j][1].get('row') and plan[j][0] >= 3]
                    if cand: open_at = rng.choice(cand)
                s = iv[0]
                for j, (w, des) in enumerate(plan):
                    if s + w > iv[-1] + 1: break
                    O = add(run['A'], mul(run['u'], s * (BAY + gap))); R = rect(O, run['u'], run['n'], w * BAY, D)
                    if not self.slot_ok(blk, R): s += w; continue
                    self.placed.append((R, cs.bbox([list(p) for p in R])))
                    if j == open_at: self.open_lot(blk, run, R, w, D, theme)
                    else: self.add_building(blk, run, R, O, w, D, des)
                    s += w; prev = (des['style'], des['variant'])
                covered.update(iv)

    def open_lot(self, blk, run, R, w, D, theme):
        kinds = ['yard', 'parking'] if theme in ('works', 'yard-edge') else ['parking', 'garden', 'parking']
        kind = kinds[self.open_i % len(kinds)]; self.open_i += 1
        poly = [r4(p) for p in R]; street = street_name(run['key'])
        lid = self.lot_id()
        if kind in ('parking', 'yard'):
            name = ('%s Freight Yard' if kind == 'yard' else '%s Car Park') % street
            self.lots.append({'id': lid, 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'parking' if kind == 'parking' else 'pavement', 'poly': poly})
            ent = add(mul(add(R[0], R[1]), 0.5), mul(run['n'], 2.5))
            self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'lot', 'poly': poly, 'lot': lid,
                                 'spaces': int(w * BAY * D / (28 if kind == 'parking' else 80)), 'entrance': r4(ent), 'levels': 1,
                                 **({'note': 'a trucking yard: lorries and trailers'} if kind == 'yard' else {})})
            self.place(name, 'parking' if kind == 'parking' else 'work', ent, rot_of(run['n']) + PI)
            self.collision.append({'kind': 'fence', 'line': [r4(R[1]), r4(R[2]), r4(R[3]), r4(R[0])], 'height': 2.0 if kind == 'yard' else 1.2})
            if kind == 'yard':
                for fx, fz in ((0.3, 0.5), (0.7, 0.6)):
                    p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), fz))
                    self.furniture.append({'kind': 'other', 'at': r4(p), 'rot': round(rot_of(run['u']), 4), 'note': 'a parked semi-trailer'})
        else:
            name = 'Community Garden on %s' % street
            self.lots.append({'id': lid, 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'park', 'poly': poly})
            for fx, fz, k in ((0.3, 0.35, 'oak'), (0.7, 0.55, 'live-oak'), (0.45, 0.8, 'live-oak')):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), fz))
                self.planting.append({'kind': k, 'at': r4(p), 'scale': 1.0})
            for fx in (0.3, 0.6):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), 0.45))
                self.planting.append({'kind': 'flowerbed', 'at': r4(p), 'scale': 1.3})
            for fx in (0.25, 0.75):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), 0.15))
                self.furniture.append({'kind': 'bench', 'at': r4(p), 'rot': round(rot_of(run['n']), 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[0]), r4(R[1])], 'height': 1.0})
            c = cs.centroid([list(p) for p in R])
            self.place(name, 'park', c, rot_of(run['n']))

    def add_building(self, blk, run, R, O, w, D, des):
        style = des['style']; lid = self.lot_id()
        lot = {'id': lid, 'block': blk['id'], 'poly': [r4(p) for p in R], 'use': random.Random(self.nseed + 1).choice(USES[style])}
        if style.startswith('piece:'):
            spec = {'piece': PIECES[style[6:]][0], 'seed': self.seed(), 'faces': None, 'lettering': False}
            d = PIECES[style[6:]][2]
            lot['styleOverride'] = True; lot['note'] = OVERRIDE_NOTE['piece']
        else:
            d = max(2, min(des['d'], int(D // BAY)))
            spec = {'style': style, 'w': w, 'd': d, 'storeys': des['storeys'], 'seed': self.seed(), 'faces': None,
                    'variant': des['variant'], 'top': des['top'], 'lettering': False}
            if des.get('corner'): spec['corner'] = des['corner']
            if 'crown' in des: spec['crown'] = des['crown']
            if style in OVERRIDE_NOTE: lot['styleOverride'] = True; lot['note'] = OVERRIDE_NOTE[style]
        lot['building'] = {'spec': spec, 'at': r4(O), 'rot': round(rot_of(run['n']), 7)}
        self.lots.append(lot)
        self.bld.append({'lot': lot, 'O': O, 'u': run['u'], 'n': run['n'], 'W': w * BAY, 'D': d * BAY, 'run': run, 'des': des})

    def faces(self):
        for b in self.bld:
            C = rect(b['O'], b['u'], b['n'], b['W'], b['D']); u, n = b['u'], b['n']
            b['F'] = [(C[1], C[0], n), (C[0], C[3], (-u[0], -u[1])), (C[3], C[2], (-n[0], -n[1])), (C[2], C[1], u)]
        for bi, b in enumerate(self.bld):
            fl = []
            for k, (P, Q, m) in enumerate(b['F']):
                if k == 0: fl.append('street'); continue
                L = math.hypot(*sub(Q, P)); ax = norm(sub(Q, P)); cov = 0.0
                for bj, c in enumerate(self.bld):
                    if bj == bi or abs(c['O'][0] - b['O'][0]) > 120 or abs(c['O'][1] - b['O'][1]) > 120: continue
                    for (P2, Q2, m2) in c['F']:
                        if dot(m, m2) > -0.999 or abs(dot(sub(P2, P), m)) > 0.1: continue
                        t0, t1 = sorted((dot(sub(P2, P), ax), dot(sub(Q2, P), ax)))
                        cov += max(0.0, min(L, t1) - max(0.0, t0))
                frac = cov / L; mid = mul(add(P, Q), 0.5)
                onroad = any(cs.road_hit(self.d, list(add(mid, mul(m, t))), 0) for t in (3.0, 8.0))
                if k == 2: fl.append('party' if frac >= 0.6 else ('street' if onroad else 'back'))
                else: fl.append('party' if frac >= 0.45 else ('street' if onroad else 'side'))
            spec = b['lot']['building']['spec']; spec['faces'] = fl
            if fl[1] == 'party' and fl[3] == 'party' and fl[2] in ('party', 'back'): spec.pop('corner', None)
            b['faces'] = fl

    # -------------------------------------------------------------- the landmarks: the market and the art school
    def landmark_lots(self):
        sites = {s['id']: s for s in self.d['sites']}
        for key, L in LANDMARKS.items():
            lot = [tuple(p) for p in L['lot']]; self.reserved.append(lot)
            lid = self.lot_id(); mid = '%s-M%03d' % (PRE, len(self.landmarks) + 1)
            self.lots.append({'id': lid, 'block': L['block'], 'poly': [r4(p) for p in lot], 'use': L['use'], 'name': L['name'],
                              'site': key, 'building': None, 'landmark': mid,
                              'note': 'Left for the landmarks kit (%s); see landmarks[].' % key})
            si = dict(L['standIn']); si.update({'seed': self.seed(), 'faces': ['street', 'street', 'street', 'street'], 'lettering': False})
            n = L['standFront']; u = (-n[1], n[0])
            self.landmarks.append({'id': mid, 'name': L['name'], 'site': key, 'at': list(L['at']), 'rot': round(math.radians(L['rot']), 6),
                                   'footprint': [r4(p) for p in L['foot']], 'height': L['h'], 'model': 'assets/city/landmarks.js#' + key,
                                   'landmarkKit': key, 'lot': lid, 'spec': si, 'specAt': r4(L['standAt']), 'specRot': round(rot_of(n), 6),
                                   'note': L['note'] + ' Until the landmarks kit is loaded, spec (a kit building at specAt / specRot) stands in.'})
            self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in lot], 'site': key, 'note': 'the ground round ' + L['name']})
        # the market's forecourt on Curtain Avenue: the clock tower, stalls' awning kiosks, planters, palms, benches
        mx = 1281.0
        for x in (1246, 1316):
            for z in range(-120, 50, 16): self.furniture.append({'kind': 'bollard', 'at': r4((x, z)), 'rot': 0.0})
        for i, x in enumerate((1250, 1262, 1300, 1312)):
            self.furniture.append({'kind': 'kiosk', 'at': r4((x, 53)), 'rot': PI, 'note': 'a flower or fruit stall'})
            self.planting.append({'kind': 'royal-palm', 'at': r4((x + (5 if i < 2 else -5), 50)), 'scale': 1.1})
        for x in (1268, 1294):
            self.furniture.append({'kind': 'bench', 'at': r4((x, 34)), 'rot': PI})
            self.furniture.append({'kind': 'planter', 'at': r4((x, 46)), 'rot': 0.0})
        self.furniture.append({'kind': 'other', 'at': r4((mx - 16, 24)), 'rot': PI, 'note': 'a market map board'})
        for x in range(1246, 1320, 12):                       # a row of live oaks shading the forecourt's café tables
            self.planting.append({'kind': 'live-oak', 'at': r4((x, 30)), 'scale': 0.9})
        for x in (1256, 1306):
            self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in arect(x - 6, 36, x + 6, 44)]})
            self.planting.append({'kind': 'flowerbed', 'at': r4((x, 40)), 'scale': 1.6})
        for x in range(1252, 1314, 10):
            self.furniture.append({'kind': 'other', 'at': r4((x, 22)), 'rot': PI, 'note': 'a market stall under a striped awning'})
            if abs(x + 5 - mx) > 6: self.furniture.append({'kind': 'other', 'at': r4((x + 5, 46)), 'rot': PI, 'note': 'a café table with an umbrella'})
        self.furniture.append({'kind': 'fountain', 'at': r4((mx, 46)), 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in arect(mx - 3, 43, mx + 3, 49)], 'top': 0.6})
        self.collision.append({'kind': 'kerb', 'line': [r4((1238.5, 55)), r4((1322.5, 55))], 'height': 0.15})
        self.place('Eastside Market', 'landmark', (mx, 44), 0.0)
        self.place('Eastside Market, the loading side', 'shop', (1244.5, -60), -PI / 2)
        # the art school: a lawn to 25th Street with a sculpture, the studio yard behind
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in arect(1343.5, -640, 1355.5, -596)]})
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in arect(1343.5, -540, 1355.5, -532)]})
        for z in (-636, -620, -604, -536): self.planting.append({'kind': 'live-oak', 'at': r4((1349.5, z)), 'scale': 1.1})
        self.furniture.append({'kind': 'statue', 'at': r4((1349.5, -566)), 'rot': -PI / 2, 'note': 'a large abstract steel sculpture by a student'})
        for z in (-582, -550): self.furniture.append({'kind': 'bench', 'at': r4((1352, z)), 'rot': -PI / 2})
        for z in (-630, -610, -580, -560, -540): self.furniture.append({'kind': 'other', 'at': r4((1421, z)), 'rot': PI / 2, 'note': 'a sculpture in the studio yard'})
        self.collision.append({'kind': 'fence', 'line': [r4((1419.5, -650)), r4((1419.5, -522))], 'height': 2.2})
        self.place('Gulf School of Art', 'civic', (1347, -566), -PI / 2)
        self.place('The studio yard, Gulf School of Art', 'other', (1421.5, -520), 0.0)

    # -------------------------------------------------------------- Exchange Square: four paved corners, grand fronts round them
    def square(self):
        blocks = {b['id']: b for b in self.d['blocks']}
        corners = [('block-13--2', arect(1400.5, -493.0, 1424.5, -469.0), (1412.5, -481)),
                   ('block-14--2', arect(1442.5, -499.0, 1472.5, -469.0), (1452.5, -485)),
                   ('block-13--1s', arect(1394.5, -439.0, 1424.5, -409.0), (1414.5, -425)),
                   ('block-14--1s', arect(1442.5, -439.0, 1466.5, -415.0), (1454.5, -427))]
        for bid, R, c in corners:
            P = clip_convex(R, [tuple(p) for p in blocks[bid]['poly']])
            P = [p for i, p in enumerate(P) if math.hypot(*sub(p, P[i - 1])) > 0.05]
            self.reserved.append(P)
            self.lots.append({'id': self.lot_id(), 'block': bid, 'poly': [r4(p) for p in P], 'use': 'other', 'name': 'Exchange Square',
                              'site': 'square-exchange', 'building': None, 'note': 'a paved corner of Exchange Square'})
            self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in P], 'site': 'square-exchange'})
            for dx, dz in ((-6, -6), (6, 6)):
                q = (c[0] + dx, c[1] + dz)
                if cs.inside(list(q), [list(p) for p in P]): self.planting.append({'kind': 'royal-palm', 'at': r4(q), 'scale': 1.2})
            q = (c[0] + 6, c[1] - 6)
            if cs.inside(list(q), [list(p) for p in P]): self.furniture.append({'kind': 'bench', 'at': r4(q), 'rot': 0.0})
        self.furniture.append({'kind': 'statue', 'at': r4((1412.5, -481)), 'rot': -0.9, 'note': 'a bronze of a cigar roller at his bench'})
        self.furniture.append({'kind': 'fountain', 'at': r4((1454.5, -427)), 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in arect(1450.5, -431, 1458.5, -423)], 'top': 0.6})
        self.furniture.append({'kind': 'newsstand', 'at': r4((1418.5, -428)), 'rot': PI})
        self.furniture.append({'kind': 'kiosk', 'at': r4((1460.5, -486)), 'rot': 0.0, 'note': 'a coffee kiosk'})
        self.furniture.append({'kind': 'other', 'at': r4((1446.5, -435)), 'rot': 0.0, 'note': 'a four-faced street clock'})
        for p in ((1402, -471), (1422, -471), (1444.5, -437), (1464.5, -437), (1398, -437)):
            self.furniture.append({'kind': 'planter', 'at': r4(p), 'rot': 0.0})
        self.place('Exchange Square', 'square', (1432.5, -440), PI)
        self.place('Exchange Square, north corner', 'square', (1412.5, -474), -2.4)

    # -------------------------------------------------------------- the streets' dressing
    def street_dressing(self, blk):
        for run in self.runs_of(blk):
            A, B, n, u, L = run['A'], run['B'], run['n'], run['u'], run['L']
            theme = self.theme(blk, run); fr = round(rot_of(n), 4)
            for t in [8 + 30 * i for i in range(int((L - 14) // 30) + 1)]:
                self.furniture.append({'kind': 'streetlight', 'at': r4(add(add(A, mul(u, t)), mul(n, 2.4))), 'rot': fr})
            if theme in STREET_TREE_THEMES or (run['kind'] == 'street' and theme == 'loft-tall'):
                for t in [15 + 12 * i for i in range(int((L - 24) // 12) + 1)]:
                    if abs(((t - 8) % 30) - 15) > 11: continue
                    self.planting.append({'kind': 'street-tree', 'at': r4(add(add(A, mul(u, t)), mul(n, 2.8))), 'scale': 1.0})
            elif run['kind'] == 'avenue' and run['key'] in (-190, -454, -718) and theme not in ('avenue-works',):
                for t in [23 + 30 * i for i in range(int((L - 30) // 30) + 1)]:
                    self.planting.append({'kind': 'sabal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            self.furniture.append({'kind': 'hydrant', 'at': r4(add(add(A, mul(u, 4)), mul(n, 1.2))), 'rot': fr})
            if L > 60: self.furniture.append({'kind': 'bin', 'at': r4(add(add(A, mul(u, L / 2 + 3)), mul(n, 1.4))), 'rot': fr})
            if run['kind'] in ('avenue', 'broadway'):
                for p in (add(add(A, mul(u, 1.5)), mul(n, 1.5)), add(add(B, mul(u, -1.5)), mul(n, 1.5))):
                    self.furniture.append({'kind': 'traffic-light', 'at': r4(p), 'rot': fr})
            if run['kind'] == 'avenue' and run['key'] in (-190, -454, -718) and L > 60 and n[1] > 0:
                p = add(add(A, mul(u, L * 0.35)), mul(n, 2.0))
                self.furniture.append({'kind': 'bus-stop', 'at': r4(p), 'rot': fr})
                k = round((min(A[0], B[0]) - 5.55) / 102.0)
                self.place('%s at %s' % (AVENUE_NAME[run['key']], street_name(k + 1)), 'stop', add(p, mul(n, 1.0)), rot_of(n) + PI)
            if theme == 'market' and L > 60:
                for t, kind in ((L * 0.25, 'newsstand'), (L * 0.45, 'planter'), (L * 0.6, 'kiosk'), (L * 0.8, 'planter')):
                    self.furniture.append({'kind': kind, 'at': r4(add(add(A, mul(u, t)), mul(n, 3.0))), 'rot': fr})
            if theme in ('studio', 'mixed') and run['kind'] == 'street':
                a = add(add(A, mul(u, 10)), mul(n, 5.5)); b = add(add(B, mul(u, -10)), mul(n, 5.5))
                self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'street', 'line': [r4(a), r4(b)],
                                     'spaces': int((L - 20) / 6.5), 'entrance': r4(a), 'levels': 1})
            if theme == 'works' and run['kind'] == 'street':
                for t in [20 + 40 * i for i in range(int((L - 30) // 40) + 1)]:
                    self.furniture.append({'kind': 'bollard', 'at': r4(add(add(A, mul(u, t)), mul(n, 0.6))), 'rot': fr})

    def name_lots(self):
        used = set()
        order = sorted(self.bld, key=lambda b: (b['run']['kind'] != 'avenue', -(b['lot']['building']['spec'].get('storeys') or 0), b['lot']['id']))
        for b in order:
            lot = b['lot']; sp = lot['building']['spec']
            for i, (use, name) in enumerate(NAMES):
                if i in used or lot['use'] != use: continue
                if use in ('hotel', 'office', 'apartments') and (sp.get('storeys') or 0) < 6: continue
                if use == 'warehouse' and sp.get('style') not in ('castiron', 'industrial'): continue
                if use == 'restaurant' and 'street' not in (sp['faces'][1], sp['faces'][3]): continue
                if name == 'The Rialto Building' and b['des'].get('style') not in ('deco', 'prewar'): continue
                lot['name'] = name; used.add(i)
                kind = {'hotel': 'landmark', 'restaurant': 'restaurant', 'shop': 'shop', 'office': 'work', 'warehouse': 'work',
                        'factory': 'work', 'apartments': 'home', 'mixed': 'work'}[use]
                fm = add(b['O'], mul(b['u'], b['W'] / 2))
                self.place(name, kind, add(fm, mul(b['n'], 3.2)), rot_of(b['n']) + PI)
                break
        def make_garage(b, name):
            b['lot']['use'] = 'garage'; b['lot']['name'] = name; sp = b['lot']['building']['spec']
            ent = add(add(b['O'], mul(b['u'], b['W'] / 2)), mul(b['n'], 2.5))
            self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'garage', 'poly': b['lot']['poly'], 'lot': b['lot']['id'],
                                 'spaces': int(b['W'] * b['D'] / 30 * sp['storeys']), 'entrance': r4(ent), 'levels': sp['storeys'],
                                 'note': 'a cast-iron loft turned parking garage: the kit building stands; cars inside'})
            self.place(name, 'parking', ent, rot_of(b['n']) + PI)
        for target, name in (((1281, -58), 'Market Garage'), ((1430, -454), 'Exchange Square Garage'), ((900, -60), 'Marquee Lofts Garage')):
            lofts = [b for b in self.bld if b['des']['style'] == 'castiron' and b['run']['kind'] == 'street' and not b['lot'].get('name')
                     and b['W'] >= 24 and math.hypot(b['O'][0] - target[0], b['O'][1] - target[1]) < 260]
            if lofts: make_garage(min(lofts, key=lambda b: (math.hypot(b['O'][0] - target[0], b['O'][1] - target[1]), b['lot']['id'])), name)

    def extra_places(self):
        self.place('Orange Boulevard by the freight line', 'viewpoint', (1631.5, -560), -PI / 2)
        self.place('Tamarind Avenue at Orange Boulevard', 'viewpoint', (1622.0, -1238.5), -PI / 2 - 0.4)
        self.place('Marquee Avenue lofts', 'other', (980.0, -182.0), PI / 2)

    def build(self):
        mine = lambda b: b['district'] == 'dt-eastside' and cs.centroid(b['poly'])[1] < CLIP_Z
        blocks = [b for b in self.d['blocks'] if mine(b)]
        self.landmark_lots(); self.square()
        for blk in sorted(blocks, key=lambda b: (cs.centroid(b['poly'])[1], cs.centroid(b['poly'])[0])):
            rng = random.Random(hash_str(blk['id']))
            for run in self.runs_of(blk): self.place_run(blk, run, rng)
            self.street_dressing(blk)
        self.faces(); self.name_lots(); self.extra_places()
        return {'format': 'midtown-city-section', 'version': 1.1, 'id': SID, 'name': 'Eastside North',
                'note': 'Written by tools/sections/s06.py from the approved map and its design tables; regenerate rather than edit by hand. '
                        'The Eastside Market and the Gulf School of Art are the landmarks kit\'s (model, footprint, height, and a '
                        'stand-in kit spec at specAt / specRot) on lots left open for them; Exchange Square is four paved corners.',
                'districts': ['dt-eastside'], 'author': 'section 6 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
                'lots': self.lots, 'rules': [], 'landmarks': self.landmarks, 'ground': self.ground, 'furniture': self.furniture,
                'planting': self.planting, 'places': self.places, 'parking': self.parking, 'collision': self.collision}

def main():
    S = Section().build()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(S, f, indent=1, ensure_ascii=False)
    built = [l for l in S['lots'] if l.get('building')]; by = {}; st = {}
    for l in built:
        sp = l['building']['spec']; k = sp.get('style') or sp.get('piece'); by[k] = by.get(k, 0) + 1
        n = sp.get('storeys') or 2; st[n] = st.get(n, 0) + 1
    inst = sum(2 * (s.get('w', 5) + s.get('d', 4)) * (s.get('storeys') or 2) + s.get('w', 5) * s.get('d', 4) for s in (l['building']['spec'] for l in built))
    print('wrote', os.path.relpath(OUT, ROOT))
    print('lots %d (buildings %d, open %d); by style %s; storeys %s; kit instances ~%d; landmarks %d; places %d; parking %d; furniture %d; planting %d'
          % (len(S['lots']), len(built), len(S['lots']) - len(built), by, dict(sorted(st.items())), inst, len(S['landmarks']), len(S['places']),
             len(S['parking']), len(S['furniture']), len(S['planting'])))

if __name__ == '__main__':
    main()
