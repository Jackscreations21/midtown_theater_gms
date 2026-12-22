"""SECTION 4, OLD TOWN (2026-12-22): writes assets/city/sections/s04-old-town.json from the approved map and the design
tables below. Stdlib only, deterministic: the same tables always write the same file.

  python -I tools/sections/s04.py
  python -I tools/city-section.py check assets/city/sections/s04-old-town.json

Old Town is the oldest, lowest part of downtown (zone downtown-shopfront, every block's band 2-5 storeys): New York at a
village scale. Brownstone rows with stoops on the quiet southern streets, tenements with fire escapes over shops, cast-iron
lofts toward the Eastside and behind the theatres, pre-war apartment houses on the avenue corners, Florida boom-time stucco
(medrev) through it and round the civic squares, water towers on the roofs. City Hall, the County Courthouse and the Central
Library are the set pieces, each on a generous lot left open for the landmarks kit (a footprint, a height, and a stand-in
kit spec under spec.standIn).

How a block is built (docs/city-sections.md for the format; docs/city-segments.md for the kit):
  * every block edge on a road is a RUN: a front line with an outward normal. The avenue runs (the block's short ends) go
    first and take the corners, then the Broadway runs (the diagonal cut), then the street runs (the long sides) fill what is
    left. A run is cut into lots of whole 6 m bays; a lot is a slot (frontage x lot depth) that must sit inside the block,
    clear of every lot already placed and of the reserved civic ground. Its building stands on the front of the lot.
  * each run has a THEME from the road it faces (STREET_THEME / AVENUE_THEME): rows of matching brownstones broken by an
    odd one, a shopping street of mixed narrow fronts, cast-iron lofts, avenue corners. Neighbours never share a style and
    palette unless they are a deliberate row.
  * the faces come afterwards from the geometry: a side a neighbour covers is a party wall, a side on a road is a street
    front (so corners get shopfronts both ways and the kit's chamfered or round corner piece), else a plain side.
Heights step up toward the theatre district (Sabal Avenue, the blocks behind the theatres, Broadway) and down toward
Hibiscus Avenue at the south edge.
"""
import importlib.util, json, math, os, random

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's04-old-town'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
BAY = 6.0
PI = math.pi

# ------------------------------------------------------------------ the design tables
STREET_NAME = {-8: '4th Street', -7: '5th Street', -6: '6th Street', -5: '7th Street', -4: '8th Street', -3: '9th Street',
               -2: '10th Street', -1: '11th Street', 0: '12th Street', 1: '13th Street', 2: '14th Street', 3: '15th Street',
               4: '16th Street'}
AVENUE_NAME = {74: 'Curtain Avenue', 338: 'Sabal Avenue', 602: 'Courthouse Avenue', 866: 'Hibiscus Avenue'}
# a run facing a numbered street, by the street (k) and the block row (1: z 89-323, 2: z 353-587, 3: z 617-851)
STREET_THEME = {
    -8: {1: 'tenement', 2: 'tenement', 3: 'mixed'},
    -7: {1: 'tenement', 2: 'mixed', 3: 'brownstone'},
    -6: {1: 'tenement', 2: 'mixed', 3: 'mixed'},
    -5: {1: 'tenement', 2: 'tenement', 3: 'mixed'},
    -4: {1: 'tenement', 2: 'civic', 3: 'mixed'},
    -3: {2: 'civic', 3: 'brownstone'},
    -2: {2: 'civic', 3: 'mixed'},
    -1: {2: 'mixed', 3: 'brownstone'},
    0: {2: 'high', 3: 'high'},          # 12th Street: Old Town's high street, running south from the Midtown's doors
    1: {2: 'high', 3: 'mixed'},
    2: {1: 'loft', 2: 'loft', 3: 'brownstone'},
    3: {1: 'loft', 2: 'loft', 3: 'mixed'},
    4: {1: 'loft', 2: 'loft', 3: 'mixed'},
}
AVENUE_THEME = {74: 'avenue-tall', 338: 'avenue-tall', 602: 'avenue', 866: 'avenue-low'}
ROW_BASE = {1: 5, 2: 4, 3: 3}

CIVIC = {
    'city-hall': {'block': 'block--4-2s', 'name': 'City Hall', 'square': 'City Hall Square', 'w': 8, 'd': 7, 'height': 30.0,
                  'facing': (0.0, -1.0), 'kind': 'city-hall',
                  'note': 'A domed Mediterranean-revival hall on its own square, facing north up the square to Sabal Avenue and the theatres.',
                  'standIn': {'style': 'medrev', 'storeys': 4, 'top': 'mission', 'crown': 'campanile', 'corner': 'round', 'variant': 4}},
    'courthouse': {'block': 'block--2-2s', 'name': 'County Courthouse', 'square': 'Courthouse Green', 'w': 11, 'd': 8, 'height': 26.0,
                   'facing': (0.0, 1.0), 'kind': 'courthouse',
                   'note': 'A limestone county courthouse with a two-storey portico and a cupola, facing south over its green to Courthouse Avenue.',
                   'standIn': {'style': 'civic', 'storeys': 4, 'top': 'balustrade', 'corner': 'square', 'variant': 0}},
    'library': {'block': 'block--6-1s', 'name': 'Central Library', 'square': 'Library Steps', 'w': 11, 'd': 7, 'height': 22.0,
                'facing': 'broadway', 'kind': 'library',
                'note': 'A Beaux-Arts public library square to Broadway, behind a terrace of steps and lawns.',
                'standIn': {'style': 'civic', 'storeys': 3, 'top': 'attic', 'corner': 'square', 'variant': 2}},
}

STYLE_CORNERS = {'tenement': ['chamfer', 'round', 'square', 'chamfer'], 'castiron': ['square', 'chamfer'], 'medrev': ['round', 'chamfer'],
                 'prewar': ['round', 'chamfer', 'square'], 'brownstone': ['square']}
STYLE_TOPS = {'tenement': ['cornice', 'cornice', 'plaque', 'parapet'], 'castiron': ['cornice', 'pediment'], 'medrev': ['eave', 'mission', 'coping'],
              'prewar': ['cornice', 'balustrade'], 'brownstone': ['cornice', 'cornice', 'mansard']}
PALETTES = {'tenement': 5, 'castiron': 5, 'medrev': 5, 'prewar': 5, 'brownstone': 4}
STOREY_RANGE = {'tenement': (3, 6), 'castiron': (4, 6), 'medrev': (2, 5), 'prewar': (5, 6), 'brownstone': (3, 5)}
OVERRIDE = {'brownstone', 'prewar'}   # made for downtown-midrise in the kit; Old Town keeps them by styleOverride

# per theme: (style, weight, width range in bays, depth range in bays)
MIX = {
    'tenement': [('tenement', 6, (3, 5), (4, 6)), ('castiron', 2, (3, 5), (5, 6)), ('medrev', 1, (2, 4), (3, 5)), ('brownstone', 1, (2, 3), (3, 4))],
    'mixed':    [('tenement', 4, (3, 4), (4, 5)), ('brownstone', 3, (2, 3), (3, 4)), ('medrev', 2, (2, 4), (3, 5)), ('castiron', 1, (3, 5), (5, 6))],
    'high':     [('tenement', 5, (2, 4), (4, 6)), ('castiron', 3, (3, 5), (5, 6)), ('medrev', 3, (2, 4), (4, 5)), ('brownstone', 1, (2, 3), (3, 4))],
    'loft':     [('castiron', 6, (4, 6), (5, 7)), ('tenement', 3, (3, 4), (4, 6)), ('prewar', 1, (4, 5), (5, 6))],
    'civic':    [('medrev', 4, (3, 5), (4, 6)), ('tenement', 3, (3, 4), (4, 5)), ('prewar', 2, (4, 6), (5, 6)), ('castiron', 1, (4, 5), (5, 6))],
    'broadway': [('tenement', 4, (3, 5), (4, 5)), ('castiron', 4, (4, 6), (4, 5)), ('medrev', 1, (3, 4), (4, 5))],
    'brownstone': [('brownstone', 1, (2, 3), (3, 4))],
}
AVENUE_CORNER = {
    'avenue-tall': [('prewar', 3, (5, 7), (5, 7)), ('castiron', 2, (4, 6), (5, 7)), ('tenement', 3, (4, 5), (5, 6))],
    'avenue':      [('medrev', 3, (4, 6), (5, 6)), ('tenement', 3, (4, 5), (5, 6)), ('prewar', 1, (5, 6), (5, 6))],
    'avenue-low':  [('medrev', 3, (3, 5), (4, 6)), ('tenement', 3, (3, 5), (4, 6)), ('castiron', 1, (4, 5), (5, 6))],
}
AVENUE_MID = {
    'avenue-tall': [('tenement', 3, (3, 4), (4, 6)), ('castiron', 2, (3, 5), (5, 6)), ('medrev', 1, (3, 4), (4, 5))],
    'avenue':      [('tenement', 2, (3, 4), (4, 5)), ('medrev', 2, (3, 4), (4, 5)), ('castiron', 1, (3, 4), (5, 6))],
    'avenue-low':  [('medrev', 2, (2, 4), (3, 4)), ('tenement', 2, (3, 4), (4, 5)), ('castiron', 1, (3, 4), (4, 5))],
}
USES = {'tenement': ['mixed', 'mixed', 'apartments', 'shop', 'restaurant'], 'castiron': ['mixed', 'office', 'warehouse', 'shop'],
        'medrev': ['shop', 'mixed', 'restaurant', 'hotel', 'office'], 'prewar': ['apartments', 'apartments', 'hotel', 'office'],
        'brownstone': ['townhouse']}
NAMES = [('hotel', 'The Sabal Hotel'), ('hotel', 'Hotel Hibiscus'), ('hotel', 'The Old Town Inn'), ('restaurant', 'Curtain Call Diner'),
         ('restaurant', 'The Courthouse Grill'), ('restaurant', "Luigi's on Twelfth"), ('restaurant', 'Mangrove Oyster Bar'),
         ('office', 'Old Town Savings Building'), ('office', 'The Gazette Building'), ('warehouse', 'Fulton Lofts'),
         ('warehouse', 'The Cannery Lofts'), ('apartments', 'The Wentworth'), ('apartments', 'The Belvedere'),
         ('apartments', 'Palmetto Court'), ('shop', 'Bayliss Hardware'), ('shop', 'Old Town Pharmacy'), ('shop', "Kessler's Books")]
OPEN_P = 0.33                         # a long run on a secondary street gives one slot up as a car park or a garden
OPEN_KINDS = ['parking', 'garden']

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
def clip_half(P, a, n, lim=0.0):
    """Keep the part of ring P where dot(p - a, n) <= lim."""
    out = []; f = lambda p: dot(sub(p, a), n) - lim
    for i in range(len(P)):
        p, q = P[i], P[(i + 1) % len(P)]; fp, fq = f(p), f(q)
        if fp <= 0: out.append(p)
        if (fp < 0 < fq) or (fq < 0 < fp):
            t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return out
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
        self.nseed = 4001; self.open_i = 0

    def seed(self): self.nseed += 37; return self.nseed
    def lot_id(self): return 's04-L%03d' % (len(self.lots) + 1)
    def place_id(self): return 's04-P%03d' % (len(self.places) + 1)
    def row_of(self, blk):
        z = cs.centroid(blk['poly'])[1]; return 1 if z < 338 else 2 if z < 602 else 3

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
        if run['kind'] == 'avenue': return AVENUE_THEME.get(run['key'], 'avenue')
        if run['kind'] == 'broadway': return 'broadway'
        return STREET_THEME.get(run['key'], {}).get(self.row_of(blk), 'mixed')

    def base_storeys(self, blk, run):
        row = self.row_of(blk); b = ROW_BASE[row]; c = cs.centroid(blk['poly'])
        if run['key'] in (74, 338, 'broadway'): b += 1
        if run['key'] == 866: b -= 1
        if c[0] > 200 and row == 1: b += 1                                     # behind the theatres
        if run['kind'] == 'street' and run['key'] in (-4, 2) and row == 1: b += 1   # facing the theatre district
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
        des = {'style': style, 'd': rng.randint(d0, d1), 'storeys': max(lo, min(hi, base + rng.randint(-1, 1), 6)),
               'variant': self.variant(style, rng, prev), 'top': rng.choice(STYLE_TOPS[style]),
               'corner': rng.choice(STYLE_CORNERS[style]), 'cornerLot': corner}
        if style == 'medrev': des['crown'] = 'tile-hip' if (des['storeys'] >= 3 and rng.random() < 0.3) else False
        if style == 'prewar': des['crown'] = False
        return des

    def fit(self, w, rem, cap):
        """A width that leaves no 1-bay remainder."""
        w = max(2, min(w, rem))
        if rem - w == 1: w = w + 1 if w + 1 <= max(cap, 3) else w - 1
        if w < 2 or rem - w == 1: w = rem
        return w

    def plan_interval(self, rng, theme, m, base, prev):
        out = []
        if theme.startswith('avenue'):
            cm, mm = AVENUE_CORNER[theme], AVENUE_MID[theme]
            if m <= 7:
                st = self.pick(rng, cm); return [(m, self.design(rng, st, base, True, prev))]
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
                out.append((w, self.design(rng, st, base + (1 if corner else 0), corner, prev)))
                prev = (out[-1][1]['style'], out[-1][1]['variant'])
            return out
        rem, mix = m, MIX[theme]
        while rem > 0:
            if theme == 'brownstone' or (theme in ('mixed', 'high') and rng.random() < (0.22 if theme == 'mixed' else 0.0)):
                n = rng.randint(3, 7) if theme == 'brownstone' else rng.randint(2, 4)
                w = 2 if rng.random() < 0.7 else 3
                n = min(n, rem // w)
                if n >= 2:
                    var = self.variant('brownstone', rng, prev); top = rng.choice(STYLE_TOPS['brownstone'])
                    st = max(3, min(5, base + rng.choice([0, 0, 1]))); dd = rng.choice([3, 4, 4])
                    for _ in range(n):
                        out.append((w, {'style': 'brownstone', 'd': dd, 'storeys': st, 'variant': var, 'top': top, 'corner': 'square', 'row': True}))
                    rem -= n * w; prev = ('brownstone', var)
                    if rem <= 0: break
                    if rem == 1: lw, ld = out[-1]; out[-1] = (lw + 1, ld); break
                    odd = self.pick(rng, [('tenement', 3, (3, 4), (4, 5)), ('medrev', 2, (2, 3), (3, 4)), ('castiron', 1, (3, 4), (5, 5))])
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
        elif run['kind'] == 'avenue': depths = [rng.choice([36.0, 42.0]), 30.0, 24.0, 18.0, 12.0]
        else: depths = [30.0, 24.0, 18.0, 12.0]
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
                if run['kind'] == 'street' and theme in ('mixed', 'tenement', 'loft', 'brownstone') and len(iv) >= 18 and rng.random() < OPEN_P:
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
        poly = [r4(p) for p in R]; street = STREET_NAME.get(run['key'], 'Old Town')
        if kind == 'parking':
            name = '%s Car Park' % street
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'parking', 'poly': poly})
            ent = add(mul(add(R[0], R[1]), 0.5), mul(run['n'], 2.5))
            self.parking.append({'id': 's04-K%03d' % (len(self.parking) + 1), 'kind': 'lot', 'poly': poly,
                                 'spaces': int(w * BAY * D / 28), 'entrance': r4(ent), 'levels': 1})
            self.places.append({'id': self.place_id(), 'name': name, 'kind': 'parking', 'at': r4(ent), 'facing': round(rot_of(run['n']) + PI, 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[1]), r4(R[2]), r4(R[3]), r4(R[0])], 'height': 1.2})
        else:
            name = 'Garden on %s' % street
            self.lots.append({'id': self.lot_id(), 'block': blk['id'], 'poly': poly, 'use': 'other', 'name': name, 'building': None})
            self.ground.append({'kind': 'park', 'poly': poly})
            for fx, fz, k in ((0.3, 0.35, 'oak'), (0.7, 0.55, 'live-oak'), (0.45, 0.8, 'live-oak')):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), fz))
                self.planting.append({'kind': k, 'at': r4(p), 'scale': 1.0})
            for fx in (0.25, 0.75):
                p = add(add(R[0], mul(sub(R[1], R[0]), fx)), mul(sub(R[3], R[0]), 0.15))
                self.furniture.append({'kind': 'bench', 'at': r4(p), 'rot': round(rot_of(run['n']), 4)})
            self.collision.append({'kind': 'fence', 'line': [r4(R[0]), r4(R[1])], 'height': 1.0})
            c = cs.centroid([list(p) for p in R])
            self.places.append({'id': self.place_id(), 'name': name, 'kind': 'park', 'at': r4(c), 'facing': round(rot_of(run['n']), 4)})

    def add_building(self, blk, run, R, O, w, D, des):
        d = max(2, min(des['d'], int(D // BAY)))
        spec = {'style': des['style'], 'w': w, 'd': d, 'storeys': des['storeys'], 'seed': self.seed(), 'faces': None,
                'variant': des['variant'], 'top': des['top'], 'lettering': False}
        if des.get('corner'): spec['corner'] = des['corner']
        if 'crown' in des: spec['crown'] = des['crown']
        use = random.Random(spec['seed']).choice(USES[des['style']])
        lot = {'id': self.lot_id(), 'block': blk['id'], 'poly': [r4(p) for p in R], 'use': use}
        if des['style'] in OVERRIDE: lot['styleOverride'] = True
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
                        if dot(m, m2) > -0.999 or abs(dot(sub(P2, P), m)) > 0.06: continue
                        t0, t1 = sorted((dot(sub(P2, P), ax), dot(sub(Q2, P), ax)))
                        cov += max(0.0, min(L, t1) - max(0.0, t0))
                frac = cov / L; mid = mul(add(P, Q), 0.5)
                onroad = any(cs.road_hit(self.d, list(add(mid, mul(m, t))), 0) for t in (3.0, 8.0))
                if k == 2: fl.append('party' if frac >= 0.6 else ('street' if onroad else 'back'))
                else: fl.append('party' if frac >= 0.45 else ('street' if onroad else 'side'))
            spec = b['lot']['building']['spec']; spec['faces'] = fl
            if fl[1] == 'party' and fl[3] == 'party' and fl[2] in ('party', 'back'): spec.pop('corner', None)
            b['faces'] = fl

    def civic(self):
        blocks = {b['id']: b for b in self.d['blocks']}; sites = {s['id']: s for s in self.d['sites']}
        for key, cv in CIVIC.items():
            blk = blocks[cv['block']]; at = tuple(sites[key]['at']); W, D = cv['w'] * BAY, cv['d'] * BAY
            P = [tuple(p) for p in blk['poly']]
            if cv['facing'] == 'broadway':
                N = self.d['existing']['broadway']['frame']['N']; n = (-N[0], -N[1])
            else: n = cv['facing']
            u = (-n[1], n[0])
            O = add(add(at, mul(u, -W / 2)), mul(n, D / 2)); FP = rect(O, u, n, W, D)
            if key == 'city-hall': keep = clip_half(P, (0, 545.0), (0, 1))
            elif key == 'courthouse': keep = clip_half(P, (0, 440.0), (0, -1))
            else: keep = clip_half(P, add(at, mul(n, -(D / 2 + 9))), (-n[0], -n[1]))
            keep = [r4(p) for p in keep]
            self.reserved.append([tuple(p) for p in keep])
            lid = self.lot_id(); mid = 's04-M%03d' % (len(self.landmarks) + 1)
            self.lots.append({'id': lid, 'block': blk['id'], 'poly': keep, 'use': 'civic', 'name': cv['name'], 'building': None, 'landmark': mid})
            stand = dict(cv['standIn']); stand.update({'w': cv['w'], 'd': cv['d'], 'seed': self.seed(), 'faces': ['street', 'side', 'side', 'side'], 'lettering': False})
            self.landmarks.append({'id': mid, 'name': cv['name'], 'site': key, 'at': r4(at), 'footprint': [r4(p) for p in FP],
                                   'height': cv['height'], 'rot': round(rot_of(n), 7), 'lot': lid,
                                   'spec': {'kind': cv['kind'], 'note': cv['note'],
                                            'standIn': {'spec': stand, 'at': r4(O), 'rot': round(rot_of(n), 7),
                                                        'note': 'A kit building on the same footprint, for viewers until the landmarks kit has this one: KIT.pool().add(KIT.planBuilding(spec), at[0], at[1], rot).'}}})
            self.ground.append({'kind': 'plaza', 'poly': keep})
            front_mid = add(O, mul(u, W / 2))
            if key == 'city-hall':
                for sx in (-1, 1):
                    xa, xb = sorted((at[0] + sx * 10, at[0] + sx * 34))
                    L = [r4((xa, 362)), r4((xb, 362)), r4((xb, 440)), r4((xa, 440))]
                    self.ground.append({'kind': 'lawn', 'poly': L})
                    for z in range(366, 441, 15): self.planting.append({'kind': 'royal-palm', 'at': r4((at[0] + sx * 7, z)), 'scale': 1.15})
                    for z in (380, 420): self.planting.append({'kind': 'flowerbed', 'at': r4((at[0] + sx * 22, z)), 'scale': 1.0})
                    self.collision.append({'kind': 'kerb', 'line': L + [L[0]], 'height': 0.3})
                    for z in (505, 530): self.planting.append({'kind': 'live-oak', 'at': r4((at[0] + sx * 30, z)), 'scale': 1.2})
                    for z in (372, 430): self.furniture.append({'kind': 'bench', 'at': r4((at[0] + sx * 8.5, z)), 'rot': round(sx * PI / 2, 4)})
                for sx in (-1, 1):                                # an avenue of live oaks down both flanks of the square
                    for z in range(368, 541, 14): self.planting.append({'kind': 'live-oak', 'at': r4((at[0] + sx * 38, z)), 'scale': 1.1})
                self.furniture.append({'kind': 'fountain', 'at': r4((at[0], 400)), 'rot': 0})
                self.collision.append({'kind': 'solid', 'poly': [r4((at[0] - 5, 395)), r4((at[0] + 5, 395)), r4((at[0] + 5, 405)), r4((at[0] - 5, 405))], 'top': 0.6})
                self.furniture.append({'kind': 'statue', 'at': r4((at[0], 364)), 'rot': PI})
                self.places.append({'id': self.place_id(), 'name': cv['square'], 'kind': 'square', 'at': r4((at[0], 385)), 'facing': 0.0})
            elif key == 'courthouse':
                fz = O[1] + 8
                for sx in (-1, 1):
                    xa, xb = sorted((at[0] + sx * 5, at[0] + sx * 38))
                    L = [r4((xa, fz)), r4((xb, fz)), r4((xb, 582)), r4((xa, 582))]
                    self.ground.append({'kind': 'lawn', 'poly': L})
                    for z in range(int(fz) + 8, 580, 18): self.planting.append({'kind': 'live-oak', 'at': r4((at[0] + sx * 24, z)), 'scale': 1.25})
                    self.collision.append({'kind': 'wall', 'line': [L[3], L[0]] if sx < 0 else [L[1], L[2]], 'height': 0.6})
                    for z in (447, 470, 493): self.planting.append({'kind': 'sabal-palm', 'at': r4((at[0] + sx * 39, z)), 'scale': 1.0})
                    for z in (520, 565): self.furniture.append({'kind': 'bench', 'at': r4((at[0] + sx * 3.5, z)), 'rot': round(sx * PI / 2, 4)})
                self.furniture.append({'kind': 'statue', 'at': r4((at[0], 548)), 'rot': 0.0})
                self.furniture.append({'kind': 'other', 'at': r4((at[0] - 30, 445)), 'rot': 0.0, 'note': 'flagpole'})
                self.places.append({'id': self.place_id(), 'name': cv['square'], 'kind': 'park', 'at': r4((at[0], 575)), 'facing': 0.0})
            else:
                for s in (-1, 1):
                    c = add(front_mid, add(mul(u, s * 20), mul(n, 18)))
                    L = rect(add(c, add(mul(u, -12), mul(n, 9))), u, n, 24, 18)
                    self.ground.append({'kind': 'lawn', 'poly': [r4(p) for p in L]})
                    self.planting.append({'kind': 'street-tree', 'at': r4(add(c, mul(u, -5))), 'scale': 1.1})
                    self.planting.append({'kind': 'street-tree', 'at': r4(add(c, mul(u, 5))), 'scale': 1.1})
                    self.furniture.append({'kind': 'statue', 'at': r4(add(front_mid, add(mul(u, s * 7), mul(n, 3)))), 'rot': round(rot_of(n), 4)})
                for s in (-1.5, -0.5, 0.5, 1.5):
                    self.furniture.append({'kind': 'bench', 'at': r4(add(front_mid, add(mul(u, s * 14), mul(n, 30)))), 'rot': round(rot_of(n), 4)})
                self.places.append({'id': self.place_id(), 'name': cv['square'], 'kind': 'square', 'at': r4(add(front_mid, mul(n, 12))), 'facing': round(rot_of(n) + PI, 4)})
            self.places.append({'id': self.place_id(), 'name': cv['name'], 'kind': 'civic', 'at': r4(add(front_mid, mul(n, 4))), 'facing': round(rot_of(n) + PI, 4)})

    def street_dressing(self, blk):
        for run in self.runs_of(blk):
            A, B, n, u, L = run['A'], run['B'], run['n'], run['u'], run['L']
            theme = self.theme(blk, run)
            for t in [8 + 30 * i for i in range(int((L - 14) // 30) + 1)]:
                self.furniture.append({'kind': 'streetlight', 'at': r4(add(add(A, mul(u, t)), mul(n, 2.4))), 'rot': round(rot_of(n), 4)})
            if theme in ('brownstone', 'mixed'):
                for t in [15 + 12 * i for i in range(int((L - 24) // 12) + 1)]:
                    if abs(((t - 8) % 30) - 15) > 11: continue
                    self.planting.append({'kind': 'street-tree', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            elif run['kind'] == 'avenue' and run['key'] in (338, 602):
                for t in [23 + 30 * i for i in range(int((L - 30) // 30) + 1)]:
                    self.planting.append({'kind': 'sabal-palm', 'at': r4(add(add(A, mul(u, t)), mul(n, 3.4))), 'scale': 1.0})
            self.furniture.append({'kind': 'hydrant', 'at': r4(add(add(A, mul(u, 4)), mul(n, 1.2))), 'rot': 0.0})
            if L > 60: self.furniture.append({'kind': 'bin', 'at': r4(add(add(A, mul(u, L / 2 + 3)), mul(n, 1.4))), 'rot': 0.0})
            if run['kind'] in ('avenue', 'broadway'):
                for p in (add(add(A, mul(u, 1.5)), mul(n, 1.5)), add(add(B, mul(u, -1.5)), mul(n, 1.5))):
                    self.furniture.append({'kind': 'traffic-light', 'at': r4(p), 'rot': round(rot_of(n), 4)})
            if run['kind'] == 'avenue' and run['key'] in (338, 602) and L > 60:
                p = add(add(A, mul(u, L * 0.35)), mul(n, 2.0))
                self.furniture.append({'kind': 'bus-stop', 'at': r4(p), 'rot': round(rot_of(n), 4)})
                k = round((A[0] - 5.55) / 102.0) + (1 if u[0] > 0 else 0)
                self.places.append({'id': self.place_id(), 'name': '%s at %s' % (AVENUE_NAME[run['key']], STREET_NAME.get(k, 'Bayfront Drive')),
                                    'kind': 'stop', 'at': r4(add(p, mul(n, 1.0))), 'facing': round(rot_of(n) + PI, 4)})
            if theme == 'high' and L > 100:
                for t, kind in ((L * 0.3, 'newsstand'), (L * 0.7, 'planter')):
                    self.furniture.append({'kind': kind, 'at': r4(add(add(A, mul(u, t)), mul(n, 3.0))), 'rot': round(rot_of(n), 4)})
            if theme == 'brownstone' and run['kind'] == 'street':
                a = add(add(A, mul(u, 10)), mul(n, 5.5)); b = add(add(B, mul(u, -10)), mul(n, 5.5))
                self.parking.append({'id': 's04-K%03d' % (len(self.parking) + 1), 'kind': 'street', 'line': [r4(a), r4(b)],
                                     'spaces': int((L - 20) / 6.5), 'entrance': r4(a), 'levels': 1})

    def name_lots(self):
        used = set()
        for b in self.bld:
            lot = b['lot']; sp = lot['building']['spec']
            for i, (use, name) in enumerate(NAMES):
                if i in used or lot['use'] != use: continue
                if use in ('hotel', 'office', 'apartments') and sp['storeys'] < 5: continue
                if use == 'warehouse' and sp['style'] != 'castiron': continue
                if use == 'restaurant' and 'street' not in (sp['faces'][1], sp['faces'][3]): continue
                lot['name'] = name; used.add(i)
                kind = {'hotel': 'landmark', 'restaurant': 'restaurant', 'shop': 'shop', 'office': 'work', 'warehouse': 'work', 'apartments': 'home'}[use]
                fm = add(b['O'], mul(b['u'], b['W'] / 2))
                self.places.append({'id': self.place_id(), 'name': name, 'kind': kind, 'at': r4(add(fm, mul(b['n'], 3.2))), 'facing': round(rot_of(b['n']) + PI, 4)})
                break
        lofts = [b for b in self.bld if b['des']['style'] == 'castiron' and b['run']['kind'] == 'street' and not b['lot'].get('name')]
        if lofts:
            g = max(lofts, key=lambda b: (b['W'] * b['D'], -b['lot']['building']['spec']['seed']))
            g['lot']['use'] = 'garage'; g['lot']['name'] = 'Old Town Garage'; sp = g['lot']['building']['spec']
            ent = add(add(g['O'], mul(g['u'], g['W'] / 2)), mul(g['n'], 2.5))
            self.parking.append({'id': 's04-K%03d' % (len(self.parking) + 1), 'kind': 'garage', 'poly': g['lot']['poly'],
                                 'spaces': int(g['W'] * g['D'] / 30 * sp['storeys']), 'entrance': r4(ent), 'levels': sp['storeys']})
            self.places.append({'id': self.place_id(), 'name': 'Old Town Garage', 'kind': 'parking', 'at': r4(ent), 'facing': round(rot_of(g['n']) + PI, 4)})

    def build(self):
        blocks = [b for b in self.d['blocks'] if b['district'] == 'dt-old-town']
        self.civic()
        for blk in sorted(blocks, key=lambda b: (cs.centroid(b['poly'])[1], cs.centroid(b['poly'])[0])):
            rng = random.Random(hash_str(blk['id']))
            for run in self.runs_of(blk): self.place_run(blk, run, rng)
            self.street_dressing(blk)
        self.faces(); self.name_lots()
        for b in self.bld: b['lot']['building']['spec'] = {k: v for k, v in b['lot']['building']['spec'].items()}
        return {'format': 'midtown-city-section', 'version': 1, 'id': SID, 'name': 'Old Town',
                'note': 'Written by tools/sections/s04.py from the approved map and its design tables; regenerate rather than edit by hand. '
                        'City Hall, the County Courthouse and the Central Library are landmarks (footprint, height, and a stand-in kit '
                        'spec under spec.standIn) on lots left open for the landmarks kit.',
                'districts': ['dt-old-town'], 'author': 'section 4 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
                'lots': self.lots, 'rules': [], 'landmarks': self.landmarks, 'ground': self.ground, 'furniture': self.furniture,
                'planting': self.planting, 'places': self.places, 'parking': self.parking, 'collision': self.collision}

def main():
    S = Section().build()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(S, f, indent=1, ensure_ascii=False)
    built = [l for l in S['lots'] if l.get('building')]; by = {}
    for l in built: st = l['building']['spec']['style']; by[st] = by.get(st, 0) + 1
    inst = sum(2 * (s['w'] + s['d']) * s['storeys'] + s['w'] * s['d'] for s in (l['building']['spec'] for l in built))
    print('wrote', os.path.relpath(OUT, ROOT))
    print('lots %d (buildings %d, open %d); by style %s; kit instances ~%d; landmarks %d; places %d; parking %d; furniture %d; planting %d'
          % (len(S['lots']), len(built), len(S['lots']) - len(built), by, inst, len(S['landmarks']), len(S['places']), len(S['parking']), len(S['furniture']), len(S['planting'])))

if __name__ == '__main__':
    main()
