"""SECTION 11, EXPRESSWAY CENTER AND THE SOUTH-EAST (2026-12-22): writes assets/city/sections/s11-expressway-center.json.
Stdlib only, deterministic: the same map, the same streets-kit export and these tables always write the same file.

  python -I tools/sections/s11.py                     writes the section file (it runs tools/city-streets-export.mjs for
                                                      the streets kit's local streets and lots in s11's bounds first)
  python -I tools/city-section.py check assets/city/sections/s11-expressway-center.json

The south-east of the mainland, where Expressway 9 runs north to south (Sarasota's University Parkway and Bradenton's
SR 70 at I-75, in spirit). Six districts:
  Expressway Center (fl-commercial-strip)  the regional mall (the landmarks kit's Expressway Center, three anchors) inside
                                a ring road with planted car-park islands and royal-palm entry drives from Sabal Road and
                                Mill Road; a power centre round it (a home centre, a wholesale club, a cinema, junior anchors),
                                outparcel restaurants and banks; hotels at the three interchanges; Palmetto Pointe and Sabal
                                Pointe office parks round retention lakes; a church campus and a medical pavilion; an auto row
                                and RV and boat dealers on the expressway's west side; a Christian academy; garden
                                apartments behind the commercial (the Reserve at Mill Road).
  Southgate Commons (fl-commercial-strip)  the power centre round the landmarks kit's big-box store, the Southgate Outlet
                                Village (two arcades of Mission-revival shops on a palm lane), a travel centre and motels at the
                                south exit, a medical park, a charter school, a church, Southgate Lake park.
  Cypress Lakes (suburb-house)  4,300 lots on the streets kit's own streets, walled and gated subdivisions (1978 to 2006,
                                an era per subdivision) round the map's three lakes and fourteen retention lakes, clubhouses with
                                pools, a middle school, sound walls along the expressway.
  Eastgate (suburb-house)       1,900 lots of 1950s-70s stucco ranches, era by street cell; Eastgate Plaza at Ranch Road and
                                Sabal Road, the elementary school, two churches, Eastgate Park round its pond.
  Laurel Terrace (suburb-apartment)  low apartment courts, townhouses and duplexes on the kit's apartment lots, a 1960s
                                strip and a church on Broadway East.
  Sawgrass Preserve (park)      pine flatwoods, cypress domes and sabal hammocks (planting), the slough's prairie, sand
                                trails and a boardwalk, a canoe launch on Upper Sawgrass Lake, the ranger station (landmarks kit),
                                two trailhead car parks.

HOW IT IS BUILT (format v1.2, as section 8): the houses, the apartment courts and the strip plazas on the kit's frontage
lots are `layout: "street-lots"` rules (assets/city/street-lots.js lays them out the same in the viewer, the checker and
the engine). Everything else is listed. Everything built over kit lots is in `claims`.
"""
import importlib.util, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's11-expressway-center'
PRE = 's11'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
EXPORT = os.path.join(ROOT, '.claude', 'city-streets', SID + '.streets.json')
BAY = 6.0
PI = math.pi
MINE = ['expressway-center', 'southgate', 'cypress-lakes', 'sawgrass', 'eastgate', 'laurel-terrace']
PIECE_BAYS = {k: v[1] for k, v in cs.KIT_PIECES.items()}

# ------------------------------------------------------------------ small maths and a seeded generator (as s08)
def rng(seed):
    a = [seed & 0xffffffff]
    def r():
        a[0] = (a[0] + 0x6D2B79F5) & 0xffffffff; t = a[0]
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xffffffff
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296.0
    return r
def hstr(s):
    h = 2166136261
    for c in s: h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return h
def r2(v): return round(v, 2)
def pt(p): return [r2(p[0]), r2(p[1])]
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def mul(a, s): return (a[0] * s, a[1] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1]
def norm(a): l = math.hypot(*a) or 1; return (a[0] / l, a[1] / l)
def rot_of(nf): return math.atan2(-nf[0], -nf[1])          # a front facing nf (the kit: rot 0 faces -z)
def pick_w(r, mix):
    tot = sum(m[0] for m in mix); x = r() * tot
    for w, v in mix:
        x -= w
        if x <= 0: return v
    return mix[-1][1]
def bbox(P): return cs.bbox(P)
def rect(x0, z0, x1, z1): return [[min(x0, x1), min(z0, z1)], [max(x0, x1), min(z0, z1)], [max(x0, x1), max(z0, z1)], [min(x0, x1), max(z0, z1)]]
NF = {'N': (0.0, -1.0), 'S': (0.0, 1.0), 'E': (1.0, 0.0), 'W': (-1.0, 0.0)}

# ------------------------------------------------------------------ the inputs
cs.ensure_streets(SID, streets_only=True)
E = json.load(open(EXPORT, encoding='utf-8'))
D = cs.load_map()
IDX = cs.load_index()
SEC = next(s for s in IDX['sections'] if s['id'] == SID)
DIST = {x['id']: x for x in D['districts']}
_lm = open(os.path.join(ROOT, 'assets', 'city', 'landmarks.js'), encoding='utf-8').read()
LMK = {p['id']: p for p in json.loads(_lm[_lm.index('/*JSON-BEGIN*/') + 14:_lm.index('/*JSON-END*/')])}

class BandPoly:
    """A point-in-polygon test for the big water polygons: its edges bucketed by z band."""
    def __init__(self, P, band=25.0):
        self.b = band; self.B = {}; self.bb = bbox(P)
        for i in range(len(P)):
            a, c = P[i - 1], P[i]
            for k in range(int(math.floor(min(a[1], c[1]) / band)), int(math.floor(max(a[1], c[1]) / band)) + 1): self.B.setdefault(k, []).append((a, c))
    def inside(self, x, z):
        if not (self.bb[0] <= x <= self.bb[2] and self.bb[1] <= z <= self.bb[3]): return False
        n = False
        for a, c in self.B.get(int(math.floor(z / self.b)), []):
            if (a[1] > z) != (c[1] > z) and x < a[0] + (z - a[1]) * (c[0] - a[0]) / (c[1] - a[1]): n = not n
        return n
OPENW = [BandPoly(w['poly']) for w in D['_open']]
PONDW = [BandPoly(w['poly']) for w in D['_ponds']]
ISLW = [BandPoly(i['poly']) for i in D['islands']]
CREEKS = [w for w in D['water'] if w['kind'] == 'creek']
CREEK_SEGS = {}                           # the creeks' segments bucketed in 100 m cells (a fast wet test)
for c in CREEKS:
    L = c['line']; h = c['width'] / 2 + 6
    for i in range(len(L) - 1):
        a_, b_ = L[i], L[i + 1]
        for gx in range(int(math.floor((min(a_[0], b_[0]) - h) / 100)), int(math.floor((max(a_[0], b_[0]) + h) / 100)) + 1):
            for gz in range(int(math.floor((min(a_[1], b_[1]) - h) / 100)), int(math.floor((max(a_[1], b_[1]) + h) / 100)) + 1):
                CREEK_SEGS.setdefault((gx, gz), []).append((a_, b_, c['width'] / 2))
def wet(p, pad=0.0):
    x, z = p[0], p[1]
    if any(w.inside(x, z) for w in PONDW): return True
    for a_, b_, hw in CREEK_SEGS.get((int(math.floor(x / 100)), int(math.floor(z / 100))), []):
        if cs.seg_dist([x, z], a_, b_) < hw + pad: return True
    if not any(w.inside(x, z) for w in OPENW): return False
    return not any(i.inside(x, z) for i in ISLW)
_DC = {}
def district_of(p):
    k = (round(p[0], 1), round(p[1], 1))
    if k not in _DC:
        x = cs.district_at(D, list(p)); _DC[k] = x['id'] if x else None
    return _DC[k]
def mine(p): return district_of(p) in MINE

ROADS = []
for r in E['roads']: ROADS.append({'id': r['id'], 'hw': r['hw'], 'line': r['line'], 'local': r['local'], 'cls': r['cls'], 'name': r['name']})
for r in D['_roads']: ROADS.append({'id': 'map:' + r['id'], 'hw': r['width'] / 2, 'line': r['line'], 'local': False, 'cls': r.get('class'), 'name': r.get('name')})
RG = {}; RC = 100.0
for r in ROADS:
    L = r['line']
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]; h = r['hw'] + 6
        for gx in range(int(math.floor((min(a[0], b[0]) - h) / RC)), int(math.floor((max(a[0], b[0]) + h) / RC)) + 1):
            for gz in range(int(math.floor((min(a[1], b[1]) - h) / RC)), int(math.floor((max(a[1], b[1]) + h) / RC)) + 1):
                RG.setdefault((gx, gz), []).append((a, b, r))
def road_near(p, margin=0.4):
    for a, b, r in RG.get((int(math.floor(p[0] / RC)), int(math.floor(p[1] / RC))), []):
        if cs.seg_dist(list(p), a, b) < r['hw'] + margin: return r
    return None
def samples(P, step=4.0):
    out = []
    for i in range(len(P)):
        a, b = P[i], P[(i + 1) % len(P)]; n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        for k in range(n): out.append((a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n))
    c = cs.centroid(P); out.append((c[0], c[1]))
    bb = bbox(P)
    if (bb[2] - bb[0]) > 30 and (bb[3] - bb[1]) > 30:         # an inner grid too (a road could cross a big pad's middle)
        nx = int((bb[2] - bb[0]) // 25); nz = int((bb[3] - bb[1]) // 25)
        for i in range(1, nx):
            for j in range(1, nz):
                q = (bb[0] + (bb[2] - bb[0]) * i / nx, bb[1] + (bb[3] - bb[1]) * j / nz)
                if cs.inside(list(q), P): out.append(q)
    return out
def clear_ground(P, margin=0.4, districts=None):
    for q in samples(P):
        if road_near(q, margin) or wet(q): return False
    if districts is not None:
        if not all(district_of(q) in districts for q in P): return False
    return True
def height(spec): return cs.building_height(spec)

# ------------------------------------------------------------------ occupancy: every lot and drive of this file, kept apart
OCC = {}; OC = 60.0
def occ_cells(bb):
    for gx in range(int(math.floor(bb[0] / OC)), int(math.floor(bb[2] / OC)) + 1):
        for gz in range(int(math.floor(bb[1] / OC)), int(math.floor(bb[3] / OC)) + 1): yield (gx, gz)
def occupied(P):
    bb = bbox(P); seen = set()
    for c in occ_cells(bb):
        for k, Q, qb in OCC.get(c, []):
            if k in seen: continue
            seen.add(k)
            if cs.bb_overlap(bb, qb, -0.05) and cs.polys_overlap(P, Q): return True
    return False
NOCC = [0]
def occupy(key, P):
    if key is None: NOCC[0] += 1; key = 'o%d' % NOCC[0]
    bb = bbox(P)
    for c in occ_cells(bb): OCC.setdefault(c, []).append((key, P, bb))

# ------------------------------------------------------------------ the file's parts
LOTS, LANDMARKS, GROUND, FURN, PLANT, PLACES, PARKING, COLL = [], [], [], [], [], [], [], []
CNT = {'L': 0, 'P': 0, 'K': 0, 'M': 0}
def nid(k):
    CNT[k] += 1; return '%s-%s%05d' % (PRE, k, CNT[k]) if k == 'L' else '%s-%s%03d' % (PRE, k, CNT[k])
SEED = [110000]
def seed(): SEED[0] += 1; return SEED[0]

def front_test(at, rot, W):
    """The checker's own test of a 'street' front: a map road or a local street within 30 m straight out of the front's middle."""
    c, s = math.cos(rot), math.sin(rot); mid = [at[0] + c * W / 2, at[1] - s * W / 2]; out = [-s, -c]
    return any(cs.road_hit(D, [mid[0] + out[0] * t, mid[1] + out[1] * t], 0) is not None for t in (3, 8, 14, 22, 30))
def foot(at, rot, W, Dp):
    c, s = math.cos(rot), math.sin(rot); P = lambda px, pz: [at[0] + c * px + s * pz, at[1] - s * px + c * pz]
    return [P(0, 0), P(W, 0), P(W, Dp), P(0, Dp)]
def size_of(spec):
    if spec.get('piece'): bw, bd = PIECE_BAYS[spec['piece']]
    else: bw, bd = spec['w'], spec['d']
    return bw * BAY, bd * BAY
def place(lot_poly, fmid, nf, spec, setback, lateral=0.0, tol=0.25):
    W, Dp = size_of(spec); rot = rot_of(nf); u = (math.cos(rot), -math.sin(rot))
    F = add(fmid, mul(nf, -setback)); at = add(F, mul(u, lateral - W / 2))
    R4 = foot(at, rot, W, Dp)
    if any(not cs.inside_tol(q, lot_poly, tol) for q in R4): return None
    return [r2(at[0]), r2(at[1])], round(rot, 6), R4

def add_lot(poly, use, spec=None, at=None, rot=0.0, name=None, styleOverride=None, note=None, extra=None, occ=True):
    lid = nid('L'); o = {'id': lid, 'poly': [pt(p) for p in poly], 'use': use}
    if name: o['name'] = name
    if styleOverride: o['styleOverride'] = True; o['note'] = styleOverride
    if note: o['note'] = (o.get('note', '') + ' ' + note).strip()
    if spec is not None:
        spec = dict(spec); spec['lettering'] = False
        W, _ = size_of(spec)
        ft = 'street' if front_test(at, rot, W) else 'side'
        spec['faces'] = [ft, 'side', 'back', 'side']
        o['building'] = {'spec': spec, 'at': at, 'rot': rot}
    else: o['building'] = None
    if extra: o.update(extra)
    LOTS.append(o)
    if occ: occupy(lid, o['poly'])
    return o

# ------------------------------------------------------------------ the streets kit's lots, and claims
KLOTS = [l for l in E['lots'] if l['district'] in MINE and mine(cs.centroid(l.get('whole') or l['poly']))]
KBY = {l['id']: l for l in KLOTS}
DROP = set(); CLAIMS = []
KG = {}
for l in KLOTS:
    Q = l.get('whole') or l['poly']
    for c in occ_cells(bbox(Q)): KG.setdefault(c, []).append((l['id'], Q))
def claim(P):
    """Hand-placed ground wins: drop every kit lot under P (and claim the area in the file)."""
    CLAIMS.append([pt(p) for p in P])
    bb = bbox(P)
    for c in occ_cells(bb):
        for lid, Q in KG.get(c, []):
            if lid not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): DROP.add(lid)
def kit_hit(P):
    bb = bbox(P)
    for c in occ_cells(bb):
        for lid, Q in KG.get(c, []):
            if lid not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): return True
    return False
def whole_of(lid): return KBY[lid].get('whole') or KBY[lid]['poly']
ROADBY = {r['id']: r for r in E['roads']}
def x_at(rid, z):
    L = ROADBY[rid]['line']
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]
        if (a[1] - z) * (b[1] - z) <= 0 and a[1] != b[1]: return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])
    return min(L, key=lambda p: abs(p[1] - z))[0]
def z_at(rid, x):
    L = ROADBY[rid]['line']
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]
        if (a[0] - x) * (b[0] - x) <= 0 and a[0] != b[0]: return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
    return min(L, key=lambda p: abs(p[0] - x))[1]
def XE(z): return x_at('expressway-9', z)
def exp_near(p, margin):
    for a, b, r in RG.get((int(math.floor(p[0] / RC)), int(math.floor(p[1] / RC))), []):
        if ('expressway' in r['id']) and cs.seg_dist(list(p), a, b) < r['hw'] + margin: return r
    return None
def exp_clear_x(z0, z1, side, margin=6.0):
    """The first x (east: side 1, west: -1) clear of the expressway and its ramps between z0 and z1."""
    best = None
    for k in range(0, 21):
        z = z0 + 2 + (z1 - z0 - 4) * k / 20; x = XE(z)
        for d in range(20, 200, 2):
            q = (x + side * d, z)
            if not exp_near(q, margin): break
        v = x + side * d
        best = v if best is None else (max(best, v) if side > 0 else min(best, v))
    return best
LOCAL = {}
for r in E['roads']:
    if r['local'] and r['district'] in MINE: LOCAL[(r['district'], r['name'])] = r
HW_LOCAL, HW_ART = 7.5, 15.0

# ------------------------------------------------------------------ the set-piece tools
def frame(outer, inner, kind, note=None):
    """Ground over the rectangle `outer` less the rectangle `inner` (four strips): the viewer draws all ground at one height,
    so ground pieces must not overlap."""
    o = bbox(outer); i = bbox(inner)
    for q in ((o[0], o[1], o[2], i[1]), (o[0], i[3], o[2], o[3]), (o[0], i[1], i[0], i[3]), (i[2], i[1], o[2], i[3])):
        if q[2] - q[0] > 0.5 and q[3] - q[1] > 0.5:
            g = {'kind': kind, 'poly': [pt(p) for p in rect(*q)]}
            if note: g['note'] = note
            GROUND.append(g)
def rounded(R, rad, n=4):
    """A rectangle with rounded corners (radius rad, n segments a corner), as a ring."""
    x0, z0, x1, z1 = bbox(R); out = []
    for cx, cz, a0 in ((x1 - rad, z0 + rad, -PI / 2), (x1 - rad, z1 - rad, 0.0), (x0 + rad, z1 - rad, PI / 2), (x0 + rad, z0 + rad, PI)):
        for k in range(n + 1):
            a = a0 + (PI / 2) * k / n; out.append([cx + rad * math.cos(a), cz + rad * math.sin(a)])
    return out
def lamps_along(a, b, step=36.0, off=(0, 0), rot=0.0):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L // step))
    for k in range(n + 1):
        q = (a[0] + (b[0] - a[0]) * k / n + off[0], a[1] + (b[1] - a[1]) * k / n + off[1])
        FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot, 4)})
def drive(P, name=None, lamps=True, palms=None, note=None):
    """A private drive (a ring road, a service road): pavement, kept clear of lots, lamps along one side."""
    g = {'kind': 'pavement', 'poly': [pt(p) for p in P], 'note': note or ('a private drive' + (' (%s)' % name if name else ''))}
    GROUND.append(g); occupy(None, P)
    b = bbox(P); horiz = (b[2] - b[0]) >= (b[3] - b[1])
    if lamps:
        if horiz: lamps_along((b[0] + 4, b[1] - 1.2), (b[2] - 4, b[1] - 1.2), 40, rot=0.0)
        else: lamps_along((b[0] - 1.2, b[1] + 4), (b[0] - 1.2, b[3] - 4), 40, rot=PI / 2)
    if palms:
        if horiz:
            for zz in (b[1] - 2.5, b[3] + 2.5):
                x = b[0] + 6
                while x < b[2] - 4: PLANT.append({'kind': palms, 'at': [r2(x), r2(zz)], 'scale': 1.05}); x += 13
        else:
            for xx in (b[0] - 2.5, b[2] + 2.5):
                z = b[1] + 6
                while z < b[3] - 4: PLANT.append({'kind': palms, 'at': [r2(xx), r2(z)], 'scale': 1.05}); z += 13
def carpark(P, face, lot_id=None, name=None, islands=True, trees=('sabal-palm', 'live-oak'), note=None, occ=False):
    """A surface car park over rectangle P: rows of parking between planted islands (lawn strips with palms and lamps).
    `face` is the side its entrance is on. The rows run across the face (aisles toward the building)."""
    b = bbox(P); x0, z0, x1, z1 = b
    horiz_rows = face in ('N', 'S')         # rows run east-west when the entrance is north or south
    span = (z1 - z0) if horiz_rows else (x1 - x0)
    total = 0
    if not islands or span < 50:
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in P], 'spaces': int(abs(cs.area(P)) / 28), 'entrance': pt(edge_mid(P, face)), **({'lot': lot_id} if lot_id else {}), **({'note': note} if note else {})})
        if occ: occupy(None, P)
        return
    n = max(1, int(round(span / 40.0))); step = span / n
    for k in range(n):
        a = (z0 if horiz_rows else x0) + k * step; c = a + step - (3.0 if k < n - 1 else 0)
        Q = rect(x0, a, x1, c) if horiz_rows else rect(a, z0, c, z1)
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in Q], 'spaces': int(abs(cs.area(Q)) / 28), 'entrance': pt(edge_mid(Q, face)), **({'lot': lot_id} if lot_id else {}), **({'note': note} if note else {})})
        if k < n - 1:
            I = rect(x0 + 6, c, x1 - 6, c + 3.0) if horiz_rows else rect(c, z0 + 6, c + 3.0, z1 - 6)
            GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in I], 'note': 'a planted car-park island'})
            ib = bbox(I); L = (ib[2] - ib[0]) if horiz_rows else (ib[3] - ib[1]); m = max(1, int(L // 16))
            for j in range(m + 1):
                q = (ib[0] + L * j / m, (ib[1] + ib[3]) / 2) if horiz_rows else ((ib[0] + ib[2]) / 2, ib[1] + L * j / m)
                PLANT.append({'kind': trees[(j + k) % len(trees)], 'at': pt(q), 'scale': 1.0})
                if j % 3 == 1: FURN.append({'kind': 'streetlight', 'at': pt((q[0] + (4 if horiz_rows else 0), q[1] + (0 if horiz_rows else 4))), 'rot': 0.0})
    if occ: occupy(None, P)
def edge_mid(P, face):
    b = bbox(P)
    return {'N': ((b[0] + b[2]) / 2, b[1]), 'S': ((b[0] + b[2]) / 2, b[3]), 'E': (b[2], (b[1] + b[3]) / 2), 'W': (b[0], (b[1] + b[3]) / 2)}[face]

def site(P, face, spec, name, use, sb=None, why=None, parking=True, lateral=0.0, place_kind=None, note=None, sign=True,
         districts=None, claim_kit=False, palms=('royal-palm', 'sabal-palm'), extra=None, back_parking=False):
    """A pad: the building in rectangle P facing `face` ('N','S','E','W'), set back sb from that edge (None: at the back
    of the pad, its car park in front), its car park with planted islands in front. Returns the lot or None."""
    P = [list(p) for p in P]
    if not clear_ground(P, 0.4, districts or MINE): WHY_MISS[0] = 'ground (road, water or district)'; return None
    if occupied(P): WHY_MISS[0] = 'occupied'; return None
    if claim_kit: claim(P)
    elif kit_hit(P): WHY_MISS[0] = 'kit lot'; return None
    nf = NF[face]; fmid = edge_mid(P, face)
    b = bbox(P); depth = (b[3] - b[1]) if face in ('N', 'S') else (b[2] - b[0]); wide = (b[2] - b[0]) if face in ('N', 'S') else (b[3] - b[1])
    W, Dp = size_of(spec)
    s0 = sb if sb is not None else max(3.0, min(depth - Dp - 5.0, 95.0))
    got = None
    for s in (s0, s0 - 4, s0 - 8, 3.0):
        if s < 2: continue
        got = place(P, fmid, nf, spec, s, lateral)
        if got: s0 = s; break
    if not got: WHY_MISS[0] = 'does not fit (%.0f x %.0f in %.0f wide, %.0f deep)' % (W, Dp, wide, depth); return None
    at, rot, R4 = got
    if any(road_near(q, 0.3) for q in samples(R4, 6)): WHY_MISS[0] = 'building on a road'; return None
    o = add_lot(P, use, spec, at, rot, name=name, styleOverride=why, note=note, extra=extra)
    u = (math.cos(rot), -math.sin(rot))
    Kbb = None
    if parking and s0 > 14:
        # the car park in front of the building: its frontage plus 30 m each side, at most 70 m deep from the building
        cx = lateral; half = min(wide / 2 - 2, W / 2 + 30)
        lo = max(-wide / 2 + 2, cx - half); hi = min(wide / 2 - 2, cx + half)
        A = add(fmid, mul(u, lo)); B = add(fmid, mul(u, hi)); inner = mul(nf, -(s0 - 3)); outer = mul(nf, -max(1.5, s0 - 73))
        K = [add(A, outer), add(B, outer), add(B, inner), add(A, inner)]
        carpark([list(q) for q in K], face, o['id']); Kbb = bbox(K)
    # the pad's lawn, round its car park (never under it: the two would fight in depth)
    if Kbb is None: lawns = [b]
    else: lawns = [(b[0], b[1], b[2], Kbb[1]), (b[0], Kbb[3], b[2], b[3]), (b[0], Kbb[1], Kbb[0], Kbb[3]), (Kbb[2], Kbb[1], b[2], Kbb[3])]
    for q in lawns:
        if q[2] - q[0] > 1.0 and q[3] - q[1] > 1.0: GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in rect(*q)], 'note': 'the pad\'s lawn, verges and swales'})
    if back_parking:
        bk = bbox(R4)
        if face in ('N', 'S'):
            zz0 = bk[3] + 3 if face == 'N' else b[1] + 2; zz1 = b[3] - 2 if face == 'N' else bk[1] - 3
        else:
            zz0 = bk[2] + 3 if face == 'W' else b[0] + 2; zz1 = b[2] - 2 if face == 'W' else bk[0] - 3
        if zz1 - zz0 > 12:
            Q = rect(b[0] + 3, zz0, b[2] - 3, zz1) if face in ('N', 'S') else rect(zz0, b[1] + 3, zz1, b[3] - 3)
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in Q], 'spaces': int(abs(cs.area(Q)) / 30), 'entrance': pt(edge_mid(Q, face)), 'lot': o['id'], 'note': 'staff and service parking behind'})
    rest = depth - s0 - Dp
    if rest > 22 and not back_parking:
        bk = bbox(R4)
        Q = {'N': rect(b[0] + 1, bk[3] + 2, b[2] - 1, b[3] - 1), 'S': rect(b[0] + 1, b[1] + 1, b[2] - 1, bk[1] - 2),
             'W': rect(bk[2] + 2, b[1] + 1, b[2] - 1, b[3] - 1), 'E': rect(b[0] + 1, b[1] + 1, bk[0] - 2, b[3] - 1)}[face]
        qb = bbox(Q); rr = rng(hstr(o['id']))
        for k in range(min(8, int(abs(cs.area(Q)) / 1500))):
            PLANT.append({'kind': ['live-oak', 'sabal-palm', 'pine', 'shrub'][int(rr() * 4)], 'at': pt((qb[0] + 2 + rr() * (qb[2] - qb[0] - 4), qb[1] + 2 + rr() * (qb[3] - qb[1] - 4))), 'scale': round(0.9 + rr() * 0.4, 2)})
    rb = rng(hstr(o['id']) ^ 0x5bd1)
    sp = ['live-oak', 'sabal-palm', 'live-oak', 'pine', 'shrub']
    for (ea, eb) in ((P[(i - 1) % 4], P[i]) for i in range(4)):
        mid_e = ((ea[0] + eb[0]) / 2, (ea[1] + eb[1]) / 2)
        if math.hypot(mid_e[0] - fmid[0], mid_e[1] - fmid[1]) < 1.0: continue          # not along the front
        L = math.hypot(eb[0] - ea[0], eb[1] - ea[1]); n = int(L // 32)
        for k in range(1, n):
            q = (ea[0] + (eb[0] - ea[0]) * k / n, ea[1] + (eb[1] - ea[1]) * k / n)
            q = (q[0] + (fmid[0] - q[0]) * 0.0, q[1])
            if any(cs.inside_tol(list(q), R4, 3.0) for _ in (0,)): continue
            PLANT.append({'kind': sp[int(rb() * len(sp))], 'at': pt((q[0] + (cs.centroid(P)[0] - q[0]) * 2.5 / max(1.0, abs(cs.centroid(P)[0] - q[0]) + abs(cs.centroid(P)[1] - q[1])) , q[1] + (cs.centroid(P)[1] - q[1]) * 2.5 / max(1.0, abs(cs.centroid(P)[0] - q[0]) + abs(cs.centroid(P)[1] - q[1])))), 'scale': round(0.9 + rb() * 0.4, 2)})
    if sign:
        FURN.append({'kind': 'sign', 'at': pt(add(add(fmid, mul(u, -wide / 2 + 4)), mul(nf, -1.0))), 'rot': round(rot, 4), 'note': 'the pylon sign (an anchor for the signs kit)'})
    if palms:
        for k, t in enumerate((-wide / 2 + 3, wide / 2 - 3)):
            PLANT.append({'kind': palms[k % len(palms)], 'at': pt(add(add(fmid, mul(u, t)), mul(nf, -0.8))), 'scale': 1.1})
    if name and place_kind:
        PLACES.append({'id': nid('P'), 'name': name, 'kind': place_kind, 'at': pt(add(fmid, mul(nf, -1.0))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
    return o

# ------------------------------------------------------------------ the kinds of building the set pieces use
WHY_MEDREV = 'Mission and Mediterranean revival in the strip zone (medrev is made for civic, waterfront and resort): the Florida commercial habit the zone list leaves out.'
WHY_APT = 'Garden apartments behind the commercial strip (the apartment pieces are made for suburb-apartment): the Florida pattern of a complex off a frontage road.'
WHY_CIVIC = 'A school or a public building in the civic style outside the civic zone.'
WHY_HOUSE_ZONE = 'A neighbourhood shopping corner, church or school on an arterial in a house zone (the commercial and civic kit pieces), the Florida pattern the zone list leaves out.'
WHY_APT_ZONE = 'A 1960s strip, a church and a petrol station on Broadway East in an apartment zone, a pattern the zone list leaves out.'
def K(kind, r, **kw):
    """(spec, use, why) for a kind of building; r is a seeded generator."""
    v = lambda n: int(r() * n)
    if kind == 'hotel':
        return {'style': 'modern', 'w': 9 + v(4), 'd': 3, 'storeys': 4 + v(3), 'seed': seed(), 'variant': v(4), 'top': ['slab', 'fascia'][v(2)]}, 'hotel', None
    if kind == 'hotel-med':
        return {'style': 'medrev', 'w': 10 + v(3), 'd': 3, 'storeys': 4 + v(3), 'seed': seed(), 'variant': v(5), 'top': ['eave', 'mission'][v(2)], **({'crown': 'crown/tile-hip'} if r() < 0.5 else {})}, 'hotel', WHY_MEDREV
    if kind == 'suites':
        return {'style': 'modern', 'w': 7 + v(3), 'd': 3, 'storeys': 3 + v(2), 'seed': seed(), 'variant': v(4), 'top': 'fascia'}, 'hotel', None
    if kind == 'motel': return {'piece': 'commercial/motel', 'seed': seed(), 'variant': v(5)}, 'motel', None
    if kind == 'gas': return {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': v(5)}, 'petrol', None
    if kind == 'outparcel': return {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': v(5)}, kw.get('use', 'restaurant'), None
    if kind == 'bank': return {'style': 'modern', 'w': 4, 'd': 3, 'storeys': 1 + v(2), 'seed': seed(), 'variant': v(4), 'top': 'slab'}, 'office', None
    if kind == 'dealer': return {'style': 'modern', 'w': 9 + v(4), 'd': 6 + v(2), 'storeys': 1 + (1 if r() < 0.4 else 0), 'seed': seed(), 'variant': v(4), 'top': ['slab', 'fascia'][v(2)]}, 'shop', None
    if kind == 'bigbox': return {'style': 'strip', 'w': kw.get('w', 16 + v(4)), 'd': kw.get('d', 12 + v(3)), 'storeys': 2, 'seed': seed(), 'variant': v(4), 'top': ['tower', 'parapet'][v(2)]}, 'shop', None
    if kind == 'junior': return {'style': 'strip', 'w': kw.get('w', 8 + v(4)), 'd': kw.get('d', 7 + v(3)), 'storeys': 1 + (1 if r() < 0.4 else 0), 'seed': seed(), 'variant': v(4), 'top': ['tower', 'parapet', 'mansard'][v(3)]}, 'shop', None
    if kind == 'plaza': return {'style': 'strip', 'w': kw.get('w', 10 + v(5)), 'd': kw.get('d', 4 + v(2)), 'storeys': 1, 'seed': seed(), 'variant': v(4), 'top': kw.get('top', ['parapet', 'mansard', 'tower'][v(3)])}, 'shop', None
    if kind == 'office': return {'style': 'modern', 'w': kw.get('w', 7 + v(5)), 'd': kw.get('d', 4 + v(2)), 'storeys': kw.get('storeys', 2 + v(3)), 'seed': seed(), 'variant': v(4), 'top': ['slab', 'fascia'][v(2)]}, 'office', None
    if kind == 'office-med': return {'style': 'medrev', 'w': 7 + v(4), 'd': 4, 'storeys': 2 + v(2), 'seed': seed(), 'variant': v(5), 'top': ['eave', 'coping'][v(2)]}, 'office', WHY_MEDREV
    if kind == 'cinema': return {'style': 'modern', 'w': 14, 'd': 11, 'storeys': 3, 'seed': seed(), 'variant': v(4), 'top': 'fascia'}, 'shop', None
    if kind == 'church': return {'style': 'modern', 'w': kw.get('w', 10), 'd': kw.get('d', 8), 'storeys': 2, 'seed': seed(), 'variant': v(4), 'top': 'fascia'}, 'church', None
    if kind == 'church-med': return {'style': 'medrev', 'w': 5, 'd': 8, 'storeys': 3, 'seed': seed(), 'variant': v(5), 'top': 'mission', 'crown': 'crown/campanile'}, 'church', kw.get('why', WHY_MEDREV)
    if kind == 'school': return {'style': 'civic', 'w': kw.get('w', 14), 'd': kw.get('d', 4), 'storeys': 2, 'seed': seed(), 'variant': v(4), 'top': 'attic'}, 'school', kw.get('why', WHY_CIVIC)
    if kind == 'school-modern': return {'style': 'modern', 'w': kw.get('w', 14), 'd': kw.get('d', 5), 'storeys': 2, 'seed': seed(), 'variant': v(4), 'top': 'slab'}, 'school', kw.get('why')
    if kind == 'storage': return {'style': 'strip', 'w': kw.get('w', 14), 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': v(4), 'top': 'parapet'}, 'warehouse', None
    if kind == 'garden': return {'piece': 'apartment/garden', 'seed': seed(), 'variant': v(7)}, 'apartments', kw.get('why', WHY_APT)
    if kind == 'townhouses': return {'piece': 'apartment/townhouses', 'seed': seed(), 'variant': v(7)}, 'townhouse', kw.get('why', WHY_APT)
    if kind == 'medical': return {'style': 'modern', 'w': 8 + v(3), 'd': 5, 'storeys': 3 + v(2), 'seed': seed(), 'variant': v(4), 'top': 'slab'}, 'hospital', None
    if kind == 'arcade': return {'style': 'medrev', 'w': kw.get('w', 6 + v(4)), 'd': kw.get('d', 4), 'storeys': kw.get('storeys', 1 + (1 if r() < 0.35 else 0)) if kw.get('storeys') else 2, 'seed': seed(), 'variant': v(5), 'top': ['mission', 'eave', 'coping'][v(3)]}, 'shop', WHY_MEDREV
    raise KeyError(kind)
def S(P, face, kind, name, place_kind=None, seed0=None, sb=None, why=None, **kw):
    r = rng(seed0 if seed0 is not None else hstr(name or str(P)))
    spec, use, w0 = K(kind, r, **kw)
    if 'use' in kw: use = kw['use']
    extra_kw = {k: kw[k] for k in ('parking', 'lateral', 'note', 'sign', 'districts', 'claim_kit', 'palms', 'back_parking') if k in kw}
    o = site(P, face, spec, name, use, sb=sb, why=why or w0, place_kind=place_kind, **extra_kw)
    if o is None: MISSED.append((name, kind, WHY_MISS[0], [round(v) for v in bbox(P)]))
    return o
MISSED = []
def storage(P, face, name):
    """A self-storage complex: an office by the entrance, then long one-storey rows of units (each its own lot) with drive
    aisles between, behind a fence."""
    P = [list(p) for p in P]; b = bbox(P)
    if not clear_ground(P, 0.4, MINE) or occupied(P) or kit_hit(P): MISSED.append((name, 'storage', 'ground', [round(v) for v in b])); return None
    along_x = face in ('E', 'W')                # the rows run across the depth, parallel to the front
    depth = (b[2] - b[0]) if along_x else (b[3] - b[1]); wide = (b[3] - b[1]) if along_x else (b[2] - b[0])
    nrow = int((depth - 40) // 24); first = None; r = rng(hstr(name))
    w = max(4, min(18, int((wide - 16) // 6)))
    for k in range(nrow):
        d0 = 36 + k * 24                        # 12 m of units, 12 m of aisle
        if along_x:
            x0 = b[0] + d0 if face == 'W' else b[2] - d0 - 12; Q = rect(x0, b[1] + 6, x0 + 12, b[3] - 6)
        else:
            z0 = b[1] + d0 if face == 'N' else b[3] - d0 - 12; Q = rect(b[0] + 6, z0, b[2] - 6, z0 + 12)
        qb = bbox(Q); L = (qb[3] - qb[1]) if along_x else (qb[2] - qb[0])
        spec = {'style': 'strip', 'w': int(L // 6), 'd': 2, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4), 'top': 'parapet'}
        W, Dp = size_of(spec)
        fm = edge_mid(Q, face); got = place(Q, fm, NF[face], spec, 0.0 if False else 0.01)
        if not got: continue
        o = add_lot(Q, 'warehouse', spec, got[0], got[1], name=(name + ', building %d' % (k + 1)) if k else name, note='a row of storage units' if k else 'the storage complex\'s first row and its office')
        first = first or o
    # the office at the front, the aisles, the fence
    ab = bbox(P)
    if along_x:
        A = rect(b[0] + 2, b[1] + 2, b[2] - 2, b[3] - 2)
    else:
        A = rect(b[0] + 2, b[1] + 2, b[2] - 2, b[3] - 2)
    PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(q) for q in rect(*([b[0] + 4, b[1] + 4, b[0] + 30, b[3] - 4] if face == 'W' else [b[2] - 30, b[1] + 4, b[2] - 4, b[3] - 4] if face == 'E' else [b[0] + 4, b[1] + 4, b[2] - 4, b[1] + 30] if face == 'N' else [b[0] + 4, b[3] - 30, b[2] - 4, b[3] - 4]))], 'spaces': 12, 'entrance': pt(edge_mid(P, face)), 'note': name + ': the office car park and the drive aisles beyond the gate'})
    COLL.append({'kind': 'fence', 'line': [pt(q) for q in rect(b[0] + 1, b[1] + 1, b[2] - 1, b[3] - 1) + [[b[0] + 1, b[1] + 1]]], 'height': 2.4, 'note': name + ': the security fence'})
    FURN.append({'kind': 'sign', 'at': pt(edge_mid(P, face)), 'rot': round(rot_of(NF[face]), 4), 'note': name + ' sign'})
    occupy(None, P)
    if first: PLACES.append({'id': nid('P'), 'name': name, 'kind': 'work', 'at': pt(add(edge_mid(P, face), mul(NF[face], -2.0))), 'facing': round(rot_of((-NF[face][0], -NF[face][1])), 4)})
    return first
WHY_MISS = ['']
def row(x0, z0, x1, z1, axis, face, items, gap=6.0, **kw):
    """Pads in a row: along x (axis 'x') or along z, each item (length, kind, name[, place kind[, dict]]). Returns lots."""
    out = []; s = x0 if axis == 'x' else z0
    for it in items:
        L, kind, name = it[0], it[1], it[2]; pk = it[3] if len(it) > 3 else None; ex = dict(kw); ex.update(it[4] if len(it) > 4 else {})
        L = min(L, (x1 if axis == 'x' else z1) - s)
        if L < 30: break
        P = rect(s, z0, s + L, z1) if axis == 'x' else rect(x0, s, x1, s + L)
        if kind == 'park':
            if clear_ground(P, 0.4, MINE) and not occupied(P) and not kit_hit(P):
                o = add_lot(P, 'other', name=name, note=ex.get('note', 'a landscaped green'))
                GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in P], 'note': name or 'lawn'})
                rr = rng(hstr(str(P)))
                for k in range(max(2, int(abs(cs.area(P)) / 900))):
                    PLANT.append({'kind': ['live-oak', 'sabal-palm', 'royal-palm', 'shrub'][int(rr() * 4)], 'at': pt((P[0][0] + 3 + rr() * (P[1][0] - P[0][0] - 6), P[0][1] + 3 + rr() * (P[2][1] - P[0][1] - 6))), 'scale': round(0.8 + rr() * 0.5, 2)})
                out.append(o)
        elif kind == 'lot':
            if clear_ground(P, 0.4, MINE) and not occupied(P) and not kit_hit(P):
                o = add_lot(P, ex.get('use', 'garage'), name=name, note=ex.get('note'))
                carpark(P, face, o['id'], note=ex.get('note'))
                if name and pk: PLACES.append({'id': nid('P'), 'name': name, 'kind': pk, 'at': pt(edge_mid(P, face)), 'facing': 0.0})
                out.append(o)
        elif kind == 'storage':
            out.append(storage(P, face, name))
        elif kind:
            out.append(S(P, face, kind, name, pk, **ex))
        G = rect(s + L, z0, s + L + gap, z1) if axis == 'x' else rect(x0, s + L, x1, s + L + gap)
        if gap > 0.5 and out and out[-1] and ((s + L + gap) <= (x1 if axis == 'x' else z1)) and clear_ground(G, 0.2) and not occupied(G):
            GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in G], 'note': 'a verge between pads'}); occupy(None, G)
        s += L + gap
    return out

# ================================================================== 1. THE LANDMARKS (positions from the landmarks kit)
def lm_world(p):
    a = math.radians(p['rot']); c, s = math.cos(a), math.sin(a); x0, z0 = p['at']; pts = []
    for f in p['foot']:
        if 'r' in f:
            cx, cz, w, d = f['r']; loc = [(cx - w / 2, cz - d / 2), (cx + w / 2, cz - d / 2), (cx + w / 2, cz + d / 2), (cx - w / 2, cz + d / 2)]
        else:
            cx, cz, rr = f['c']; loc = [(cx + rr * math.cos(k * PI / 4), cz + rr * math.sin(k * PI / 4)) for k in range(8)]
        for lx, lz in loc: pts.append((x0 + lx * c + lz * s, z0 - lx * s + lz * c))
    b = bbox(pts); return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]
def landmark(kit_id, use, place_at, place_facing, margin=8.0, note=None, name=None):
    p = LMK[kit_id]; F = lm_world(p); b = bbox(F)
    lotP = rect(b[0] - margin, b[1] - margin, b[2] + margin, b[3] + margin)
    claim(lotP)
    mid = nid('M'); lot = add_lot(lotP, use, name=name or p['name'], extra={'landmark': mid})
    if p.get('site'): lot['site'] = p['site']
    L = {'id': mid, 'name': name or p['name'], 'lot': lot['id'], 'at': p['at'], 'footprint': [pt(q) for q in F], 'height': p['h'],
         'rot': round(math.radians(p['rot']) + PI if p['rot'] <= 0 else math.radians(p['rot']) - PI, 6), 'model': 'assets/city/landmarks.js#' + kit_id,
         'landmarkKit': kit_id, 'note': 'Built by the landmarks kit at its own site: build(\'%s\') (PLACEMENTS at (%g, %g), turned %g deg in the kit\'s convention, front toward (sin, cos); rot here is the section convention). %s' % (kit_id, p['at'][0], p['at'][1], p['rot'], note or '')}
    if p.get('site'): L['site'] = p['site']
    LANDMARKS.append(L)
    PLACES.append({'id': nid('P'), 'name': name or p['name'], 'kind': 'landmark', 'at': pt(place_at), 'facing': round(place_facing, 4)})
    return lot, b

mall_lot, MB = landmark('expressway-mall', 'mall', (5300.0, MB0 := 1412.0), 0.0, margin=6.0,
                        note='The enclosed mall faces south over its own car park (drawn by the kit); its north anchor (Mercer & Dale) opens onto the north car park. The ring road, the other car parks, the entry drives and the outparcels round it are this section\'s.')
bb_lot, BB = landmark('big-box', 'shop', (5200.0, 4362.0), 0.0, margin=6.0, name='Southgate Home & Garden',
                      note='The power centre\'s anchor; its car park (drawn by the kit) runs south to Southgate Commons Drive.')
rs_lot, RSB = landmark('ranger-station', 'civic', (3448.0, 7205.0), -PI / 2, margin=10.0,
                       note='The preserve\'s only building, by Ranch Road; its trailhead car park is beside it.')

# ================================================================== 2. EXPRESSWAY CENTER (z -1000 .. 3000)
# the kit's strip lots on Palmetto Avenue, Sabal Road and Mill Road stay frontage plazas (rules below), except where a
# drive goes through them: those are claimed.
def strip_lot_at(road_tag, side, x):
    for l in KLOTS:
        if l['kind'] == 'strip' and l['id'].startswith('lot-%s-%s-' % (road_tag, side)):
            b = bbox(l['whole'])
            if b[0] <= x <= b[2]: return l
    return None
def gate_through(road_tag, side, x, label):
    """Claim the kit strip lot at x and return its whole polygon's bbox (a drive goes through it to the arterial)."""
    l = strip_lot_at(road_tag, side, x)
    if not l: return None
    b = bbox(l['whole']); claim(rect(b[0], b[1], b[2], b[3]))
    return b
# Sabal Road (z 300) kit tag 13; Mill Road (z 2000) tag 15; Palmetto Avenue tag 12; Coquina Road tag 16 (l: south/north as the kit's)
MALL = (5000.0, 900.0, 5620.0, 1530.0)        # the ring road's outer edge
RW = 12.0
SAB_N = 315.0 + 0.6; MILL_S = 2000.0 - 15.0 - 0.6
# entry drives through the frontage lots: Mall Drive (x 5323..5337) from Sabal Road and from Mill Road, Center Parkway West
# (x 5000..5012) and East (x 5608..5620)
gx = {}
for tag, side, x in (('13', 'l', 5330), ('15', 'r', 5330), ('13', 'l', 5006), ('15', 'r', 5006), ('13', 'l', 5614), ('15', 'r', 5614), ('15', 'l', 5330)):
    gx[(tag, side, x)] = gate_through(tag, side, x, '')
def drive_ns(x0, x1, z0, z1, name, palms=None): drive(rect(x0, z0, x1, z1), name, palms=palms)
def drive_ew(x0, x1, z0, z1, name, palms=None): drive(rect(x0, z0, x1, z1), name, palms=palms)
# the ring road
drive_ew(MALL[0], MALL[2], MALL[1], MALL[1] + RW, 'Expressway Center Ring Road (north)')
drive_ew(MALL[0], MALL[2], MALL[3] - RW, MALL[3], 'Expressway Center Ring Road (south)')
drive_ns(MALL[0], MALL[0] + RW, MALL[1] + RW, MALL[3] - RW, 'Expressway Center Ring Road (west)')
drive_ns(MALL[2] - RW, MALL[2], MALL[1] + RW, MALL[3] - RW, 'Expressway Center Ring Road (east)')
# Mall Drive (royal palms both sides, the Florida mall entrance) and the two parkways, to Sabal Road and Mill Road
drive_ns(5323.0, 5337.0, SAB_N, MALL[1], 'Mall Drive (north)', palms='royal-palm')
drive_ns(5323.0, 5337.0, MALL[3], MILL_S, 'Mall Drive (south)', palms='royal-palm')
drive_ns(MALL[0], MALL[0] + RW, SAB_N, MALL[1], 'Center Parkway West (north)')
drive_ns(MALL[0], MALL[0] + RW, MALL[3], MILL_S, 'Center Parkway West (south)')
drive_ns(MALL[2] - RW, MALL[2], SAB_N, MALL[1], 'Center Parkway East (north)')
drive_ns(MALL[2] - RW, MALL[2], MALL[3], MILL_S, 'Center Parkway East (south)')
for x, z, f in ((5323.0 - 6, SAB_N + 6, PI), (5323.0 - 6, MILL_S - 6, 0.0)):
    FURN.append({'kind': 'sign', 'at': [r2(x), r2(z)], 'rot': round(f, 4), 'note': 'the Expressway Center monument sign (an anchor for the signs kit)'})
    for k in range(4): PLANT.append({'kind': 'flowerbed', 'at': [r2(x - 4 + k * 2.5), r2(z + (3 if f else -3))], 'scale': 1.0})
# the claimed frontage lots either side of each drive: landscaped entrances
for key, b in gx.items():
    if not b: continue
    x = key[2]; xd0, xd1 = (5323.0, 5337.0) if x == 5330 else (x - 6, x + 6)
    for a0, a1 in ((b[0] + 0.5, xd0 - 0.6), (xd1 + 0.6, b[2] - 0.5)):
        if a1 - a0 < 8: continue
        P = rect(a0, b[1] + 0.5, a1, b[3] - 0.5)
        if not clear_ground(P, 0.3): P = rect(a0, b[1] + 3, a1, b[3] - 0.5)
        GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in P], 'note': 'the entrance\'s planted verge'})
        rr = rng(int(a0 * 10))
        for k in range(int((b[3] - b[1]) // 14)):
            PLANT.append({'kind': ['sabal-palm', 'royal-palm', 'shrub'][k % 3], 'at': [r2(a0 + 3 + rr() * (a1 - a0 - 6)), r2(b[1] + 6 + k * 14)], 'scale': 1.0})
# inside the ring: the mall's other car parks, as open lots with planted islands
IN = (MALL[0] + RW, MALL[1] + RW, MALL[2] - RW, MALL[3] - RW)
ML = bbox(mall_lot['poly'])
for P, face, nm in ((rect(IN[0] + 2, IN[1] + 2, IN[2] - 2, ML[1] - 2), 'N', 'north'), (rect(IN[0] + 2, ML[1], ML[0] - 2, IN[3] - 2), 'W', 'west'),
                    (rect(ML[2] + 2, ML[1], IN[2] - 2, IN[3] - 2), 'E', 'east'), (rect(ML[0], ML[3] + 2, ML[2], IN[3] - 2), 'S', 'south')):
    o = add_lot(P, 'mall', name='Expressway Center car park (%s)' % nm, note='the mall\'s %s car park: rows between planted islands, lamps' % nm)
    carpark(P, face, o['id'], trees=('royal-palm', 'sabal-palm', 'live-oak'))
PLACES.append({'id': nid('P'), 'name': 'Expressway Center, Mercer & Dale entrance', 'kind': 'shop', 'at': [5300.0, r2(ML[1] - 3)], 'facing': 0.0})
PLACES.append({'id': nid('P'), 'name': 'Expressway Center car park', 'kind': 'parking', 'at': [r2(IN[0] + 40), r2(ML[1] + 60)], 'facing': -PI / 2})
for zz in (ML[1] + 40, ML[1] + 120, ML[1] + 200, ML[1] + 280):
    FURN.append({'kind': 'bus-stop', 'at': [r2(MALL[0] + RW + 1.5), r2(zz)], 'rot': round(-PI / 2, 4)}) if zz == ML[1] + 120 else None
FURN.append({'kind': 'kiosk', 'at': [r2(ML[0] - 6), r2(ML[1] + 6)], 'rot': 0.0, 'note': 'the mall\'s transit shelter and map board'})

# --- north of the ring (z 416 .. 900): the home centre and the wholesale club facing the ring, outparcels by Mall Drive
x0w, x1w = MALL[0] + RW + 0.6, 5323.0 - 0.6; x0e, x1e = 5337.0 + 0.6, MALL[2] - RW - 0.6
zN0 = 415.0 + 0.6; zN1 = MALL[1] - 0.6
S(rect(x0w, zN0, x1w - 100, 720.0), 'S', 'bigbox', 'Bayline Home Center', 'shop', w=18, d=13)
row(x0w, 726.0, x1w - 100, zN1, 'x', 'S', [(100, 'junior', 'Seashore Garden Center', 'shop', {'w': 9, 'd': 6}), (100, 'outparcel', 'Ring Road Car Care', 'shop', {'use': 'shop'})], gap=6)
row(x1w - 96, zN0, x1w, zN1, 'z', 'E', [(92, 'outparcel', 'Coastline Tire & Auto', 'shop', {'use': 'shop'}), (92, 'bank', 'Pelican State Savings', 'work'), (92, 'outparcel', 'Snook Shack Seafood', 'restaurant'), (92, 'outparcel', 'Shell Point Pizza', 'restaurant'), (92, 'outparcel', 'Sabal Family Dental', 'shop', {'use': 'shop'})], gap=4)
S(rect(x0e + 96, zN0, x1e, 720.0), 'S', 'bigbox', 'Sun Coast Wholesale Club', 'shop', w=20, d=13)
row(x0e + 96, 726.0, x1e, zN1, 'x', 'S', [(80, 'outparcel', 'Wholesale Club Fuel Kiosk', None, {'use': 'petrol'}), (90, 'bank', 'Pelican State Savings, Ring Road', 'work')], gap=6)
row(x0e, zN0, x0e + 92, zN1, 'z', 'W', [(92, 'outparcel', 'Mangrove Taco Co.', 'restaurant'), (92, 'outparcel', 'Kumquat Coffee Roasters', 'restaurant'), (92, 'outparcel', 'Pelican Pancake House', 'restaurant'), (92, 'outparcel', 'Gulf Shrimp Shack', 'restaurant'), (92, 'outparcel', 'Pointe Urgent Care', 'civic', {'use': 'hospital'})], gap=4)
# --- south of the ring (z 1530 .. 1985 less the Mill Road frontage): junior anchors facing the ring, outparcels on Mall Drive
zS0 = MALL[3] + 0.6; zS1 = 1885.0 - 0.6
row(x0w, zS0, x1w - 96, zS1, 'x', 'N', [(118, 'junior', 'Tidewater Sports', 'shop', {'w': 15, 'd': 9}), (98, 'junior', 'Seagrape Books & Music', 'shop', {'w': 12, 'd': 8})], gap=4, sb=110.0)
row(x1w - 92, zS0, x1w, zS1, 'z', 'E', [(84, 'outparcel', 'Gator Grill', 'restaurant'), (84, 'outparcel', 'Sunbelt Steakhouse', 'restaurant'), (84, 'bank', 'Mangrove Coast Credit Union', 'work'), (84, 'outparcel', 'Noodle Bowl Express', 'restaurant')], gap=4)
row(x0e, zS0, x0e + 92, zS1, 'z', 'W', [(84, 'outparcel', 'Island Smoothie Bar', 'restaurant'), (84, 'outparcel', 'Brine & Barrel Oyster Bar', 'restaurant'), (84, 'outparcel', 'Coquina Brick Oven', 'restaurant'), (84, 'outparcel', 'Seabreeze Frozen Custard', 'restaurant')], gap=4)
row(x0e + 96, zS0, x1e, zS1, 'x', 'N', [(84, 'junior', 'Harbor Home Goods', 'shop', {'w': 12, 'd': 8}), (84, 'junior', 'Pinewood Crafts', 'shop', {'w': 11, 'd': 7})], gap=4, sb=110.0)
# --- east of the ring (x 5620 .. 6000): the cinema and the bowling centre on Center Parkway East, restaurants
xE0 = MALL[2] + 0.6; xE1 = 5995.0
row(xE0, zN0, xE1, 1880.0, 'z', 'W', [(190, 'cinema', 'Gulfview 16 Cinemas', 'shop'), (110, 'junior', 'Sawgrass Lanes', 'shop', {'w': 10, 'd': 9}), (84, 'outparcel', 'Bayou Barbecue', 'restaurant'), (84, 'outparcel', 'Ring Road Veterinary Clinic', 'shop', {'use': 'shop'}),
                                     (130, 'office', 'Expressway Center Professional Building', 'work', {'w': 9, 'd': 5, 'storeys': 3}), (110, 'junior', 'Sea Oats Fitness', 'shop', {'w': 9, 'd': 8}), (84, 'outparcel', 'Tamarind Tire & Lube', 'shop', {'use': 'shop'}),
                                     (84, 'outparcel', 'Shell Island Seafood', 'restaurant'), (84, 'bank', 'Gulf Harbor Bank', 'work'), (110, 'junior', 'Expressway Center Car Wash', 'shop', {'w': 7, 'd': 4}), (140, 'lot', 'Overflow car park', None, {'note': 'the mall\'s overflow car park, full at Christmas'}),
                                     (120, 'office', 'Ring Road Medical Offices', 'work', {'w': 8, 'd': 4, 'storeys': 2})], gap=4)
# --- west of the ring: hotels and an office tower facing Center Parkway West, the expressway behind them
xW1 = MALL[0] - 0.6; xW0 = exp_clear_x(SAB_N, MILL_S, 1, 6.0) + 2
row(xW0, zN0, xW1, 1880.0, 'z', 'E', [(150, 'hotel', 'Expressway Center Hotel', 'work'), (120, 'suites', 'Galleria Suites', 'work'), (130, 'office', 'Center Tower', 'work', {'w': 10, 'd': 5, 'storeys': 4}),
                                     (140, 'hotel-med', 'Hotel Coquina', 'work'), (110, 'office', 'Sabal Professional Plaza', 'work', {'w': 9, 'd': 4, 'storeys': 2}), (130, 'suites', 'Mill Road Residence Suites', 'work'),
                                     (84, 'outparcel', 'Waffle & Grits', 'restaurant'), (90, 'office', 'Interchange Urgent Care', 'civic', {'w': 6, 'd': 4, 'storeys': 1, 'use': 'hospital'}), (100, 'junior', 'Galleria Auto Spa', 'shop', {'w': 7, 'd': 4}),
                                     (130, 'hotel', 'Center Inn Express', 'work'), (150, 'hotel-med', 'Casa Galleria Inn', 'work')], gap=6)
PLACES.append({'id': nid('P'), 'name': 'Expressway Center hotels', 'kind': 'work', 'at': [r2(xW1 - 4), 1000.0], 'facing': PI / 2})

# --- EC1 (z -830 .. 185, between Palmetto Avenue's frontage and Sabal Road's): office parks, hotels, a church, a medical pavilion
zA0 = -829.0 + 0.6; zA1 = 185.0 - 0.6
xA0 = exp_clear_x(zA0, zA1, 1, 6.0) + 2
# Pointe Parkway: an east-west drive across the block (z -330), and Corporate Way north-south (x 5400) through to both roads
drive_ew(xA0, 5995.0, -336.0, -324.0, 'Pointe Parkway')
gate_through('12', 'l', 5406, ''); gate_through('13', 'r', 5406, '')
drive_ns(5400.0, 5412.0, -945.0 + 15.6, zA0, 'Corporate Way (from Palmetto Avenue)')
drive_ns(5400.0, 5412.0, zA0, -336.0, 'Corporate Way')
drive_ns(5400.0, 5412.0, -324.0, zA1, 'Corporate Way (south)')
drive_ns(5400.0, 5412.0, zA1, 300.0 - 15.6, 'Corporate Way (to Sabal Road)')
# hotels at the Palmetto interchange; Palmetto Pointe office park round its lake; restaurants on Pointe Parkway
row(xA0, zA0, 5170.0, -336.6, 'z', 'E', [(150, 'hotel', 'Palmetto Interchange Inn', 'work'), (130, 'hotel-med', 'La Palma Hotel', 'work'), (176, 'outparcel', 'Grouper & Grits', 'restaurant')], gap=6)
LK = rect(5215.0, -700.0, 5360.0, -420.0)
frame(rect(5185.0, -730.0, 5390.0, -390.0), LK, 'lawn', 'Palmetto Pointe\'s lake lawn'); occupy(None, rect(5185.0, -730.0, 5390.0, -390.0))
GROUND.append({'kind': 'water', 'poly': [pt(p) for p in rounded(LK, 30.0)], 'note': 'Palmetto Pointe lake (stormwater retention)'})
COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in LK + [LK[0]]], 'height': 0.3})
FURN.append({'kind': 'fountain', 'at': [5287.5, -560.0], 'rot': 0.0, 'note': 'the lake\'s aerating fountain'})
for k in range(8): PLANT.append({'kind': ['sabal-palm', 'live-oak', 'cypress', 'sabal-palm'][k % 4], 'at': [r2(5195.0 + (k % 2) * 185), r2(-715.0 + (k // 2) * 95)], 'scale': 1.1})
for k in range(4): FURN.append({'kind': 'bench', 'at': [r2(5230.0 + k * 40), -712.0], 'rot': PI})
row(5176.0, zA0, 5394.0, -731.0, 'x', 'S', [(106, 'office', 'Palmetto Pointe One', 'work', {'storeys': 3}), (106, 'office', 'Palmetto Pointe Two', 'work', {'storeys': 2})], gap=6, palms=('sabal-palm', 'live-oak'))
row(5176.0, -389.0, 5394.0, -336.6, 'x', 'N', [(106, 'bank', 'Palmetto Pointe Bank', 'work'), (106, 'outparcel', 'Lighthouse Deli', 'restaurant')], gap=6)
row(5412.6, zA0, 5995.0, -336.6, 'x', 'W', [(300, 'church', 'Crossroads Community Church', 'civic', {'w': 14, 'd': 10}), (276, 'medical', 'Gulf Coast Medical Pavilion', 'civic')], gap=6)
# south of Pointe Parkway: hotels by the Sabal interchange; Sabal Pointe Corporate Center round its lake
row(xA0, -323.4, 5170.0, zA1, 'z', 'E', [(170, 'suites', 'Sabal Interchange Suites', 'work'), (150, 'hotel', 'Pointe Hotel & Conference Center', 'work'), (160, 'gas', 'Pointe Parkway Fuel', None)], gap=6)
LK2 = rect(5560.0, -230.0, 5800.0, 40.0)
frame(rect(5520.0, -260.0, 5840.0, 70.0), LK2, 'lawn', 'Sabal Pointe\'s lake lawn'); occupy(None, rect(5520.0, -260.0, 5840.0, 70.0))
GROUND.append({'kind': 'water', 'poly': [pt(p) for p in rounded(LK2, 40.0)], 'note': 'Sabal Pointe lake (stormwater retention)'})
COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in LK2 + [LK2[0]]], 'height': 0.3})
FURN.append({'kind': 'fountain', 'at': [5680.0, -95.0], 'rot': 0.0, 'note': 'the lake\'s aerating fountain'})
for k in range(10): PLANT.append({'kind': ['cypress', 'sabal-palm', 'live-oak'][k % 3], 'at': [r2(5530.0 + (k % 2) * 300), r2(-250.0 + (k // 2) * 75)], 'scale': 1.1})
PLACES.append({'id': nid('P'), 'name': 'Sabal Pointe lake', 'kind': 'park', 'at': [5540.0, -95.0], 'facing': -PI / 2})
row(5176.0, -323.4, 5394.0, zA1, 'z', 'W', [(160, 'office', 'Sabal Pointe Three', 'work', {'storeys': 4, 'w': 9}), (150, 'office-med', 'Sabal Pointe Four', 'work'), (170, 'office', 'Sabal Pointe Five', 'work', {'storeys': 2, 'w': 11})], gap=6, palms=('sabal-palm',))
row(5412.6, -323.4, 5515.0, zA1, 'z', 'E', [(160, 'office', 'Sabal Pointe One', 'work', {'storeys': 3, 'w': 7}), (160, 'office', 'Sabal Pointe Two', 'work', {'storeys': 2, 'w': 7}), (155, 'lot', 'Sabal Pointe car park', None)], gap=6)
row(5845.0, -323.4, 5995.0, zA1, 'z', 'W', [(170, 'office', 'Sabal Pointe Six', 'work', {'storeys': 3, 'w': 8}), (150, 'office', 'Sabal Pointe Seven', 'work', {'storeys': 2, 'w': 9}), (150, 'school-modern', 'Gulf Coast Technical Institute', 'civic', {'w': 10, 'd': 6})], gap=6)
row(5520.0, 75.0, 5840.0, zA1, 'x', 'N', [(155, 'lot', 'Sabal Pointe south car park', None), (155, 'outparcel', 'Sabal Pointe Cafe', 'restaurant')], gap=6)
PLACES.append({'id': nid('P'), 'name': 'Sabal Pointe Corporate Center', 'kind': 'work', 'at': [5406.0, -200.0], 'facing': 0.0})

# --- west of the expressway (x 4500 .. ~4740): the auto row, RV and boats, a travel plaza, the academy
def west_band(z0, z1, items, face='E', gap=6.0):
    x1 = exp_clear_x(z0, z1, -1, 6.0) - 2
    return row(4503.0, z0, x1, z1, 'z', face, items, gap=gap)
west_band(zA0, zA1, [(140, 'dealer', 'Palmetto Motor Company', 'shop'), (130, 'dealer', 'Bayshore Imports', 'shop'), (140, 'dealer', 'Gator Auto Plaza', 'shop'), (120, 'outparcel', 'Auto Row Detailing', 'shop', {'use': 'shop'}),
                     (140, 'dealer', 'Sun Coast Trucks', 'shop'), (140, 'dealer', 'Expressway Pre-Owned', 'shop'), (130, 'dealer', 'Tamarind Luxury Motors', 'shop'), (110, 'outparcel', 'Auto Row Collision Center', 'shop', {'use': 'shop'})])
west_band(422.0, 1880.0, [(180, 'gas', 'Sabal Interchange Fuel', None), (150, 'motel', 'Sabal Motor Inn', 'work'), (240, 'dealer', 'Gulfside RV Center', 'shop'),
                          (200, 'dealer', 'Manatee Marine & Boats', 'shop'), (230, 'storage', 'Interchange Self Storage', 'work', {'w': 16}), (230, 'dealer', 'Tamarind Powersports', 'shop'), (170, 'outparcel', 'Cypress Diner', 'restaurant')])
# --- EC3 (z 2115 .. 3000): hotels at the Mill Road interchange, a self-storage, a trampoline park, the academy, garden apartments
z30 = 2115.6
drive_ns(5323.0, 5337.0, 2000.0 + 15.6, 2995.0, 'Mall Drive (south of Mill Road)', palms='sabal-palm')
drive_ew(xA0 if False else exp_clear_x(z30, 2995.0, 1, 6.0) + 2, 5995.0, 2550.0, 2562.0, 'Academy Way')
xC0 = exp_clear_x(z30, 2995.0, 1, 6.0) + 2
row(xC0, z30, 5322.4, 2549.4, 'x', 'S', [(150, 'hotel', 'Mill Road Inn & Suites', 'work'), (150, 'hotel-med', 'Hotel Sabal Grove', 'work'), (110, 'outparcel', 'Copper Pot Cafe', 'restaurant')], gap=6)
row(5337.6, z30, 5995.0, 2549.4, 'x', 'S', [(260, 'storage', 'Southgate Self Storage', 'work', {'w': 18}), (180, 'junior', 'Airborne Trampoline Park', 'shop', {'w': 12, 'd': 10}), (190, 'church-med', 'St. Francis of the Lakes Church', 'civic')], gap=6)
row(xC0, 2562.6, 5322.4, 2995.0, 'x', 'N', [(240, 'school-modern', 'Expressway Christian Academy', 'civic', {'w': 15, 'd': 5}), (180, 'park', 'Academy playing field', None, {'note': 'the academy\'s ball field'})], gap=6)
# the Reserve at Mill Road: garden apartment buildings round courts and a pool, east of Mall Drive
RES = (5345.0, 2575.0, 5990.0, 2990.0)
k_res = 0
for j in range(6):
    zz = 2578.0 + j * 68.0
    for i in range(6):
        x = RES[0] + 6 + i * 106
        P = rect(x, zz, x + 100, zz + 62)
        if i == 2 and j in (2, 3):
            if j == 2:
                PP = rect(x, zz, x + 100, zz + 130)
                o = add_lot(PP, 'apartments', name='The Reserve at Mill Road pool and clubhouse', note='the complex\'s pool deck and its lawn')
                POOL = rect(x + 30, zz + 50, x + 70, zz + 76)
                frame(PP, POOL, 'lawn', 'the pool deck\'s lawn'); GROUND.append({'kind': 'pool', 'poly': [pt(p) for p in POOL], 'note': 'the pool'})
                for k in range(6): PLANT.append({'kind': 'royal-palm', 'at': [r2(x + 26 + k * 10), r2(zz + 44)], 'scale': 1.0})
                PLACES.append({'id': nid('P'), 'name': 'The Reserve at Mill Road', 'kind': 'home', 'at': [r2(x + 50), r2(zz + 30)], 'facing': 0.0})
            continue
        o = S(P, 'S' if j % 2 == 0 else 'N', 'garden', 'The Reserve at Mill Road, building %d' % (k_res + 1), seed0=hstr('res%d%d' % (i, j)), sb=24.0, sign=False, palms=('sabal-palm',), lateral=(-12.0 if (i + j) % 2 else 12.0))
        if o: k_res += 1
west_band(z30, 2995.0, [(200, 'gas', 'Mill Road Travel Plaza', None), (200, 'motel', 'Expressway Motor Lodge', 'work'), (190, 'dealer', 'Sunbelt Boat & RV', 'shop'), (200, 'school-modern', 'Mill Road Montessori School', 'civic', {'w': 9, 'd': 5})])

# ================================================================== 3. SOUTHGATE COMMONS (z 3000 .. 6500)
zG0 = 3000.0 + 0.6
# north of Coquina Road: motels and hotels on Southgate Inn Road, a travel centre by the ramps
xG0 = exp_clear_x(zG0, 3485.0, 1, 6.0) + 2
drive_ew(xG0, 5995.0, 3230.0, 3242.0, 'Inn Road')
gate_through('16', 'r', 5330, '')
drive_ns(5323.0, 5337.0, 3242.0, 3600.0 - 15.6, 'Southgate Parkway (north)')
row(xG0, zG0, 5995.0, 3229.4, 'x', 'S', [(160, 'motel', 'Southgate Motor Inn', 'work'), (150, 'hotel', 'Coquina Interchange Hotel', 'work'), (120, 'outparcel', 'Sunrise Pancake House', 'restaurant'),
                                        (160, 'hotel-med', 'Casa del Sol Inn', 'work'), (150, 'motel', 'Palm Court Motor Lodge', 'work'), (140, 'suites', 'Southgate Extended Stay', 'work'), (120, 'outparcel', 'Southgate Animal Hospital', 'civic', {'use': 'shop'})], gap=6)
row(xG0, 3242.6, 5322.4, 3484.4, 'x', 'N', [(150, 'gas', 'Coquina Travel Center', None), (100, 'outparcel', 'Gator Hole Burgers', 'restaurant'), (150, 'junior', 'Southgate Car Wash', 'shop', {'w': 8, 'd': 4})], gap=6)
row(5337.6, 3242.6, 5995.0, 3484.4, 'x', 'N', [(170, 'office', 'Inn Road Professional Center', 'work', {'storeys': 2}), (150, 'junior', 'Coquina Hardware', 'shop'), (150, 'lot', 'Southgate park-and-ride', 'stop', {'note': 'the park-and-ride for the express buses'}), (160, 'office-med', 'Coquina Medical Arts', 'work')], gap=6)
west_band(zG0, 3484.4, [(200, 'gas', 'Coquina Truck Stop', None), (140, 'outparcel', 'Big Rig Diner', 'restaurant'), (130, 'motel', 'Southgate Motel', 'work')])
# south of Coquina Road: the power centre round the big-box landmark (fronts south onto its car parks), Southgate Commons Drive
zP0 = 3715.0 + 0.6
BBL = bbox(bb_lot['poly'])
gate_through('16', 'l', 5006, ''); gate_through('16', 'l', 5660, '')
drive_ns(5000.0, 5012.0, 3600.0 + 15.6, 4400.0, 'Commons Way (west)')
drive_ns(5654.0, 5666.0, 3600.0 + 15.6, 4400.0, 'Commons Way (east)')
drive_ew(exp_clear_x(4380, 4420, 1, 6.0) + 2, 5995.0, 4400.0, 4412.0, 'Southgate Commons Drive', palms='sabal-palm')
# the boxes' row faces south over car parks running down to the drive; their fronts in line with the landmark's (z ~4200)
row(BBL[2] + 1.0, 3990.0, 5653.4, 4399.4, 'x', 'S', [(170, 'bigbox', 'Coastal Sporting Goods', 'shop', {'w': 15, 'd': 12}), (160, 'junior', 'Sandpiper Home Goods', 'shop', {'w': 13, 'd': 11})], gap=6, sb=200.0)
row(5666.6, 3990.0, 5995.0, 4399.4, 'x', 'S', [(160, 'junior', 'Pet Harbor', 'shop', {'w': 10, 'd': 9}), (160, 'junior', 'Gulfwater Office Supply', 'shop', {'w': 11, 'd': 10})], gap=6, sb=200.0)
row(5012.6, 3990.0, BBL[0] - 1.0, 4399.4, 'x', 'S', [(90, 'junior', 'Tackle Box Outfitters', 'shop', {'w': 9, 'd': 9})], gap=6, sb=200.0)
xP0 = exp_clear_x(zP0, 4399.0, 1, 6.0) + 2
row(xP0, zP0, 4999.4, 4399.4, 'z', 'E', [(200, 'junior', 'Bargain Barn', 'shop', {'w': 10, 'd': 8}), (220, 'bigbox', 'Island Electronics', 'shop', {'w': 12, 'd': 12}), (150, 'outparcel', 'Southgate Grill', 'restaurant')], gap=6)
# behind the boxes (north, toward Coquina Road): the truck court and a retention pond with its berm
drive_ew(5012.6, 5653.4, 3960.0, 3972.0, 'the power centre\'s truck court', palms=None)
drive_ew(5666.6, 5995.0, 3960.0, 3972.0, 'the power centre\'s truck court (east)', palms=None)
PD = rect(5060.0, 3740.0, 5600.0, 3930.0)
PDi = rect(5080.0, 3760.0, 5580.0, 3910.0)
frame(rect(5020.0, zP0 + 2, 5645.0, 3955.0), PDi, 'lawn', 'the power centre\'s berm and pond lawn'); occupy(None, rect(5020.0, zP0 + 2, 5645.0, 3955.0))
GROUND.append({'kind': 'water', 'poly': [pt(p) for p in rounded(PDi, 25.0)], 'note': 'Southgate Commons retention pond'})
COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in PDi + [PDi[0]]], 'height': 0.3})
for k in range(16): PLANT.append({'kind': ['cypress', 'sabal-palm', 'pine', 'live-oak'][k % 4], 'at': [r2(5040.0 + k * 37), r2(3742.0 if k % 2 else 3935.0)], 'scale': 1.1})
FURN.append({'kind': 'fountain', 'at': [5330.0, 3835.0], 'rot': 0.0})
# outparcels on the south side of Southgate Commons Drive, facing it and the boxes
row(5012.6, 4413.0, 5995.0, 4492.0, 'x', 'N', [(96, 'outparcel', 'Captain\'s Fish Fry', 'restaurant'), (96, 'bank', 'Southgate Savings', 'work'), (96, 'outparcel', 'Tamarind Tacos', 'restaurant'),
                                               (96, 'outparcel', 'Coquina Coffee', 'restaurant'), (90, 'gas', 'Commons Fuel', None), (96, 'outparcel', 'Gulf Breeze Mattress', 'shop', {'use': 'shop'}),
                                               (96, 'outparcel', 'Key Lime Cafe', 'restaurant'), (96, 'bank', 'Sabal Federal Credit Union', 'work'), (96, 'outparcel', 'Southgate Sub Shop', 'restaurant')], gap=6)
PLACES.append({'id': nid('P'), 'name': 'Southgate Commons', 'kind': 'shop', 'at': [5330.0, 4380.0], 'facing': 0.0})
# the Southgate Outlet Village: two arcades of Mission-revival shops on a palm-lined lane (plaza), car parks either side
OV = (5040.0, 4498.0, 5800.0, 5180.0)
LANE = (5080.0, 4782.0, 5760.0, 4812.0)
GROUND.append({'kind': 'plaza', 'poly': [pt(p) for p in rect(*LANE)], 'note': 'the outlet village\'s lane: pavers, palms, fountains, benches'})
occupy(None, rect(*LANE))
for k in range(int((LANE[2] - LANE[0]) // 24)):
    x = LANE[0] + 12 + k * 24
    PLANT.append({'kind': 'royal-palm' if k % 2 else 'sabal-palm', 'at': [r2(x), r2(LANE[1] + 5)], 'scale': 1.0}); PLANT.append({'kind': 'royal-palm' if k % 2 == 0 else 'sabal-palm', 'at': [r2(x), r2(LANE[3] - 5)], 'scale': 1.0})
    FURN.append({'kind': 'bench' if k % 3 else 'planter', 'at': [r2(x + 6), r2((LANE[1] + LANE[3]) / 2)], 'rot': 0.0})
    if k % 4 == 0: FURN.append({'kind': 'streetlight', 'at': [r2(x + 12), r2(LANE[1] + 2)], 'rot': 0.0})
for x in (5250.0, 5420.0, 5590.0): FURN.append({'kind': 'fountain', 'at': [x, r2((LANE[1] + LANE[3]) / 2)], 'rot': 0.0})
OUTLETS = ['Coastal Outfitters Outlet', 'Seaside Denim Co.', 'Sandbar Shoes', 'Pelican Kids', 'Harbor Kitchen Store', 'Tarpon Sport Outlet', 'Mangrove Home', 'Saltwater Swim',
           'Driftwood Leather', 'Shades of the Gulf', 'Calusa Linens', 'Seashell Jewelers', 'Riverbank Books', 'Palmetto Toys', 'Gulfwind Golf', 'Island Threads', 'Bluewater Luggage', 'Cypress Candles']
for side, z0, z1, face in ((0, 4700.0, 4781.4, 'S'), (1, 4812.6, 4894.0, 'N')):
    x = LANE[0]; k = 0
    while x < LANE[2] - 40:
        L = [70.0, 58.0, 82.0, 46.0, 64.0][(k + side * 2) % 5]
        if x + L > LANE[2]: break
        if k == 4 and side == 0:     # the entry tower: a short, tall Mission block with a campanile
            o = S(rect(x, z0, x + 36, z1), face, 'church-med', 'Outlet Village entry tower', None, seed0=hstr('tower'), sb=2.0, why=WHY_MEDREV, use='shop', parking=False, sign=False, palms=None)
            x += 40; k += 1; continue
        o = S(rect(x, z0, x + L, z1), face, 'arcade', OUTLETS[(k * 2 + side) % len(OUTLETS)], 'shop', seed0=hstr('ov%d%d' % (side, k)), sb=2.0,
              w=int((L - 4) // 6), d=[4, 5, 4, 6][k % 4], storeys=[1, 2, 1, 1, 2][k % 5], parking=False, sign=False, palms=None)
        x += L + 4; k += 1
PLACES.append({'id': nid('P'), 'name': 'Southgate Outlet Village', 'kind': 'shop', 'at': [5160.0, 4797.0], 'facing': -PI / 2})
# between the expressway and the outlet village: Outlet Drive and its hotel, restaurants and a fuel stop
xO0 = exp_clear_x(4413.0, 5180.0, 1, 6.0) + 2
drive_ns(OV[0] - 14.0, OV[0] - 2.0, 4492.6, 5186.0, 'Outlet Drive', palms='sabal-palm')
row(xO0, 4498.0, OV[0] - 14.6, 5180.0, 'z', 'E', [(150, 'hotel', 'Outlet Village Inn', 'work'), (90, 'outparcel', 'Calusa Crab House', 'restaurant'), (90, 'outparcel', 'Shopper\'s Stop Cafe', 'restaurant'),
                                              (110, 'gas', 'Outlet Drive Fuel', None), (120, 'suites', 'Southgate Suites', 'work'), (90, 'outparcel', 'Orange Blossom Ice Cream', 'restaurant'), (90, 'bank', 'Outlet Village Bank', 'work')], gap=6)
for P, face in ((rect(OV[0], 4500.0, OV[2], 4694.0), 'N'), (rect(OV[0], 4900.0, OV[2], 5170.0), 'S')):
    o = add_lot(P, 'mall', name='Southgate Outlet Village car park', note='rows between planted islands')
    carpark(P, face, o['id'], trees=('sabal-palm', 'live-oak'))
# south of the outlets (z 5180 .. 6500): a medical park, a charter school, Celebration Church, Southgate Lake park
xS0 = exp_clear_x(5180, 6495, 1, 6.0) + 2
drive_ns(5323.0, 5337.0, 5172.0, 6480.0, 'Southgate Parkway (south)', palms='royal-palm')
drive_ew(xS0, 5995.0, 5800.0, 5812.0, 'Lakeview Drive')
drive_ns(5076.0, 5088.0, 5186.0, 6480.0, 'Medical Park Drive', palms='sabal-palm')
row(xS0, 5186.0, 5075.4, 5799.4, 'z', 'E', [(120, 'medical', 'Southgate Medical Park North', 'civic'), (100, 'office', 'Southgate Dialysis Center', 'civic', {'storeys': 1, 'w': 7, 'use': 'hospital'}), (110, 'office', 'Southgate Medical Park South', 'work', {'storeys': 2, 'w': 9}),
                                              (90, 'bank', 'Medical Park Pharmacy', 'shop', {'use': 'shop'}), (130, 'office-med', 'Coquina Surgical Center', 'civic')], gap=6)
row(5088.6, 5186.0, 5322.4, 5799.4, 'z', 'W', [(110, 'office', 'Gulf Coast Orthopedics', 'work', {'storeys': 2, 'w': 8}), (110, 'office', 'Southgate Pediatrics', 'work', {'storeys': 1, 'w': 7}), (120, 'medical', 'Southgate Rehabilitation Hospital', 'civic'),
                                                (100, 'office', 'Sawgrass Eye Institute', 'work', {'storeys': 2, 'w': 7}), (120, 'office-med', 'Lakeview Medical Arts', 'work')], gap=6)
row(5337.6, 5186.0, 5995.0, 5470.0, 'x', 'W', [(150, 'school-modern', 'Southgate Community Center', 'civic', {'w': 12, 'd': 6, 'use': 'civic'}), (130, 'office', 'Southgate Branch Library', 'civic', {'w': 9, 'd': 6, 'storeys': 1, 'use': 'civic'}),
                                               (130, 'junior', 'Southgate Aquatic Center', 'civic', {'w': 9, 'd': 8, 'use': 'civic'}), (130, 'office', 'Sheriff\'s Substation South', 'civic', {'w': 6, 'd': 4, 'storeys': 2, 'use': 'civic'})], gap=6, sb=40.0)
row(5337.6, 5476.0, 5995.0, 5799.4, 'x', 'S', [(300, 'church', 'Sawgrass Community Church', 'civic', {'w': 16, 'd': 10}), (330, 'school-modern', 'Southgate Charter School', 'civic', {'w': 14, 'd': 5})], gap=6)
SL = rect(5420.0, 5900.0, 5900.0, 6380.0)
OUTR = rect(5350.0, 5830.0, 5990.0, 6490.0); LOOP = rect(5395.0, 5875.0, 5925.0, 6405.0)
LOOPO = rect(5393.5, 5873.5, 5926.5, 6406.5); LOOPI = rect(5396.5, 5876.5, 5923.5, 6403.5)
occupy(None, OUTR)
frame(OUTR, LOOPO, 'park', 'Southgate Lake park: a walking loop round the lake')
frame(LOOPO, LOOPI, 'sand', 'the lake loop path')
frame(LOOPI, SL, 'lawn', 'the lake\'s bank')
GROUND.append({'kind': 'water', 'poly': [pt(p) for p in rounded(SL, 60.0, 6)], 'note': 'Southgate Lake'})
COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in SL + [SL[0]]], 'height': 0.3})
for k in range(40):
    a = 2 * PI * k / 40; q = (5660.0 + 255 * math.cos(a), 6140.0 + 255 * math.sin(a))
    q = (max(5360.0, min(5980.0, q[0])), max(5840.0, min(6480.0, q[1])))
    if not (5420 <= q[0] <= 5900 and 5900 <= q[1] <= 6380): PLANT.append({'kind': ['cypress', 'sabal-palm', 'live-oak', 'pine'][k % 4], 'at': pt(q), 'scale': 1.1})
    if k % 5 == 0: FURN.append({'kind': 'bench', 'at': pt((5660.0 + 245 * math.cos(a + 0.05), 6140.0 + 245 * math.sin(a + 0.05))), 'rot': round(a, 4)})
FURN.append({'kind': 'dock', 'at': [5660.0, 6385.0], 'rot': 0.0, 'note': 'a fishing pier'})
PLACES.append({'id': nid('P'), 'name': 'Southgate Lake', 'kind': 'park', 'at': [5660.0, 6440.0], 'facing': 0.0})
row(xS0, 5818.0, 5075.4, 6490.0, 'z', 'E', [(200, 'hotel', 'Southgate Conference Hotel', 'work'), (120, 'outparcel', 'Lakeview Grill', 'restaurant'), (150, 'suites', 'Lakeview Suites', 'work'), (150, 'office', 'Lakeview Corporate Center', 'work', {'storeys': 3, 'w': 9})], gap=6)
row(5088.6, 5818.0, 5322.4, 6490.0, 'z', 'W', [(180, 'lot', 'Southgate Lake car park', 'parking'), (140, 'office', 'Lakeview Insurance Offices', 'work', {'storeys': 2, 'w': 8}), (150, 'junior', 'Southgate Ice Rink', 'shop', {'w': 11, 'd': 10}), (150, 'outparcel', 'Lakeside Cafe', 'restaurant')], gap=6)
west_band(3715.6, 6495.0, [(200, 'dealer', 'Southgate Trucks & Equipment', 'shop'), (220, 'storage', 'Coquina Self Storage', 'work', {'w': 15}), (220, 'junior', 'Gator Alley Family Fun', 'shop', {'w': 9, 'd': 7}),
                           (180, 'dealer', 'Southgate Mobile Homes', 'shop'), (220, 'motel', 'Sawgrass Motel', 'work'), (200, 'outparcel', 'Swamp Cabbage Cafe', 'restaurant'),
                           (240, 'dealer', 'Expressway Auto Outlet', 'shop'), (220, 'lot', 'Southgate truck parking', None, {'note': 'overnight truck parking'}), (200, 'church-med', 'Iglesia Santa Rosa', 'civic')])

# ================================================================== 4. CYPRESS LAKES: lakes, gates, clubhouses, the middle school, sound walls
CL = 'cypress-lakes'
CLX = sorted({round(r['line'][0][0]) for k, r in LOCAL.items() if k[0] == CL and abs(r['line'][0][0] - r['line'][-1][0]) < 1})
CLZ = sorted({round(r['line'][0][1]) for k, r in LOCAL.items() if k[0] == CL and abs(r['line'][0][1] - r['line'][-1][1]) < 1})
def lake(x0, x1, z0, z1, name, district, rows='both'):
    """A retention lake between two north-south streets (both rows of lots, or one), lawn round it, cypress and palms."""
    P = rect(x0 + HW_LOCAL + 0.8, z0, x1 - HW_LOCAL - 0.8, z1)
    if rows == 'west': P = rect(x0 + HW_LOCAL + 0.8, z0, (x0 + x1) / 2, z1)
    if rows == 'east': P = rect((x0 + x1) / 2, z0, x1 - HW_LOCAL - 0.8, z1)
    if not clear_ground(P, 0.3) or occupied(P): return None
    claim(P)
    o = add_lot(P, 'other', name=name, note='A stormwater retention lake in place of the kit\'s lots (claimed: no driveway aprons); the houses round it back onto it.')
    b = bbox(P); inner = rect(b[0] + 6, b[1] + 8, b[2] - 6, b[3] - 8)
    water = rounded(inner, min(14.0, (b[2] - b[0] - 12) / 2 - 1))
    frame(P, inner, 'lawn', 'the lake\'s bank'); GROUND.append({'kind': 'water', 'poly': [pt(p) for p in water], 'note': name})
    COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in water + [water[0]]], 'height': 0.3})
    rr = rng(hstr(name))
    for k in range(int((b[3] - b[1]) // 22)):
        PLANT.append({'kind': ['cypress', 'sabal-palm', 'cypress', 'live-oak'][k % 4], 'at': [r2(b[0] + 2.5 if k % 2 else b[2] - 2.5), r2(b[1] + 8 + k * 22 + rr() * 6)], 'scale': round(0.9 + rr() * 0.4, 2)})
    FURN.append({'kind': 'fountain', 'at': [r2((b[0] + b[2]) / 2), r2((b[1] + b[3]) / 2)], 'rot': 0.0, 'note': 'an aerating fountain'})
    return o
CL_LAKES = [(4558, 4646, -5100, -4880, 'Dolphin Lake', 'both'), (4998, 5086, -5250, -4980, 'Egret Pond', 'both'), (5262, 5350, -5480, -5340, 'Cocoplum Lake', 'both'),
            (5526, 5614, -5150, -4890, 'Key Lime Lake', 'both'), (5790, 5878, -4760, -4420, 'Tidewater Lake', 'both'), (4646, 4734, -4280, -3940, 'Spoonbill Lake', 'both'),
            (5086, 5174, -3820, -3460, 'Banyan Lake', 'both'), (5702, 5790, -3330, -2990, 'Sunset Lake', 'west'), (4558, 4646, -3330, -2990, 'Seaside Pond', 'east'),
            (5350, 5438, -2860, -2520, 'Mahogany Lake', 'both'), (4998, 5086, -1950, -1560, 'Sandpiper Lake', 'both'), (5614, 5702, -1900, -1560, 'Kumquat Lake', 'both'),
            (4646, 4734, -2380, -2060, 'Egret Lake', 'west'), (5878, 5995, -2380, -2060, 'Tidewater Pond', 'west')]
for x0, x1, z0, z1, nm, rows in CL_LAKES: lake(x0, x1, z0, z1, nm, CL, rows)
for w in D['water']:
    if w.get('name') in ('Lake Cypress', 'Heron Lake') or w.get('id') == 'pond-3':
        b = bbox(w['poly']); c = ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
        PLACES.append({'id': nid('P'), 'name': w.get('name') or 'the lake at Cypress Drive', 'kind': 'park', 'at': [r2(c[0]), r2(b[3] + 3)], 'facing': 0.0})
# gated subdivisions: a gatehouse and a sign at the entrance where a street meets Airport Road or Broadway East, walls along
# the arterial (gaps at the streets); clubhouses with a pool and a tennis court
SUBDIVISIONS = [  # (name, era, x range, z range) cells of the kit's street grid
    ('The Hammocks', 'cl-1978', (4500, 4780), (-1250, -1000)), ('Laurel Oaks', 'cl-1978', (4860, 5480), (-1250, -1000)), ('Kumquat Grove', 'cl-1986', (5480, 6000), (-1250, -1000)),
    ('Hickory Hammock', 'cl-1986', (4500, 4780), (-1990, -1250)), ('Sandpiper Bay', 'cl-1994', (4860, 5300), (-1990, -1250)), ('Royal Palm Pointe', 'cl-2004', (5300, 6000), (-1990, -1250)),
    ('Egret Landing', 'cl-1994', (4500, 4780), (-2910, -2010)), ('Magnolia Pointe', 'cl-1986', (4860, 5480), (-2910, -2010)), ('Grove Isle', 'cl-2004', (5480, 6000), (-2910, -2010)),
    ('Heron Lake Estates', 'cl-2004', (5300, 6000), (-3870, -2910)), ('Banyan Reserve', 'cl-1994', (4860, 5300), (-3870, -2910)), ('Seaside Village', 'cl-1978', (4500, 4780), (-3870, -2910)),
    ('Cypress Pointe', 'cl-1986', (4860, 5480), (-4823, -3870)), ('Orange Blossom Isles', 'cl-1994', (5480, 6000), (-4823, -3870)), ('Starfish Cove', 'cl-1986', (4500, 4780), (-4823, -3870)),
    ('Dolphin Cove', 'cl-1994', (4500, 4780), (-5800, -4823)), ('Driftwood Preserve', 'cl-2004', (4860, 5480), (-5800, -4823)), ('Avocado Run', 'cl-1978', (5480, 6000), (-5800, -4823))]
GATES = [(4646, 'Airport Road'), (5086, 'Airport Road'), (5350, 'Airport Road'), (5614, 'Airport Road'), (5878, 'Airport Road'), (4558, 'Broadway East'), (5174, 'Broadway East'), (5790, 'Broadway East')]
def sub_name(x, z):
    for nm, era, (a, b), (c, d) in SUBDIVISIONS:
        if a <= x < b and c <= z < d: return nm
    return 'Cypress Lakes'
def kit_lots_near(x, z, kind='house', rad=60.0):
    out = []
    for l in KLOTS:
        if l['kind'] != kind or l['id'] in DROP: continue
        c = cs.centroid(l['poly'])
        if abs(c[0] - x) < rad and abs(c[1] - z) < rad: out.append((math.hypot(c[0] - x, c[1] - z), l))
    return [l for _, l in sorted(out, key=lambda t: (t[0], t[1]['id']))]
n_gate = 0
for x, road in GATES:
    zr = z_at('airport-road', x) if road == 'Airport Road' else z_at('broadway-east', x)
    for sgn in (1, -1):
        cand = [l for l in kit_lots_near(x, zr + sgn * 40, rad=50) if (cs.centroid(l['poly'])[1] - zr) * sgn > 0]
        if not cand: continue
        l = cand[0]; P = [tuple(p) for p in l['poly']]
        if occupied(P): continue
        claim(P)
        fr = l['front']; nf = (fr['dx'], fr['dz']); fmid = ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2)
        spec = {'style': 'medrev', 'w': 2, 'd': 2, 'storeys': 1, 'seed': seed(), 'variant': n_gate % 5, 'top': 'eave', 'crown': 'crown/tile-hip'}
        got = place(P, fmid, nf, spec, 4.0, 0.0)
        if not got: continue
        c = cs.centroid(P); nm = sub_name(c[0], c[1])
        add_lot(P, 'other', spec, got[0], got[1], name=nm + ' gatehouse', styleOverride='The gated subdivision\'s gatehouse (a small Mediterranean-revival lodge: medrev is made for civic, resort and waterfront).')
        FURN.append({'kind': 'sign', 'at': pt(add(fmid, mul(nf, -2.0))), 'rot': round(rot_of(nf), 4), 'note': 'the subdivision\'s entrance sign: %s' % nm})
        for k in range(3): PLANT.append({'kind': 'royal-palm', 'at': pt(add(add(fmid, mul(nf, -1.5)), ((k - 1) * 7 * abs(nf[1]), (k - 1) * 7 * abs(nf[0])))), 'scale': 1.15})
        PLACES.append({'id': nid('P'), 'name': nm + ' entrance', 'kind': 'home', 'at': pt(add(fmid, mul(nf, -1.0))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
        n_gate += 1
# walls along Airport Road and Broadway East in Cypress Lakes (gaps at every street and at the expressway)
def wall_along(rid, side, x0, x1, off, note):
    xs = [x0]; x = x0
    while x < x1:
        nx = min(x1, x + 20.0); a = (x, z_at(rid, x) + side * off); b = (nx, z_at(rid, nx) + side * off)
        mid = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if not road_near(a, 1.0) and not road_near(b, 1.0) and not road_near(mid, 1.0) and district_of(mid) == CL:
            if COLL and COLL[-1].get('_run') == (rid, side) and COLL[-1]['line'][-1] == pt(a): COLL[-1]['line'].append(pt(b))
            else: COLL.append({'kind': 'wall', 'line': [pt(a), pt(b)], 'height': 1.8, 'note': note, '_run': (rid, side)})
        x = nx
for sgn in (1, -1):
    wall_along('airport-road', sgn, 4502.0, 5998.0, HW_ART + 2.0, 'a subdivision wall along Airport Road (stucco, 1.8 m)')
    wall_along('broadway-east', sgn, 4502.0, 5998.0, HW_ART + 2.0, 'a subdivision wall along Broadway East')
# sound walls both sides of the expressway through Cypress Lakes (not at the interchanges)
for sgn in (1, -1):
    run = []
    z = -5500.0
    while z < -1000.0:
        a = (XE(z) + sgn * 30.0, z); bz = z + 25.0; b = (XE(bz) + sgn * 30.0, bz)
        ok = not road_near(a, 1.5) and not road_near(b, 1.5) and district_of(a) == CL and district_of(b) == CL and not wet(a) and not wet(b)
        if ok:
            if run and run[-1][-1] == pt(a): run[-1].append(pt(b))
            else: run.append([pt(a), pt(b)])
        z = bz
    for L in run:
        if len(L) >= 3: COLL.append({'kind': 'wall', 'line': L, 'height': 4.5, 'note': 'the expressway\'s sound wall (precast panels)'})
for c in COLL: c.pop('_run', None)
# clubhouses: two lots on a street side become a clubhouse, its pool and a tennis court
CLUBS = [(5262, -2660, 'Magnolia Pointe'), (5614, -3640, 'Heron Lake Estates'), (5086, -4600, 'Cypress Pointe'), (4646, -1700, 'Hickory Hammock'), (5526, -5050, 'Driftwood Preserve'), (5790, -1300, 'Kumquat Grove')]
for x, z, nm in CLUBS:
    cand = kit_lots_near(x + 20, z, rad=40)
    if len(cand) < 2: continue
    a = cand[0]; pair = None
    for b in cand[1:]:
        if b['road'] == a['road'] and abs(cs.centroid(b['poly'])[1] - cs.centroid(a['poly'])[1]) < 26 and abs(cs.centroid(b['poly'])[0] - cs.centroid(a['poly'])[0]) < 2:
            pair = b; break
        if b['road'] == a['road'] and abs(cs.centroid(b['poly'])[0] - cs.centroid(a['poly'])[0]) < 26 and abs(cs.centroid(b['poly'])[1] - cs.centroid(a['poly'])[1]) < 2:
            pair = b; break
    if not pair: continue
    P = bbox(a['poly'] + pair['poly']); P = rect(*P)
    if occupied(P): continue
    claim(P)
    fr = a['front']; nf = (fr['dx'], fr['dz']); fm = edge_mid(P, {(0, -1): 'N', (0, 1): 'S', (1, 0): 'E', (-1, 0): 'W'}[(round(nf[0]), round(nf[1]))])
    spec = {'style': 'medrev', 'w': 4, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': len(PLACES) % 5, 'top': 'eave', 'crown': 'crown/tile-hip'}
    got = place(P, fm, nf, spec, 4.0, 0.0)
    if not got: continue
    o = add_lot(P, 'other', spec, got[0], got[1], name=nm + ' clubhouse', styleOverride='The subdivision\'s clubhouse (Mediterranean revival: made for civic, resort and waterfront) with its pool and tennis court.')
    pb = bbox(foot(got[0], got[1], 24, 18)); bb2 = bbox(P)
    # pool and court behind
    back = mul(nf, -1)
    cpt = add(fm, mul(back, 4 + 18 + 4)); u = (abs(nf[1]), abs(nf[0]))
    Pool = [add(add(cpt, mul(u, -10)), (0, 0)), add(cpt, mul(u, 2)), add(add(cpt, mul(u, 2)), mul(back, 8)), add(add(cpt, mul(u, -10)), mul(back, 8))]
    GROUND.append({'kind': 'pool', 'poly': [pt(p) for p in rect(*bbox(Pool))], 'note': nm + ' pool'})
    Court = [add(cpt, mul(u, 5)), add(cpt, mul(u, 21)), add(add(cpt, mul(u, 21)), mul(back, 9)), add(add(cpt, mul(u, 5)), mul(back, 9))]
    GROUND.append({'kind': 'track', 'poly': [pt(p) for p in rect(*bbox(Court))], 'note': nm + ' tennis court'})
    PLACES.append({'id': nid('P'), 'name': nm + ' clubhouse', 'kind': 'park', 'at': pt(add(fm, mul(nf, -1.0))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
# Cypress Lakes Middle School: a block of kit lots off Airport Road (east side of the expressway)
def claim_block(x0, x1, z0, z1):
    P = rect(x0 + HW_LOCAL + 0.6, z0, x1 - HW_LOCAL - 0.6, z1)
    if not clear_ground(P, 0.3) or occupied(P): return None
    claim(P); return P
P1 = claim_block(5878.0, 6000.0 + HW_LOCAL + 0.6 - 2.0, -2900.0, -2560.0)
P2 = claim_block(5790.0, 5878.0, -2900.0, -2560.0)
if P1 and P2:
    spec, use, why = K('school', rng(77), w=12, d=4, why='A 1980s public middle school in the civic style (made for fl-civic) in a house zone.')
    got = place(P2, edge_mid(P2, 'W'), NF['W'], {**spec}, 6.0)
    if got:
        add_lot(P2, 'school', spec, got[0], got[1], name='Cypress Lakes Middle School', styleOverride=why)
        PLACES.append({'id': nid('P'), 'name': 'Cypress Lakes Middle School', 'kind': 'civic', 'at': pt(add(edge_mid(P2, 'W'), (-1.0, 0))), 'facing': PI / 2})
    add_lot(P1, 'school', name='Cypress Lakes Middle School fields', note='the ball field and the track')
    b = bbox(P1); TR = rect(b[0] + 6, b[1] + 30, b[2] - 6, b[1] + 140)
    frame(P1, TR, 'field', 'the school\'s playing field'); GROUND.append({'kind': 'track', 'poly': [pt(p) for p in TR], 'note': 'running track'})

# ================================================================== 5. EASTGATE: the plaza, schools, churches, the park round its pond
EG = 'eastgate'
def rx(z): return x_at('ranch-road', z)
zs = z_at('sabal-road', 3300.0)
# Eastgate Plaza: the four corners of Ranch Road and Sabal Road (1958 strip with a mansard, a petrol station, a diner, a pharmacy)
def corner(xa, xb, za, zb, items):
    P = rect(xa, za, xb, zb)
    if not clear_ground(P, 0.3) or occupied(P): return None
    claim(P)
    return P
EGZ = sorted((r['line'][0][1]) for k, r in LOCAL.items() if k[0] == EG and abs(r['line'][0][1] - r['line'][-1][1]) < 1)
def between(z):
    """The block (z0, z1) between the kit's east-west streets that holds z, less the corridors."""
    lo = max([q for q in EGZ if q <= z], default=None); hi = min([q for q in EGZ if q > z], default=None)
    return (lo + HW_LOCAL + 1.5 if lo is not None else None), (hi - HW_LOCAL - 1.5 if hi is not None else None)
zsN = between(zs - 40)[0]; zsS = between(zs + 30)[1]
cE = corner(rx(zs) + HW_ART + 1.5, 3520.0, zsN, zs - HW_ART - 1.5, None)
cW = corner(3080.0, rx(zs) - HW_ART - 1.5, zsN, zs - HW_ART - 1.5, None)
cSE = corner(rx(zs) + HW_ART + 1.5, 3450.0, zs + HW_ART + 1.5, zsS, None)
cSW = corner(3150.0, rx(zs) - HW_ART - 1.5, zs + HW_ART + 1.5, zsS, None)
for P, items in ((cE, [(150, 'plaza', 'Eastgate Plaza', 'shop', {'w': 14, 'd': 5, 'top': 'mansard'}), (60, 'gas', 'Eastgate Fuel', None)]),
                 (cW, [(70, 'outparcel', 'Eastgate Pharmacy', 'shop', {'use': 'shop'}), (130, 'plaza', 'Sabal Square', 'shop', {'w': 11, 'd': 4, 'top': 'parapet'})]),
                 (cSE, [(70, 'gas', 'Ranch Road Service', None), (60, 'outparcel', 'The Eastgate Diner', 'restaurant')]),
                 (cSW, [(60, 'outparcel', 'Eastgate Laundromat', 'shop', {'use': 'shop'}), (70, 'bank', 'Eastgate Savings & Loan', 'work')])):
    if not P: continue
    b = bbox(P); face = 'S' if b[1] < zs else 'N'
    x = b[0]
    for L, kind, nm, pk, *ex in items:
        if x + L > b[2] + 0.1: L = b[2] - x
        if L < 40: break
        S(rect(x, b[1], x + L, b[3]), face, kind, nm, pk, why=WHY_HOUSE_ZONE, claim_kit=True, sb=(None if (b[3] - b[1]) > 60 else 4.0), **(ex[0] if ex else {}))
        x += L + 4
    PLACES.append({'id': nid('P'), 'name': 'Eastgate Plaza' if P is cE else 'Ranch Road and Sabal Road', 'kind': 'shop', 'at': [r2(b[0] + 30), r2(b[3] + 1 if face == 'S' else b[1] - 1)], 'facing': 0.0}) if P is cE else None
# Eastgate Elementary: a block by Ranch Road (Laurel Court to Hickory Lane), its field beside it
z0e, z1e = between(430.0)
P = corner(rx(430) + HW_ART + 1.5, 3700.0 - HW_LOCAL - 1.5, z0e, z1e, None)
if P:
    b = bbox(P)
    S(rect(b[0], b[1], b[0] + 110, b[3]), 'W', 'school', 'Eastgate Elementary School', 'civic', why='A 1957 public school in the civic style (made for fl-civic) in a house zone.', w=10, d=4, sb=8.0, parking=False)
    add_lot(rect(b[0] + 114, b[1], b[2], b[3]), 'school', name='Eastgate Elementary playing field', note='the school\'s ball field')
    GROUND.append({'kind': 'field', 'poly': [pt(p) for p in rect(b[0] + 114, b[1], b[2], b[3])]})
# churches on Ranch Road and Palmetto Avenue
z0c, z1c = between(-450.0)
P = corner(rx(-450) - HW_ART - 1.5 - 110, rx(-450) - HW_ART - 1.5, z0c, z1c, None)
if P: S(P, 'E', 'church-med', 'St. Jude\'s Catholic Church', 'civic', why='A 1960 Mission-revival parish church on Ranch Road (medrev: made for civic, resort and waterfront) in a house zone.', sb=6.0)
zp = z_at('palmetto-avenue', 3900.0)
z0m = zp + HW_ART + 1.5; z1m = between(zp + 60)[1]
P = corner(3880.0, 4020.0, z0m, z1m, None)
if P: S(P, 'N', 'church', 'Eastgate Methodist Church', 'civic', why=WHY_HOUSE_ZONE, w=8, d=6, sb=6.0)
# Ranch Road and Palmetto Avenue: a petrol station and a little strip at the corner
zp2 = z_at('palmetto-avenue', 3320.0)
P = corner(rx(zp2) + HW_ART + 1.5, rx(zp2) + 160, zp2 + HW_ART + 1.5, between(zp2 + 60)[1], None)
if P: row(bbox(P)[0], bbox(P)[1], bbox(P)[2], bbox(P)[3], 'x', 'N', [(60, 'gas', 'Palmetto Gas', None), (90, 'plaza', 'Palmetto Corners', 'shop', {'w': 9, 'd': 4})], gap=4, why=WHY_HOUSE_ZONE, sb=4.0)
# Eastgate Park round its pond (the map's pond, x 3509..3699, z -362..-244): the lots round it are the park's
PK = rect(3474.0, -394.0, 3722.0, -234.0)       # between Harbor Lane and Seaside Avenue
claim(PK); occupy(None, PK)
_pond = next(w for w in D['water'] if w.get('id') == 'pond-13'); _pb = bbox(_pond['poly'])
frame(PK, rect(_pb[0] - 2, _pb[1] - 2, _pb[2] + 2, _pb[3] + 2), 'park', 'Eastgate Park round its pond: a ball field, a playground, a picnic shelter (the pond is the map\'s)')
for k in range(18):
    a = 2 * PI * k / 18; q = (3604.0 + 118 * math.cos(a), -303.0 + 92 * math.sin(a))
    PLANT.append({'kind': ['live-oak', 'sabal-palm', 'cypress'][k % 3], 'at': pt(q), 'scale': 1.1})
for k in range(5): FURN.append({'kind': 'bench', 'at': [r2(3530.0 + k * 40), -390.0], 'rot': PI})
PLACES.append({'id': nid('P'), 'name': 'Eastgate Park', 'kind': 'park', 'at': [3604.0, -395.0], 'facing': 0.0})

# ================================================================== 6. LAUREL TERRACE: Broadway East's frontage between the apartment courts
LT = 'laurel-terrace'
def be_frontage(side, x0, x1, width, kinds, seed0):
    """Pads along Broadway East (its line from the kit), depth up to 70 m, wherever no kit lot is."""
    rid = 'broadway-east'; L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; r = rng(seed0)
    x = x0; out = 0
    while x + width <= x1:
        a = (x, z_at(rid, x)); b = (x + width, z_at(rid, x + width)); d = norm(sub(b, a)); n = (-d[1] * side, d[0] * side)
        ok = None
        for dep in (70.0, 56.0, 44.0):
            P = [add(a, mul(n, hw + 0.8)), add(b, mul(n, hw + 0.8)), add(b, mul(n, hw + dep)), add(a, mul(n, hw + dep))]
            if clear_ground(P, 0.4, [LT]) and not occupied(P) and not kit_hit(P): ok = P; break
        if not ok: x += 15.0; continue
        nf = (-n[0], -n[1]); fmid = ((ok[0][0] + ok[1][0]) / 2, (ok[0][1] + ok[1][1]) / 2)
        kind, nm, ex = pick_w(r, kinds)
        spec, use, why = K(kind, r, **ex)
        if kind in ('plaza', 'gas', 'outparcel', 'junior', 'church-med'): why = WHY_APT_ZONE
        got = None
        W, Dp = size_of(spec)
        for sb in (max(3.0, dep - Dp - 4), 6.0, 3.0):
            got = place(ok, fmid, nf, spec, sb)
            if got: break
        if got and not any(road_near(q, 0.3) for q in samples(got[2], 6)):
            add_lot(ok, use, spec, got[0], got[1], name=nm, styleOverride=why)
            if sb > 14:
                u = (math.cos(got[1]), -math.sin(got[1])); K4 = [add(fmid, mul(u, -width / 2 + 2)), add(fmid, mul(u, width / 2 - 2)), add(add(fmid, mul(u, width / 2 - 2)), mul(nf, -(sb - 2))), add(add(fmid, mul(u, -width / 2 + 2)), mul(nf, -(sb - 2)))]
                PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(q) for q in [add(q, mul(nf, -1.0)) for q in K4]], 'spaces': int(width * (sb - 3) / 30), 'entrance': pt(add(fmid, mul(nf, -1))), 'lot': LOTS[-1]['id']})
            PLANT.append({'kind': 'sabal-palm', 'at': pt(add(fmid, mul(nf, -1.2))), 'scale': 1.0})
            out += 1
        x += width + 4
    return out
LT_KINDS = [(3, ('plaza', 'Laurel Terrace Shops', {'w': 8, 'd': 4})), (2, ('office', 'Broadway East Professional Building', {'w': 6, 'd': 4, 'storeys': 2})), (2, ('garden', None, {'why': None})),
            (1, ('gas', 'Laurel Fuel', {})), (1, ('outparcel', 'Laurel Coin Laundry', {'use': 'shop'})), (2, ('townhouses', None, {'why': None})), (1, ('church-med', 'Laurel Terrace Baptist Church', {}))]
for sgn in (1, -1): be_frontage(sgn, 1660.0, 2895.0, 60.0, LT_KINDS, 1100 + sgn)

# ================================================================== 7. SAWGRASS PRESERVE: trails, the canoe launch, trailheads, the woods
SG = 'sawgrass'
SB = DIST[SG]['_bb'] if '_bb' in DIST[SG] else bbox(DIST[SG]['poly'])
# trailhead car park beside the ranger station (west of Ranch Road at x 3300? the station is east of it)
RL = bbox(rs_lot['poly'])
TH = rect(RL[2] + 4, RL[1] - 10, RL[2] + 74, RL[3] + 10)
if clear_ground(TH, 0.4):
    o = add_lot(TH, 'garage', name='Sawgrass Preserve trailhead car park', note='shell-rock car park')
    PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in TH], 'spaces': 60, 'entrance': pt(edge_mid(TH, 'N')), 'lot': o['id']})
    PLACES.append({'id': nid('P'), 'name': 'Sawgrass Preserve trailhead', 'kind': 'park', 'at': pt(add(edge_mid(TH, 'E'), (2.0, 0))), 'facing': -PI / 2})
    FURN.append({'kind': 'sign', 'at': pt(add(edge_mid(TH, 'E'), (3.0, 0))), 'rot': round(-PI / 2, 4), 'note': 'the trail map board'})
# the trails: straight sand firebreaks and old tram roads (4 m) on the preserve's 40 m ground grid, so the ground tiles
# exactly round them (the viewer draws all ground at one height: pieces must not overlap)
GX0, GZ0, GC = 2500.0, 6500.0, 40.0
TRAILS = [('the Flatwoods Loop', [(3500, 7220), (4300, 7220), (4300, 8140), (3500, 8140), (3500, 7220)]),
          ('the Lakeside Trail', [(3340, 8980), (4700, 8980)]),
          ('the Pine Island Trail', [(2900, 6540), (2900, 10940)]), ('the Pine Island cross trail', [(2540, 8540), (3260, 8540)]),
          ('the Gator Slough Trail', [(5500, 6540), (5500, 10940)]), ('the Gator Slough cross trails', [(4900, 7980), (5940, 7980)]), ('the Gator Slough south cross trail', [(4900, 10020), (5940, 10020)]),
          ('the canoe launch spur', [(3940, 8140), (3940, 8220)])]
TV, TH_ = set(), set()               # trail boundaries: (x, j) a vertical piece at x over cell row j; (z, i) a horizontal piece
for nm, L in TRAILS:
    for (ax, az), (bx, bz) in zip(L, L[1:]):
        if ax == bx:
            for j in range(int((min(az, bz) - GZ0) // GC), int((max(az, bz) - GZ0) // GC)): TV.add((ax, j))
        else:
            for i in range(int((min(ax, bx) - GX0) // GC), int((max(ax, bx) - GX0) // GC)): TH_.add((az, i))
def trail_strip(nm, a, b):
    """The sand strip of one straight trail, cut where a road or water crosses it."""
    vert = a[0] == b[0]; L = abs((b[1] - a[1]) if vert else (b[0] - a[0])); n = int(L // GC); run = None
    def flush(r):
        if not r: return
        R = rect(a[0] - 2, r[0], a[0] + 2, r[1]) if vert else rect(r[0], a[1] - 2, r[1], a[1] + 2)
        GROUND.append({'kind': 'sand', 'poly': [pt(p) for p in R], 'note': nm})
    for k in range(n):
        s0 = (min(a[1], b[1]) if vert else min(a[0], b[0])) + k * GC; s1 = s0 + GC
        R = rect(a[0] - 2, s0, a[0] + 2, s1) if vert else rect(s0, a[1] - 2, s1, a[1] + 2)
        ok = clear_ground(R, 1.0) and all(district_of(q) == SG for q in R) and not occupied(R)
        ok = ok and all(not occupied(rect(*c)) for c in ())
        if ok: run = [run[0], s1] if run else [s0, s1]
        else: flush(run); run = None
    flush(run)
for nm, L in TRAILS:
    for a_, b_ in zip(L, L[1:]): trail_strip(nm, a_, b_)
def near_trail(q, d=4.0):
    for nm, L in TRAILS:
        for a_, b_ in zip(L, L[1:]):
            if cs.seg_dist(list(q), list(a_), list(b_)) < d: return True
    return False
# a boardwalk across the slough (Mill Creek) and an observation deck; the canoe launch on Upper Sawgrass Lake
for k in range(14): FURN.append({'kind': 'dock', 'at': [r2(3950.0), r2(8070.0 + k * 9)], 'rot': 0.0, 'note': 'the boardwalk over the slough'})
FURN.append({'kind': 'other', 'at': [3990.0, 7980.0], 'rot': 0.0, 'note': 'an observation tower (timber, 9 m)'})
lk = next(w for w in D['water'] if w.get('name') == 'Upper Sawgrass Lake'); lb = bbox(lk['poly'])
cl = (r2((lb[0] + lb[2]) / 2), r2(lb[3] + 6))
for k in range(3): FURN.append({'kind': 'dock', 'at': [r2(cl[0] - 6 + k * 6), r2(lb[3] - 2)], 'rot': 0.0, 'note': 'the canoe launch'})
CP = rect(cl[0] - 40, cl[1] + 4, cl[0] + 40, cl[1] + 44)
if clear_ground(CP, 0.4):
    o = add_lot(CP, 'garage', name='Canoe launch car park', note='shell-rock car park and a canoe rack')
    PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in CP], 'spaces': 40, 'entrance': pt(edge_mid(CP, 'S')), 'lot': o['id']})
PLACES.append({'id': nid('P'), 'name': 'Upper Sawgrass Lake canoe launch', 'kind': 'viewpoint', 'at': [cl[0], r2(cl[1] + 1)], 'facing': 0.0})
PLACES.append({'id': nid('P'), 'name': 'Slough boardwalk', 'kind': 'viewpoint', 'at': [3958.0, 8040.0], 'facing': 0.0})
# the woods: pine flatwoods on the dry ground, cypress domes by the water, sabal hammocks, saw palmetto (shrub) under them
r_w = rng(1111); n_tree = 0
for gz in range(int(SB[1]) + 30, int(SB[3]) - 20, 105):
    for gx in range(int(SB[0]) + 30, int(SB[2]) - 20, 105):
        q = (gx + (r_w() - 0.5) * 60, gz + (r_w() - 0.5) * 60)
        if district_of(q) != SG or road_near(q, 8) or wet(q, 3) or near_trail(q, 12) or occupied(rect(q[0] - 2, q[1] - 2, q[0] + 2, q[1] + 2)): r_w(); r_w(); continue
        near_water = wet((q[0] + 40, q[1]), 0) or wet((q[0] - 40, q[1]), 0) or wet((q[0], q[1] + 40), 0) or wet((q[0], q[1] - 40), 0)
        hammock = (int(gx / 700) + int(gz / 900)) % 5 == 0
        kind = 'cypress' if near_water else ('sabal-palm' if hammock else ('pine' if r_w() < 0.85 else 'live-oak'))
        clump = 3 + int(r_w() * 5)
        for k in range(clump):
            p = (q[0] + (r_w() - 0.5) * 18, q[1] + (r_w() - 0.5) * 18)
            if wet(p, 1) or road_near(p, 4) or near_trail(p, 3): continue
            PLANT.append({'kind': kind, 'at': pt(p), 'scale': round(0.8 + r_w() * 0.6, 1)}); n_tree += 1
        if not near_water and r_w() < 0.5: PLANT.append({'kind': 'shrub', 'at': pt((q[0] + 6, q[1] + 4)), 'scale': 1.2})
PLACES.append({'id': nid('P'), 'name': 'Sawgrass Preserve, Bayou Road', 'kind': 'park', 'at': [4200.0, 7000.0 + 22.0], 'facing': 0.0})

# ================================================================== 8. THE RULES: houses, apartment courts and frontage plazas on the kit's lots (v1.2)
ERA = {
    'eg-1956': [(4, 'house/ranch'), (3, 'house/cracker'), (3, 'house/bungalow'), (2, 'house/midcentury')],
    'eg-1962': [(4, 'house/midcentury'), (4, 'house/ranch'), (2, 'house/duplex'), (1, 'house/bungalow')],
    'eg-1970': [(4, 'house/ranch-tile'), (3, 'house/ranch'), (2, 'house/duplex'), (1, 'house/colonial'), (1, 'house/midcentury')],
    'eg-1990': [(3, 'house/ranch-tile'), (3, 'house/mediterranean'), (1, 'house/colonial'), (2, 'house/ranch')],
    'cl-1978': [(4, 'house/ranch-tile'), (3, 'house/ranch'), (2, 'house/colonial'), (1, 'house/duplex'), (1, 'house/midcentury')],
    'cl-1986': [(4, 'house/ranch-tile'), (3, 'house/mediterranean'), (2, 'house/colonial'), (1, 'house/ranch')],
    'cl-1994': [(5, 'house/mediterranean'), (3, 'house/ranch-tile'), (2, 'house/colonial')],
    'cl-2004': [(6, 'house/mediterranean'), (3, 'house/colonial'), (1, 'house/ranch-tile')],
}
TREES = {'eg-1956': ['live-oak', 'live-oak', 'sabal-palm', 'oak'], 'eg-1962': ['live-oak', 'palm', 'sabal-palm'], 'eg-1970': ['palm', 'sabal-palm', 'live-oak', 'shrub'],
         'eg-1990': ['royal-palm', 'palm', 'shrub'], 'cl-1978': ['live-oak', 'sabal-palm', 'palm'], 'cl-1986': ['sabal-palm', 'palm', 'live-oak', 'shrub'],
         'cl-1994': ['royal-palm', 'sabal-palm', 'palm', 'shrub'], 'cl-2004': ['royal-palm', 'royal-palm', 'palm', 'shrub']}
SETBACK = {'eg-1956': (6.0, 9.0), 'eg-1962': (7.0, 9.5), 'eg-1970': (7.5, 10.5), 'eg-1990': (6.0, 8.0), 'cl-1978': (7.5, 10.5), 'cl-1986': (7.0, 9.5), 'cl-1994': (6.5, 8.5), 'cl-2004': (6.0, 8.0)}
RULES = []
def rule(kind, note, districts, polys=None, mix=None, era=None, join=None, setback=None, trees=None, extra=None, side=1.5):
    r = {'id': '%s-R%03d' % (PRE, len(RULES) + 1), 'kind': kind, 'layout': 'street-lots', 'districts': districts, 'seed': 11001 + len(RULES)}
    if polys: r['polys'] = [[pt(p) for p in P] for P in polys]
    r.update({'mix': mix or [{'weight': w, 'spec': {'piece': p}} for w, p in ERA[era]], 'variants': 7, 'setback': list(setback or SETBACK.get(era, (6.0, 9.0))),
              'sideYard': side, 'treesPerLot': [1, 3], 'trees': trees or TREES.get(era, ['sabal-palm', 'live-oak']), 'note': note})
    if join: r['join'] = join
    if extra: r.update(extra)
    RULES.append(r); return r
# --- Cypress Lakes: estate lots (pairs) on the lakefront subdivisions of 2004, then one rule per era over its subdivisions
era_cells = {}
for nm, era, (a, b), (c, d) in SUBDIVISIONS:
    era_cells.setdefault(era, []).append((nm, rect(a - 2, c - 2, b + 2, d + 2)))
est = [P for nm, P in era_cells['cl-2004'] if nm in ('Heron Lake Estates', 'Royal Palm Pointe')]
rule('houses', 'Cypress Lakes, the 2004 estate subdivisions round Heron Lake and Royal Palm Pointe: pairs of lots as one wide lot, the grander Mediterranean houses (the same pieces, more yard).',
     [CL], est, era='cl-2004', join=2, setback=(9.0, 13.0), side=[3.0, 14.0])
for era in ('cl-1978', 'cl-1986', 'cl-1994', 'cl-2004'):
    rule('houses', 'Cypress Lakes: the %s subdivisions (%s), gated, each behind its wall.' % (era[3:], ', '.join(nm for nm, _ in era_cells[era])), [CL], [P for _, P in era_cells[era]], era=era)
# --- Eastgate: era by street cell (Ranch Road and the two north-south streets cut it in four columns; rows of 4-6 streets)
EGB = bbox(DIST[EG]['poly'])
cols = [(EGB[0] - 5, 3300.0), (3300.0, 3700.0), (3700.0, 4100.0), (4100.0, EGB[2] + 5)]
rows_z = [(EGB[1] - 5, -620.0), (-620.0, -270.0), (-270.0, 80.0), (80.0, 430.0), (430.0, EGB[3] + 5)]
EG_ERAS = ['eg-1956', 'eg-1962', 'eg-1970', 'eg-1962', 'eg-1956', 'eg-1970', 'eg-1990', 'eg-1956']
eg_cells = {}
for j, (z0, z1) in enumerate(rows_z):
    for i, (x0, x1) in enumerate(cols):
        era = EG_ERAS[(i * 3 + j * 5) % len(EG_ERAS)]
        eg_cells.setdefault(era, []).append(rect(x0, z0, x1, z1))
# the duplex and townhouse pairs along Palmetto Avenue and Sabal Road (the denser housing by the main roads)
palL = [p for p in ROADBY['palmetto-avenue']['line'] if EGB[0] - 100 < p[0] < EGB[2] + 100]
sabL = [p for p in ROADBY['sabal-road']['line'] if EGB[0] - 100 < p[0] < EGB[2] + 100]
def band_z(L, half):
    L = sorted(L, key=lambda p: p[0]); return [(p[0], p[1] - half) for p in L] + [(p[0], p[1] + half) for p in reversed(L)]
rule('houses', 'Eastgate by Palmetto Avenue and Sabal Road: duplexes and townhouse rows on pairs of lots (the townhouses are made for suburb-apartment; Eastgate is suburb-house).',
     [EG], [band_z(palL[::4] + [palL[-1]], 60.0), band_z(sabL[::4] + [sabL[-1]], 60.0)], join=2, setback=(7.0, 9.0), trees=['sabal-palm', 'palm'],
     mix=[{'weight': 3, 'spec': {'piece': 'apartment/townhouses'}}, {'weight': 2, 'spec': {'piece': 'house/duplex'}}, {'weight': 1, 'spec': {'piece': 'house/ranch'}}],
     extra={'styleOverride': True})
for era in ('eg-1956', 'eg-1962', 'eg-1970', 'eg-1990'):
    rule('houses', 'Eastgate: the %s streets (stucco, carports, screened pools behind), cells between Ranch Road and the north-south streets.' % era[3:], [EG], eg_cells[era], era=era)
# --- Laurel Terrace: apartment courts on the kit's apartment lots, 1960s by Broadway East, 1980s further out
LTB = bbox(DIST[LT]['poly'])
rule('apartments', 'Laurel Terrace near Broadway East and Palmetto Avenue: the 1960s courts (two-storey modern blocks with breezeway stairs), garden apartments.',
     [LT], [rect(LTB[0] - 5, -1000.0, LTB[2] + 5, -620.0)], setback=(7.0, 12.0), trees=['sabal-palm', 'royal-palm', 'live-oak'],
     mix=[{'weight': 3, 'spec': {'style': 'modern', 'w': 6, 'd': 3, 'storeys': [2, 3], 'top': 'slab'}, 'variants': 4},
          {'weight': 3, 'spec': {'piece': 'apartment/garden'}}, {'weight': 1, 'spec': {'piece': 'house/duplex'}}])
rule('apartments', 'Laurel Terrace: 1980s townhouse rows and garden apartments.', [LT], None, setback=(8.0, 12.0), trees=['sabal-palm', 'palm', 'shrub'],
     mix=[{'weight': 4, 'spec': {'piece': 'apartment/townhouses'}}, {'weight': 3, 'spec': {'piece': 'apartment/garden'}}, {'weight': 1, 'spec': {'style': 'condo', 'w': 6, 'd': 4, 'storeys': [6, 8], 'top': 'flat'}, 'variants': 4},
          {'weight': 1, 'spec': {'piece': 'house/duplex'}}])
# --- the frontage plazas on the kit's strip lots: one rule per road, each its own era and mix. The fronts face the lot's
# car park (42 m deep), beyond the checker's 30 m reach to the arterial, so their front face is 'side' (reported)
def strip_mix(entries):
    out = []
    for w, sp in entries:
        sp = dict(sp); sp['faces'] = ['side', 'side', 'back', 'side']; out.append({'weight': w, 'spec': sp})
    return out
EC = 'expressway-center'; SGC = 'southgate'
rule('strip', 'Palmetto Avenue\'s frontage, 1968-75: plazas under false mansards, a motel, petrol stations, a drive-in restaurant (outparcel).', [EC], [rect(4500, -1000, 6000, -700)],
     mix=strip_mix([(4, {'style': 'strip', 'w': 10, 'd': 5, 'storeys': 1, 'top': 'mansard'}), (2, {'style': 'strip', 'w': 12, 'd': 6, 'storeys': 1, 'top': 'parapet'}),
                    (2, {'piece': 'commercial/motel'}), (1, {'piece': 'commercial/gas-station'}), (2, {'piece': 'commercial/outparcel'})]),
     setback=(2.0, 6.0), trees=['sabal-palm', 'palm'])
rule('strip', 'Sabal Road\'s frontage, 1985-95: two-storey plazas with entry towers, banks and offices, outparcels.', [EC], [rect(4500, 150, 6000, 450)],
     mix=strip_mix([(3, {'style': 'strip', 'w': 11, 'd': 6, 'storeys': [1, 2], 'top': 'tower'}), (2, {'style': 'modern', 'w': 8, 'd': 5, 'storeys': [2, 3], 'top': 'fascia'}),
                    (2, {'piece': 'commercial/outparcel'}), (1, {'piece': 'commercial/gas-station'}), (1, {'style': 'strip', 'w': 9, 'd': 5, 'storeys': 1, 'top': 'parapet'})]),
     setback=(2.0, 8.0), trees=['royal-palm', 'sabal-palm'])
rule('strip', 'Mill Road\'s frontage by the mall, 1990s: chain-style restaurants (outparcels), car dealers (one-storey glass showrooms), plazas, a motel.', [EC], [rect(4500, 1850, 6000, 2150)],
     mix=strip_mix([(4, {'piece': 'commercial/outparcel'}), (3, {'style': 'modern', 'w': 9, 'd': 5, 'storeys': 1, 'top': 'slab'}), (2, {'style': 'strip', 'w': 12, 'd': 5, 'storeys': 1, 'top': 'tower'}),
                    (1, {'piece': 'commercial/motel'}), (1, {'piece': 'commercial/gas-station'})]),
     setback=(2.0, 10.0), trees=['royal-palm', 'palm'])
rule('strip', 'Coquina Road at the south exit: plazas, petrol stations, motels, fast food (2000s).', [SGC], None,
     mix=strip_mix([(3, {'style': 'strip', 'w': 12, 'd': 6, 'storeys': 1, 'top': 'tower'}), (3, {'piece': 'commercial/outparcel'}), (2, {'piece': 'commercial/gas-station'}),
                    (2, {'piece': 'commercial/motel'}), (1, {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 2, 'top': 'fascia'})]),
     setback=(2.0, 8.0), trees=['sabal-palm', 'royal-palm'])

# ================================================================== 9. WHAT IS LEFT: marked ground (verges, scrub, swales)
def fill_leftovers(cell=40.0):
    x0, z0, x1, z1 = SEC['bbox']; nx = int((x1 - x0) // cell) + 1; nz = int((z1 - z0) // cell) + 1
    used_k = [l for l in KLOTS if l['id'] not in DROP]
    KG2 = {}
    for l in used_k:
        Q = l.get('whole') or l['poly']
        for c in occ_cells(bbox(Q)): KG2.setdefault(c, []).append(Q)
    free = {}
    for j in range(nz):
        zc = z0 + (j + 0.5) * cell

        for i in range(nx):
            P = rect(x0 + i * cell, z0 + j * cell, x0 + (i + 1) * cell, z0 + (j + 1) * cell)
            ds = {district_of(q) for q in P}
            if len(ds) != 1 or list(ds)[0] not in MINE or list(ds)[0] == SG: continue
            if not clear_ground(P, 0.3) or occupied(P): continue
            bb = bbox(P)
            if any(cs.polys_overlap(P, Q) for cc in occ_cells(bb) for Q in KG2.get(cc, [])): continue
            free[(i, j)] = list(ds)[0]
    done = set(); n = 0
    for j in range(nz):
        for i in range(nx):
            if (i, j) not in free or (i, j) in done: continue
            dd = free[(i, j)]; w = 1
            while (i + w, j) in free and (i + w, j) not in done and free[(i + w, j)] == dd: w += 1
            h = 1
            while all((i + k, j + h) in free and (i + k, j + h) not in done and free[(i + k, j + h)] == dd for k in range(w)): h += 1
            for a in range(w):
                for b in range(h): done.add((i + a, j + b))
            P = rect(x0 + i * cell, z0 + j * cell, x0 + (i + w) * cell, z0 + (j + h) * cell)
            zone = DIST[dd]['zone']
            if dd == SG:
                c = cs.centroid(P); wetland = any(wet((c[0] + dx, c[1] + dz), 0) for dx, dz in ((90, 0), (-90, 0), (0, 90), (0, -90), (60, 60), (-60, -60), (60, -60), (-60, 60)))
                GROUND.append({'kind': 'field' if wetland else 'park', 'poly': [pt(p) for p in P], 'note': 'the slough\'s wet prairie (sawgrass, maidencane)' if wetland else 'pine flatwoods (saw palmetto under slash pine)'})
                n += 1; continue
            kind = 'park' if zone == 'suburb-house' else 'lawn'
            GROUND.append({'kind': kind, 'poly': [pt(p) for p in P], 'note': {'park': 'green space (greenbelts and wooded buffers between the streets kit\'s lots)', 'lawn': 'lawn, swales and verges'}[kind]})
            rr = rng(i * 7919 + j)
            area = w * h * cell * cell
            for k in range(min(10, int(area / 2500 * (1.0 if kind == 'park' else 0.6)))):
                q = (P[0][0] + 2 + rr() * (P[1][0] - P[0][0] - 4), P[0][1] + 2 + rr() * (P[2][1] - P[0][1] - 4))
                PLANT.append({'kind': ['live-oak', 'sabal-palm', 'pine', 'shrub', 'cypress'][int(rr() * 5)] if kind == 'park' else ['sabal-palm', 'shrub', 'live-oak', 'royal-palm'][int(rr() * 4)], 'at': pt(q), 'scale': round(0.8 + rr() * 0.5, 2)})
            n += 1
    return n
n_fill = fill_leftovers()
def preserve_ground():
    x0, z0, x1, z1 = SB; nx = int((x1 - x0) // GC); nz = int((z1 - z0) // GC); free = {}
    for j in range(nz):
        for i in range(nx):
            P = rect(GX0 + i * GC, GZ0 + j * GC, GX0 + (i + 1) * GC, GZ0 + (j + 1) * GC)
            if not all(district_of(q) == SG for q in P): continue
            if not clear_ground(P, 0.3) or occupied(P): continue
            c = cs.centroid(P); wetland = any(wet((c[0] + dx, c[1] + dz), 0) for dx, dz in ((90, 0), (-90, 0), (0, 90), (0, -90), (60, 60), (-60, -60), (60, -60), (-60, 60)))
            free[(i, j)] = 'field' if wetland else 'park'
    vx = lambda i: GX0 + i * GC; vz = lambda j: GZ0 + j * GC
    def can_join_x(i, j): return (vx(i), j) not in TV          # the boundary at the left of cell i in row j
    def can_join_z(i, j): return (vz(j), i) not in TH_
    done = set(); n = 0
    for j in range(nz):
        for i in range(nx):
            if (i, j) not in free or (i, j) in done: continue
            k = free[(i, j)]; w = 1
            while (i + w, j) in free and (i + w, j) not in done and free[(i + w, j)] == k and can_join_x(i + w, j): w += 1
            h = 1
            while all((i + a, j + h) in free and (i + a, j + h) not in done and free[(i + a, j + h)] == k and can_join_z(i + a, j + h) for a in range(w)) and \
                  all(can_join_x(i + a, j + h) for a in range(1, w)): h += 1
            for a in range(w):
                for b in range(h): done.add((i + a, j + b))
            X0, Z0, X1, Z1 = vx(i), vz(j), vx(i + w), vz(j + h)
            if any((X0, jj) in TV for jj in range(j, j + h)): X0 += 2
            if any((X1, jj) in TV for jj in range(j, j + h)): X1 -= 2
            if any((Z0, ii) in TH_ for ii in range(i, i + w)): Z0 += 2
            if any((Z1, ii) in TH_ for ii in range(i, i + w)): Z1 -= 2
            GROUND.append({'kind': k, 'poly': [pt(p) for p in rect(X0, Z0, X1, Z1)], 'note': 'the slough\'s wet prairie (sawgrass, maidencane)' if k == 'field' else 'pine flatwoods (saw palmetto under slash pine)'})
            n += 1
    return n
n_pres = preserve_ground()

# ================================================================== 10. BUS STOPS, STREET PLANTING AND PLACES ALONG THE ARTERIALS
for rid, step in (('ranch-road', 480), ('palmetto-avenue', 520), ('sabal-road', 520), ('mill-road', 560), ('coquina-road', 560), ('broadway-east', 520), ('airport-road', 520)):
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; acc = 0.0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
        acc += seg
        if acc < step: continue
        acc = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (hw - 1.2)))
            if mine(q) and district_of(q) != SG and not wet(q) and not occupied(rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1)):
                FURN.append({'kind': 'bus-stop', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
# the arterials' medians and verges: sabal palms every 30 m along their edges (the Florida divided road), lamps every 45 m
for rid in ('palmetto-avenue', 'sabal-road', 'mill-road', 'coquina-road', 'broadway-east', 'airport-road', 'ranch-road', 'bayou-road', 'laurel-road'):
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; acc = 0.0; k = 0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
        t = 0.0
        while t < seg:
            if acc >= 30.0:
                acc = 0.0; k += 1
                p = (a[0] + d[0] * t, a[1] + d[1] * t)
                for side in (1, -1):
                    q = add(p, mul(n, side * (hw + 1.6)))
                    if not mine(q) or wet(q) or road_near(q, 0.2) or occupied(rect(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1)): continue
                    if district_of(q) == SG:
                        if k % 2: PLANT.append({'kind': 'pine', 'at': pt(q), 'scale': 1.0})
                        continue
                    if k % 3 == 0: FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
                    else: PLANT.append({'kind': 'sabal-palm' if (k + side) % 2 else 'live-oak', 'at': pt(q), 'scale': 1.0})
            step = min(30.0 - acc, seg - t); t += step; acc += step
for nm, at, f in (('Expressway Center, Mill Road', (5330.0, 2000.0 - 18.0), 0.0), ('Southgate, Coquina Road', (5330.0, 3600.0 + 18.0), PI),
                  ('Eastgate, Ranch Road', (3300.0 - 18.0, 0.0), PI / 2), ('Laurel Terrace, Broadway East', (2300.0, -660.0), 0.0), ('Cypress Lakes, Airport Road', (5300.0, -2000.0 + 18.0), PI)):
    PLACES.append({'id': nid('P'), 'name': nm, 'kind': 'stop', 'at': [r2(at[0]), r2(at[1])], 'facing': round(f, 4)})
HL = [l for l in KLOTS if l['kind'] == 'house' and l['id'] not in DROP]
for l in HL[::700]:
    nf = (l['front']['dx'], l['front']['dz']); c = cs.centroid(l['poly'])
    PLACES.append({'id': nid('P'), 'name': 'a house in ' + DIST[district_of(c)]['name'], 'kind': 'home',
                   'at': pt(add((l['poly'][0][0], l['poly'][0][1]), mul((l['poly'][1][0] - l['poly'][0][0], l['poly'][1][1] - l['poly'][0][1]), 0.5))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})

# ------------------------------------------------------------------ write
S_ = {'format': 'midtown-city-section', 'version': 1.2, 'id': SID, 'name': SEC['name'], 'districts': MINE,
      'author': 'section 11 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
      'note': ('The south-east mainland on the streets kit\'s own streets and lots: the houses of Cypress Lakes and Eastgate, the '
               'apartment courts of Laurel Terrace and the frontage plazas on Palmetto Avenue, Sabal Road, Mill Road and Coquina Road '
               'are street-lot rules (format v1.2, assets/city/street-lots.js lays them out); the mall, the power centres, the office '
               'parks, the hotels, the outlet village, the schools, churches, lakes and gates are listed; `claims` holds the ground '
               'built over kit lots. Sawgrass Preserve is the kit\'s wild park, with trails, planting, the canoe launch and the ranger '
               'station listed here.'),
      'claims': {'areas': CLAIMS},
      'lots': LOTS, 'rules': RULES, 'landmarks': LANDMARKS, 'ground': GROUND, 'furniture': FURN, 'planting': PLANT,
      'places': PLACES, 'parking': PARKING, 'collision': COLL}
for q in PLANT:
    q['at'] = [round(q['at'][0], 1), round(q['at'][1], 1)]
    if q.get('scale') == 1.0: q.pop('scale')
json.dump(S_, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'))
from collections import Counter
bp = Counter((l['building']['spec'].get('piece') or l['building']['spec'].get('style')) for l in LOTS if l.get('building'))
print('wrote', os.path.relpath(OUT, ROOT), '%.2f MB' % (os.path.getsize(OUT) / 1e6))
print('preserve ground', n_pres); print('lots %d (built %d), rules %d, kit lots %d (dropped/claimed %d), ground %d (leftover fill %d), planting %d (preserve %d), furniture %d, places %d, parking %d, collision %d'
      % (len(LOTS), sum(1 for l in LOTS if l.get('building')), len(RULES), len(KLOTS), len(DROP), len(GROUND), n_fill, len(PLANT), n_tree, len(FURN), len(PLACES), len(PARKING), len(COLL)))
print(dict(bp.most_common()))
if MISSED:
    print('MISSED pads (%d):' % len(MISSED))
    for m in MISSED: print('  ', m)
