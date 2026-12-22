"""SECTION 5, BAYSIDE AND THE BAYFRONT (2026-12-22): writes assets/city/sections/s05-bayside.json from the approved map and
the design tables below. Stdlib only, deterministic: the same tables always write the same file.

  python -I tools/sections/s05.py
  python -I tools/city-section.py check assets/city/sections/s05-bayside.json

Bayside is where the New York-style downtown meets Palmetto Bay. Two districts:

  * dt-bayside (zone downtown-midrise, every block's band 6-18 storeys): 36 blocks in four columns between Bayfront Drive
    (x -1218) and 4th Street (x -810). Inland (the 3rd and 4th Street columns, across 4th Street from the Exchange's towers)
    it is downtown mid-rise: pre-war apartment houses and hotels with setbacks, cast-iron lofts, tenements; the tallest
    buildings of the section (up to 20 storeys) stand here, so the skyline rises inland. Toward the water it lightens:
    Mediterranean-revival hotels, balconied condos and Sarasota-modern blocks (the kit's Florida styles, by styleOverride)
    mix into the grid, and the Bayfront Drive front (the grandest: wide lots, hotels and condos looking over the bay)
    is 8-14 storeys. South of Broadway the streets are quieter: brownstone rows, apartment houses on the avenue corners.
    Broadway leaves the city here onto the causeway: its last blocks are a gateway, twin bell-towered hotels either side of
    the Broadway / Sabal / Bayfront Drive junction with Causeway Plaza (the cut corner) between them.
  * bayfront (zone fl-waterfront): the land between Bayfront Drive and the seawall. The promenade along the seawall, Bayfront
    Park (the Pavilion), the Bayfront Museum of Art and the marina (the yacht club on its jetty) are the streets kit's and
    the landmarks kit's: left open here and marked as ground. Along the Drive between them, low waterfront buildings
    (restaurants, a rowing club, small hotels and apartments, 1-6 storeys) with lawns and palms down to the promenade, and
    the causeway's two gate plazas lined with royal palms.

How a block is built is section 4's way (tools/sections/s04.py): every block edge on a road is a RUN; avenue runs (the short
ends) take the corners first, then the Broadway cut, then the long street runs; a run is cut into lots of whole 6 m bays,
each lot's building on its front; a run's THEME comes from the road it faces and the column; faces come afterwards from the
geometry (party walls where a neighbour abuts, street fronts round corners).
"""
import importlib.util, json, math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's05-bayside'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
BAY = 6.0
PI = math.pi
MADE = '2026-12-22'

# ------------------------------------------------------------------ the design tables
STREET_NAME = {-12: 'Bayfront Drive', -11: '1st Street', -10: '2nd Street', -9: '3rd Street', -8: '4th Street'}
AVENUE_NAME = {-1246: 'Tamarind Avenue', -982: 'Palmetto Avenue', -718: 'Exchange Avenue', -454: 'Commerce Avenue',
               -190: 'Marquee Avenue', 74: 'Curtain Avenue', 338: 'Sabal Avenue', 602: 'Courthouse Avenue', 866: 'Hibiscus Avenue'}
COL_X = {1: -1167.5, 2: -1065.5, 3: -963.5, 4: -861.5}       # block centres: 1 on Bayfront Drive ... 4 on 4th Street
ROW_ADJ = {'n4': 0, 'n3': 0, 'n2': 1, 'n1': 1, 'n0': 0, 'b1': 0, 'b1s': 0, 's2': -1, 's3': -2}
COL_BASE = {1: 8, 2: 8, 3: 9, 4: 12}
COL_CAP = {1: 14, 2: 13, 3: 15, 4: 20}                      # the skyline rises inland
# a street run's theme: (street k, the side it is on: the block's column) and the row
def street_theme(k, col, row):
    south = row in ('s2', 's3')
    if k == -12: return 'bayfront'
    if k == -11: return 'fl-mixed' if col == 1 else ('brownstone' if south and row == 's3' else 'mixed')
    if k == -10: return 'brownstone' if south else ('mixed' if col == 2 else 'ny')
    if k == -9: return ('brownstone' if row == 's2' else 'ny') if south and col == 3 else ('ny' if col == 3 else 'loft')
    if k == -8: return 'loft-tall'
    return 'mixed'
AVENUE_THEME = {1: 'av-fl', 2: 'av-mixed', 3: 'av-prewar', 4: 'av-prewar'}

STYLE_CORNERS = {'tenement': ['chamfer', 'round', 'square', 'chamfer'], 'castiron': ['square', 'chamfer'], 'medrev': ['round', 'chamfer', 'square'],
                 'prewar': ['round', 'chamfer', 'square'], 'brownstone': ['square'], 'condo': ['round', 'round', 'square'], 'modern': ['square', 'round']}
STYLE_TOPS = {'tenement': ['cornice', 'cornice', 'plaque', 'parapet'], 'castiron': ['cornice', 'pediment'], 'medrev': ['eave', 'mission', 'coping'],
              'prewar': ['cornice', 'balustrade'], 'brownstone': ['cornice', 'cornice', 'mansard'], 'condo': ['wave', 'flat'], 'modern': ['slab', 'fascia']}
PALETTES = {'tenement': 5, 'castiron': 5, 'medrev': 5, 'prewar': 5, 'brownstone': 4, 'condo': 5, 'modern': 4}
# storeys a style takes here (the kit's range, held inside the block band 6-18 x 0.5..1.25 = 3..22)
STOREY_RANGE = {'tenement': (5, 8), 'castiron': (5, 9), 'medrev': (4, 10), 'prewar': (8, 20), 'brownstone': (3, 5), 'condo': (8, 16), 'modern': (3, 5)}
STYLE_BIAS = {'tenement': -3, 'castiron': -2, 'medrev': -1, 'prewar': 1, 'brownstone': -9, 'condo': 2, 'modern': -6}
OVERRIDE = {'medrev', 'condo', 'modern'}   # the kit's Florida styles, not in downtown-midrise's list
OVERRIDE_NOTE = ('Bayside meets the bay: the kit\'s Florida styles (Mediterranean revival, condo, Sarasota modern) mix into the '
                 'midrise grid toward the water, as the section\'s brief asks.')

MIX = {
    'bayfront':  [('medrev', 4, (5, 8), (5, 6)), ('condo', 4, (5, 7), (4, 6)), ('prewar', 2, (5, 7), (5, 6)), ('modern', 1, (4, 5), (3, 4))],
    'fl-mixed':  [('medrev', 3, (3, 5), (4, 5)), ('tenement', 3, (3, 4), (4, 5)), ('prewar', 2, (4, 6), (5, 6)), ('modern', 1, (3, 4), (3, 4)), ('brownstone', 1, (2, 3), (3, 4))],
    'mixed':     [('tenement', 4, (3, 4), (4, 6)), ('prewar', 3, (4, 6), (5, 6)), ('medrev', 2, (3, 5), (4, 5)), ('castiron', 2, (3, 5), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
    'ny':        [('tenement', 4, (3, 4), (4, 6)), ('castiron', 3, (3, 5), (5, 6)), ('prewar', 3, (4, 6), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
    'loft':      [('castiron', 5, (4, 6), (5, 7)), ('prewar', 3, (4, 6), (5, 6)), ('tenement', 2, (3, 4), (4, 6))],
    'loft-tall': [('prewar', 5, (5, 7), (5, 7)), ('castiron', 3, (4, 6), (5, 7)), ('tenement', 1, (3, 4), (4, 6))],
    'broadway':  [('tenement', 3, (3, 5), (4, 5)), ('castiron', 3, (4, 6), (4, 5)), ('prewar', 2, (4, 6), (4, 5)), ('medrev', 1, (3, 4), (4, 5))],
    'gateway':   [('medrev', 3, (4, 6), (4, 5)), ('condo', 2, (5, 6), (4, 5)), ('prewar', 1, (4, 6), (4, 5))],
    'brownstone': [('brownstone', 1, (2, 3), (3, 4))],
}
AVENUE_CORNER = {
    'av-fl':     [('medrev', 3, (5, 7), (5, 7)), ('condo', 3, (5, 7), (5, 7)), ('prewar', 2, (5, 7), (5, 7))],
    'av-mixed':  [('prewar', 3, (5, 7), (5, 7)), ('medrev', 2, (5, 6), (5, 6)), ('castiron', 2, (4, 6), (5, 7)), ('tenement', 2, (4, 5), (5, 6))],
    'av-prewar': [('prewar', 5, (5, 7), (5, 7)), ('castiron', 2, (4, 6), (5, 7)), ('tenement', 1, (4, 5), (5, 6))],
}
AVENUE_MID = {
    'av-fl':     [('medrev', 2, (2, 4), (4, 5)), ('tenement', 2, (3, 4), (4, 5)), ('modern', 1, (2, 3), (3, 4))],
    'av-mixed':  [('tenement', 3, (2, 4), (4, 5)), ('castiron', 2, (3, 4), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
    'av-prewar': [('tenement', 3, (2, 4), (4, 5)), ('castiron', 2, (3, 4), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
}
USES = {'tenement': ['mixed', 'mixed', 'apartments', 'shop', 'restaurant'], 'castiron': ['mixed', 'office', 'warehouse', 'shop'],
        'medrev': ['hotel', 'apartments', 'mixed', 'restaurant', 'office'], 'prewar': ['apartments', 'apartments', 'hotel', 'office'],
        'brownstone': ['townhouse'], 'condo': ['apartments', 'apartments', 'hotel'], 'modern': ['office', 'restaurant', 'shop', 'apartments']}
NAMES = [('hotel', 'The Bayside Hotel'), ('hotel', 'Hotel Tamarind'), ('hotel', 'The Gulfview'), ('hotel', 'The Palmetto Plaza Hotel'),
         ('hotel', 'Hotel Exchange'), ('apartments', 'The Bayview'), ('apartments', 'The Pelican Towers'), ('apartments', 'Harbour Court'),
         ('apartments', 'The Marlowe'), ('apartments', 'The Ashby'), ('apartments', 'Sabal Gardens'), ('apartments', 'The Osprey'),
         ('apartments', 'Bayside Mansions'), ('office', 'The Mariners Building'), ('office', 'Bay Trust Building'),
         ('office', 'The Cotton Exchange Lofts'), ('warehouse', 'Bayside Lofts'), ('warehouse', 'The Chandlery'),
         ('restaurant', 'The Crab Shack'), ('restaurant', 'Seaside Trattoria'), ('restaurant', 'The Commodore Grill'),
         ('shop', 'Bayside Books'), ('shop', 'Marine Supply Co.'), ('shop', 'Gulf Coast Outfitters')]
OPEN_P = 0.3
OPEN_KINDS = ['garden', 'parking']

# The gateway: twin bell-towered hotels either side of the Broadway / Sabal Avenue / Bayfront Drive junction.
GATEWAY = {('block--12-1', 'broadway'): 'west', ('block--12-2s', 338): 'west'}
GATEWAY_DES = {'style': 'medrev', 'w': 6, 'd': 6, 'storeys': 9, 'variant': 0, 'top': 'mission', 'corner': 'round', 'crown': 'crown/campanile', 'cornerLot': True}
CAUSEWAY_PLAZA_BLOCK = 'block--12-1s'       # the cut triangle between Broadway and Sabal Avenue: a planted plaza

# The bayfront strip, north to south: buildings along Bayfront Drive (front on the Drive, facing east; the back opens to the
# lawn and the promenade), and the open grounds between them. z0 is the north end of the lot; buildings start 2 m in.
# (kind, name, z0, z1, design)
FRONT_X = -1232.0                  # the buildings' front line on the Drive (the road's corridor ends at x -1227)
LOT_X = -1228.5                    # the lots' east edge
PROM = 9.5                         # the streets kit's promenade, from the seawall inland
STRIP = [
    ('b', 'The Tamarind Bay Hotel', -1239, -1183, {'style': 'medrev', 'w': 9, 'd': 8, 'storeys': 6, 'variant': 1, 'top': 'mission', 'corner': 'round', 'crown': 'crown/tile-hip', 'use': 'hotel'}),
    ('b', 'Pelican Grill', -1177, -1151, {'style': 'modern', 'w': 4, 'd': 4, 'storeys': 2, 'variant': 2, 'top': 'slab', 'corner': 'square', 'use': 'restaurant'}),
    ('b', 'Casa del Mar', -1145, -1105, {'style': 'medrev', 'w': 6, 'd': 6, 'storeys': 4, 'variant': 3, 'top': 'eave', 'corner': 'chamfer', 'crown': False, 'use': 'apartments'}),
    ('park', 'North Bayfront Car Park', -1099, -1059, 'parking'),
    ('b', 'Bay Breeze Cafe', -1053, -1033, {'style': 'modern', 'w': 3, 'd': 4, 'storeys': 1, 'variant': 0, 'top': 'fascia', 'corner': 'round', 'use': 'restaurant'}),
    ('b', 'The Bayfront Club', -1027, -995, {'style': 'modern', 'w': 5, 'd': 6, 'storeys': 3, 'variant': 1, 'top': 'slab', 'corner': 'square', 'use': 'other'}),
    ('bayfront-park', 'Bayfront Park', -989, -473, None),
    ('museum', 'Bayfront Museum of Art', -467, -303, None),
    ('b', 'The Oyster Bar', -297, -271, {'style': 'medrev', 'w': 4, 'd': 4, 'storeys': 2, 'variant': 4, 'top': 'mission', 'corner': 'round', 'crown': 'crown/tile-hip', 'use': 'restaurant'}),
    ('b', 'Bayfront Fish House', -265, -233, {'style': 'modern', 'w': 5, 'd': 5, 'storeys': 2, 'variant': 3, 'top': 'fascia', 'corner': 'square', 'use': 'restaurant'}),
    ('park', 'Restaurant Row Car Park', -227, -189, 'parking'),
    ('b', 'Cafe Sabal', -183, -163, {'style': 'medrev', 'w': 3, 'd': 4, 'storeys': 2, 'variant': 2, 'top': 'eave', 'corner': 'square', 'crown': False, 'use': 'restaurant'}),
    ('b', 'Hotel Coquina', -157, -113, {'style': 'medrev', 'w': 7, 'd': 7, 'storeys': 5, 'variant': 0, 'top': 'mission', 'corner': 'chamfer', 'crown': 'crown/tile-hip', 'use': 'hotel'}),
    ('marina', 'Bayfront Marina', -107, 33, None),
    ('b', 'The Palmetto Bay Hotel', 39, 101, {'style': 'medrev', 'w': 10, 'd': 8, 'storeys': 6, 'variant': 3, 'top': 'mission', 'corner': 'round', 'crown': 'crown/tile-hip', 'use': 'hotel'}),
    ('b', 'Mangrove Terrace', 107, 139, {'style': 'modern', 'w': 5, 'd': 6, 'storeys': 4, 'variant': 2, 'top': 'slab', 'corner': 'round', 'use': 'apartments'}),
    ('b', 'The Bayview Condominium', 145, 183, {'style': 'condo', 'w': 6, 'd': 6, 'storeys': 6, 'variant': 2, 'top': 'wave', 'corner': 'round', 'crown': False, 'use': 'apartments'}),
    ('b', 'Seawall Taproom', 189, 215, {'style': 'modern', 'w': 4, 'd': 4, 'storeys': 2, 'variant': 0, 'top': 'slab', 'corner': 'square', 'use': 'restaurant'}),
    ('gate-n', 'Causeway Gate North', 221, None, None),
    ('gate-s', 'Causeway Gate South', None, 405, None),
    ('b', 'The Bayfront Inn', 411, 461, {'style': 'medrev', 'w': 8, 'd': 7, 'storeys': 5, 'variant': 2, 'top': 'mission', 'corner': 'round', 'crown': 'crown/tile-hip', 'use': 'hotel'}),
    ('b', 'Palmetto Bay Rowing Club', 467, 499, {'style': 'modern', 'w': 5, 'd': 5, 'storeys': 2, 'variant': 3, 'top': 'slab', 'corner': 'square', 'use': 'other'}),
    ('b', 'Hibiscus House', 505, 549, {'style': 'condo', 'w': 7, 'd': 6, 'storeys': 6, 'variant': 3, 'top': 'flat', 'corner': 'round', 'crown': False, 'use': 'apartments'}),
    ('green', 'Bayfront Green', 555, 701, None),
    ('b', 'The Boathouse', 707, 733, {'style': 'modern', 'w': 4, 'd': 4, 'storeys': 2, 'variant': 1, 'top': 'fascia', 'corner': 'round', 'use': 'restaurant'}),
    ('b', 'Casa Hibiscus', 739, 789, {'style': 'medrev', 'w': 8, 'd': 7, 'storeys': 4, 'variant': 1, 'top': 'eave', 'corner': 'round', 'crown': 'crown/tile-hip', 'use': 'hotel'}),
    ('park', 'South Bayfront Car Park', 795, 857, 'parking'),
]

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
def hash_str(s):
    h = 2166136261
    for ch in s.encode(): h = ((h ^ ch) * 16777619) & 0xffffffff
    return h
def circle(c, r, n=24): return [r4((c[0] + r * math.cos(2 * PI * i / n), c[1] + r * math.sin(2 * PI * i / n))) for i in range(n)]
# Broadway's causeway leg across the bayfront: z on its centre line at x (from (-1218, 317) to (-1374, 363))
def bw_z(x): return 317.0 + (x + 1218.0) * (363.0 - 317.0) / (-1374.0 + 1218.0)

# ------------------------------------------------------------------ the builder
class Section:
    def __init__(self):
        self.d = cs.load_map()
        self.lots, self.landmarks, self.ground, self.furniture, self.planting = [], [], [], [], []
        self.places, self.parking, self.collision = [], [], []
        self.reserved, self.placed, self.bld = [], [], []
        self.nseed = 5001; self.open_i = 0
        bf = next(x for x in self.d['districts'] if x['id'] == 'bayfront')
        self.coast = sorted([tuple(p) for p in bf['poly'] if p[0] < -1300 and -1246 <= p[1] <= 866], key=lambda p: p[1])

    def seed(self): self.nseed += 37; return self.nseed
    def lot_id(self): return 's05-L%03d' % (len(self.lots) + 1)
    def place_id(self): return 's05-P%03d' % (len(self.places) + 1)
    def coast_x(self, z):
        C = self.coast
        if z <= C[0][1]: return C[0][0]
        for a, b in zip(C, C[1:]):
            if a[1] <= z <= b[1]: return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1] or 1)
        return C[-1][0]
    def inland(self, z0, z1, off):
        """The line `off` m inland of the seawall from z0 to z1 (its points, north to south)."""
        pts = [(self.coast_x(z0) + off, z0)] + [(p[0] + off, p[1]) for p in self.coast if z0 < p[1] < z1] + [(self.coast_x(z1) + off, z1)]
        return pts
    def col_of(self, blk): return min(COL_X, key=lambda c: abs(COL_X[c] - cs.centroid(blk['poly'])[0]))
    def row_of(self, blk):
        z = cs.centroid(blk['poly'])[1]
        if z < -982: return 'n4'
        if z < -718: return 'n3'
        if z < -454: return 'n2'
        if z < -190: return 'n1'
        if z < 74: return 'n0'
        if blk['id'].endswith('-1s'): return 'b1s'
        if z < 338: return 'b1'
        return 's2' if z < 602 else 's3'

    def runs_of(self, blk):
        """Every block edge on a road: A -> B along u = (-nz, nx), n outward. Avenues first, then Broadway, then streets."""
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
            out.append({'A': a, 'B': b, 'n': n, 'u': u, 'L': L, 'kind': kind, 'key': key})
        order = {'avenue': 0, 'broadway': 1, 'street': 2}
        return sorted(out, key=lambda r: order[r['kind']])

    def slot_ok(self, blk, R):
        if not all(inside_tol(p, blk['poly']) for p in R): return False
        if any(poly_overlap(R, Q) for Q in self.reserved): return False
        bb = cs.bbox([list(p) for p in R])
        return not any(cs.bb_overlap(bb, qb, -0.05) and poly_overlap(R, Q) for Q, qb in self.placed)

    def theme(self, blk, run):
        col = self.col_of(blk)
        if run['kind'] == 'avenue': return AVENUE_THEME[col]
        if run['kind'] == 'broadway': return 'gateway' if col <= 2 else 'broadway'
        return street_theme(run['key'], col, self.row_of(blk))

    def base_storeys(self, blk, run, theme):
        col = self.col_of(blk); b = COL_BASE[col] + ROW_ADJ[self.row_of(blk)]
        if theme == 'bayfront': b += 2
        if theme == 'fl-mixed': b -= 1
        if theme == 'loft-tall': b += 1
        if run['kind'] == 'avenue' and run['key'] in (-718, -454): b += 1      # Exchange and Commerce Avenues lead to the tower core
        return b

    def pick(self, rng, mix, avoid=None):
        tot = sum(m[1] for m in mix)
        for _ in range(8):
            r = rng.random() * tot
            for m in mix:
                r -= m[1]
                if r <= 0: break
            if m[0] != avoid or len(mix) == 1: return m
        return m

    def variant(self, style, rng, prev):
        for _ in range(12):
            v = rng.randrange(PALETTES[style])
            if not prev or (style, v) != tuple(prev): return v
        return v

    def design(self, rng, st, base, corner, prev, cap):
        style, _, _, (d0, d1) = st
        lo, hi = STOREY_RANGE[style]
        n = max(lo, min(hi, cap, base + STYLE_BIAS[style] + rng.randint(-2, 2)))
        if style == 'prewar' and n >= 16 and rng.random() < 0.5: n = max(lo, n - rng.randint(3, 5))   # keep the towers few
        des = {'style': style, 'd': rng.randint(d0, d1), 'storeys': n, 'variant': self.variant(style, rng, prev),
               'top': rng.choice(STYLE_TOPS[style]), 'corner': rng.choice(STYLE_CORNERS[style]), 'cornerLot': corner}
        if style == 'medrev':
            r = rng.random(); des['crown'] = 'crown/tile-hip' if (n >= 4 and r < 0.35) else False
        if style == 'condo': des['crown'] = 'crown/condo-crown' if (n >= 11 and rng.random() < 0.55) else False
        if style == 'prewar': des['crown'] = 'crown/prewar-penthouse' if (n >= 15 and rng.random() < 0.6) else False
        return des

    def fit(self, w, rem, cap):
        """A width that leaves no 1-bay remainder."""
        w = max(2, min(w, rem))
        if rem - w == 1: w = w + 1 if w + 1 <= max(cap, 3) else w - 1
        if w < 2 or rem - w == 1: w = rem
        return w

    def plan_interval(self, rng, theme, m, base, prev, cap):
        out = []
        if theme.startswith('av-'):
            cm, mm = AVENUE_CORNER[theme], AVENUE_MID[theme]
            if m <= 7:
                st = self.pick(rng, cm); return [(m, self.design(rng, st, base + 1, True, prev, cap))]
            a, b = self.pick(rng, cm), self.pick(rng, cm)
            if b[0] == a[0] and rng.random() < 0.6: b = self.pick(rng, cm, avoid=a[0])
            wa = min(rng.randint(*a[2]), m - 2); wb = min(rng.randint(*b[2]), m - wa)
            mid = m - wa - wb
            if mid == 1: wa += 1; mid = 0
            seq = [(wa, a, True)]
            while mid > 0:
                st = self.pick(rng, mm); w = self.fit(rng.randint(*st[2]), mid, st[2][1]); seq.append((w, st, False)); mid -= w
            if wb >= 2: seq.append((wb, b, True))
            elif wb == 1: seq[-1] = (seq[-1][0] + 1, seq[-1][1], seq[-1][2])
            for w, st, corner in seq:
                out.append((w, self.design(rng, st, base + (2 if corner else 0), corner, prev, cap)))
                prev = (out[-1][1]['style'], out[-1][1]['variant'])
            return out
        rem, mix = m, MIX[theme]
        while rem > 0:
            if theme == 'brownstone' or (theme in ('mixed', 'ny', 'fl-mixed') and rng.random() < 0.15):
                n = rng.randint(3, 7) if theme == 'brownstone' else rng.randint(2, 4)
                w = 2 if rng.random() < 0.65 else 3
                n = min(n, rem // w)
                if n >= 2:
                    var = self.variant('brownstone', rng, prev); top = rng.choice(STYLE_TOPS['brownstone'])
                    st = rng.choice([3, 4, 4, 5]); dd = rng.choice([3, 4, 4])
                    for _ in range(n):
                        out.append((w, {'style': 'brownstone', 'd': dd, 'storeys': st, 'variant': var, 'top': top, 'corner': 'square', 'row': True}))
                    rem -= n * w; prev = ('brownstone', var)
                    if rem <= 0: break
                    if rem == 1: lw, ld = out[-1]; out[-1] = (lw + 1, ld); break
                    odd = self.pick(rng, [('prewar', 2, (4, 5), (5, 6)), ('tenement', 3, (3, 4), (4, 5)), ('medrev', 1, (3, 4), (4, 5))])
                    w2 = self.fit(rng.randint(*odd[2]), rem, odd[2][1])
                    out.append((w2, self.design(rng, odd, base, False, prev, cap))); rem -= w2
                    prev = (out[-1][1]['style'], out[-1][1]['variant'])
                    continue
            st = self.pick(rng, mix, avoid=prev[0] if prev and rng.random() < 0.6 else None)
            w = self.fit(rng.randint(*st[2]), rem, st[2][1])
            out.append((w, self.design(rng, st, base, False, prev, cap))); rem -= w
            prev = (out[-1][1]['style'], out[-1][1]['variant'])
        return out

    def place_run(self, blk, run, rng):
        theme = self.theme(blk, run); base = self.base_storeys(blk, run, theme); cap = COL_CAP[self.col_of(blk)]
        nb = int(math.floor(run['L'] / BAY + 1e-6))
        if run['kind'] == 'street': depths = [42.0, 36.0, 30.0, 24.0, 18.0, 12.0]
        elif run['kind'] == 'avenue': depths = [rng.choice([36.0, 42.0]), 30.0, 24.0, 18.0, 12.0]
        else: depths = [30.0, 24.0, 18.0, 12.0]
        covered, prev = set(), None
        gw = GATEWAY.get((blk['id'], run['key']))
        for D in depths:
            free = [i for i in range(nb) if i not in covered and self.slot_ok(blk, rect(add(run['A'], mul(run['u'], i * BAY)), run['u'], run['n'], BAY, D))]
            ivs, cur = [], []
            for i in free:
                if cur and i == cur[-1] + 1: cur.append(i)
                else:
                    if len(cur) >= 2: ivs.append(cur)
                    cur = [i]
            if len(cur) >= 2: ivs.append(cur)
            for iv in ivs:
                plan = self.plan_interval(rng, theme, len(iv), base, prev, cap)
                if gw and D >= 30:
                    # the gateway hotel takes the west end of the run (the Bayfront Drive corner)
                    west_first = run['u'][0] < 0 and False or run['u'][0] > 0
                    g = dict(GATEWAY_DES); wg = g['w']
                    rest = len(iv) - wg
                    tail = self.plan_interval(rng, theme if theme != 'av-fl' else 'av-fl', rest, base, ('medrev', 0), cap) if rest >= 2 else []
                    if rest == 1: wg += 1
                    plan = ([(wg, g)] + tail) if west_first else (tail + [(wg, g)])
                    gw = None
                open_at = -1
                if run['kind'] == 'street' and theme in ('mixed', 'ny', 'loft', 'fl-mixed', 'brownstone') and len(iv) >= 18 and rng.random() < OPEN_P:
                    cand = [j for j in range(1, len(plan) - 1) if not plan[j][1].get('row') and plan[j][0] >= 3]
                    if cand: open_at = rng.choice(cand)
                s = iv[0]
                gap = 0.0 if run['kind'] != 'broadway' else 0.06      # cut runs: a hair between lots (the checker's crossing test is exact)
                for j, (w, des) in enumerate(plan):
                    O = add(run['A'], mul(run['u'], s * (BAY + gap))); R = rect(O, run['u'], run['n'], w * BAY, D)
                    if gap and not self.slot_ok(blk, R): s += w; continue
                    self.placed.append((R, cs.bbox([list(p) for p in R])))
                    if j == open_at: self.open_lot(blk, run, R, w, D)
                    else: self.add_building(blk, run, R, O, w, D, des)
                    s += w; prev = (des['style'], des['variant'])
                covered.update(iv)

    def open_lot(self, blk, run, R, w, D):
        kind = OPEN_KINDS[self.open_i % len(OPEN_KINDS)]; self.open_i += 1
        poly = [r4(p) for p in R]; street = STREET_NAME.get(run['key'], 'Bayside')
        if kind == 'parking':
            name = '%s Car Park' % street
            if any(l.get('name') == name for l in self.lots): name = '%s Car Park (%s)' % (street, AVENUE_NAME.get(self.near_avenue(R), 'Bayside'))
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'parking', 'poly': poly})
            ent = add(mul(add(R[0], R[1]), 0.5), mul(run['n'], 2.5))
            self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'lot', 'poly': poly,
                                 'spaces': int(w * BAY * D / 28), 'entrance': r4(ent), 'levels': 1, 'lot': self.lots[-1]['id']})
            self.places.append({'id': self.place_id(), 'name': name, 'kind': 'parking', 'at': r4(ent), 'facing': round(rot_of(run['n']) + PI, 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[1]), r4(R[2]), r4(R[3]), r4(R[0])], 'height': 1.2})
            for fx in (0.2, 0.5, 0.8):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), 0.08))
                self.planting.append({'kind': 'sabal-palm', 'at': r4(p), 'scale': 0.9})
        else:
            name = 'Garden on %s' % street
            if any(l.get('name') == name for l in self.lots): name = '%s Garden (%s)' % (street, AVENUE_NAME.get(self.near_avenue(R), 'Bayside'))
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'park', 'poly': poly})
            for fx, fz, k in ((0.3, 0.35, 'live-oak'), (0.7, 0.55, 'banyan'), (0.45, 0.8, 'live-oak'), (0.8, 0.25, 'sabal-palm')):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), fz))
                self.planting.append({'kind': k, 'at': r4(p), 'scale': 1.0})
            for fx in (0.25, 0.75):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), 0.15))
                self.furniture.append({'kind': 'bench', 'at': r4(p), 'rot': round(rot_of(run['n']), 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[0]), r4(R[1])], 'height': 1.0})
            c = cs.centroid([list(p) for p in R])
            self.places.append({'id': self.place_id(), 'name': name, 'kind': 'park', 'at': r4(c), 'facing': round(rot_of(run['n']), 4)})

    def near_avenue(self, R):
        z = cs.centroid([list(p) for p in R])[1]
        return min(AVENUE_NAME, key=lambda a: abs(a - z))

    def add_building(self, blk, run, R, O, w, D, des):
        d = max(2, min(des['d'], int(D // BAY)))
        spec = {'style': des['style'], 'w': w, 'd': d, 'storeys': des['storeys'], 'seed': self.seed(), 'faces': None,
                'variant': des['variant'], 'top': des['top'], 'lettering': False}
        if des.get('corner'): spec['corner'] = des['corner']
        if 'crown' in des: spec['crown'] = des['crown']
        use = des.get('use') or random.Random(spec['seed']).choice(USES[des['style']])
        lot = {'id': self.lot_id(), 'block': blk['id'] if blk else None, 'poly': [r4(p) for p in R], 'use': use}
        if not blk: lot.pop('block')
        if blk and des['style'] in OVERRIDE: lot['styleOverride'] = True; lot['note'] = OVERRIDE_NOTE
        lot['building'] = {'spec': spec, 'at': r4(O), 'rot': round(rot_of(run['n']), 7)}
        self.lots.append(lot)
        self.bld.append({'lot': lot, 'O': O, 'u': run['u'], 'n': run['n'], 'W': w * BAY, 'D': d * BAY, 'run': run, 'des': des})
        return lot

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
                        if dot(m, m2) > -0.999 or abs(dot(sub(P2, P), m)) > 0.06: continue
                        t0, t1 = sorted((dot(sub(P2, P), ax), dot(sub(Q2, P), ax)))
                        cov += max(0.0, min(L, t1) - max(0.0, t0))
                frac = cov / L; mid = mul(add(P, Q), 0.5)
                onroad = any(cs.road_hit(self.d, list(add(mid, mul(m, t))), 0) for t in (3.0, 8.0))
                if b['run'].get('strip'):
                    fl.append('street' if k == 2 and b['des'].get('use') in ('restaurant', 'hotel', 'other') else 'side'); continue
                if k == 2: fl.append('party' if frac >= 0.6 else ('street' if onroad else 'back'))
                else: fl.append('party' if frac >= 0.45 else ('street' if onroad else 'side'))
            spec = b['lot']['building']['spec']; spec['faces'] = fl
            if fl[1] == 'party' and fl[3] == 'party' and fl[2] in ('party', 'back'): spec.pop('corner', None)
            b['faces'] = fl

    # ------------------------------------------------------------------ the bayfront strip
    def strip_lot(self, z0, z1, xback=None):
        xb = xback if xback is not None else max(self.coast_x(z) for z in [z0, z1] + [p[1] for p in self.coast if z0 < p[1] < z1]) + PROM + 3.5
        return [(LOT_X, z0), (LOT_X, z1), (xb, z1), (xb, z0)][::-1], xb

    def bayfront(self):
        E = (1.0, 0.0)                 # out of a strip building's front: east, onto the Drive
        u = (0.0, 1.0)
        run = {'kind': 'street', 'key': -12, 'n': E, 'u': u, 'strip': True}
        for kind, name, z0, z1, des in STRIP:
            if kind == 'b':
                W = des['w'] * BAY; D = des['d'] * BAY
                zs = z0 + (z1 - z0 - W) / 2.0
                P, xb = self.strip_lot(z0, z1)
                O = (FRONT_X, zs)
                d2 = dict(des); d2['cornerLot'] = False
                lot = self.add_building(None, run, [tuple(p) for p in P], O, des['w'], D, d2)
                lot['name'] = name; lot['zone'] = 'fl-waterfront'
                lot['note'] = 'On the Drive, its back opening to the lawn and the promenade.'
                self.bld[-1]['named'] = True
                # the lawn behind it to the lot's back, palms on it
                back = FRONT_X - D - 2.0
                if back - xb > 8:
                    self.garden(name, xb, back, z0, z1, des.get('use') in ('restaurant', 'hotel', 'other'))
                fm = (FRONT_X, zs + W / 2)
                kindp = {'restaurant': 'restaurant', 'hotel': 'landmark', 'apartments': 'home', 'other': 'landmark'}.get(des['use'], 'other')
                self.places.append({'id': self.place_id(), 'name': name, 'kind': kindp, 'at': r4((FRONT_X + 3.2, fm[1])), 'facing': round(-PI / 2 + PI, 4)})
            elif kind == 'park':
                P, xb = self.strip_lot(z0, z1); poly = [r4(p) for p in P]
                lid = self.lot_id()
                self.lots.append({'id': lid, 'poly': poly, 'use': 'other', 'name': name, 'zone': 'fl-waterfront', 'building': None})
                self.ground.append({'kind': 'parking', 'poly': poly})
                ent = (LOT_X + 1.0, (z0 + z1) / 2)
                self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'lot', 'poly': poly, 'lot': lid,
                                     'spaces': int((LOT_X - xb) * (z1 - z0) / 30), 'entrance': r4(ent), 'levels': 1,
                                     'note': 'a palm-island car park for the bayfront and the promenade'})
                for x in range(int(xb) + 12, int(LOT_X) - 6, 24):
                    self.planting.append({'kind': 'sabal-palm', 'at': r4((x, (z0 + z1) / 2)), 'scale': 1.0})
                self.collision.append({'kind': 'kerb', 'line': [r4(p) for p in P] + [r4(P[0])], 'height': 0.15})
                self.places.append({'id': self.place_id(), 'name': name, 'kind': 'parking', 'at': r4((LOT_X + 1.5, (z0 + z1) / 2 + 6)), 'facing': round(PI / 2, 4)})
            elif kind == 'green':
                P, xb = self.strip_lot(z0, z1); poly = [r4(p) for p in P]
                self.lots.append({'id': self.lot_id(), 'poly': poly, 'use': 'other', 'name': name, 'zone': 'fl-waterfront', 'building': None,
                                  'note': 'An open lawn on the bay: banyans and palms, a loop path, the promenade at its foot.'})
                self.ground.append({'kind': 'park', 'poly': poly})
                for i, (fx, fz, k) in enumerate(((0.3, 0.2, 'banyan'), (0.6, 0.45, 'banyan'), (0.35, 0.7, 'live-oak'), (0.7, 0.85, 'banyan'),
                                                 (0.15, 0.5, 'royal-palm'), (0.85, 0.15, 'royal-palm'), (0.5, 0.95, 'sabal-palm'), (0.2, 0.9, 'sabal-palm'))):
                    self.planting.append({'kind': k, 'at': r4((xb + (LOT_X - xb) * fx, z0 + (z1 - z0) * fz)), 'scale': 1.3 if k == 'banyan' else 1.05})
                for i in range(5):
                    self.furniture.append({'kind': 'bench', 'at': r4((xb + 4, z0 + 15 + i * 28)), 'rot': round(PI / 2, 4)})
                self.places.append({'id': self.place_id(), 'name': name, 'kind': 'park', 'at': r4((xb + 8, (z0 + z1) / 2)), 'facing': round(PI / 2, 4)})
            elif kind == 'bayfront-park': self.park(name, z0, z1)
            elif kind == 'museum': self.museum(name, z0, z1)
            elif kind == 'marina': self.marina(name, z0, z1)
            elif kind in ('gate-n', 'gate-s'): self.gate(kind, name, z0, z1)
        # the promenade (the streets kit builds it): marked as pavement, in two lengths either side of the causeway
        for za, zb in ((-1246.0, 344.0), (406.0, 866.0)):
            sea = self.inland(za, zb, 0.4); land = self.inland(za, zb, PROM)
            self.ground.append({'kind': 'pavement', 'poly': [r4(p) for p in sea + land[::-1]],
                                'note': 'The bayfront promenade along the seawall: built by the streets kit (assets/city/streets.js, the shore) — herringbone pavers, a balustrade, acorn lamps, benches, royal palms. Nothing else stands here.'})
        for z in range(-1180, 860, 170):
            if 340 < z < 410: continue
            x = self.coast_x(z) + 5.0
            self.places.append({'id': self.place_id(), 'name': 'The Promenade at %s' % self.promenade_name(z), 'kind': 'viewpoint', 'at': r4((x, z)), 'facing': round(PI / 2, 4)})

    def garden(self, name, xb, back, z0, z1, terrace):
        """The ground behind a bayfront building, down to the promenade: a paved terrace at the building's back (restaurants,
        hotels, the clubs), then a lawn with palms, sea grape and a banyan scattered on it, a path through to the promenade."""
        rng = random.Random(hash_str(name))
        tx = back - (14.0 if terrace else 0.0)
        if terrace:
            self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in [(tx, z0 + 2), (back, z0 + 2), (back, z1 - 2), (tx, z1 - 2)]], 'note': 'the terrace of ' + name})
            for i in range(max(2, int((z1 - z0 - 8) // 7))):
                self.furniture.append({'kind': 'other', 'at': r4((tx + 4 + 6 * (i % 2), z0 + 6 + i * 7)), 'rot': round(PI / 2, 4), 'note': 'terrace table under an umbrella'})
            for zz in (z0 + 3, z1 - 3): self.planting.append({'kind': 'hedge', 'at': r4((tx + 7, zz)), 'scale': 1.0, 'rot': 0.0})
        if tx - xb < 6: return
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in [(xb, z0), (tx, z0), (tx, z1), (xb, z1)]], 'note': 'the lawn from ' + name + ' to the promenade'})
        pz = (z0 + z1) / 2 + rng.uniform(-4, 4)
        self.ground.append({'kind': 'pavement', 'poly': [r4(p) for p in [(xb, pz - 1.5), (tx, pz - 1.5), (tx, pz + 1.5), (xb, pz + 1.5)]], 'note': 'a path to the promenade'})
        n = max(3, int((tx - xb) * (z1 - z0) / 260))
        for _ in range(n):
            x = rng.uniform(xb + 3, tx - 3); z = rng.uniform(z0 + 3, z1 - 3)
            if abs(z - pz) < 4: continue
            k = rng.choices(['royal-palm', 'sabal-palm', 'shrub', 'banyan', 'palm'], [4, 4, 3, 1, 2])[0]
            self.planting.append({'kind': k, 'at': r4((x, z)), 'scale': round(rng.uniform(0.85, 1.25) * (1.4 if k == 'banyan' else 1.0), 2),
                                  **({'note': 'sea grape'} if k == 'shrub' else {})})
        self.furniture.append({'kind': 'bench', 'at': r4((xb + 2.5, pz + 4)), 'rot': round(PI / 2, 4)})

    def promenade_name(self, z):
        for kind, name, z0, z1, _ in STRIP:
            if z0 is not None and z1 is not None and z0 - 3 <= z <= z1 + 3: return name
        a = min(AVENUE_NAME, key=lambda k: abs(k - z)); return AVENUE_NAME[a]

    def park(self, name, z0, z1):
        land = self.inland(z0, z1, PROM + 0.5)
        P = [(LOT_X, z0), (LOT_X, z1)] + land[::-1]
        lid = self.lot_id(); mid = 's05-M%03d' % (len(self.landmarks) + 1)
        self.lots.append({'id': lid, 'poly': [r4(p) for p in P], 'use': 'other', 'name': name, 'zone': 'fl-waterfront', 'site': 'bayfront-park',
                          'building': None, 'landmark': mid,
                          'note': "Bayfront Park: the streets kit's park (a loop path, a bandstand, a fountain, a playground, banyan-like live oaks and palms) round the Pavilion. Left open."})
        self.ground.append({'kind': 'park', 'poly': [r4(p) for p in P], 'site': 'bayfront-park', 'note': 'Bayfront Park: its paths and planting are the streets kit\'s'})
        at = (-1310.0, -760.0)
        self.landmarks.append({'id': mid, 'name': 'Bayfront Pavilion', 'site': 'bayfront-park', 'at': list(at), 'footprint': circle(at, 31.0),
                               'height': 24, 'rot': round(PI / 2, 7), 'lot': lid, 'landmarkKit': 'bayfront-pavilion',
                               'model': 'assets/city/landmarks.js#bayfront-pavilion',
                               'note': 'The open-air concert shell, opening west to its lawn and the bay (the landmarks kit: rot -90 degrees in its own convention).'})
        # the lawn before the shell, the park's edge planting along the Drive
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in [(-1385.0, -820.0), (-1345.0, -820.0), (-1345.0, -700.0), (-1385.0, -700.0)]], 'note': 'the Pavilion lawn'})
        for z in range(z0 + 8, z1 - 4, 14): self.planting.append({'kind': 'royal-palm', 'at': r4((LOT_X - 4.0, z)), 'scale': 1.1})
        for i, (x, z) in enumerate(((-1260, -950), (-1300, -900), (-1250, -860), (-1270, -640), (-1320, -600), (-1255, -560), (-1350, -900), (-1300, -520), (-1360, -560))):
            self.planting.append({'kind': 'banyan' if i % 3 == 0 else 'live-oak', 'at': [x, z], 'scale': 1.4})
        self.furniture.append({'kind': 'fountain', 'at': [-1265.0, -760.0], 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in circle((-1265.0, -760.0), 6.0, 12)], 'top': 0.6})
        for z in (-930, -880, -640, -590):
            self.furniture.append({'kind': 'bench', 'at': [-1240.0, float(z)], 'rot': round(-PI / 2, 4)})
        self.places.append({'id': self.place_id(), 'name': name, 'kind': 'park', 'at': [-1240.0, -760.0], 'facing': round(-PI / 2 + PI, 4)})
        self.places.append({'id': self.place_id(), 'name': 'Bayfront Pavilion', 'kind': 'landmark', 'at': [-1365.0, -760.0], 'facing': round(-PI / 2, 4)})

    def museum(self, name, z0, z1):
        land = self.inland(z0, z1, PROM + 0.5)
        P = [(LOT_X, z0), (LOT_X, z1)] + land[::-1]
        lid = self.lot_id(); mid = 's05-M%03d' % (len(self.landmarks) + 1)
        self.lots.append({'id': lid, 'poly': [r4(p) for p in P], 'use': 'civic', 'name': name, 'zone': 'fl-waterfront', 'building': None, 'landmark': mid,
                          'note': 'The museum in its gardens, its terrace and steps to the lawn and the bay.'})
        fp = [(-1280, -426), (-1280, -354), (-1320, -354), (-1320, -368), (-1328, -368), (-1328, -412), (-1320, -412), (-1320, -426)]
        stand = {'style': 'medrev', 'w': 12, 'd': 6, 'storeys': 4, 'seed': self.seed(), 'variant': 3, 'top': 'mission', 'corner': 'round',
                 'crown': 'crown/campanile', 'faces': ['street', 'side', 'street', 'side'], 'lettering': False}
        self.landmarks.append({'id': mid, 'name': name, 'at': [-1300.0, -390.0], 'footprint': [list(map(float, p)) for p in fp], 'height': 34,
                               'rot': round(PI / 2, 7), 'lot': lid, 'landmarkKit': 'bayfront-museum', 'model': 'assets/city/landmarks.js#bayfront-museum',
                               'spec': stand, 'specAt': [-1320.0, -354.0], 'specRot': round(PI / 2, 7),
                               'note': 'Venetian-Mediterranean mansion facing west over its terrace to the bay. Until the landmarks kit is loaded, spec (a kit building at specAt / specRot) stands in.'})
        self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in [(-1280, -440), (-1232, -440), (-1232, -340), (-1280, -340)]], 'note': 'the museum forecourt on the Drive'})
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in [(-1350, -455), (-1330, -455), (-1330, -325), (-1350, -325)]], 'note': 'the sculpture lawn from the terrace to the promenade'})
        for z in range(-450, -320, 16):
            self.planting.append({'kind': 'royal-palm', 'at': [-1236.0, float(z)], 'scale': 1.15})
        for z in (-440, -340):
            for x in (-1300, -1340):
                self.planting.append({'kind': 'banyan', 'at': [float(x), float(z)], 'scale': 1.3})
        for z in (-420, -390, -360):
            self.furniture.append({'kind': 'statue', 'at': [-1340.0, float(z)], 'rot': round(PI / 2, 4), 'note': 'sculpture on the lawn'})
        self.furniture.append({'kind': 'fountain', 'at': [-1256.0, -390.0], 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in circle((-1256.0, -390.0), 5.0, 12)], 'top': 0.6})
        self.places.append({'id': self.place_id(), 'name': name, 'kind': 'landmark', 'at': [-1240.0, -390.0], 'facing': round(-PI / 2 + PI, 4)})
        self.places.append({'id': self.place_id(), 'name': 'Museum Terrace', 'kind': 'viewpoint', 'at': [-1335.0, -390.0], 'facing': round(-PI / 2, 4)})
        self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'garage', 'below': True, 'lot': lid,
                             'poly': [r4(p) for p in [(-1280, -460), (-1240, -460), (-1240, -320), (-1280, -320)]], 'spaces': 180,
                             'entrance': [-1236.0, -458.0], 'levels': 1, 'note': 'under the forecourt; the ramp from the Drive'})

    def marina(self, name, z0, z1):
        land = self.inland(z0, z1, PROM + 0.5)
        P = [(LOT_X, z0), (LOT_X, z1)] + land[::-1]
        lid = self.lot_id(); mid = 's05-M%03d' % (len(self.landmarks) + 1)
        self.lots.append({'id': lid, 'poly': [r4(p) for p in P], 'use': 'other', 'name': name, 'zone': 'fl-waterfront', 'site': 'bayfront-marina',
                          'building': None, 'landmark': mid,
                          'note': "The marina's shore: its car park and plaza. The piers, slips and boats are the streets kit's (marinas); the yacht club on its jetty is the landmarks kit's."})
        fp = [(-1464, -65), (-1440, -65), (-1440, -53), (-1368, -53), (-1368, -47), (-1440, -47), (-1440, -35), (-1464, -35)]
        self.landmarks.append({'id': mid, 'name': 'Bayfront Marina yacht club', 'site': 'bayfront-marina', 'at': [-1452.0, -50.0],
                               'footprint': [list(map(float, p)) for p in fp], 'height': 18, 'rot': round(PI / 2, 7), 'lot': lid,
                               'landmarkKit': 'yacht-club', 'model': 'assets/city/landmarks.js#yacht-club', 'wet': True,
                               'note': 'The clubhouse stands on piles in the bay at the end of its 72 m jetty; its lot is the marina shore it is reached from.'})
        xb = max(p[0] for p in land)
        park = [(-1300.0, z0 + 6), (-1240.0, z0 + 6), (-1240.0, z1 - 6), (-1300.0, z1 - 6)]
        self.ground.append({'kind': 'parking', 'poly': [r4(p) for p in park]})
        self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in [(xb, -70.0), (-1306.0, -70.0), (-1306.0, -30.0), (xb, -30.0)]], 'note': 'the marina plaza at the head of the jetty'})
        for x in range(int(xb) + 6, -1300, 9):
            for z in (-74.0, -26.0): self.planting.append({'kind': 'royal-palm', 'at': [float(x), z], 'scale': 1.1})
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in [(xb, z0 + 2), (-1306.0, z0 + 2), (-1306.0, -80.0), (xb, -80.0)]], 'note': 'the marina lawn'})
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in [(xb, -20.0), (-1306.0, -20.0), (-1306.0, z1 - 2), (xb, z1 - 2)]], 'note': 'the marina lawn'})
        self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'lot', 'poly': [r4(p) for p in park], 'lot': lid,
                             'spaces': 140, 'entrance': [-1237.0, -40.0], 'levels': 1, 'note': 'the marina car park'})
        for x in range(-1294, -1240, 18):
            for z in (z0 + 30, z1 - 30): self.planting.append({'kind': 'sabal-palm', 'at': [float(x), float(z)], 'scale': 1.0})
        for z in range(z0 + 10, z1 - 4, 14): self.planting.append({'kind': 'royal-palm', 'at': r4((LOT_X - 4.0, z)), 'scale': 1.1})
        for dz in (-12, 12):
            self.furniture.append({'kind': 'other', 'at': r4((xb + 3, -50.0 + dz)), 'rot': round(PI / 2, 4), 'note': 'flag mast'})
        self.furniture.append({'kind': 'kiosk', 'at': [-1320.0, -60.0], 'rot': round(PI / 2, 4), 'note': 'the dockmaster\'s kiosk'})
        self.places.append({'id': self.place_id(), 'name': name, 'kind': 'landmark', 'at': r4((xb + 6, -60.0)), 'facing': round(PI / 2, 4)})
        self.places.append({'id': self.place_id(), 'name': 'Marina Car Park', 'kind': 'parking', 'at': [-1237.0, -40.0], 'facing': round(PI / 2, 4)})

    def gate(self, kind, name, z0, z1):
        """The causeway's gate plazas either side of Broadway's leg to the seawall: royal palms, obelisks, the view out."""
        xs = [LOT_X, -1260.0, -1300.0, -1340.0]
        xw = self.coast_x(370.0) + PROM + 3.0 if kind == 'gate-s' else max(self.coast_x(z) for z in (221.0, 260.0, 300.0, 345.0)) + PROM + 3.0
        if kind == 'gate-n':
            e = lambda x: bw_z(x) - 15.0      # the plaza's edge, clear of the road's corridor (11 m) and its walk
            P = [(xw, z0), (LOT_X, z0), (LOT_X, e(LOT_X)), (xw, e(xw))]
            row = lambda x: e(x) - 5.0; side = -1
        else:
            e = lambda x: bw_z(x) + 15.0
            P = [(LOT_X, z1), (xw, z1), (xw, e(xw)), (LOT_X, e(LOT_X))]
            row = lambda x: e(x) + 5.0; side = 1
        poly = [r4(p) for p in P]
        self.lots.append({'id': self.lot_id(), 'poly': poly, 'use': 'other', 'name': name, 'zone': 'fl-waterfront', 'building': None,
                          'note': 'The causeway gate: a paved plaza and royal palms either side of Broadway where it leaves the city for the bay.'})
        # a paved band 22 m deep along the road (the palms' allée and the obelisks), lawn and scattered palms beyond it
        band = [(LOT_X, e(LOT_X)), (xw, e(xw)), (xw, e(xw) + side * 22), (LOT_X, e(LOT_X) + side * 22)]
        far = [(LOT_X, e(LOT_X) + side * 22), (xw, e(xw) + side * 22)] + ([(xw, z0), (LOT_X, z0)] if kind == 'gate-n' else [(xw, z1), (LOT_X, z1)])
        self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in band], 'note': 'the gate plaza along the causeway'})
        self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in far]})
        rng = random.Random(hash_str(name)); zl = z0 if kind == 'gate-n' else z1
        for _ in range(16):
            x = rng.uniform(xw + 4, LOT_X - 4); zb = e(x) + side * 26; z = rng.uniform(min(zb, zl - side * 3), max(zb, zl - side * 3))
            k = rng.choice(['sabal-palm', 'royal-palm', 'shrub', 'palm'])
            self.planting.append({'kind': k, 'at': r4((x, z)), 'scale': round(rng.uniform(0.9, 1.2), 2)})
        x = LOT_X - 6
        while x > xw + 4:
            self.planting.append({'kind': 'royal-palm', 'at': r4((x, row(x))), 'scale': 1.25}); x -= 10
        x = LOT_X - 10
        while x > xw + 8:
            self.planting.append({'kind': 'royal-palm', 'at': r4((x, row(x) + side * 10)), 'scale': 1.15}); x -= 10
        for xx in (LOT_X - 4, xw + 6):
            self.furniture.append({'kind': 'statue', 'at': r4((xx, row(xx) + side * 1.5)), 'rot': round(PI / 2 if xx < -1300 else -PI / 2, 4),
                                   'note': 'a stone obelisk with a lantern: the causeway gate'})
            self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in circle((xx, row(xx) + side * 1.5), 1.6, 8)], 'top': 9.0})
        for t in (0.3, 0.6):
            xx = LOT_X + (xw - LOT_X) * t
            self.furniture.append({'kind': 'bench', 'at': r4((xx, row(xx) + side * 5)), 'rot': round(0.0 if side < 0 else PI, 4)})
        c = cs.centroid([list(p) for p in P])
        self.places.append({'id': self.place_id(), 'name': name, 'kind': 'viewpoint', 'at': r4((xw + 8, row(xw + 8) + side * 5)), 'facing': round(PI / 2 - side * 0.25, 4)})
        if kind == 'gate-n':
            self.places.append({'id': self.place_id(), 'name': 'The Causeway (Broadway to the bay)', 'kind': 'viewpoint', 'at': r4((LOT_X - 3, row(LOT_X - 3) + 2)), 'facing': round(rot_of(norm((-156.0, 46.0))), 4)})

    def causeway_plaza(self, blk):
        P = [tuple(p) for p in blk['poly']]
        self.reserved.append(P)
        poly = [r4(p) for p in P]
        self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': 'Causeway Plaza', 'building': None,
                          'note': "Broadway's cut corner at Sabal Avenue, between the gateway's twin hotels: a paved plaza with a fountain and palms."})
        self.ground.append({'kind': 'plaza', 'poly': poly})
        c = cs.centroid(blk['poly'])
        self.furniture.append({'kind': 'fountain', 'at': r4(c), 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in circle(c, 3.5, 10)], 'top': 0.6})
        for p in ((-1188.0, 320.0), (-1170.0, 320.0), (-1150.0, 320.0), (-1131.0, 320.0), (-1131.0, 306.0)):
            self.planting.append({'kind': 'royal-palm', 'at': list(p), 'scale': 1.2})
        self.places.append({'id': self.place_id(), 'name': 'Causeway Plaza', 'kind': 'square', 'at': r4((c[0] + 8, c[1] + 4)), 'facing': round(PI / 2, 4)})

    def street_dressing(self, blk):
        col = self.col_of(blk)
        for run in self.runs_of(blk):
            A, B, n, u, L = run['A'], run['B'], run['n'], run['u'], run['L']
            theme = self.theme(blk, run)
            for t in [8 + 30 * i for i in range(int((L - 14) // 30) + 1)]:
                self.furniture.append({'kind': 'streetlight', 'at': r4(add(add(A, mul(u, t)), mul(n, 2.4))), 'rot': round(rot_of(n) + PI, 4)})
            if run['kind'] == 'street' and run['key'] == -12:
                for t in [15 + 12 * i for i in range(int((L - 24) // 12) + 1)]:
                    if abs(((t - 8) % 30) - 15) > 11: continue
                    self.planting.append({'kind': 'royal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.1})
            elif theme in ('brownstone', 'mixed', 'fl-mixed', 'ny'):
                for t in [15 + 12 * i for i in range(int((L - 24) // 12) + 1)]:
                    if abs(((t - 8) % 30) - 15) > 11: continue
                    self.planting.append({'kind': 'street-tree' if col > 1 else 'sabal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            elif run['kind'] == 'avenue' and run['key'] in (338, -718, -190):
                for t in [23 + 30 * i for i in range(int((L - 30) // 30) + 1)]:
                    self.planting.append({'kind': 'sabal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            self.furniture.append({'kind': 'hydrant', 'at': r4(add(add(A, mul(u, 4)), mul(n, 1.2))), 'rot': 0.0})
            if L > 60: self.furniture.append({'kind': 'bin', 'at': r4(add(add(A, mul(u, L / 2 + 3)), mul(n, 1.4))), 'rot': 0.0})
            if run['kind'] in ('avenue', 'broadway'):
                for p in (add(add(A, mul(u, 1.5)), mul(n, 1.5)), add(add(B, mul(u, -1.5)), mul(n, 1.5))):
                    self.furniture.append({'kind': 'traffic-light', 'at': r4(p), 'rot': round(rot_of(n) + PI, 4)})
            if run['kind'] == 'avenue' and run['key'] in (338, -718, -190) and L > 60 and n[1] < 0:
                p = add(add(A, mul(u, L * 0.35)), mul(n, 2.0))
                self.furniture.append({'kind': 'bus-stop', 'at': r4(p), 'rot': round(rot_of(n) + PI, 4)})
                k = round((A[0] - 5.55) / 102.0) + (1 if u[0] < 0 else 0)
                self.places.append({'id': self.place_id(), 'name': '%s at %s' % (AVENUE_NAME[run['key']], STREET_NAME.get(k, '1st Street')),
                                    'kind': 'stop', 'at': r4(add(p, mul(n, 1.0))), 'facing': round(rot_of(n) + PI, 4)})
            if theme == 'brownstone' and run['kind'] == 'street':
                a = add(add(A, mul(u, 10)), mul(n, 5.5)); b = add(add(B, mul(u, -10)), mul(n, 5.5))
                self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'street', 'line': [r4(a), r4(b)],
                                     'spaces': int((L - 20) / 6.5), 'entrance': r4(a), 'levels': 1})
        # the drive's bayfront side: royal palms and lights along the strip's kerb
    def drive_dressing(self):
        for z in range(-1238, 862, 12):
            if 300 <= z <= 345: continue
            if (z + 1238) % 36 == 0: self.furniture.append({'kind': 'streetlight', 'at': [-1225.0, float(z)], 'rot': round(PI / 2 + PI, 4)})
            else: self.planting.append({'kind': 'royal-palm', 'at': [-1224.6, float(z)], 'scale': 1.1})

    def name_lots(self):
        used = set()
        for b in self.bld:
            lot = b['lot']; sp = lot['building']['spec']
            if b.get('named'): continue
            for i, (use, name) in enumerate(NAMES):
                if i in used or lot['use'] != use: continue
                if use in ('hotel', 'office', 'apartments') and sp['storeys'] < 6: continue
                if use == 'warehouse' and sp['style'] != 'castiron': continue
                if use == 'restaurant' and 'street' not in (sp['faces'][1], sp['faces'][3]): continue
                lot['name'] = name; used.add(i)
                kind = {'hotel': 'landmark', 'restaurant': 'restaurant', 'shop': 'shop', 'office': 'work', 'warehouse': 'work', 'apartments': 'home'}[use]
                fm = add(b['O'], mul(b['u'], b['W'] / 2))
                self.places.append({'id': self.place_id(), 'name': name, 'kind': kind, 'at': r4(add(fm, mul(b['n'], 3.2))), 'facing': round(rot_of(b['n']) + PI, 4)})
                break
        # two garages: a cast-iron loft each side of Broadway, in the inland columns
        for half, gname in ((lambda z: z < 74, 'Bayside Garage'), (lambda z: z > 300, 'Sabal Avenue Garage')):
            lofts = [b for b in self.bld if b['des']['style'] == 'castiron' and b['run']['kind'] == 'street' and not b['lot'].get('name')
                     and half(b['O'][1]) and b['O'][0] > -1030]
            if not lofts: continue
            g = max(lofts, key=lambda b: (b['W'] * b['D'], -b['lot']['building']['spec']['seed']))
            g['lot']['use'] = 'garage'; g['lot']['name'] = gname; sp = g['lot']['building']['spec']
            ent = add(add(g['O'], mul(g['u'], g['W'] / 2)), mul(g['n'], 2.5))
            self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'garage', 'poly': g['lot']['poly'], 'lot': g['lot']['id'],
                                 'spaces': int(g['W'] * g['D'] / 30 * sp['storeys']), 'entrance': r4(ent), 'levels': sp['storeys']})
            self.places.append({'id': self.place_id(), 'name': gname, 'kind': 'parking', 'at': r4(ent), 'facing': round(rot_of(g['n']) + PI, 4)})
        # condos on the Drive park below
        for b in self.bld:
            sp = b['lot']['building']['spec']
            if sp['style'] == 'condo' and sp['storeys'] >= 8:
                ent = add(add(b['O'], mul(b['u'], b['W'] - 3)), mul(b['n'], 1.5))
                self.parking.append({'id': 's05-K%03d' % (len(self.parking) + 1), 'kind': 'garage', 'below': True, 'lot': b['lot']['id'],
                                     'poly': b['lot']['poly'], 'spaces': int(b['W'] * b['D'] / 30), 'entrance': r4(ent), 'levels': 1,
                                     'note': "the condo's own parking under its podium"})

    def build(self):
        blocks = [b for b in self.d['blocks'] if b['district'] == 'dt-bayside']
        for blk in blocks:
            if blk['id'] == CAUSEWAY_PLAZA_BLOCK: self.causeway_plaza(blk)
        for blk in sorted(blocks, key=lambda b: (cs.centroid(b['poly'])[1], cs.centroid(b['poly'])[0])):
            if blk['id'] == CAUSEWAY_PLAZA_BLOCK: self.street_dressing(blk); continue
            rng = random.Random(hash_str(blk['id']))
            for run in self.runs_of(blk): self.place_run(blk, run, rng)
            self.street_dressing(blk)
        self.bayfront(); self.drive_dressing()
        self.faces(); self.name_lots()
        gwn = [b for b in self.bld if b['des'] is not None and b['des'].get('crown') == 'crown/campanile' and b['lot'].get('block')]
        for i, b in enumerate(gwn):
            b['lot']['name'] = ['The Causeway Hotel', 'Hotel Sabal Gate'][i % 2]; b['lot']['use'] = 'hotel'
            fm = add(b['O'], mul(b['u'], b['W'] / 2))
            self.places.append({'id': self.place_id(), 'name': b['lot']['name'], 'kind': 'landmark', 'at': r4(add(fm, mul(b['n'], 3.2))), 'facing': round(rot_of(b['n']) + PI, 4)})
        return {'format': 'midtown-city-section', 'version': 1.1, 'id': SID, 'name': 'Bayside and the Bayfront',
                'note': 'Written by tools/sections/s05.py from the approved map and its design tables; regenerate rather than edit by hand. '
                        'The promenade, Bayfront Park, the museum and the marina are the streets and landmarks kits\' (marked as ground, '
                        'lots left open); the Pavilion, the Museum and the yacht club are landmarks.',
                'districts': ['dt-bayside', 'bayfront'], 'author': 'section 5 helper (Claude)', 'made': MADE, 'status': 'done',
                'lots': self.lots, 'rules': [], 'landmarks': self.landmarks, 'ground': self.ground, 'furniture': self.furniture,
                'planting': self.planting, 'places': self.places, 'parking': self.parking, 'collision': self.collision}

def main():
    S = Section().build()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(S, f, indent=1, ensure_ascii=False)
    built = [l for l in S['lots'] if l.get('building')]; by = {}; st = {}
    for l in built:
        sp = l['building']['spec']; by[sp['style']] = by.get(sp['style'], 0) + 1
        k = '%d-%d' % ((sp['storeys'] - 1) // 4 * 4 + 1, (sp['storeys'] - 1) // 4 * 4 + 4); st[k] = st.get(k, 0) + 1
    inst = sum(cs.instances(l['building']['spec']) for l in built)
    print('wrote', os.path.relpath(OUT, ROOT))
    print('lots %d (buildings %d, open %d); by style %s; storeys %s; max %d; kit instances ~%d; landmarks %d; places %d; parking %d; furniture %d; planting %d'
          % (len(S['lots']), len(built), len(S['lots']) - len(built), dict(sorted(by.items())), dict(sorted(st.items(), key=lambda kv: int(kv[0].split('-')[0]))),
             max(l['building']['spec']['storeys'] for l in built), inst, len(S['landmarks']), len(S['places']), len(S['parking']), len(S['furniture']), len(S['planting'])))

if __name__ == '__main__':
    main()
