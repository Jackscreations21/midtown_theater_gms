"""SECTION 7, EASTSIDE SOUTH (2026-12-22): writes assets/city/sections/s07-eastside-south.json from the approved map and
the design tables below. Stdlib only, deterministic: the same tables always write the same file.

  python -I tools/sections/s07.py
  python -I tools/city-section.py check assets/city/sections/s07-eastside-south.json

Eastside south (Curtain Avenue to Hibiscus Avenue, 16th Street to the railway's edge at 27th Street; zone
downtown-midrise, every block's band 6-16 storeys) is downtown's residential quarter, New York style: pre-war apartment
houses with doorman's canopies on the avenues (Sabal Avenue the grand one), tenement and brownstone side streets with
stoops and fire escapes, corner shops, bars and laundries at the ground, cast-iron lofts turned flats toward the railway.
Heights ease down southward to Hibiscus Avenue, where downtown ends and the Florida city begins: there Mediterranean
revival and Sarasota-modern apartment blocks (styleOverride, with a note) mix in, and the change is graded through the
southern row's side streets. The east columns step down toward the railway.

Set pieces (the landmarks kit has none in this section's bounds, so they are kit buildings on named lots): St. Agnes
Church (Mediterranean revival with a campanile, behind a forecourt), Engine Company 22's firehouse, P.S. 61 and its
schoolyard, the Ninth Precinct, Sabal Square (a half-block park), a community garden and a playground by the railway.

How a block is built is section 4's method (tools/sections/s04.py): every block edge on a road is a RUN; avenue runs take
the corners, street runs fill the rest, in whole 6 m bays; each run has a THEME from the road it faces; faces come
afterwards from the geometry (party where a neighbour covers a side, street where a side is on a road).
"""
import importlib.util, json, math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's07-eastside-south'
PRE = 's07'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
BAY = 6.0
PI = math.pi

# ------------------------------------------------------------------ the design tables
STREET_NAME = {4: '16th Street', 5: '17th Street', 6: '18th Street', 7: '19th Street', 8: '20th Street', 9: '21st Street',
               10: '22nd Street', 11: '23rd Street', 12: '24th Street', 13: '25th Street', 14: '26th Street', 15: '27th Street',
               16: 'Orange Boulevard'}
AVENUE_NAME = {74: 'Curtain Avenue', 338: 'Sabal Avenue', 602: 'Courthouse Avenue', 866: 'Hibiscus Avenue'}
# a run facing a numbered street k, by block row (1: z 89-323, 2: z 353-587, 3: z 617-851)
STREET_THEME = {
    4: {1: 'tenement', 2: 'mixed', 3: 'mixed'},
    5: {1: 'tenement', 2: 'brownstone', 3: 'mixed'},
    6: {1: 'mixed', 2: 'tenement', 3: 'south'},
    7: {1: 'brownstone', 2: 'brownstone', 3: 'brownstone'},
    8: {1: 'tenement', 2: 'mixed', 3: 'south'},
    9: {1: 'mixed', 2: 'brownstone', 3: 'mixed'},
    10: {1: 'tenement', 2: 'tenement', 3: 'south'},
    11: {1: 'brownstone', 2: 'mixed', 3: 'south'},
    12: {1: 'tenement', 2: 'mixed', 3: 'south'},
    13: {1: 'loft', 2: 'tenement', 3: 'mixed'},
    14: {1: 'loft', 2: 'loft', 3: 'south'},
    15: {1: 'loft', 2: 'loft', 3: 'south'},
    16: {1: 'rail', 2: 'rail', 3: 'rail'},
}
AVENUE_THEME = {74: 'curtain', 338: 'sabal', 602: 'courthouse', 866: 'hibiscus'}
STREET_BASE = {1: 6, 2: 5, 3: 4}
AVENUE_BASE = {74: 8, 338: 10, 602: 7, 866: 5}
# two slender pre-war accents on Sabal Avenue's corners (setbacks come automatically from 14 storeys)
ACCENT = {'block-7-1s': 16, 'block-11-2s': 15}

STYLE_CORNERS = {'tenement': ['chamfer', 'round', 'square', 'chamfer'], 'castiron': ['square', 'chamfer'], 'medrev': ['round', 'chamfer', 'square'],
                 'prewar': ['round', 'chamfer', 'square', 'round'], 'brownstone': ['square'], 'modern': ['square', 'round'],
                 'condo': ['round', 'round', 'square']}
STYLE_TOPS = {'tenement': ['cornice', 'cornice', 'plaque', 'parapet'], 'castiron': ['cornice', 'pediment', 'cornice'],
              'medrev': ['eave', 'mission', 'coping', 'eave'], 'prewar': ['cornice', 'balustrade', 'cornice', 'terrace'],
              'brownstone': ['cornice', 'cornice', 'mansard'], 'modern': ['fascia', 'slab'], 'condo': ['flat', 'wave']}
PALETTES = {'tenement': 5, 'castiron': 5, 'medrev': 5, 'prewar': 5, 'brownstone': 4, 'modern': 4, 'condo': 5}
STOREY_RANGE = {'tenement': (4, 7), 'castiron': (4, 8), 'medrev': (3, 6), 'prewar': (7, 16), 'brownstone': (3, 5),
                'modern': (3, 5), 'condo': (6, 9)}
OVERRIDE = {'medrev': 'Florida boom-time Mediterranean revival where downtown meets the Florida city at Hibiscus Avenue (the brief asks for the change of character to be gradual).',
            'modern': 'A Sarasota School apartment block, part of the brief\'s gradual change of character toward Hibiscus Avenue and the Florida city.',
            'condo': 'A low pastel Gulf-coast apartment block on Hibiscus Avenue, where downtown ends and the Florida city begins.'}

# per theme: (style, weight, width range in bays, depth range in bays)
MIX = {
    'tenement': [('tenement', 7, (3, 5), (4, 6)), ('castiron', 1, (3, 5), (5, 6)), ('brownstone', 1, (2, 3), (3, 4)), ('prewar', 1, (4, 5), (5, 6))],
    'mixed':    [('tenement', 4, (3, 4), (4, 5)), ('brownstone', 3, (2, 3), (3, 4)), ('castiron', 1, (3, 5), (5, 6)), ('prewar', 1, (4, 5), (5, 6))],
    'south':    [('tenement', 3, (3, 4), (4, 5)), ('brownstone', 2, (2, 3), (3, 4)), ('medrev', 2, (2, 4), (3, 5)), ('modern', 1, (3, 4), (3, 4))],
    'loft':     [('castiron', 6, (4, 6), (5, 7)), ('tenement', 3, (3, 4), (4, 6)), ('prewar', 1, (4, 5), (5, 6))],
    'rail':     [('castiron', 5, (4, 6), (5, 7)), ('tenement', 2, (3, 4), (4, 5))],
    'brownstone': [('brownstone', 1, (2, 3), (3, 4))],
}
ODD_IN_ROW = [('tenement', 3, (3, 4), (4, 5)), ('prewar', 1, (4, 5), (5, 6)), ('castiron', 1, (3, 4), (5, 5))]
ODD_IN_ROW_SOUTH = [('tenement', 2, (3, 4), (4, 5)), ('medrev', 2, (2, 3), (3, 4)), ('modern', 1, (3, 3), (3, 4))]
AVENUE_CORNER = {
    'curtain':    [('prewar', 3, (5, 7), (5, 7)), ('tenement', 2, (4, 5), (5, 6)), ('castiron', 2, (4, 6), (5, 7))],
    'sabal':      [('prewar', 6, (5, 7), (5, 7)), ('tenement', 1, (4, 5), (5, 6))],
    'courthouse': [('prewar', 3, (5, 6), (5, 6)), ('tenement', 3, (4, 5), (5, 6)), ('castiron', 1, (4, 5), (5, 6))],
    'hibiscus':   [('medrev', 3, (4, 6), (5, 6)), ('modern', 2, (4, 6), (4, 5)), ('condo', 1, (5, 6), (5, 6)), ('tenement', 1, (4, 5), (4, 5))],
}
AVENUE_MID = {
    'curtain':    [('tenement', 3, (3, 4), (4, 6)), ('prewar', 2, (4, 5), (5, 6)), ('castiron', 1, (3, 5), (5, 6))],
    'sabal':      [('prewar', 3, (4, 6), (5, 6)), ('tenement', 2, (3, 4), (4, 6))],
    'courthouse': [('tenement', 3, (3, 4), (4, 5)), ('prewar', 2, (4, 5), (5, 6)), ('brownstone', 1, (2, 3), (3, 4))],
    'hibiscus':   [('medrev', 3, (3, 5), (4, 5)), ('modern', 2, (3, 5), (3, 5)), ('tenement', 1, (3, 4), (4, 5))],
}
USES = {'tenement': ['apartments', 'mixed', 'mixed', 'apartments', 'shop', 'restaurant'], 'castiron': ['apartments', 'mixed', 'warehouse', 'apartments'],
        'medrev': ['apartments', 'mixed', 'apartments', 'shop'], 'prewar': ['apartments', 'apartments', 'apartments', 'hotel'],
        'brownstone': ['townhouse'], 'modern': ['apartments'], 'condo': ['apartments']}
NAMES = [('shop', 'Lucky Star Laundromat'), ('shop', 'Hibiscus Wash & Fold'), ('shop', "Rosa's Bodega"), ('shop', 'Eastside Deli'),
         ('shop', 'Mancini Bakery'), ('shop', 'Twenty-Second Street Pharmacy'), ('shop', 'Corner Cleaners'), ('shop', 'Sabal Hardware'),
         ('restaurant', "Kowalski's Tavern"), ('restaurant', 'The Rail Yard Bar'), ("restaurant", "O'Dwyer's"), ('restaurant', 'Sabal Diner'),
         ('restaurant', 'Pho Saigon Kitchen'), ('restaurant', "Abuela's Cafe"), ('restaurant', 'The Hibiscus Room'),
         ('hotel', 'Hotel Sabal Arms'), ('hotel', 'The Eastside Residence Hotel'),
         ('apartments', 'The Belmore'), ('apartments', 'The Wyndcliff'), ('apartments', 'The Hartley Arms'), ('apartments', 'The Kenmore'),
         ('apartments', 'Sabal Court'), ('apartments', 'The Ashby'), ('apartments', 'The Alcazar'), ('apartments', 'Casa del Sol'),
         ('apartments', 'The Lido Apartments'), ('apartments', 'The Gulfview'), ('warehouse', 'Seaboard Lofts'), ('warehouse', 'Orange Crate Lofts')]
OPEN_P = 0.30
OPEN_KINDS = ['garden', 'parking', 'playground', 'parking']

# set pieces: block, side (the face's outward normal), where along the run (bays from its start), size, setback, lot depth
SPECIALS = [
    {'key': 'church', 'block': 'block-8-2s', 'side': (-1, 0), 'i0': 16, 'w': 5, 'd': 8, 'setback': 9.0, 'D': 66.0,
     'name': 'St. Agnes Church', 'use': 'church', 'place': 'landmark',
     'des': {'style': 'medrev', 'storeys': 3, 'variant': 4, 'top': 'mission', 'corner': 'square', 'crown': 'crown/campanile'}, 'seed': 3,
     'note': 'The parish church: Mediterranean revival with a campanile, behind a forecourt of palms on 20th Street.'},
    {'key': 'firehouse', 'block': 'block-11-1s', 'side': (1, 0), 'i0': 17, 'w': 3, 'd': 5, 'setback': 0.0, 'D': 30.0,
     'name': 'Engine Company 22', 'use': 'civic', 'place': 'civic',
     'des': {'style': 'castiron', 'storeys': 3, 'variant': 2, 'top': 'pediment', 'corner': 'square', 'crown': False}, 'front': 'back',
     'note': "The neighbourhood firehouse on 24th Street: a three-storey cast-iron front over its engine doors (its front is given as 'back' on purpose: the kit's castiron puts loading doors, the engine doors here, only on a back face; a street face is all shopfronts)."},
    {'key': 'school', 'block': 'block-10-3s', 'side': (-1, 0), 'i0': 9, 'w': 10, 'd': 5, 'setback': 0.0, 'D': 36.0,
     'name': 'P.S. 61 Gulf Coast School', 'use': 'school', 'place': 'civic',
     'des': {'style': 'prewar', 'storeys': 5, 'variant': 1, 'top': 'balustrade', 'corner': 'square', 'crown': False},
     'note': 'A five-storey public school of brick and limestone; its schoolyard is the lot to the north.'},
    {'key': 'schoolyard', 'block': 'block-10-3s', 'side': (-1, 0), 'i0': 19, 'w': 8, 'D': 42.0, 'open': 'yard',
     'name': 'P.S. 61 Schoolyard'},
    {'key': 'precinct', 'block': 'block-12-2s', 'side': (0, 1), 'i0': 4, 'w': 6, 'd': 6, 'setback': 0.0, 'D': 36.0,
     'name': 'Ninth Precinct', 'use': 'civic', 'place': 'civic',
     'des': {'style': 'prewar', 'storeys': 7, 'variant': 0, 'top': 'cornice', 'corner': 'square', 'crown': False},
     'note': 'The station house on Courthouse Avenue.'},
    {'key': 'garden', 'block': 'block-13-3s', 'side': (-1, 0), 'i0': 21, 'w': 5, 'D': 42.0, 'open': 'community',
     'name': 'Twenty-Fifth Street Community Garden'},
    {'key': 'playground', 'block': 'block-15-2s', 'side': (1, 0), 'i0': 12, 'w': 7, 'D': 42.0, 'open': 'playground',
     'name': 'Rail Yard Playground'},
]
PARK = {'block': 'block-7-2s', 'z0': 353.0, 'z1': 467.0, 'name': 'Sabal Square'}

# ------------------------------------------------------------------ geometry
def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def mul(a, s): return (a[0] * s, a[1] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def norm(a): l = math.hypot(*a); return (a[0] / l, a[1] / l)
def r4(p): return [round(p[0], 3), round(p[1], 3)]
def rect(O, u, n, W, D): return [O, add(O, mul(u, W)), add(add(O, mul(u, W)), mul(n, -D)), add(O, mul(n, -D))]
def box(x0, z0, x1, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
def inside_tol(p, P, tol=0.05): return cs.inside(list(p), P) or cs.ring_dist(list(p), P) <= tol
def poly_overlap(A, B): return cs.polys_overlap([list(p) for p in A], [list(p) for p in B])
def rot_of(n): return math.atan2(-n[0], -n[1])
def hash_str(s):
    h = 2166136261
    for ch in s.encode(): h = ((h ^ ch) * 16777619) & 0xffffffff
    return h

# ------------------------------------------------------------------ the builder
class Section:
    def __init__(self):
        self.d = cs.load_map()
        self.lots, self.landmarks, self.ground, self.furniture, self.planting = [], [], [], [], []
        self.places, self.parking, self.collision = [], [], []
        self.reserved, self.placed, self.bld = [], [], []
        self.nseed = 7001; self.open_i = 0
        self.clear = []                     # kerb stretches kept free of street trees (engine doors, the church's forecourt gate)

    def seed(self): self.nseed += 37; return self.nseed
    def lot_id(self): return '%s-L%03d' % (PRE, len(self.lots) + 1)
    def place_id(self): return '%s-P%03d' % (PRE, len(self.places) + 1)
    def add_place(self, name, kind, at, facing):
        self.places.append({'id': self.place_id(), 'name': name, 'kind': kind, 'at': r4(at), 'facing': round(facing, 4)})
    def row_of(self, blk):
        z = cs.centroid(blk['poly'])[1]; return 1 if z < 338 else 2 if z < 602 else 3
    def col_of(self, blk): return int(blk['id'].split('-')[1])

    def runs_of(self, blk):
        """Every block edge on a road: A -> B along u = (-nz, nx), n outward. Avenues first, then streets."""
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
            else: kind, key = 'avenue', round(a[1] + n[1] * 15)
            out.append({'A': a, 'B': b, 'n': n, 'u': u, 'L': L, 'kind': kind, 'key': key})
        return sorted(out, key=lambda r: 0 if r['kind'] == 'avenue' else 1)

    def slot_ok(self, blk, R):
        if not all(inside_tol(p, blk['poly']) for p in R): return False
        if any(poly_overlap(R, Q) for Q in self.reserved): return False
        bb = cs.bbox([list(p) for p in R])
        return not any(cs.bb_overlap(bb, qb, -0.05) and poly_overlap(R, Q) for Q, qb in self.placed)

    def theme(self, blk, run):
        if run['kind'] == 'avenue': return AVENUE_THEME[run['key']]
        return STREET_THEME.get(run['key'], {}).get(self.row_of(blk), 'mixed')

    def base_storeys(self, blk, run):
        row = self.row_of(blk); col = self.col_of(blk)
        b = AVENUE_BASE[run['key']] if run['kind'] == 'avenue' else STREET_BASE[row]
        if col >= 13: b -= 1                                # stepping down toward the railway
        if col >= 14: b -= 1
        if run['kind'] == 'street' and run['key'] == 16: b -= 1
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

    def design(self, rng, st, base, corner, prev):
        style, _, _, (d0, d1) = st
        lo, hi = STOREY_RANGE[style]
        if style == 'prewar': s = base + rng.randint(0, 2)
        elif style == 'brownstone': s = base - 1 + rng.randint(0, 1)
        else: s = base + rng.randint(-1, 1)
        des = {'style': style, 'd': rng.randint(d0, d1), 'storeys': max(lo, min(hi, s)),
               'variant': self.variant(style, rng, prev), 'top': rng.choice(STYLE_TOPS[style]),
               'corner': rng.choice(STYLE_CORNERS[style]), 'cornerLot': corner, 'crown': False}
        if style == 'medrev' and des['storeys'] >= 3 and rng.random() < 0.4: des['crown'] = 'crown/tile-hip'
        if style == 'prewar' and des['storeys'] >= 11 and rng.random() < 0.3: des['crown'] = 'crown/prewar-penthouse'
        return des

    def fit(self, w, rem, cap):
        w = max(2, min(w, rem))
        if rem - w == 1: w = w + 1 if w + 1 <= max(cap, 3) else w - 1
        if w < 2 or rem - w == 1: w = rem
        return w

    def plan_interval(self, rng, theme, m, base, prev):
        out = []
        if theme in AVENUE_CORNER:
            cm, mm = AVENUE_CORNER[theme], AVENUE_MID[theme]
            if m <= 7:
                st = self.pick(rng, cm); return [(m, self.design(rng, st, base, True, prev))]
            a, b = self.pick(rng, cm), self.pick(rng, cm)
            if b[0] == a[0] and rng.random() < 0.5: b = self.pick(rng, cm, avoid=a[0])
            wa = min(rng.randint(*a[2]), m - 2); wb = min(rng.randint(*b[2]), m - wa)
            mid = m - wa - wb
            if mid == 1: wa += 1; mid = 0
            seq = [(wa, a, True)]
            while mid > 0:
                st = self.pick(rng, mm, avoid=seq[-1][1][0] if rng.random() < 0.5 else None)
                w = self.fit(rng.randint(*st[2]), mid, st[2][1]); seq.append((w, st, False)); mid -= w
            if wb >= 2: seq.append((wb, b, True))
            elif wb == 1: seq[-1] = (seq[-1][0] + 1, seq[-1][1], seq[-1][2])
            for w, st, corner in seq:
                out.append((w, self.design(rng, st, base + (1 if corner else 0), corner, prev)))
                prev = (out[-1][1]['style'], out[-1][1]['variant'])
            return out
        rem, mix = m, MIX[theme]
        while rem > 0:
            rowp = {'brownstone': 1.0, 'mixed': 0.3, 'south': 0.2}.get(theme, 0.0)
            if rowp and rng.random() < rowp:
                n = rng.randint(3, 7) if theme == 'brownstone' else rng.randint(2, 4)
                w = 2 if rng.random() < 0.65 else 3
                n = min(n, rem // w)
                if n >= 2:
                    var = self.variant('brownstone', rng, prev); top = rng.choice(STYLE_TOPS['brownstone'])
                    st = max(3, min(5, base - 1 + rng.choice([0, 0, 1]))); dd = rng.choice([3, 4, 4])
                    for _ in range(n):
                        out.append((w, {'style': 'brownstone', 'd': dd, 'storeys': st, 'variant': var, 'top': top, 'corner': 'square', 'row': True, 'crown': False}))
                    rem -= n * w; prev = ('brownstone', var)
                    if rem <= 0: break
                    if rem == 1: lw, ld = out[-1]; out[-1] = (lw + 1, ld); break
                    odd = self.pick(rng, ODD_IN_ROW_SOUTH if theme == 'south' else ODD_IN_ROW)
                    w2 = self.fit(rng.randint(*odd[2]), rem, odd[2][1])
                    out.append((w2, self.design(rng, odd, base + 1, False, prev))); rem -= w2
                    prev = (out[-1][1]['style'], out[-1][1]['variant'])
                    continue
            st = self.pick(rng, mix, avoid=prev[0] if prev and rng.random() < 0.5 else None)
            w = self.fit(rng.randint(*st[2]), rem, st[2][1])
            out.append((w, self.design(rng, st, base, False, prev))); rem -= w
            prev = (out[-1][1]['style'], out[-1][1]['variant'])
        return out

    def place_run(self, blk, run, rng):
        theme = self.theme(blk, run); base = self.base_storeys(blk, run)
        nb = int(math.floor(run['L'] / BAY + 1e-6))
        if run['kind'] == 'street': depths = [42.0, 36.0, 30.0, 24.0, 18.0, 12.0]
        else: depths = [rng.choice([36.0, 42.0]), 30.0, 24.0, 18.0, 12.0]
        covered, prev = set(), None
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
                plan = self.plan_interval(rng, theme, len(iv), base, prev)
                open_at = -1
                if run['kind'] == 'street' and theme != 'brownstone' and len(iv) >= 16 and rng.random() < OPEN_P:
                    cand = [j for j in range(1, len(plan) - 1) if not plan[j][1].get('row') and plan[j][0] >= 3]
                    if cand: open_at = rng.choice(cand)
                s = iv[0]
                for j, (w, des) in enumerate(plan):
                    O = add(run['A'], mul(run['u'], s * BAY)); R = rect(O, run['u'], run['n'], w * BAY, D)
                    self.placed.append((R, cs.bbox([list(p) for p in R])))
                    if j == open_at: self.open_lot(blk, run, R, w, D, OPEN_KINDS[self.open_i % len(OPEN_KINDS)] if self.col_of(blk) < 13 else 'parking')
                    else: self.add_building(blk, run, R, O, w, D, des)
                    s += w; prev = (des['style'], des['variant'])
                covered.update(iv)

    def open_lot(self, blk, run, R, w, D, kind, name=None):
        self.open_i += 1
        poly = [r4(p) for p in R]; street = STREET_NAME.get(run['key'], AVENUE_NAME.get(run['key'], 'Eastside'))
        u, n = run['u'], run['n']
        front_mid = mul(add(R[0], R[1]), 0.5)
        def at(fx, fz): return add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), fz))
        if kind == 'parking':
            name = name or '%s Car Park' % street
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'parking', 'poly': poly})
            ent = add(front_mid, mul(n, 2.5))
            self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'lot', 'poly': poly,
                                 'spaces': int(w * BAY * D / 28), 'entrance': r4(ent), 'levels': 1, 'lot': self.lots[-1]['id']})
            self.add_place(name, 'parking', ent, rot_of(n) + PI)
            self.collision.append({'kind': 'fence', 'line': [r4(R[1]), r4(R[2]), r4(R[3]), r4(R[0])], 'height': 1.2})
            for fx in (0.15, 0.85): self.planting.append({'kind': 'shrub', 'at': r4(at(fx, 0.06)), 'scale': 1.0})
        elif kind in ('garden', 'community'):
            name = name or 'Garden on %s' % street
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'park', 'poly': poly})
            if kind == 'community':
                for i in range(4):
                    for fx in (0.3, 0.7):
                        self.planting.append({'kind': 'flowerbed', 'at': r4(at(fx, 0.2 + 0.18 * i)), 'scale': 1.2})
                for fz, k in ((0.15, 'live-oak'), (0.9, 'banyan')): self.planting.append({'kind': k, 'at': r4(at(0.5, fz)), 'scale': 1.0})
                self.furniture.append({'kind': 'other', 'at': r4(at(0.85, 0.85)), 'rot': round(rot_of(n), 4), 'note': 'garden shed and water butt'})
            else:
                for fx, fz, k in ((0.3, 0.35, 'oak'), (0.7, 0.55, 'live-oak'), (0.45, 0.8, 'live-oak')):
                    self.planting.append({'kind': k, 'at': r4(at(fx, fz)), 'scale': 1.0})
            for fx in (0.25, 0.75):
                self.furniture.append({'kind': 'bench', 'at': r4(at(fx, 0.12)), 'rot': round(rot_of(n), 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[0]), r4(at(0.4, 0))], 'height': 1.0})
            self.collision.append({'kind': 'fence', 'line': [r4(at(0.6, 0)), r4(R[1])], 'height': 1.0})
            self.add_place(name, 'park', at(0.5, 0.4), rot_of(n))
        elif kind in ('playground', 'yard'):
            name = name or 'Playground on %s' % street
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'school' if kind == 'yard' else 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'plaza', 'poly': poly})
            court = [at(0.15, 0.3), at(0.85, 0.3), at(0.85, 0.85), at(0.15, 0.85)]
            self.ground.append({'kind': 'field', 'poly': [r4(p) for p in court], 'note': 'basketball and handball courts'})
            self.furniture.append({'kind': 'other', 'at': r4(at(0.5, 0.15)), 'rot': round(rot_of(n), 4), 'note': 'climbing frame and swings'})
            for fx in (0.08, 0.92):
                self.planting.append({'kind': 'live-oak', 'at': r4(at(fx, 0.1)), 'scale': 1.0})
                self.furniture.append({'kind': 'bench', 'at': r4(at(fx, 0.5)), 'rot': round(rot_of(u) if fx < 0.5 else rot_of(mul(u, -1)), 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(at(0.55, 0)), r4(R[1]), r4(R[2]), r4(R[3]), r4(R[0]), r4(at(0.45, 0))], 'height': 3.0})
            self.add_place(name, 'park', at(0.5, 0.2), rot_of(n))

    def add_building(self, blk, run, R, O, w, D, des, name=None, use=None, note=None):
        d = max(2, min(des['d'], int(D // BAY + 1e-6)))
        spec = {'style': des['style'], 'w': w, 'd': d, 'storeys': des['storeys'], 'seed': des.get('seed') or self.seed(), 'faces': None,
                'variant': des['variant'], 'top': des['top'], 'lettering': False}
        if des.get('corner'): spec['corner'] = des['corner']
        if 'crown' in des: spec['crown'] = des['crown']
        use = use or random.Random(spec['seed']).choice(USES[des['style']])
        lot = {'id': self.lot_id(), 'block': blk['id'], 'poly': [r4(p) for p in R], 'use': use}
        if name: lot['name'] = name
        if des['style'] in OVERRIDE: lot['styleOverride'] = True; lot['note'] = OVERRIDE[des['style']]
        if note: lot['note'] = (lot.get('note', '') + ' ' + note).strip()
        lot['building'] = {'spec': spec, 'at': r4(O), 'rot': round(rot_of(run['n']), 7)}
        self.lots.append(lot)
        self.bld.append({'lot': lot, 'O': O, 'u': run['u'], 'n': run['n'], 'W': w * BAY, 'D': d * BAY, 'run': run, 'des': des, 'blk': blk})
        return self.bld[-1]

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
                if k == 2: fl.append('party' if frac >= 0.6 else ('street' if onroad else 'back'))
                else: fl.append('party' if frac >= 0.45 else ('street' if onroad else 'side'))
            if b.get('front'): fl[0] = b['front']
            spec = b['lot']['building']['spec']; spec['faces'] = fl
            if fl[1] == 'party' and fl[3] == 'party' and fl[2] in ('party', 'back'): spec.pop('corner', None)
            b['faces'] = fl

    # ---------------------------------------------------------------- the set pieces
    def run_for(self, blk, side):
        return next(r for r in self.runs_of(blk) if abs(r['n'][0] - side[0]) < 1e-6 and abs(r['n'][1] - side[1]) < 1e-6)

    def specials(self):
        blocks = {b['id']: b for b in self.d['blocks']}
        self.park(blocks[PARK['block']])
        for sp in SPECIALS:
            blk = blocks[sp['block']]; run = self.run_for(blk, sp['side'])
            O = add(run['A'], mul(run['u'], sp['i0'] * BAY)); R = rect(O, run['u'], run['n'], sp['w'] * BAY, sp['D'])
            assert all(inside_tol(p, blk['poly']) for p in R), sp['key']
            self.reserved.append(R)
            if sp.get('open'):
                self.open_lot(blk, run, R, sp['w'], sp['D'], sp['open'], sp['name']); continue
            n, u = run['n'], run['u']
            Ob = add(O, mul(n, -sp['setback']))
            des = dict(sp['des']); des['d'] = sp['d']; des['cornerLot'] = False
            if sp.get('seed'): des['seed'] = sp['seed']
            b = self.add_building(blk, run, R, Ob, sp['w'], sp['D'] - sp['setback'], des, name=sp['name'], use=sp['use'], note=sp['note'])
            b['special'] = sp['key']; b['front'] = sp.get('front')
            front_mid = add(O, mul(u, sp['w'] * BAY / 2))
            self.add_place(sp['name'], sp['place'], add(front_mid, mul(n, 4)), rot_of(n) + PI)
            if sp['key'] == 'church':
                F = rect(O, u, n, sp['w'] * BAY, sp['setback'])
                self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in F], 'note': "St. Agnes's forecourt"})
                for fx in (0.08, 0.92):
                    self.planting.append({'kind': 'royal-palm', 'at': r4(add(add(O, mul(u, sp['w'] * BAY * fx)), mul(n, -sp['setback'] / 2))), 'scale': 1.15})
                for fx in (0.25, 0.75):
                    self.planting.append({'kind': 'flowerbed', 'at': r4(add(add(O, mul(u, sp['w'] * BAY * fx)), mul(n, -sp['setback'] * 0.6))), 'scale': 1.0})
                self.furniture.append({'kind': 'statue', 'at': r4(add(front_mid, mul(n, -sp['setback'] * 0.45))), 'rot': round(rot_of(n), 4), 'note': 'the parish Madonna'})
                self.collision.append({'kind': 'fence', 'line': [r4(O), r4(add(O, mul(u, sp['w'] * BAY * 0.4)))], 'height': 1.1})
                self.collision.append({'kind': 'fence', 'line': [r4(add(O, mul(u, sp['w'] * BAY * 0.6))), r4(add(O, mul(u, sp['w'] * BAY)))], 'height': 1.1})
            if sp['key'] in ('firehouse', 'church'):
                self.clear.append((add(O, mul(n, 3.4)), add(add(O, mul(u, sp['w'] * BAY)), mul(n, 3.4))))
            if sp['key'] == 'firehouse':
                for fx in (0.1, 0.9):
                    self.furniture.append({'kind': 'bollard', 'at': r4(add(add(O, mul(u, sp['w'] * BAY * fx)), mul(n, 0.8))), 'rot': 0.0})
                self.furniture.append({'kind': 'hydrant', 'at': r4(add(add(O, mul(u, -3)), mul(n, 1.2))), 'rot': 0.0})
            elif sp['key'] in ('school', 'precinct'):
                self.furniture.append({'kind': 'other', 'at': r4(add(front_mid, mul(n, 1.0))), 'rot': round(rot_of(n), 4), 'note': 'flagpole'})

    def park(self, blk):
        P = blk['poly']; x0 = min(p[0] for p in P); x1 = max(p[0] for p in P)
        z0, z1 = PARK['z0'], PARK['z1']
        R = box(x0, z0, x1, z1); self.reserved.append(R)
        lid = self.lot_id()
        self.lots.append({'id': lid, 'block': blk['id'], 'poly': [r4(p) for p in R], 'use': 'other', 'name': PARK['name'], 'building': None,
                          'note': 'A half-block neighbourhood park facing Sabal Avenue: four lawns, cross walks, a fountain, a playground, live oaks.'})
        cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
        # the ground tiles the park without overlaps: four lawns (L-shaped round the centre), four walks, a paved centre, a playground
        c, h = 10.0, 3.0
        px0, pz0 = x1 - 30.0, z1 - 26.0                                    # the playground, in the south-east corner
        lawns = [
            [(x0, z0), (cx - h, z0), (cx - h, cz - c), (cx - c, cz - c), (cx - c, cz - h), (x0, cz - h)],
            [(cx + h, z0), (x1, z0), (x1, cz - h), (cx + c, cz - h), (cx + c, cz - c), (cx + h, cz - c)],
            [(x0, cz + h), (cx - c, cz + h), (cx - c, cz + c), (cx - h, cz + c), (cx - h, z1), (x0, z1)],
            [(cx + h, cz + c), (cx + c, cz + c), (cx + c, cz + h), (x1, cz + h), (x1, pz0), (px0, pz0), (px0, z1), (cx + h, z1)]]
        for L in lawns: self.ground.append({'kind': 'park', 'poly': [r4(p) for p in L]})
        for P in (box(cx - h, z0, cx + h, cz - c), box(cx - h, cz + c, cx + h, z1), box(x0, cz - h, cx - c, cz + h), box(cx + c, cz - h, x1, cz + h)):
            self.ground.append({'kind': 'pavement', 'poly': [r4(p) for p in P]})
        self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in box(cx - c, cz - c, cx + c, cz + c)]})
        self.furniture.append({'kind': 'fountain', 'at': r4((cx, cz)), 'rot': 0.0})
        self.collision.append({'kind': 'solid', 'poly': [r4(p) for p in box(cx - 3.5, cz - 3.5, cx + 3.5, cz + 3.5)], 'top': 0.6})
        pg = box(px0, pz0, x1, z1)
        self.ground.append({'kind': 'plaza', 'poly': [r4(p) for p in pg], 'note': 'playground (soft surface)'})
        self.furniture.append({'kind': 'other', 'at': r4(((pg[0][0] + pg[1][0]) / 2, (pg[0][1] + pg[2][1]) / 2)), 'rot': 0.0, 'note': 'climbing frame, slide and swings'})
        self.collision.append({'kind': 'fence', 'line': [r4((x1 - 0.5, pz0)), r4((px0, pz0)), r4((px0, z1 - 0.5))], 'height': 1.0})
        self.furniture.append({'kind': 'statue', 'at': r4((cx, z0 + 10)), 'rot': 0.0, 'note': 'a bronze of the Eastside volunteer firemen'})
        # live oaks round the edge, benches along the walks
        for z in range(int(z0) + 6, int(z1) - 3, 14):
            for x in (x0 + 2.5, x1 - 2.5): self.planting.append({'kind': 'live-oak', 'at': r4((x, z)), 'scale': 1.2})
        for x in (x0 + 16, x0 + 30, x1 - 30, x1 - 16): self.planting.append({'kind': 'live-oak', 'at': r4((x, z0 + 2.5)), 'scale': 1.2})
        for x in (x0 + 16, x1 - 16): self.planting.append({'kind': 'live-oak', 'at': r4((x, z1 - 2.5)), 'scale': 1.1})
        for z in (z0 + 20, z0 + 38, cz + 18, cz + 36):
            for sx in (-1, 1): self.furniture.append({'kind': 'bench', 'at': r4((cx + sx * 4.2, z)), 'rot': round(sx * PI / 2, 4)})
        for x in (x0 + 12, x1 - 12):
            self.planting.append({'kind': 'flowerbed', 'at': r4((x, cz - 6)), 'scale': 1.0})
        for (a, b) in ((x0, cx - 4), (cx + 4, x1)):
            self.collision.append({'kind': 'fence', 'line': [r4((a, z0)), r4((b, z0))], 'height': 0.9})
        for x in (x0, x1):
            self.collision.append({'kind': 'fence', 'line': [r4((x, z0)), r4((x, cz - 4))], 'height': 0.9})
            self.collision.append({'kind': 'fence', 'line': [r4((x, cz + 4)), r4((x, z1))], 'height': 0.9})
        self.add_place(PARK['name'], 'park', (cx, z0 + 4), 0.0 + PI)   # at the Sabal Avenue gate, looking south into the square

    # ---------------------------------------------------------------- the streets
    def street_dressing(self, blk):
        for run in self.runs_of(blk):
            A, B, n, u, L = run['A'], run['B'], run['n'], run['u'], run['L']
            theme = self.theme(blk, run)
            for t in [8 + 30 * i for i in range(int((L - 14) // 30) + 1)]:
                self.furniture.append({'kind': 'streetlight', 'at': r4(add(add(A, mul(u, t)), mul(n, 2.4))), 'rot': round(rot_of(n), 4)})
            if run['kind'] == 'street' and theme != 'rail':
                for t in [15 + 12 * i for i in range(int((L - 24) // 12) + 1)]:
                    if abs(((t - 8) % 30) - 15) > 11: continue
                    q = add(add(A, mul(u, t)), mul(n, 3.4))
                    if any(cs.seg_dist(list(q), list(a), list(b)) < 3.0 for a, b in self.clear): continue
                    self.planting.append({'kind': 'street-tree', 'at': r4(q), 'scale': 1.0})
            elif run['kind'] == 'avenue' and run['key'] == 866:
                for t in [23 + 15 * i for i in range(int((L - 30) // 15) + 1)]:
                    self.planting.append({'kind': 'sabal-palm' if (t // 15) % 2 else 'royal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            elif run['kind'] == 'avenue' and run['key'] in (338, 602):
                for t in [23 + 30 * i for i in range(int((L - 30) // 30) + 1)]:
                    self.planting.append({'kind': 'street-tree', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.2})
            self.furniture.append({'kind': 'hydrant', 'at': r4(add(add(A, mul(u, 4)), mul(n, 1.2))), 'rot': 0.0})
            if L > 60: self.furniture.append({'kind': 'bin', 'at': r4(add(add(A, mul(u, L / 2 + 3)), mul(n, 1.4))), 'rot': 0.0})
            if run['kind'] == 'avenue':
                for p in (add(add(A, mul(u, 1.5)), mul(n, 1.5)), add(add(B, mul(u, -1.5)), mul(n, 1.5))):
                    self.furniture.append({'kind': 'traffic-light', 'at': r4(p), 'rot': round(rot_of(n), 4)})
            if run['kind'] == 'avenue' and run['key'] in (338, 602, 866) and L > 60 and (self.col_of(blk) % 2 == (0 if run['n'][1] < 0 else 1)):
                p = add(add(A, mul(u, L * 0.35)), mul(n, 2.0))
                self.furniture.append({'kind': 'bus-stop', 'at': r4(p), 'rot': round(rot_of(n), 4)})
                k = round((A[0] - 5.55) / 102.0) + (1 if u[0] > 0 else 0)
                self.add_place('%s at %s' % (AVENUE_NAME[run['key']], STREET_NAME.get(k, 'Orange Boulevard')), 'stop', add(p, mul(n, 1.0)), rot_of(n) + PI)
            if run['kind'] == 'street' and theme in ('brownstone', 'mixed', 'south'):
                a = add(add(A, mul(u, 10)), mul(n, 5.5)); b = add(add(B, mul(u, -10)), mul(n, 5.5))
                self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'street', 'line': [r4(a), r4(b)],
                                     'spaces': int((L - 20) / 6.5), 'entrance': r4(a), 'levels': 1})

    def name_lots(self):
        used = set()
        for b in self.bld:
            lot = b['lot']; sp = lot['building']['spec']
            if lot.get('name'): continue
            for i, (use, name) in enumerate(NAMES):
                if i in used or lot['use'] != use: continue
                if use == 'apartments' and (sp['storeys'] < 5 or not b['des'].get('cornerLot') and sp['style'] not in ('medrev', 'modern', 'condo')): continue
                if name in ('The Alcazar', 'Casa del Sol') and sp['style'] != 'medrev': continue
                if name == 'The Lido Apartments' and sp['style'] != 'modern': continue
                if name == 'The Gulfview' and sp['style'] != 'condo': continue
                if name in ('The Belmore', 'The Wyndcliff', 'The Hartley Arms', 'The Kenmore', 'Sabal Court', 'The Ashby') and sp['style'] != 'prewar': continue
                if use == 'warehouse' and sp['style'] != 'castiron': continue
                if use in ('restaurant', 'shop') and 'street' not in (sp['faces'][1], sp['faces'][3]) and i % 3: continue
                lot['name'] = name; used.add(i)
                kind = {'hotel': 'landmark', 'restaurant': 'restaurant', 'shop': 'shop', 'warehouse': 'home', 'apartments': 'home'}[use]
                fm = add(b['O'], mul(b['u'], b['W'] / 2))
                self.add_place(name, kind, add(fm, mul(b['n'], 3.2)), rot_of(b['n']) + PI)
                break
        lofts = [b for b in self.bld if b['des']['style'] == 'castiron' and b['run']['kind'] == 'street' and not b['lot'].get('name') and self.col_of(b['blk']) >= 13]
        if lofts:
            g = max(lofts, key=lambda b: (b['W'] * b['D'], -b['lot']['building']['spec']['seed']))
            g['lot']['use'] = 'garage'; g['lot']['name'] = 'Eastside Garage'; sp = g['lot']['building']['spec']
            ent = add(add(g['O'], mul(g['u'], g['W'] / 2)), mul(g['n'], 2.5))
            self.parking.append({'id': '%s-K%03d' % (PRE, len(self.parking) + 1), 'kind': 'garage', 'poly': g['lot']['poly'], 'lot': g['lot']['id'],
                                 'spaces': int(g['W'] * g['D'] / 30 * sp['storeys']), 'entrance': r4(ent), 'levels': sp['storeys']})
            self.add_place('Eastside Garage', 'parking', ent, rot_of(g['n']) + PI)

    def accents(self):
        for bid, st in ACCENT.items():
            cand = [b for b in self.bld if b['blk']['id'] == bid and b['run']['kind'] == 'avenue' and b['run']['key'] == 338
                    and b['des']['style'] == 'prewar' and b['des'].get('cornerLot')]
            if not cand: print('no accent candidate on', bid); continue
            b = min(cand, key=lambda b: b['W'])
            sp = b['lot']['building']['spec']; sp['storeys'] = st; sp['crown'] = 'crown/prewar-penthouse'; sp['top'] = 'cornice'

    def build(self):
        blocks = [b for b in self.d['blocks'] if b['district'] == 'dt-eastside' and cs.centroid(b['poly'])[1] >= 74]
        self.specials()
        for blk in sorted(blocks, key=lambda b: (cs.centroid(b['poly'])[1], cs.centroid(b['poly'])[0])):
            rng = random.Random(hash_str(blk['id']))
            for run in self.runs_of(blk): self.place_run(blk, run, rng)
            self.street_dressing(blk)
        self.faces(); self.accents(); self.name_lots()
        return {'format': 'midtown-city-section', 'version': 1.1, 'id': SID, 'name': 'Eastside South (Curtain Avenue to Hibiscus)',
                'note': 'Written by tools/sections/s07.py from the approved map and its design tables; regenerate rather than edit by hand. '
                        'No landmark of the landmarks kit falls in this section; its set pieces (St. Agnes Church, Engine Company 22, '
                        'P.S. 61, the Ninth Precinct, Sabal Square) are kit buildings and open lots.',
                'districts': ['dt-eastside'], 'author': 'section 7 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
                'lots': self.lots, 'rules': [], 'landmarks': self.landmarks, 'ground': self.ground, 'furniture': self.furniture,
                'planting': self.planting, 'places': self.places, 'parking': self.parking, 'collision': self.collision}

def main():
    S = Section().build()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(S, f, indent=1, ensure_ascii=False)
    built = [l for l in S['lots'] if l.get('building')]; by, st = {}, {}
    for l in built:
        s = l['building']['spec']; by[s['style']] = by.get(s['style'], 0) + 1; st[s['storeys']] = st.get(s['storeys'], 0) + 1
    inst = sum(2 * (s['w'] + s['d']) * s['storeys'] + s['w'] * s['d'] for s in (l['building']['spec'] for l in built))
    print('wrote', os.path.relpath(OUT, ROOT))
    print('lots %d (buildings %d, open %d); by style %s; storeys %s; kit instances ~%d; places %d; parking %d; furniture %d; planting %d'
          % (len(S['lots']), len(built), len(S['lots']) - len(built), dict(sorted(by.items())), dict(sorted(st.items())), inst,
             len(S['places']), len(S['parking']), len(S['furniture']), len(S['planting'])))

if __name__ == '__main__':
    main()
