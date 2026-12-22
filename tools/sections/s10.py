"""SECTION 10, BAY GENERAL AND THE COLLEGE, THE SOUTH SIDE (2026-12-22): writes assets/city/sections/s10-bay-general-tamarind-college.json.
Stdlib only, deterministic: the same map, the same streets-kit export and these tables always write the same file.

  python -I tools/sections/s10.py                     writes the section file (it runs tools/city-streets-export.mjs for the
                                                      streets kit's local streets and lots in s10's bounds, .claude/city-streets/)
  python -I tools/city-section.py check assets/city/sections/s10-bay-general-tamarind-college.json

South of downtown, in the manner of Sarasota and Bradenton. Six districts:
  Fairgrounds & Ballpark (fl-civic)   the county fair north of Sabal Road (grandstand, midway and Ferris wheel from the landmarks
                                      kit; exhibition halls, show barns, the fair office) and the spring-training ballpark south
                                      of it with its four practice diamonds, training clubhouse and parking fields.
  Bay General & Tamarind College      the hospital campus north of Cedar Creek (the landmarks kit's tower; garages, medical office
  (fl-civic)                          pavilions on Orange Boulevard, institutes, a chapel, a guest house, an energy plant, a medical
                                      park east of it) and the college south of the creek (the kit's main hall on Founders Lawn,
                                      a second court with a reflection pond, Sarasota-School residence halls round a pool, an arts
                                      centre, athletics fields, a chapel), joined by a creek greenway.
  Pinecrest (suburb-apartment)        apartment complexes and duplexes round shared pools on the streets kit's lots, by era street
                                      by street; a plaza at Ranch Road and Mill Road, a school, a church, retention ponds.
  Gulf Gate (suburb-apartment)        condominium villages round the Gulf Gate shopping centre at Beneva and Coquina Roads; a
                                      library, an elementary school, churches, a recreation centre, ponds and the Cedar Creek green.
  The South Trail (fl-commercial-strip) ten kilometres of the Gulf Trail: the kit's strip lots by stretch and era (1950s motel row,
                                      1970s plazas, later power strips), palms down the median, and behind the strip the deep
                                      sites (car dealers, mobile-home parks, self-storage, a bowling alley, churches, RV parks).
  Royal Palm Golf Club (park)         eighteen holes on both sides of Beneva Road round the course's ponds, the clubhouse (landmarks
                                      kit), a driving range, tennis, the pool, the cart barn and the grounds barn.

The repeated streets (apartments, the Trail's strip lots) are `layout: "street-lots"` rules on the streets kit's own lots
(format v1.2, assets/city/street-lots.js); everything that needs an eye is listed. Every area built over kit lots is in `claims`.
All business and institution names are invented.
"""
import importlib.util, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's10-bay-general-tamarind-college'
PFX = 's10'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
EXPORT = os.path.join(ROOT, '.claude', 'city-streets', SID + '.streets.json')
BAY = 6.0
PI = math.pi
MINE = ['medical', 'gulf-gate', 'trail-south', 'pinecrest', 'fairgrounds', 'royal-palm']
PIECE_BAYS = {k: v[1] for k, v in cs.KIT_PIECES.items()}

# ------------------------------------------------------------------ small maths and a seeded generator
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
def rect_poly(x0, z0, x1, z1): return [[min(x0, x1), min(z0, z1)], [max(x0, x1), min(z0, z1)], [max(x0, x1), max(z0, z1)], [min(x0, x1), max(z0, z1)]]
def grow(P, m): b = bbox(P); return rect_poly(b[0] - m, b[1] - m, b[2] + m, b[3] + m)
FACE = {'N': (0.0, -1.0), 'S': (0.0, 1.0), 'E': (1.0, 0.0), 'W': (-1.0, 0.0)}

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
    """A point-in-polygon test for the big water polygons, its edges bucketed by z band."""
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
CEDAR = next(w for w in CREEKS if w['id'] == 'cedar-creek')
MYPONDS = []
CG = {}             # the creeks' segments by 50 m cell (with a 30 m reach)
for c in CREEKS:
    L = c['line']
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]
        for gx in range(int(math.floor((min(a[0], b[0]) - 30) / 50.0)), int(math.floor((max(a[0], b[0]) + 30) / 50.0)) + 1):
            for gz in range(int(math.floor((min(a[1], b[1]) - 30) / 50.0)), int(math.floor((max(a[1], b[1]) + 30) / 50.0)) + 1):
                CG.setdefault((gx, gz), []).append((a, b, c['width']))          # the section's own ponds (ground water): nothing is built in them
def wet(p, margin=0.0):
    x, z = p[0], p[1]
    if any(w.inside(x, z) for w in PONDW): return True
    for a, b, w in CG.get((int(math.floor(x / 50.0)), int(math.floor(z / 50.0))), ()):
        if cs.seg_dist([x, z], a, b) < w / 2 + margin: return True
    for P in MYPONDS:
        if cs.inside([x, z], P): return True
    if not any(w.inside(x, z) for w in OPENW): return False
    return not any(i.inside(x, z) for i in ISLW)
def district_of(p):
    x = cs.district_at(D, list(p)); return x['id'] if x else None
def mine(p): return district_of(p) in MINE

ROADS = []
for r in E['roads']: ROADS.append({'id': r['id'], 'hw': r['hw'], 'line': r['line'], 'local': r['local'], 'cls': r['cls'], 'name': r['name']})
for r in D['_roads']: ROADS.append({'id': 'map:' + r['id'], 'hw': r['width'] / 2, 'line': r['line'], 'local': False, 'cls': r.get('class'), 'name': r.get('name')})
RG = {}; RC = 100.0
for r in ROADS:
    L = r['line']
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]; h = r['hw'] + 4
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
    c = cs.centroid(P); out.append((c[0], c[1])); return out
def clear_ground(P, margin=0.4, districts=None, wet_margin=0.0):
    for q in samples(P):
        if road_near(q, margin) or wet(q, wet_margin): return False
    if districts is not None:
        if district_of(cs.centroid(P)) not in districts: return False
    return True
def height(spec): return cs.building_height(spec)

# ------------------------------------------------------------------ occupancy: every lot of this file, kept apart
OCC = {}; OC = 60.0
def occ_cells(bb):
    for gx in range(int(math.floor(bb[0] / OC)), int(math.floor(bb[2] / OC)) + 1):
        for gz in range(int(math.floor(bb[1] / OC)), int(math.floor(bb[3] / OC)) + 1): yield (gx, gz)
def occupied(P, grid=None):
    grid = OCC if grid is None else grid
    bb = bbox(P); seen = set()
    for c in occ_cells(bb):
        for k, Q, qb in grid.get(c, []):
            if k in seen: continue
            seen.add(k)
            if cs.bb_overlap(bb, qb, -0.05) and cs.polys_overlap(P, Q): return k
    return None
def occupy(key, P, grid=None):
    grid = OCC if grid is None else grid
    bb = bbox(P)
    for c in occ_cells(bb): grid.setdefault(c, []).append((key, P, bb))
GOCC = {}            # the hand-laid ground (lawns, plazas, car parks, paths): the leftover fill keeps off it

# ------------------------------------------------------------------ the file's parts
LOTS, LANDMARKS, GROUND, FURN, PLANT, PLACES, PARKING, COLL = [], [], [], [], [], [], [], []
CNT = {'L': 0, 'P': 0, 'K': 0, 'M': 0}
def nid(k):
    CNT[k] += 1; return '%s-%s%05d' % (PFX, k, CNT[k]) if k == 'L' else '%s-%s%03d' % (PFX, k, CNT[k])
SEED = [100000]
def seed(): SEED[0] += 1; return SEED[0]
PROBLEMS = []

def front_test(at, rot, W):
    c, s = math.cos(rot), math.sin(rot); mid = [at[0] + c * W / 2, at[1] - s * W / 2]; out = [-s, -c]
    def hit(q):
        r = road_near(q, 0.0)
        return cs.road_hit(D, q, 0) is not None or (r is not None and r['local'])
    return any(hit([mid[0] + out[0] * t, mid[1] + out[1] * t]) for t in (3, 8, 14, 22, 30))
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
def bldg_ok(R4, spec):
    return not any(road_near(q, 0.2) or wet(q) for q in samples(R4, 6))

def bld(cx, cz, face, spec, use, name=None, margin=6.0, why=None, note=None, place_kind=None, lot=None, must=True):
    """A building centred at (cx, cz), its front facing `face` (N S E W or a unit vector), on its own lot: the footprint
    grown by `margin` (or `lot`, a ring). Returns the lot, or None (reported) if it hits a road, water or another lot."""
    nf = FACE[face] if isinstance(face, str) else face
    W, Dp = size_of(spec); rot = rot_of(nf); c, s = math.cos(rot), math.sin(rot)
    at = (cx - (c * W / 2 + s * Dp / 2), cz - (-s * W / 2 + c * Dp / 2))
    R4 = foot(at, rot, W, Dp)
    P = lot or grow(R4, margin)
    hit = occupied(P)
    if hit or not bldg_ok(R4, spec) or not all(mine(q) for q in R4):
        if must: PROBLEMS.append('could not place %s (%s) at %.0f,%.0f: %s' % (name or spec.get('style') or spec.get('piece'), use, cx, cz, hit or 'road, water or outside'))
        return None
    o = add_lot(P, use, spec, [r2(at[0]), r2(at[1])], round(rot, 6), name=name, styleOverride=why, note=note)
    if place_kind and name:
        fm = add((cx, cz), mul(nf, Dp / 2 + 5)) if face in ('N', 'S') or not isinstance(face, str) else add((cx, cz), mul(nf, Dp / 2 + 5))
        # the front's middle, 5 m out
        fm = (at[0] + c * W / 2 + nf[0] * 5, at[1] - s * W / 2 + nf[1] * 5)
        PLACES.append({'id': nid('P'), 'name': name, 'kind': place_kind, 'at': pt(fm), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
    return o

def ground(kind, P, note=None, occ=True, site=None):
    g = {'kind': kind, 'poly': [pt(p) for p in P]}
    if note: g['note'] = note
    if site: g['site'] = site
    GROUND.append(g)
    if occ: occupy('g%d' % len(GROUND), [tuple(p) for p in P], GOCC)
    return g
def lights_round(P, step=36.0, inset=1.5, rot=0.0):
    b = bbox(P)
    for x in frange(b[0] + inset, b[2] - inset, step):
        FURN.append({'kind': 'streetlight', 'at': [r2(x), r2(b[1] + inset)], 'rot': 0.0})
        FURN.append({'kind': 'streetlight', 'at': [r2(x), r2(b[3] - inset)], 'rot': PI})
def frange(a, b, step):
    out = []; x = a
    while x <= b + 1e-6: out.append(x); x += step
    return out
def car_park(P, name=None, lot=None, note=None, islands=True, lights=True, entrance=None, kind_tree='sabal-palm', surface='parking'):
    """A surface car park: parking ground, a parking entry, palm islands every ~40 m and lamps."""
    b = bbox(P)
    if occupied(P, GOCC): PROBLEMS.append('car park %s overlaps hand-laid ground at %.0f,%.0f' % (name, b[0], b[1]))
    ground(surface, P, note=name + (' (grass parking)' if surface != 'parking' else ''))
    k = {'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in P], 'spaces': int(abs(cs.area(P)) / 32), 'entrance': pt(entrance or ((b[0] + b[2]) / 2, b[1]))}
    if lot: k['lot'] = lot
    if name: k['note'] = name + ('; ' + note if note else '')
    PARKING.append(k)
    if islands:
        horiz = (b[2] - b[0]) >= (b[3] - b[1])
        n = int(((b[2] - b[0]) if horiz else (b[3] - b[1])) // 42)
        for i in range(1, n + 1):
            t = i / (n + 1)
            if horiz:
                x = b[0] + (b[2] - b[0]) * t
                for zz in ((b[1] + b[3]) / 2,) if (b[3] - b[1]) < 70 else (b[1] + (b[3] - b[1]) / 3, b[1] + 2 * (b[3] - b[1]) / 3):
                    PLANT.append({'kind': kind_tree if i % 3 else 'live-oak', 'at': [r2(x), r2(zz)], 'scale': 1.0})
            else:
                z = b[1] + (b[3] - b[1]) * t
                for xx in ((b[0] + b[2]) / 2,) if (b[2] - b[0]) < 70 else (b[0] + (b[2] - b[0]) / 3, b[0] + 2 * (b[2] - b[0]) / 3):
                    PLANT.append({'kind': kind_tree if i % 3 else 'live-oak', 'at': [r2(xx), r2(z)], 'scale': 1.0})
    if lights:
        horiz = (b[2] - b[0]) >= (b[3] - b[1])
        if horiz:
            for x in frange(b[0] + 15, b[2] - 15, 45): FURN.append({'kind': 'streetlight', 'at': [r2(x), r2((b[1] + b[3]) / 2 + 1.2)], 'rot': 0.0})
        else:
            for z in frange(b[1] + 15, b[3] - 15, 45): FURN.append({'kind': 'streetlight', 'at': [r2((b[0] + b[2]) / 2 + 1.2), r2(z)], 'rot': PI / 2})
    return k
def path(a, b, w=4.0, kind='pavement', note=None, occ=True):
    """A straight path or drive from a to b, w wide, as a ground quad."""
    d = norm(sub(b, a)); n = (-d[1] * w / 2, d[0] * w / 2)
    P = [add(a, n), add(b, n), sub(b, n), sub(a, n)]
    if cs.area(P) < 0: P = P[::-1]
    return ground(kind, P, note=note, occ=occ)
def drive(a, b, w=12.0, name=None, lamps=40.0):
    """A private campus drive (ground pavement), with lamps along one side."""
    g = path(a, b, w, note=(name + ': ' if name else '') + 'a private campus drive')
    d = norm(sub(b, a)); n = (-d[1], d[0]); L = math.hypot(*sub(b, a))
    for t in frange(10, L - 10, lamps):
        q = add(add(a, mul(d, t)), mul(n, w / 2 + 1.0)); FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot_of((-n[0], -n[1])), 4)})
    return g
def row_trees(a, b, step, kinds, off=0.0, scale=1.0, r=None):
    d = norm(sub(b, a)); n = (-d[1], d[0]); L = math.hypot(*sub(b, a)); i = 0
    for t in frange(0, L, step):
        q = add(add(a, mul(d, t)), mul(n, off))
        k = kinds[i % len(kinds)] if r is None else kinds[int(r() * len(kinds))]
        PLANT.append({'kind': k, 'at': pt(q), 'scale': round(scale if r is None else scale * (0.85 + 0.3 * r()), 2)}); i += 1
def clump(cx, cz, rad, n, kinds, r, scale=1.0):
    for i in range(n):
        a = r() * 2 * PI; d = rad * math.sqrt(r())
        q = (cx + d * math.cos(a), cz + d * math.sin(a))
        if wet(q): continue
        PLANT.append({'kind': kinds[int(r() * len(kinds))], 'at': pt(q), 'scale': round(scale * (0.8 + 0.45 * r()), 2)})
def place_pt(name, kind, at, facing=0.0):
    PLACES.append({'id': nid('P'), 'name': name, 'kind': kind, 'at': pt(at), 'facing': round(facing, 4)})

# ------------------------------------------------------------------ the landmarks (positions from the landmarks kit)
def lm_world(p):
    a = math.radians(p['rot']); c, s = math.cos(a), math.sin(a); x0, z0 = p['at']; pts = []
    for f in p['foot']:
        if 'r' in f:
            cx, cz, w, d = f['r']; loc = [(cx - w / 2, cz - d / 2), (cx + w / 2, cz - d / 2), (cx + w / 2, cz + d / 2), (cx - w / 2, cz + d / 2)]
        else:
            cx, cz, rr = f['c']; loc = [(cx + rr * math.cos(k * PI / 4), cz + rr * math.sin(k * PI / 4)) for k in range(8)]
        for lx, lz in loc: pts.append((x0 + lx * c + lz * s, z0 - lx * s + lz * c))
    b = bbox(pts); return [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]
def landmark(kit_id, use, place_at, place_facing, margin=8.0, note=None):
    p = LMK[kit_id]; F = lm_world(p); b = bbox(F)
    lotP = rect_poly(b[0] - margin, b[1] - margin, b[2] + margin, b[3] + margin)
    mid = nid('M'); lot = add_lot(lotP, use, name=p['name'], extra={'landmark': mid})
    if p.get('site'): lot['site'] = p['site']
    L = {'id': mid, 'name': p['name'], 'lot': lot['id'], 'at': p['at'], 'footprint': [pt(q) for q in F], 'height': p['h'],
         'rot': round(math.radians(p['rot']) + PI if p['rot'] <= 0 else math.radians(p['rot']) - PI, 6), 'model': 'assets/city/landmarks.js#' + kit_id,
         'landmarkKit': kit_id, 'note': 'Built by the landmarks kit at its own site: build(\'%s\') (PLACEMENTS at (%g, %g), turned %g deg in the kit\'s convention, front toward (sin, cos); rot here is the section convention). %s' % (kit_id, p['at'][0], p['at'][1], p['rot'], note or '')}
    if p.get('site'): L['site'] = p['site']
    LANDMARKS.append(L)
    PLACES.append({'id': nid('P'), 'name': p['name'], 'kind': 'landmark', 'at': pt(place_at), 'facing': round(place_facing, 4)})
    return lot, b

# ------------------------------------------------------------------ the streets kit's roads and lots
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
HW_ART = 15.0; HW_LOCAL = 7.5
KLOTS = [l for l in E['lots'] if l['district'] in MINE and mine(cs.centroid(l.get('whole') or l['poly']))]
DROP = set(); CLAIMS = []; USED = set()
KG = {}
for l in KLOTS:
    Q = l.get('whole') or l['poly']
    for c in occ_cells(bbox(Q)): KG.setdefault(c, []).append((l['id'], Q))
KBY = {l['id']: l for l in KLOTS}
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
            if lid not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): return lid
    return None
LOCAL_Z = {}
for r in E['roads']:
    if r['local'] and r['district'] in ('gulf-gate', 'pinecrest'): LOCAL_Z.setdefault(r['district'], {})[r['name']] = r['line'][0][1]

# ==================================================================================================== 1. THE FAIRGROUNDS
FAIR_WHY_BARN = 'Show barns of the county fair (the industrial shed piece; the fairgrounds are fl-civic).'
fg_lot, fg_b = landmark('fair-grandstand', 'stadium', (2440.0, 175.0), PI, margin=8.0, note='The fair\'s grandstand faces south over the arena.')
fw_lot, fw_b = landmark('ferris-wheel', 'other', (2600.0, 140.0), -PI / 2, margin=6.0, note='On the midway.')
bp_lot, bp_b = landmark('ballpark', 'stadium', (2105.0, 425.0), PI / 4, margin=8.0, note='Spring training and a minor-league club, the Tamarind Tarpons (invented); home plate faces north-west, toward downtown.')
zS = z_at('sabal-road', 2300.0)                    # Sabal Road through the fairgrounds (z ~334)
zSn, zSs = zS - HW_ART - 2.0, zS + HW_ART + 2.0
# the concourse: Fair Way from the Orange Boulevard gate east to the arena, then the midway
drive((1655.0, 140.0), (2372.0, 140.0), 14.0, 'Fair Way, the fair\'s concourse')
ground('plaza', rect_poly(1655, 100, 1700, 132), note='the fair\'s main gate plaza on Orange Boulevard')
place_pt('County Fairgrounds main gate', 'landmark', (1675.0, 120.0), -PI / 2)
# the arena in front of the grandstand: a show ring
arena = rect_poly(fg_b[0] + 4, fg_b[3] + 14, fg_b[2] - 4, fg_b[3] + 120)
ground('track', rect_poly(arena[0][0], arena[0][1], arena[1][0], arena[0][1] + 8), note='the arena\'s track (north)')
ground('track', rect_poly(arena[0][0], arena[2][1] - 8, arena[1][0], arena[2][1]), note='the arena\'s track (south)')
ground('track', rect_poly(arena[0][0], arena[0][1] + 8, arena[0][0] + 8, arena[2][1] - 8), note='the arena\'s track (west)')
ground('track', rect_poly(arena[1][0] - 8, arena[0][1] + 8, arena[1][0], arena[2][1] - 8), note='the arena\'s track (east)')
ground('field', rect_poly(arena[0][0] + 8, arena[0][1] + 8, arena[1][0] - 8, arena[2][1] - 8), note='the show ring: rodeo, tractor pull, the fireworks')
COLL.append({'kind': 'fence', 'line': [pt(p) for p in arena + [arena[0]]], 'height': 1.4, 'note': 'the arena rail'})
# the midway: east of the arena, round the Ferris wheel
mid_poly = rect_poly(arena[1][0] + 10, 40, 2775, 300)
ground('plaza', mid_poly, note='the midway: rides, games and food stands (set up for the fair)')
r = rng(1001)
for i in range(22):
    q = (mid_poly[0][0] + 8 + r() * (mid_poly[1][0] - mid_poly[0][0] - 16), mid_poly[0][1] + 8 + r() * (mid_poly[2][1] - mid_poly[0][1] - 16))
    if cs.inside(list(q), [list(p) for p in fw_lot['poly']]): continue
    FURN.append({'kind': 'kiosk', 'at': pt(q), 'rot': round((int(r() * 4)) * PI / 2, 4), 'note': 'a midway stand'})
for x in frange(mid_poly[0][0] + 10, mid_poly[1][0] - 10, 30):
    FURN.append({'kind': 'streetlight', 'at': [r2(x), r2(mid_poly[0][1] + 2)], 'rot': 0.0}); FURN.append({'kind': 'streetlight', 'at': [r2(x), r2(mid_poly[2][1] - 2)], 'rot': PI})
place_pt('The midway', 'square', (mid_poly[0][0] + 40, 220.0), 0.0)
# the halls north of the concourse (fronts south on Fair Way), and south of it (fronts north)
FN = 132.0; FS = 148.0
bld(1730, FN - 24 - 4, 'S', {'style': 'modern', 'w': 14, 'd': 8, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'civic', 'Expo Hall A', place_kind='civic')
bld(1858, FN - 18 - 4, 'S', {'style': 'civic', 'w': 10, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'attic'}, 'civic', 'Agricultural Hall', note='a 1930s exhibition hall')
bld(1975, FN - 18 - 4, 'S', {'style': 'medrev', 'w': 10, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'mission', 'crown': 'crown/tile-hip'}, 'civic', 'Florida Pavilion', note='the 1926 pavilion of the first county fair')
bld(2105, FN - 30 - 4, 'S', {'style': 'modern', 'w': 12, 'd': 10, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'slab'}, 'civic', 'Livestock Pavilion', note='the show ring under a roof')
for i, x in enumerate((2196, 2236, 2276, 2316)):
    bld(x + 3, FN - 12 - 6, 'S', {'piece': 'industrial/shed', 'seed': seed(), 'variant': i % 4}, 'warehouse', ['Cattle Barn', 'Swine Barn', 'Sheep & Goat Barn', 'Horse Barn'][i], why=FAIR_WHY_BARN, margin=4.0)
for i, x in enumerate((2196, 2236, 2276)):
    bld(x + 3, FN - 12 - 6 - 46, 'S', {'piece': 'industrial/shed', 'seed': seed(), 'variant': (i + 2) % 4}, 'warehouse', ['Dairy Barn', 'Poultry Barn', 'Rabbit Barn'][i], why=FAIR_WHY_BARN, margin=4.0)
bld(1730, FS + 18 + 4, 'N', {'style': 'modern', 'w': 12, 'd': 6, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'civic', 'Expo Hall B')
bld(1840, FS + 12 + 4, 'N', {'style': 'civic', 'w': 7, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 1}, 'civic', '4-H & Youth Building')
bld(1935, FS + 12 + 4, 'N', {'style': 'medrev', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'eave'}, 'office', 'Fair Office', place_kind='civic')
bld(2040, FS + 9 + 4, 'N', {'style': 'modern', 'w': 10, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'fascia'}, 'restaurant', 'Fair Food Court', place_kind='restaurant')
bld(2160, FS + 18 + 4, 'N', {'style': 'modern', 'w': 10, 'd': 6, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'civic', 'Garden & Flower Show Hall')
bld(2290, FS + 12 + 4, 'N', {'piece': 'industrial/shed', 'seed': seed(), 'variant': 2}, 'warehouse', 'Fair Maintenance Barn', why=FAIR_WHY_BARN)
# the lawns between the south halls and Sabal Road; the north car field; the RV park and horse ring east of the midway
ground('lawn', rect_poly(1660, FS + 48, 2340, zSn - 2), note='fair lawns: picnic grove and the old oaks')
clump(1820, 255, 45, 14, ['live-oak', 'live-oak', 'sabal-palm'], rng(1003), 1.2)
clump(2120, 255, 50, 12, ['live-oak', 'sabal-palm', 'oak'], rng(1004), 1.1)
car_park(rect_poly(1660, -195, 2360, -58), 'Fairgrounds north parking field', note='grass parking on fair days', surface='field', islands=False)
car_park(rect_poly(2390, -195, 2890, -40), 'Fairgrounds east parking field', note='grass parking on fair days', surface='field', islands=False)
ground('field', rect_poly(2790, 40, 2890, 300), note='the carnival crews\' RV park and the horse ring')
row_trees((1662, -50), (1662, 95), 18, ['royal-palm'])
row_trees((1662, 165), (1662, 318), 18, ['royal-palm'])
# south of Sabal Road: the ballpark, its forecourt and practice diamonds, the training clubhouse, the parking fields
bpc = (2250.0, 550.0)
ground('plaza', rect_poly(2050, zSs + 4, bp_b[0] - 10, 470), note='the ballpark\'s forecourt and ticket plaza (home plate gate)')
place_pt('Tamarind Ballpark, home plate gate', 'landmark', (2090.0, 420.0), PI / 4)
row_trees((2055, zSs + 10), (2055, 465), 14, ['royal-palm'])
car_park(rect_poly(1660, zSs + 4, 2040, 600), 'Ballpark lot A')
car_park(rect_poly(1660, 615, 2040, 855), 'Ballpark lot B', note='grass overflow parking', surface='field')
car_park(rect_poly(2060, bp_b[3] + 12, 2400, 855), 'Ballpark lot C (players and staff)')
diam = [(2440, zSs + 6, 2650, 560), (2670, zSs + 6, 2885, 560), (2440, 575, 2650, 760), (2670, 575, 2885, 760)]
for i, (x0, z0, x1, z1) in enumerate(diam):
    ground('field', rect_poly(x0, z0, x1, z1), note='practice diamond %d (Tarpons training complex)' % (i + 1))
    COLL.append({'kind': 'fence', 'line': [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2]], 'height': 3.0, 'note': 'backstop and outfield fence'})
bld(2560, 812, 'N', {'style': 'modern', 'w': 12, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'stadium', 'Tarpons Training Clubhouse', place_kind='work')
car_park(rect_poly(2650, 775, 2890, 855), 'Training complex lot')
for x in frange(2445, 2880, 22): PLANT.append({'kind': 'sabal-palm', 'at': [r2(x), r2(zSs + 2)], 'scale': 1.0})

# ==================================================================================================== 2. BAY GENERAL HOSPITAL
H_WHY = None
hl, hb = landmark('hospital', 'hospital', (2050.0, 1530.0), PI, margin=10.0, note='The main entrance and the drop-off loop face south onto Medical Center Drive.')
zM = z_at('mill-road', 2000.0); zMn, zMs = zM - HW_ART, zM + HW_ART       # Mill Road
XO = x_at('orange-boulevard', 1500.0) + HW_ART                            # Orange Boulevard's east kerb (x ~1652.5)
# the drives: Bay General Drive (east-west spine), Medical Center Drive (to Mill Road), the emergency drive, the service road
drive((XO, 1557.0), (2560.0, 1557.0), 14.0, 'Bay General Drive')
drive((2040.0, hb[3] + 10 + 30), (2040.0, zMn), 14.0, 'Medical Center Drive')
ground('plaza', rect_poly(1975, hb[3] + 10, 2110, hb[3] + 10 + 30), note='the hospital\'s drop-off loop and main entrance canopy')
drive((XO, 1400.0), (hb[0] - 10, 1400.0), 12.0, 'Emergency Drive (ambulances)')
ground('pavement', rect_poly(hb[0] - 10 - 40, 1407, hb[0] - 10, 1440), note='ambulance bay and the helipad apron')
drive((XO, 1205.0), (2880.0, 1205.0), 12.0, 'Sabal Palm Drive (service road and the medical park)')
place_pt('Bay General Hospital, emergency', 'civic', (hb[0] - 30, 1418.0), -PI / 2)
# garages and the medical office pavilions on Orange Boulevard (fronts west, on the boulevard)
def garage(cx, cz, face, spec, name, levels):
    o = bld(cx, cz, face, spec, 'garage', name, place_kind='parking')
    if o:
        R4 = cs.building_rect(o['building'])[0]
        PARKING.append({'id': nid('K'), 'kind': 'garage', 'poly': [pt(p) for p in R4], 'spaces': int(abs(cs.area(R4)) / 30 * levels), 'entrance': pt(PLACES[-1]['at']), 'levels': levels, 'lot': o['id'], 'note': name})
garage(1800, 1480, 'S', {'style': 'modern', 'w': 12, 'd': 8, 'storeys': 6, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'Bay General Garage West', 6)
garage(2205, 1490, 'S', {'style': 'modern', 'w': 12, 'd': 8, 'storeys': 5, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'Bay General Garage East', 5)
OB = XO + 9.0
bld(OB + 15, 990, 'W', {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 4, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'office', 'Medical Pavilion I', place_kind='work')
bld(OB + 15, 1100, 'W', {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 5, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'office', 'Medical Pavilion II')
bld(OB + 15, 1300, 'W', {'style': 'medrev', 'w': 7, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'eave', 'crown': 'crown/tile-hip'}, 'hospital', 'Sea Grape Children\'s Clinic', place_kind='civic')
bld(OB + 12, 1660, 'W', {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'hospital', 'Orange Boulevard Urgent Care', place_kind='civic')
bld(OB + 18, 1790, 'W', {'style': 'modern', 'w': 10, 'd': 6, 'storeys': 3, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'hospital', 'Bay General Outpatient Surgery Center')
# east of the hospital: the institutes
bld(2215, 1355, 'W', {'style': 'medrev', 'w': 12, 'd': 6, 'storeys': 9, 'seed': seed(), 'variant': 1, 'top': 'eave', 'crown': 'crown/tile-hip'}, 'hospital', 'Bay General East Tower (Gulfview Heart & Vascular Institute)', place_kind='civic')
bld(2345, 1380, 'S', {'style': 'medrev', 'w': 10, 'd': 6, 'storeys': 3, 'seed': seed(), 'variant': 4, 'top': 'eave', 'crown': 'crown/tile-hip'}, 'hospital', 'Coquina Cancer Center', place_kind='civic')
bld(2490, 1370, 'S', {'style': 'medrev', 'w': 12, 'd': 7, 'storeys': 4, 'seed': seed(), 'variant': 0, 'top': 'coping'}, 'hospital', 'Women\'s & Children\'s Pavilion')
# north of the hospital: guest house, chapel, energy plant, the staff car parks
bld(1745, 1265, 'S', {'style': 'medrev', 'w': 8, 'd': 3, 'storeys': 3, 'seed': seed(), 'variant': 1, 'top': 'mission'}, 'hotel', 'Pelican House (families\' guest house)', place_kind='other')
bld(1868, 1270, 'S', {'style': 'medrev', 'w': 3, 'd': 6, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'mission', 'crown': 'crown/campanile'}, 'church', 'Chapel of St. Luke', place_kind='civic')
bld(2270, 1255, 'S', {'style': 'modern', 'w': 7, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'other', 'Central Energy Plant')
bld(2420, 1255, 'S', {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 3, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'office', 'Bay General Foundation & Administration')
garage(1762, 940, 'S', {'style': 'modern', 'w': 14, 'd': 9, 'storeys': 6, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'Bay General Garage North', 6)
bld(1905, 945, 'S', {'style': 'medrev', 'w': 10, 'd': 6, 'storeys': 7, 'seed': seed(), 'variant': 2, 'top': 'eave', 'crown': 'crown/tile-hip'}, 'office', 'Gulf Medical Tower', place_kind='work')
bld(2050, 940, 'S', {'style': 'modern', 'w': 9, 'd': 5, 'storeys': 3, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'office', 'Bay General Education & Conference Center')
bld(2235, 945, 'S', {'style': 'medrev', 'w': 10, 'd': 6, 'storeys': 6, 'seed': seed(), 'variant': 4, 'top': 'mission'}, 'office', 'Sabal Palm Medical Office Tower', place_kind='work')
bld(2400, 940, 'S', {'style': 'modern', 'w': 10, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'office', 'Bay General Laboratory & Pharmacy Services')
bld(2510, 935, 'S', {'style': 'modern', 'w': 6, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'fascia'}, 'office', 'Bay General Credit Union')
car_park(rect_poly(1700, 1040, 2140, 1150), 'Bay General staff lot north')
car_park(rect_poly(2160, 1040, 2560, 1150), 'Bay General staff lot east')
row_trees((1700, 1003), (2560, 1003), 22, ['live-oak', 'royal-palm'])
car_park(rect_poly(1700, 1575, 1990, 1700), 'Bay General visitor lot')
# the healing garden south-east of the hospital, by the cancer centre
hg = rect_poly(2140, 1575, 2300, 1700)
ground('park', hg, note='the healing garden: a fountain, benches, shade oaks')
FURN.append({'kind': 'fountain', 'at': [2220.0, 1637.0], 'rot': 0.0})
for k in range(6): FURN.append({'kind': 'bench', 'at': [r2(2160 + k * 24), 1612.0], 'rot': PI})
clump(2220, 1637, 60, 12, ['live-oak', 'royal-palm', 'shrub', 'flowerbed'], rng(1010))
place_pt('Healing Garden', 'park', (2220.0, 1600.0), PI)
bld(2400, 1640, 'W', {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'hospital', 'Bayside Behavioral Health')
bld(2495, 1690, 'W', {'style': 'medrev', 'w': 10, 'd': 5, 'storeys': 3, 'seed': seed(), 'variant': 3, 'top': 'eave'}, 'hospital', 'Sabal Rehabilitation Hospital', place_kind='civic')
# Mill Road's north side (fronts south on the road)
MZ = zMn - 2.0
bld(1745, MZ - 12, 'S', {'style': 'modern', 'w': 10, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'office', 'Mill Road Medical Plaza', place_kind='work')
bld(1855, MZ - 9, 'S', {'style': 'modern', 'w': 4, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'shop', 'Medical Arts Pharmacy', place_kind='shop')
car_park(rect_poly(1700, 1720, 1850, 1900), 'Mill Road medical lot')
bld(1935, 1780, 'W', {'style': 'modern', 'w': 8, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'hospital', 'Women\'s Imaging Center')
bld(1950, MZ - 12, 'S', {'style': 'civic', 'w': 5, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'attic'}, 'civic', 'Fire & Rescue Station 9', place_kind='civic')
car_park(rect_poly(2075, 1840, 2330, 1945), 'Medical Center Drive lot')
bld(2150, 1760, 'N', {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'hospital', 'Bay General Wellness & Fitness Center')
bld(2280, 1765, 'N', {'style': 'medrev', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'mission'}, 'office', 'Palmetto Pediatrics')
bld(2420, MZ - 15, 'S', {'style': 'modern', 'w': 8, 'd': 5, 'storeys': 3, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'office', 'Cedar Creek Professional Center')
# the medical park east of the hospital (Sabal Palm Drive and Healing Way)
drive((2700.0, 1212.0), (2700.0, 1520.0), 12.0, 'Healing Way')
for (cx, cz, face, w, d_, st, nm, use, var, sty) in (
        (2630, 1010, 'S', 8, 4, 3, 'Gulf Coast Orthopedics', 'office', 1, 'modern'),
        (2790, 1010, 'S', 8, 4, 2, 'Tamarind Eye Institute', 'office', 2, 'modern'),
        (2630, 1130, 'N', 9, 4, 3, 'Medical Park One', 'office', 0, 'modern'),
        (2795, 1130, 'N', 8, 4, 2, 'Bayshore Imaging & Labs', 'office', 3, 'modern'),
        (2630, 1290, 'E', 7, 4, 2, 'Palmetto Dialysis Center', 'hospital', 2, 'modern'),
        (2790, 1300, 'W', 12, 4, 3, 'Cedar Creek Senior Living', 'apartments', 1, 'medrev'),
        (2630, 1420, 'E', 6, 4, 1, 'Sabal House Hospice', 'hospital', 4, 'medrev'),
        (2790, 1430, 'W', 6, 4, 2, 'Bay Blood Center', 'office', 0, 'modern')):
    sp = {'style': sty, 'w': w, 'd': d_, 'storeys': st, 'seed': seed(), 'variant': var, 'top': 'eave' if sty == 'medrev' else 'fascia'}
    bld(cx, cz, face, sp, use, nm, place_kind='work' if use == 'office' else 'civic' if use == 'hospital' else 'home')
car_park(rect_poly(2560, 875, 2890, 965), 'Medical park lot north')
# the wedge between Cedar Creek and Mill Road, east of the creek's crossing
bld(2790, MZ - 24, 'S', {'style': 'modern', 'w': 10, 'd': 6, 'storeys': 4, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'office', 'Bay General Research Institute', place_kind='work')
bld(2640, MZ - 12, 'S', {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'office', 'Mill Road Clinic')
# the drives' and the campus's planting
row_trees((XO + 4, 1565), (2550, 1565), 24, ['royal-palm'])
row_trees((XO + 4, 1549), (2550, 1549), 24, ['royal-palm'])
row_trees((2050, hb[3] + 45), (2050, zMn - 4), 22, ['royal-palm'])
row_trees((2030, hb[3] + 45), (2030, zMn - 4), 22, ['royal-palm'])
for x0, x1 in ((XO + 2, 1990),):
    row_trees((x0, 878), (x0, 1185), 30, ['live-oak', 'sabal-palm'])

# ==================================================================================================== 3. CEDAR CREEK GREENWAY
def creek_band(L, half, x0, x1):
    """A ring `half` m either side of the creek's line, for the stretch between x0 and x1."""
    pts = [p for p in L if x0 <= p[0] <= x1]
    left, right = [], []
    for i, p in enumerate(pts):
        a = pts[max(0, i - 1)]; b = pts[min(len(pts) - 1, i + 1)]
        d = norm(sub(b, a)); n = (-d[1], d[0])
        left.append(add(p, mul(n, half))); right.append(add(p, mul(n, -half)))
    return left + right[::-1]
GW = creek_band(CEDAR['line'], 34.0, 1660, 2895)
ground('park', GW, note='Cedar Creek Greenway: the creek\'s banks between the hospital and the college, a boardwalk and live oaks', occ=False)
occupy('greenway', [tuple(p) for p in GW], GOCC)
rr = rng(1020)
for i, p in enumerate([p for p in CEDAR['line'] if 1660 <= p[0] <= 2895]):
    for side in (1, -1):
        q = (p[0] + side * (16 + rr() * 12) * 0.7, p[1] + side * (16 + rr() * 12) * 0.7)
        if not wet(q): PLANT.append({'kind': ['live-oak', 'cypress', 'sabal-palm', 'live-oak'][int(rr() * 4)], 'at': pt(q), 'scale': round(1.0 + rr() * 0.4, 2)})
place_pt('Cedar Creek Greenway', 'park', (2180.0, 2290.0), 0.0)

# ==================================================================================================== 4. TAMARIND COLLEGE
cl, cb = landmark('college', 'school', (2450.0, 2460.0), PI, margin=10.0, note='Old Main faces south over Founders Lawn.')
C_WHY = None
# College Drive: from Mill Road south to the south drive, and the south drive west to Orange Boulevard
XC = 2622.0
drive((XC, zMs), (XC, 2862.0), 14.0, 'College Drive')
drive((XO, 2869.0), (2890.0, 2869.0), 14.0, 'Osprey Drive (the college\'s south drive)')
# Founders Lawn: four lawns between crossing walks, palms along the edges
QX0, QX1, QZ0, QZ1 = 2372.0, 2528.0, cb[3] + 12, 2650.0
qm = ((QX0 + QX1) / 2, (QZ0 + QZ1) / 2)
for (x0, z0, x1, z1) in ((QX0, QZ0, qm[0] - 3, qm[1] - 3), (qm[0] + 3, QZ0, QX1, qm[1] - 3), (QX0, qm[1] + 3, qm[0] - 3, QZ1), (qm[0] + 3, qm[1] + 3, QX1, QZ1)):
    ground('lawn', rect_poly(x0, z0, x1, z1), note='Founders Lawn')
path((qm[0], QZ0), (qm[0], QZ1), 6.0, note='the lawn\'s long walk')
path((QX0, qm[1]), (QX1, qm[1]), 6.0, note='the lawn\'s cross walk', occ=False)
row_trees((QX0 + 2, QZ0 + 4), (QX0 + 2, QZ1 - 4), 16, ['royal-palm'])
row_trees((QX1 - 2, QZ0 + 4), (QX1 - 2, QZ1 - 4), 16, ['royal-palm'])
place_pt('Founders Lawn', 'park', (qm[0] + 20, qm[1] + 20), 0.0)
bld(2338, 2490, 'E', {'style': 'civic', 'w': 8, 'd': 6, 'storeys': 3, 'seed': seed(), 'variant': 1, 'top': 'balustrade'}, 'school', 'Mangrove Library', place_kind='civic')
bld(2338, 2605, 'E', {'style': 'medrev', 'w': 8, 'd': 5, 'storeys': 3, 'seed': seed(), 'variant': 2, 'top': 'mission'}, 'school', 'Palmer Hall (humanities)')
bld(2565, 2485, 'W', {'style': 'modern', 'w': 9, 'd': 5, 'storeys': 4, 'seed': seed(), 'variant': 0, 'top': 'slab'}, 'school', 'Gulf Science Center', place_kind='civic')
bld(2565, 2600, 'W', {'style': 'medrev', 'w': 8, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 4, 'top': 'eave'}, 'school', 'Osprey Hall (fine arts)')
bld(2450, QZ1 + 26, 'N', {'style': 'medrev', 'w': 12, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'mission', 'crown': 'crown/campanile'}, 'school', 'Cypress Student Union', place_kind='square')
# Palm Court west of the lawn, round a reflection pond
bld(2100, 2545, 'E', {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 3, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'school', 'Hendry School of Business')
bld(2205, 2440, 'S', {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 4, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'school', 'School of Nursing & Health Sciences', place_kind='civic')
bld(2205, 2660, 'N', {'style': 'medrev', 'w': 9, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'eave'}, 'school', 'Education Hall')
pc = rect_poly(2135, 2480, 2290, 2630)
pond = rect_poly(2170, 2520, 2255, 2590)
ground('lawn', rect_poly(2135, 2480, 2290, 2516), note='Palm Court'); ground('lawn', rect_poly(2135, 2594, 2290, 2630), note='Palm Court')
ground('lawn', rect_poly(2135, 2516, 2166, 2594), note='Palm Court'); ground('lawn', rect_poly(2259, 2516, 2290, 2594), note='Palm Court')
ground('water', pond, note='the reflection pond'); MYPONDS.append(pond)
COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in pond + [pond[0]]], 'height': 0.3})
for x in frange(2172, 2252, 20): PLANT.append({'kind': 'royal-palm', 'at': [r2(x), 2512.0], 'scale': 1.1}); PLANT.append({'kind': 'royal-palm', 'at': [r2(x), 2598.0], 'scale': 1.1})
place_pt('Palm Court', 'square', (2150.0, 2555.0), PI / 2)
# the residence halls east of College Drive, staggered round a pool court (Sarasota School)
for i, (cx, cz) in enumerate(((2700, 2425), (2815, 2480), (2700, 2560), (2815, 2620), (2700, 2700), (2815, 2760))):
    bld(cx, cz, 'W' if i % 2 == 0 else 'S', {'style': 'modern', 'w': 10 if i % 2 == 0 else 9, 'd': 3, 'storeys': 3 + (i % 3 == 1), 'seed': seed(), 'variant': (i * 3) % 4, 'top': ['slab', 'fascia'][i % 2]},
        'apartments', ['Banyan Hall', 'Sandpiper Hall', 'Heron Hall', 'Egret Hall', 'Mangrove Hall', 'Pelican Hall'][i], note='a residence hall', place_kind='home' if i == 0 else None)
ground('pool', rect_poly(2745, 2545, 2775, 2580), note='the residence halls\' pool'); ground('plaza', rect_poly(2737, 2525, 2783, 2543), note='pool deck')
for q in ((2740, 2590), (2780, 2590), (2740, 2520), (2780, 2520)): PLANT.append({'kind': 'royal-palm', 'at': list(q), 'scale': 1.0})
# the arts centre and its plaza on College Drive near Mill Road; the north lot
bld(2520, 2130, 'E', {'style': 'modern', 'w': 12, 'd': 8, 'storeys': 3, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'theatre-front', 'Tamarind College Center for the Arts', place_kind='landmark')
ground('plaza', rect_poly(2578, 2080, XC - 8, 2180), note='the arts centre\'s plaza')
car_park(rect_poly(XC + 9, zMs + 6, 2890, 2200), 'College lot A (Mill Road)')
bld(2700, 2300, 'S', {'style': 'medrev', 'w': 10, 'd': 6, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'mission', 'crown': 'crown/tile-hip'}, 'restaurant', 'Hammock Dining Commons', place_kind='restaurant')
bld(2830, 2300, 'S', {'style': 'modern', 'w': 7, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'shop', 'College Bookstore & Welcome Center')
bld(1820, 2330, 'S', {'style': 'modern', 'w': 12, 'd': 6, 'storeys': 4, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'school', 'Engineering & Technology Center', place_kind='civic')
garage(1975, 2265, 'S', {'style': 'modern', 'w': 12, 'd': 8, 'storeys': 5, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'College Garage West', 5)
bld(2225, 2330, 'S', {'style': 'modern', 'w': 12, 'd': 5, 'storeys': 4, 'seed': seed(), 'variant': 0, 'top': 'slab'}, 'school', 'Academic Center')
bld(1990, 2520, 'E', {'style': 'modern', 'w': 10, 'd': 8, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'school', 'Student Recreation Center')
bld(2350, 2720, 'E', {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'school', 'Music Hall')
bld(2560, 2720, 'W', {'style': 'medrev', 'w': 8, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'eave'}, 'school', 'Fine Arts Studios')
for i, (cx, cz) in enumerate(((2700, 2820), (2835, 2830))):
    bld(cx, cz, 'N', {'style': 'modern', 'w': 9, 'd': 3, 'storeys': 4, 'seed': seed(), 'variant': (i + 1) % 4, 'top': 'slab'}, 'apartments', ['Coquina Hall', 'Sabal Hall'][i], note='a residence hall')
# the west part between Mill Road and the creek: the simulation centre, admissions, the conservatory, the west lot
bld(1745, zMs + 2 + 24, 'N', {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 3, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'school', 'Clinical Simulation Center')
bld(1870, zMs + 2 + 15, 'N', {'style': 'medrev', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'mission', 'crown': 'crown/tile-hip'}, 'school', 'Admissions & Visitor Center', place_kind='civic')
bld(2010, zMs + 2 + 18, 'N', {'style': 'medrev', 'w': 9, 'd': 5, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'eave'}, 'school', 'Calusa Conservatory of Music')
car_park(rect_poly(1670, 2080, 1960, 2200), 'College west lot')
car_park(rect_poly(2060, 2080, 2260, 2160), 'Conservatory lot')
# athletics: the soccer field, the track, the fieldhouse, the baseball diamond and the tennis courts
ground('field', rect_poly(1675, 2600, 1800, 2780), note='Osprey Field: soccer and lacrosse')
for k in range(3): COLL.append({'kind': 'rail', 'line': [[1806.0 + k * 3, 2620.0], [1806.0 + k * 3, 2760.0]], 'height': 0.5 + k * 0.5, 'note': 'bleachers'})
tx0, tz0, tx1, tz1 = 1830.0, 2590.0, 1990.0, 2800.0
ground('track', rect_poly(tx0, tz0, tx1, tz0 + 12)); ground('track', rect_poly(tx0, tz1 - 12, tx1, tz1))
ground('track', rect_poly(tx0, tz0 + 12, tx0 + 12, tz1 - 12)); ground('track', rect_poly(tx1 - 12, tz0 + 12, tx1, tz1 - 12))
ground('field', rect_poly(tx0 + 12, tz0 + 12, tx1 - 12, tz1 - 12), note='the track\'s infield')
bld(2060, 2770, 'N', {'style': 'modern', 'w': 12, 'd': 10, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'stadium', 'Osprey Fieldhouse', place_kind='civic')
ground('field', rect_poly(1675, 2885, 1870, 2992), note='the baseball diamond')
for k in range(4): ground('field', rect_poly(1885 + k * 38, 2890, 1918 + k * 38, 2985), note='tennis court')
bld(2300, 2775, 'N', {'style': 'medrev', 'w': 3, 'd': 6, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'mission', 'crown': 'crown/campanile'}, 'church', 'Chapel of the Palms', place_kind='civic')
bld(2440, 2790, 'N', {'style': 'medrev', 'w': 10, 'd': 4, 'storeys': 3, 'seed': seed(), 'variant': 2, 'top': 'eave'}, 'school', 'Seminole Hall (languages)')
car_park(rect_poly(2050, 2885, 2560, 2992), 'College south lot')
car_park(rect_poly(2580, 2885, 2890, 2992), 'Residence halls lot')
for x0 in (XO + 2,): row_trees((x0, 2210), (x0, 2850), 24, ['live-oak', 'sabal-palm', 'live-oak'])
row_trees((XC - 10, zMs + 10), (XC - 10, 2850), 20, ['royal-palm'])
row_trees((XO + 10, 2878), (2880, 2878), 26, ['live-oak', 'sabal-palm'])
clump(2560, 2700, 30, 6, ['live-oak', 'oak'], rng(1030), 1.2)
clump(2340, 2700, 30, 6, ['live-oak', 'oak', 'sabal-palm'], rng(1031), 1.2)
place_pt('Tamarind College, Osprey Drive', 'stop', (2300.0, 2862.0), 0.0)

# ==================================================================================================== 5. GULF GATE AND PINECREST: the listed sites
GG_WHY = 'Gulf Gate (suburb-apartment) is built round its shopping centre at Beneva and Coquina Roads: the strip pieces and styles stand here, a Florida pattern the zone list leaves out.'
PC_WHY = 'Pinecrest (suburb-apartment) has its neighbourhood plaza and petrol station on Mill Road, a Florida pattern the zone list leaves out.'
CIV_WHY = 'A public building in an apartment district (civic is made for fl-civic).'
CH_WHY = 'A Mission-revival church in an apartment district (medrev is made for the civic and waterfront zones).'
def beneva_x(z): return x_at('beneva-road', z)
def coq_z(x): return z_at('coquina-road', x)
def mill_z(x): return z_at('mill-road', x)
def ranch_x(z): return x_at('ranch-road', z)

def site(P, face, spec, use, name, sb=None, lateral=0.0, why=None, parking=True, place_kind=None, note=None, trees=True, claimit=True, park_name=None, quiet=False):
    """A listed site on rectangle P (claimed from the kit): the building `sb` back from the front edge (the side facing
    `face`), its car park in front with palm islands and lamps; returns the lot or None (reported)."""
    nf = FACE[face]; b = bbox(P)
    if face == 'N': fmid = ((b[0] + b[2]) / 2, b[1]); depth = b[3] - b[1]; span = b[2] - b[0]
    elif face == 'S': fmid = ((b[0] + b[2]) / 2, b[3]); depth = b[3] - b[1]; span = b[2] - b[0]
    elif face == 'W': fmid = (b[0], (b[1] + b[3]) / 2); depth = b[2] - b[0]; span = b[3] - b[1]
    else: fmid = (b[2], (b[1] + b[3]) / 2); depth = b[2] - b[0]; span = b[3] - b[1]
    W, Dp = size_of(spec)
    if sb is None: sb = max(3.0, depth - Dp - 4.0)
    oc = occupied(P)
    if oc or not clear_ground(P, 0.4, MINE):
        if not quiet: PROBLEMS.append('site %s (%s) at %.0f,%.0f: %s' % (name, use, b[0], b[1], 'occupied ' + str(oc) if oc else 'road or water'))
        return None
    got = place(P, fmid, nf, spec, sb, lateral)
    if not got: PROBLEMS.append('site %s does not fit its lot' % name); return None
    at, rot, R4 = got
    if claimit: claim(P)
    o = add_lot(P, use, spec, at, rot, name=name, styleOverride=why, note=note)
    if parking and sb > 14:
        u = (math.cos(rot), -math.sin(rot))
        K = [add(add(fmid, mul(u, -span / 2 + 2)), mul(nf, -1.5)), add(add(fmid, mul(u, span / 2 - 2)), mul(nf, -1.5)),
             add(add(fmid, mul(u, span / 2 - 2)), mul(nf, -(sb - 2))), add(add(fmid, mul(u, -span / 2 + 2)), mul(nf, -(sb - 2)))]
        K = rect_poly(*bbox(K))
        ground('parking', K, note=(park_name or name or 'a') + ' car park')
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in K], 'spaces': int(abs(cs.area(K)) / 30), 'entrance': pt(add(fmid, mul(nf, -1.0))), 'lot': o['id']})
        if trees:
            n = max(1, int(span / 34))
            for k in range(n + 1):
                q = add(add(fmid, mul(u, -span / 2 + 5 + (span - 10) * k / max(1, n))), mul(nf, -(sb / 2)))
                PLANT.append({'kind': 'sabal-palm' if k % 2 else 'royal-palm', 'at': pt(q), 'scale': 1.0})
            for k in (0, 1):
                FURN.append({'kind': 'streetlight', 'at': pt(add(add(fmid, mul(u, -span / 2 + 4 + (span - 8) * k)), mul(nf, -3))), 'rot': round(rot, 4)})
            FURN.append({'kind': 'sign', 'at': pt(add(add(fmid, mul(u, -span / 2 + 3)), mul(nf, -1.2))), 'rot': round(rot, 4), 'note': 'pylon sign (an anchor for the signs kit)'})
    if place_kind and name:
        PLACES.append({'id': nid('P'), 'name': name, 'kind': place_kind, 'at': pt(add(fmid, mul(nf, -3.0))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
    return o

# --- the Gulf Gate shopping centre, round Beneva Road and Coquina Road
xB = beneva_x(3650.0); xBe = xB + HW_ART + 1.0; xBw = xB - HW_ART - 1.0
zC = coq_z(600.0); zCs = zC + HW_ART + 1.0
zMango = LOCAL_Z['gulf-gate']['Mango St']; zOsp = LOCAL_Z['gulf-gate']['Osprey Ln']
A0, A1 = zCs, zMango - HW_LOCAL - 0.6                    # row A: Coquina Road to Mango Street
B0, B1 = zMango + HW_LOCAL + 0.6, zOsp - HW_LOCAL - 0.6  # block B: Mango Street to Osprey Lane
site(rect_poly(xBe, A0, xBe + 78, A1), 'N', {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': 1}, 'petrol', 'Gulf Gate Fuel', sb=12, why=GG_WHY, parking=False, place_kind='shop')
site(rect_poly(xBe + 82, A0, xBe + 222, A1), 'N', {'style': 'strip', 'w': 20, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'tower'}, 'shop', 'Gulf Gate Plaza', why=GG_WHY, place_kind='shop')
site(rect_poly(xBe + 226, A0, xBe + 286, A1), 'N', {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 3}, 'restaurant', 'The Galley Seafood Grill', sb=24, why=GG_WHY, place_kind='restaurant')
site(rect_poly(xBe + 290, A0, xBe + 400, A1), 'N', {'style': 'strip', 'w': 15, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'mansard'}, 'shop', 'Coquina Commons', why=GG_WHY)
site(rect_poly(xBe + 404, A0, xBe + 470, A1), 'N', {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'office', 'First Gulf Savings & Loan', sb=24, place_kind='work')
site(rect_poly(xBe, B0, xBe + 230, B1), 'N', {'style': 'modern', 'w': 14, 'd': 9, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'mall', 'Delmar\'s (department store)', place_kind='shop', park_name='Gulf Gate Mall')
site(rect_poly(xBe + 234, B0, xBe + 380, B1), 'N', {'style': 'strip', 'w': 22, 'd': 8, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'tower'}, 'mall', 'Gulf Gate Mall', why=GG_WHY, place_kind='shop')
site(rect_poly(xBe + 384, B0, xBe + 500, B1), 'N', {'style': 'modern', 'w': 12, 'd': 8, 'storeys': 2, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'shop', 'Gulf Gate Cinemas 8', place_kind='shop')
site(rect_poly(xBw - 300, A0, xBw - 150, A1), 'N', {'style': 'strip', 'w': 18, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'parapet'}, 'shop', 'Beneva Square', why=GG_WHY, place_kind='shop')
site(rect_poly(xBw - 146, A0, xBw - 70, A1), 'N', {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 1}, 'shop', 'Beneva Pharmacy', sb=26, why=GG_WHY)
site(rect_poly(xBw - 66, A0, xBw, A1), 'N', {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': 4}, 'petrol', 'Coquina Gas & Wash', sb=12, why=GG_WHY, parking=False)
place_pt('Gulf Gate, Beneva Road and Coquina Road', 'stop', (xBe + 2, coq_z(xBe) + HW_ART + 2), -PI / 2)
# --- Gulf Gate's public buildings and churches, on Beneva Road (fronts on the road)
def gg_block(zname0, zname1, xa, xb):
    z0 = LOCAL_Z['gulf-gate'][zname0] + HW_LOCAL + 0.6; z1 = LOCAL_Z['gulf-gate'][zname1] - HW_LOCAL - 0.6
    return rect_poly(xa, z0, xb, z1)
xBl = beneva_x(4370.0) - HW_ART - 1.0; xBr = beneva_x(4370.0) + HW_ART + 1.0
site(gg_block('Jasmine Way', 'Gardenia St', xBl - 150, xBl), 'E', {'style': 'civic', 'w': 9, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'attic'}, 'civic', 'Gulf Gate Library', why=CIV_WHY, place_kind='civic')
o = site(gg_block('Bougainvillea Ave', 'Jasmine Way', xBr, xBr + 240), 'W', {'style': 'civic', 'w': 14, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'balustrade'}, 'school', 'Gulf Gate Elementary School', sb=8, why=CIV_WHY, parking=False, place_kind='civic')
if o:
    b = bbox(o['poly']); ground('field', rect_poly(b[0] + 50, b[1] + 6, b[2] - 6, b[3] - 6), note='the school\'s playing field')
o = site(gg_block('Poinciana Dr', 'Tarpon Ln', xBl - 140, xBl), 'E', {'style': 'medrev', 'w': 5, 'd': 8, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'mission', 'crown': 'crown/campanile'}, 'church', 'Our Lady of the Gulf', why=CH_WHY, place_kind='civic')
o = site(gg_block('Sea Grape Ln', 'Pelican Dr', xBr, xBr + 150), 'W', {'style': 'medrev', 'w': 5, 'd': 7, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'eave', 'crown': 'crown/tile-hip'}, 'church', 'Gulf Gate Presbyterian Church', why=CH_WHY, place_kind='civic')
o = site(gg_block('Tarpon Ln', 'Snook Ct', 1000, 1300), 'N', {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'civic', 'Gulf Gate Recreation Center', sb=70, parking=False, place_kind='park')
if o:
    b = bbox(o['poly'])
    ground('pool', rect_poly(b[0] + 30, b[1] + 20, b[0] + 80, b[1] + 45), note='the public pool'); ground('plaza', rect_poly(b[0] + 22, b[1] + 8, b[0] + 88, b[1] + 19), note='pool deck')
    for k in range(4): ground('field', rect_poly(b[0] + 110 + k * 40, b[1] + 8, b[0] + 144 + k * 40, b[1] + 60), note='tennis court')
    clump(b[2] - 40, b[3] - 30, 25, 6, ['live-oak', 'sabal-palm'], rng(2001))
# --- Pinecrest: the plaza and petrol station at Ranch Road and Mill Road, a school, a church; Mill Road's frontage
zPn = LOCAL_Z['pinecrest']['Pinecone Ct'] + HW_LOCAL + 66.0 + 0.6      # south of Pinecone Court's south lots
zPs = LOCAL_Z['pinecrest']['Shady Oak Ln'] - HW_LOCAL - 66.0 - 0.6      # north of Shady Oak Lane's north lots
xR = ranch_x(2000.0); xRe = xR + HW_ART + 1.0; xRw = xR - HW_ART - 1.0
zMn2 = mill_z(3600.0) - HW_ART - 1.0; zMs2 = mill_z(3600.0) + HW_ART + 1.0
site(rect_poly(xRe, zPn, xRe + 70, zMn2), 'S', {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': 2}, 'petrol', 'Pinecrest Fuel', sb=10, why=PC_WHY, parking=False, place_kind='shop')
site(rect_poly(xRe + 74, zPn, xRe + 254, zMn2), 'S', {'style': 'strip', 'w': 22, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'mansard'}, 'shop', 'Pinecrest Commons', sb=6, why=PC_WHY, parking=False, place_kind='shop')
site(rect_poly(xRw - 70, zPn, xRw, zMn2), 'S', {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 2}, 'restaurant', 'Pinecone Diner', sb=6, why=PC_WHY, parking=False, place_kind='restaurant')
site(rect_poly(xRw - 190, zPn, xRw - 74, zMn2), 'S', {'style': 'strip', 'w': 16, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'parapet'}, 'shop', 'Ranch Road Shoppes', sb=6, why=PC_WHY, parking=False)
site(rect_poly(xRe, zMs2, xRe + 120, zPs), 'N', {'style': 'medrev', 'w': 5, 'd': 6, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'mission', 'crown': 'crown/campanile'}, 'church', 'St. Anselm\'s Church', sb=6, why=CH_WHY, parking=False, place_kind='civic')
site(rect_poly(xRe + 124, zMs2, xRe + 330, zPs), 'N', {'style': 'civic', 'w': 14, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 0, 'top': 'attic'}, 'school', 'Pinecrest Middle School', sb=6, why=CIV_WHY, parking=False, place_kind='civic')
site(rect_poly(xRw - 160, zMs2, xRw, zPs), 'N', {'style': 'modern', 'w': 9, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'office', 'Mill Road Professional Building', sb=6, parking=False, place_kind='work')
# Mill Road's other frontage in Pinecrest: garden apartments, duplex courts and townhouse rows face the road
def frontage_row(x0, x1, z0, z1, face, picks, r, gap=4.0):
    x = x0; n = 0
    while x < x1 - 40:
        kind = pick_w(r, picks); sp = kind(r); W, Dp = size_of(sp)
        w = W + 10.0
        if x + w > x1: break
        P = rect_poly(x, z0, x + w, z1)
        if occupied(P) or kit_hit(P) or not clear_ground(P, 0.4, MINE): x += 20; continue
        sp['seed'] = seed()
        use = {'apartment/garden': 'apartments', 'apartment/townhouses': 'townhouse', 'house/duplex': 'house'}.get(sp.get('piece'), 'apartments')
        o = site(P, face, sp, use, None, sb=5.0 + r() * 3, parking=False, claimit=True)
        if o:
            n += 1
            b = bbox(P); PLANT.append({'kind': ['royal-palm', 'sabal-palm', 'live-oak'][n % 3], 'at': [r2(b[0] + 3), r2((b[1] + b[3]) / 2)], 'scale': 1.0})
        x += w + gap
    return n
APT_FRONT = [(4, lambda r: {'piece': 'apartment/garden', 'variant': int(r() * 7)}), (3, lambda r: {'piece': 'apartment/townhouses', 'variant': int(r() * 7)}),
             (2, lambda r: {'piece': 'house/duplex', 'variant': int(r() * 7)}), (1, lambda r: {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 2, 'variant': int(r() * 4), 'top': 'slab'})]
frontage_row(2905, xRw - 200, zPn, zMn2, 'S', APT_FRONT, rng(2101))
frontage_row(xRe + 260, 4495, zPn, zMn2, 'S', APT_FRONT, rng(2102))
frontage_row(2905, xRw - 170, zMs2, zPs, 'N', APT_FRONT, rng(2103))
frontage_row(xRe + 336, 4495, zMs2, zPs, 'N', APT_FRONT, rng(2104))
place_pt('Pinecrest, Ranch Road and Mill Road', 'stop', (xRe + 2, zMs2 + 4), -PI / 2)

# --- retention ponds: two lots on a street side, claimed (no driveway aprons)
def pond_at(dist, street, x0, side, w=112.0, nm='retention pond'):
    zs = LOCAL_Z[dist][street]; z0 = zs + side * (HW_LOCAL + 0.6); z1 = zs + side * (HW_LOCAL + 66.0)
    P = rect_poly(x0, min(z0, z1), x0 + w, max(z0, z1))
    if occupied(P) or not clear_ground(P, 0.4, MINE): PROBLEMS.append('pond at %s %s %.0f' % (dist, street, x0)); return
    claim(P); add_lot(P, 'other', name=nm, note='A stormwater pond in place of two kit lots (claimed: no driveway aprons).')
    za, zb = min(z0, z1), max(z0, z1)
    inner = rect_poly(x0 + 6, za + 6, x0 + w - 6, zb - 5)
    ground('lawn', rect_poly(x0, za, x0 + w, za + 6)); ground('lawn', rect_poly(x0, zb - 5, x0 + w, zb))
    ground('lawn', rect_poly(x0, za + 6, x0 + 6, zb - 5)); ground('lawn', rect_poly(x0 + w - 6, za + 6, x0 + w, zb - 5))
    ground('water', inner, note=nm); MYPONDS.append(inner)
    COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in inner + [inner[0]]], 'height': 0.3})
    rr = rng(int(x0 * 7 + zs))
    for k in range(5): PLANT.append({'kind': ['sabal-palm', 'cypress', 'sabal-palm', 'live-oak', 'shrub'][k], 'at': [r2(x0 + 3 + rr() * (w - 6)), r2(zb - 2.5)], 'scale': 1.0})
for dist, street, x0, side in (('pinecrest', 'Bluejay Way', 3420, 1), ('pinecrest', 'Tanager Ln', 4010, -1), ('pinecrest', 'Fern St', 3080, 1), ('pinecrest', 'Coconut Grove Dr', 3790, -1),
                               ('pinecrest', 'Sea Grape Ln', 4300, -1), ('gulf-gate', 'Hibiscus Dr', -560, 1), ('gulf-gate', 'Poinciana Dr', 640, -1), ('gulf-gate', 'Gardenia St', 1220, 1),
                               ('gulf-gate', 'Snook Ct', -300, -1), ('gulf-gate', 'Coconut Grove Dr', 1350, 1)):
    pond_at(dist, street, x0, side, nm='%s pond' % street.split()[0])
# a park in Pinecrest: Pinecrest Pool Park (four lots on Whippoorwill Drive)
zs = LOCAL_Z['pinecrest']['Whippoorwill Dr']
P = rect_poly(3640, zs + HW_LOCAL + 0.6, 3864, zs + HW_LOCAL + 66)
if not occupied(P) and clear_ground(P, 0.4, MINE):
    claim(P); add_lot(P, 'other', name='Pinecrest Pool Park', note='a neighbourhood park and public pool in place of four kit lots')
    ground('lawn', rect_poly(3640, P[0][1], 3720, P[2][1]), note='Pinecrest Pool Park'); ground('pool', rect_poly(3730, P[0][1] + 12, 3780, P[0][1] + 36), note='public pool')
    ground('plaza', rect_poly(3722, P[0][1] + 2, 3790, P[0][1] + 11), note='pool deck'); ground('field', rect_poly(3800, P[0][1] + 4, 3860, P[2][1] - 4), note='basketball and tennis courts')
    clump(3680, P[0][1] + 33, 25, 7, ['live-oak', 'sabal-palm', 'royal-palm'], rng(2201))
    place_pt('Pinecrest Pool Park', 'park', (3700.0, P[0][1] + 10), 0.0)
else: PROBLEMS.append('Pinecrest Pool Park')

# --- complexes round shared pools: one kit lot in six (by hash), listed as it is with its pool deck behind
POOL_MIX = [(4, {'piece': 'apartment/garden'}), (2, {'piece': 'apartment/townhouses'}), (2, {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 2, 'top': 'slab'}),
            (1, {'style': 'condo', 'w': 5, 'd': 3, 'storeys': 4, 'top': 'wave'})]
n_pools = 0
POOLDECK = {}
for l in sorted([l for l in KLOTS if l['kind'] == 'apartment'], key=lambda l: l['id']):
    if l['id'] in DROP or hstr(l['id'] + 'pool') % 6: continue
    P = [tuple(p) for p in l['poly']]
    if occupied(P): continue
    r = rng(hstr(l['id']))
    spec = dict(pick_w(r, POOL_MIX)); spec['seed'] = seed(); spec['variant'] = int(r() * (7 if spec.get('piece') else 4))
    fr = l['front']; nf = (fr['dx'], fr['dz']); fmid = ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2)
    sb = 6.0 + r() * 3
    got = place(P, fmid, nf, spec, sb)
    if not got: continue
    use = 'townhouse' if spec.get('piece') == 'apartment/townhouses' else 'apartments'
    add_lot(P, use, spec, got[0], got[1], extra={'streetsLot': l['id']}, note='a complex round its shared pool', occ=False)
    USED.add(l['id'])
    W, Dp = size_of(spec); u = (math.cos(got[1]), -math.sin(got[1]))
    back = sb + Dp + 6
    c0 = add(fmid, mul(nf, -(back + 2))); c1 = add(fmid, mul(nf, -(back + 18)))
    pool = rect_poly(*bbox([add(c0, mul(u, -9)), add(c0, mul(u, 9)), add(c1, mul(u, 9)), add(c1, mul(u, -9))]))
    deck = rect_poly(*bbox([add(c0, mul(u, -15)), add(c0, mul(u, 15)), add(add(c1, mul(nf, -5)), mul(u, 15)), add(add(c1, mul(nf, -5)), mul(u, -15))]))
    if all(cs.inside_tol(q, [list(p) for p in P], 0.1) for q in deck):
        pb, db = bbox(pool), bbox(deck)
        for R in ((db[0], db[1], db[2], pb[1]), (db[0], pb[3], db[2], db[3]), (db[0], pb[1], pb[0], pb[3]), (pb[2], pb[1], db[2], pb[3])):
            if R[2] - R[0] > 0.5 and R[3] - R[1] > 0.5: ground('plaza', rect_poly(*R), note='pool deck')
        ground('pool', pool, note='the shared pool')
        POOLDECK[l['id']] = db
        for k in (-1, 1):
            PLANT.append({'kind': 'royal-palm' if k > 0 else 'sabal-palm', 'at': pt(add(add(c1, mul(nf, -8)), mul(u, k * 20))), 'scale': 1.0})
    n_pools += 1

# ==================================================================================================== 6. THE RULES: apartments and the Trail's strip lots
RULES = []
def rule(kind, note, districts, polys=None, mix=None, join=None, setback=(6, 10), side=1.5, trees=None, tpl=(1, 3), extra=None, use=None):
    r = {'id': '%s-R%03d' % (PFX, len(RULES) + 1), 'kind': kind, 'layout': 'street-lots', 'districts': districts, 'seed': 10001 + len(RULES)}
    if polys: r['polys'] = [[pt(p) for p in P] for P in polys]
    r.update({'mix': mix, 'variants': 7, 'setback': list(setback), 'sideYard': side, 'treesPerLot': list(tpl), 'trees': trees or ['sabal-palm', 'live-oak'], 'note': note})
    if join: r['join'] = join
    if use: r['use'] = use
    if extra: r.update(extra)
    RULES.append(r); return r
def M(w, spec, variants=None):
    e = {'weight': w, 'spec': spec}
    if variants: e['variants'] = variants
    return e
ERA = {
    'gg-60s': ('the 1960s garden courts: Sarasota-School two-storey blocks, duplexes', [M(3, {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 2, 'top': 'slab'}, 4), M(2, {'style': 'modern', 'w': 5, 'd': 4, 'storeys': 2, 'top': 'fascia'}, 4), M(2, {'piece': 'house/duplex'}), M(1, {'piece': 'apartment/garden'})], ['sabal-palm', 'live-oak', 'palm']),
    'gg-70s': ('the 1970s condominium villages: four- to six-storey condos among garden blocks', [M(3, {'style': 'condo', 'w': 5, 'd': 4, 'storeys': [4, 6], 'top': 'flat'}, 4), M(2, {'style': 'condo', 'w': 6, 'd': 3, 'storeys': [3, 4], 'top': 'wave'}, 4), M(2, {'piece': 'apartment/garden'}), M(1, {'piece': 'apartment/townhouses'})], ['royal-palm', 'palm', 'sabal-palm']),
    'gg-80s': ('the 1980s villa homes: townhouse rows and duplexes', [M(4, {'piece': 'apartment/townhouses'}), M(3, {'piece': 'house/duplex'}), M(2, {'piece': 'apartment/garden'})], ['palm', 'shrub', 'sabal-palm']),
    'gg-90s': ('the 1990s Mediterranean-style condos and garden blocks', [M(2, {'style': 'condo', 'w': 6, 'd': 4, 'storeys': [3, 5], 'top': 'wave'}, 4), M(3, {'piece': 'apartment/garden'}), M(2, {'piece': 'apartment/townhouses'}), M(1, {'style': 'modern', 'w': 7, 'd': 3, 'storeys': 3, 'top': 'fascia'}, 4)], ['royal-palm', 'sabal-palm', 'shrub']),
    'pc-60s': ('the 1960s duplex courts and two-storey blocks', [M(4, {'piece': 'house/duplex'}), M(3, {'style': 'modern', 'w': 5, 'd': 3, 'storeys': 2, 'top': 'slab'}, 4), M(2, {'piece': 'apartment/garden'})], ['live-oak', 'sabal-palm', 'oak']),
    'pc-70s': ('the 1970s garden apartments', [M(4, {'piece': 'apartment/garden'}), M(2, {'piece': 'apartment/townhouses'}), M(2, {'piece': 'house/duplex'})], ['live-oak', 'pine', 'sabal-palm']),
    'pc-80s': ('the 1980s townhouse complexes', [M(3, {'piece': 'apartment/townhouses'}), M(3, {'piece': 'apartment/garden'}), M(1, {'style': 'modern', 'w': 7, 'd': 3, 'storeys': 3, 'top': 'fascia'}, 4)], ['pine', 'sabal-palm', 'palm']),
    'pc-00s': ('the 2000s three-storey blocks and small condos', [M(2, {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 3, 'top': 'slab'}, 4), M(1, {'style': 'condo', 'w': 6, 'd': 4, 'storeys': [4, 5], 'top': 'flat'}, 4), M(2, {'piece': 'apartment/garden'})], ['royal-palm', 'palm', 'shrub']),
}
def era_rule(era, district, polys, label):
    note, mix, trees = ERA[era]
    return rule('apartments', '%s: %s (%s).' % (DIST[district]['name'], note, label), [district], polys, mix, trees=trees)
GGB = DIST['gulf-gate']['_bb']; PCB = DIST['pinecrest']['_bb']
def band_x(x, half, z0, z1): return rect_poly(x - half, z0, x + half, z1)
def band_z(z, half, x0, x1): return rect_poly(x0, z - half, x1, z + half)
# pairs of lots along the arterials first: the bigger complexes
rule('apartments', 'Gulf Gate along Beneva Road and Coquina Road: pairs of lots as one, the bigger condominium buildings of the 1970s and 80s.', ['gulf-gate'],
     [band_x(beneva_x(4000), 230, GGB[1], GGB[3]), band_z(coq_z(400), 200, GGB[0], GGB[2])],
     [M(3, {'style': 'condo', 'w': 12, 'd': 4, 'storeys': [6, 9], 'top': 'wave'}, 4), M(2, {'style': 'condo', 'w': 10, 'd': 4, 'storeys': [5, 7], 'top': 'flat'}, 4), M(2, {'style': 'modern', 'w': 12, 'd': 4, 'storeys': 3, 'top': 'slab'}, 4)],
     join=2, setback=(8, 12), trees=['royal-palm', 'sabal-palm'])
rule('apartments', 'Pinecrest along Ranch Road: pairs of lots as one, the 1980s complexes.', ['pinecrest'], [band_x(ranch_x(2000), 260, PCB[1], PCB[3])],
     [M(3, {'style': 'modern', 'w': 12, 'd': 4, 'storeys': 3, 'top': 'fascia'}, 4), M(2, {'style': 'condo', 'w': 10, 'd': 4, 'storeys': [4, 6], 'top': 'flat'}, 4), M(2, {'style': 'modern', 'w': 14, 'd': 3, 'storeys': 2, 'top': 'slab'}, 4)],
     join=2, setback=(8, 12), trees=['live-oak', 'royal-palm'])
# then a patchwork of eras, cell by cell (the cells cut across the streets, so a street changes era along its length)
def cells(xs, zs):
    out = []
    for j in range(len(zs) - 1):
        for i in range(len(xs) - 1): out.append((i, j, rect_poly(xs[i], zs[j], xs[i + 1], zs[j + 1])))
    return out
GG_ERA = ['gg-60s', 'gg-70s', 'gg-80s', 'gg-90s']
GG_PAT = [[1, 0, 3, 2], [2, 1, 0, 3], [0, 3, 1, 2], [3, 2, 0, 1]]           # [row][col] -> era: no two side by side the same
by_era = {}
for i, j, P in cells([GGB[0] - 10, -260, 316, 900, GGB[2] + 10], [GGB[1] - 10, 3460, 3920, 4380, GGB[3] + 10]): by_era.setdefault(GG_ERA[GG_PAT[j][i]], []).append(P)
for e in GG_ERA: era_rule(e, 'gulf-gate', by_era[e], 'a patchwork of cells')
PC_ERA = ['pc-60s', 'pc-70s', 'pc-80s', 'pc-00s']
PC_PAT = [[0, 1, 3], [2, 0, 1], [1, 3, 0], [3, 2, 1], [0, 1, 2]]
by_era = {}
for i, j, P in cells([PCB[0] - 10, 3290, 3900, PCB[2] + 10], [PCB[1] - 10, 1320, 1780, 2300, 2700, PCB[3] + 10]): by_era.setdefault(PC_ERA[PC_PAT[j][i]], []).append(P)
for e in PC_ERA: era_rule(e, 'pinecrest', by_era[e], 'a patchwork of cells')
CLAIM_IDS = set()          # kit lots no rule may use (claims.lots)
# the Trail's strip lots, by stretch: each stretch its era. They are LISTED, not a rule: a strip lot's pad stands behind the
# kit's 42 m car park, so a building on the pad is more than 30 m from the road and its shopfront cannot count as a street
# front (the checker's probe; reported as a gap). Each lot is claimed by id (the kit paints no car park there) and listed whole,
# the building 8-20 m back from the kerb with its own car park in front, like the old Trail.
STRIP = lambda w, d, st, top: {'style': 'strip', 'w': w, 'd': d, 'storeys': st, 'top': top}
MODERN = lambda w, d, st, top: {'style': 'modern', 'w': w, 'd': d, 'storeys': st, 'top': top}
MOTEL = {'piece': 'commercial/motel'}; OUTP = {'piece': 'commercial/outparcel'}; GAS = {'piece': 'commercial/gas-station'}
TRAIL_ERAS = [  # (z from, z to, note, mix, setback range, trees)
    (860, 2010, 'the 1950s motel row by downtown, neon and diners', [(5, MOTEL), (2, OUTP), (2, STRIP(9, 5, 1, 'parapet')), (1, GAS)], (12, 20), ['royal-palm', 'sabal-palm']),
    (2010, 3620, 'the 1960s and 70s plazas with false mansards and the first banks', [(4, STRIP(12, 5, 1, 'mansard')), (2, STRIP(10, 6, 2, 'tower')), (2, OUTP), (1, MODERN(6, 4, 1, 'fascia')), (1, GAS)], (14, 22), ['royal-palm', 'sabal-palm']),
    (3620, 5000, 'the 1980s power strips past Gulf Gate', [(4, STRIP(13, 6, 1, 'tower')), (2, OUTP), (2, GAS), (1, MODERN(8, 5, 2, 'slab'))], (16, 22), ['sabal-palm', 'royal-palm']),
    (5000, 7010, 'the resort motels and seafood houses by the golf course', [(5, MOTEL), (2, OUTP), (2, STRIP(10, 5, 1, 'parapet')), (1, MODERN(7, 4, 2, 'slab'))], (10, 18), ['royal-palm', 'palm']),
    (7010, 9610, 'the 1990s offices, banks and plazas', [(3, MODERN(8, 5, 2, 'fascia')), (3, STRIP(12, 6, 1, 'tower')), (2, OUTP), (1, GAS)], (14, 22), ['sabal-palm', 'live-oak']),
    (9610, 11010, 'the far Trail: the last motels, bait shops and petrol stations', [(3, MOTEL), (3, OUTP), (2, GAS), (1, STRIP(8, 4, 1, 'parapet'))], (10, 20), ['sabal-palm', 'pine']),
]
TR_NAMES = {
    'commercial/motel': ['The Flamingo Motel', 'Sea Breeze Motel', 'Starlite Motor Inn', 'The Blue Heron', 'Palm Aire Motel', 'Coral Reef Inn', 'The Tropicana', 'Sun \'n Sand Motel', 'The Sea Shell', 'Gulf Winds Motel',
                         'The Driftwood', 'Casa del Sol Motel', 'The Pink Pelican', 'Bimini Motor Court', 'The Siesta Inn', 'Twin Palms Motel', 'The Lighthouse Inn', 'Key Lime Motel'],
    'commercial/outparcel': ['Crab Shack', 'Taco Trail', 'Bait & Tackle', 'Key Lime Cafe', 'The Grouper Grill', 'Mango\'s Diner', 'Trail Pharmacy', 'Shell Shop', 'Big Orange Juice Stand', 'Sunrise Donuts',
                             'Snook Haven Grill', 'Island Ice Cream', 'Cortez Fish Market', 'Gator Burger'],
    'commercial/gas-station': ['Trail Fuel', 'Sunshine Gas', 'Gulf Trail Petrol', 'Palm Fuel Stop', 'Seminole Gas'],
    'strip': ['Trail Plaza', 'Sabal Center', 'Siesta Square', 'Palm Plaza', 'Bayou Shopping Center', 'The Trail Shoppes', 'Sandpiper Plaza', 'Laurel Commons', 'Coquina Plaza', 'Osprey Plaza'],
    'modern': ['Gulf Coast Savings', 'Trail Professional Building', 'Siesta Bank', 'Sarasota-School office', 'Laurel Medical Offices', 'Royal Palm Realty'],
}
TR_USE = {'commercial/motel': 'motel', 'commercial/outparcel': 'restaurant', 'commercial/gas-station': 'petrol', 'strip': 'shop', 'modern': 'office'}
TR_WHY = 'The Trail\'s strip lots, listed (see the section\'s note).'
def trail_strip():
    TL = [l for l in KLOTS if l['kind'] == 'strip' and l['id'] not in DROP and l['id'] not in USED]
    TL.sort(key=lambda l: l['id'])
    cnt = {}; n = 0; prev = {}
    for l in TL:
        W0 = [tuple(p) for p in l['whole']]; pad = [tuple(p) for p in l['poly']]
        if district_of(cs.centroid(W0)) not in MINE or any(wet(q) for q in samples(pad, 6)): continue
        if occupied(W0): continue
        fr = (l['front']['x'], l['front']['z']); nf = (l['front']['dx'], l['front']['dz'])
        # the whole lot's front edge: the edge whose middle is nearest the kit's front point
        k = min(range(4), key=lambda i: math.hypot((W0[i][0] + W0[(i + 1) % 4][0]) / 2 - fr[0], (W0[i][1] + W0[(i + 1) % 4][1]) / 2 - fr[1]))
        F0, F1 = W0[k], W0[(k + 1) % 4]; fmid = ((F0[0] + F1[0]) / 2, (F0[1] + F1[1]) / 2); span = math.hypot(F1[0] - F0[0], F1[1] - F0[1])
        zc = cs.centroid(W0)[1]
        era = next(e for e in TRAIL_ERAS if e[0] <= zc < e[1] or e is TRAIL_ERAS[-1])
        r = rng(hstr(l['id']) ^ 0x5a5a)
        key = l['road'] + l['id'].split('-')[2]
        for attempt in range(4):
            base = pick_w(r, era[3]); spec = dict(base); spec['seed'] = seed()
            nv = 7 if spec.get('piece') else 4; spec['variant'] = int(r() * nv)
            kk = spec.get('piece') or spec.get('style')
            if prev.get(key) != (kk, spec['variant']): break
        sb = era[4][0] + r() * (era[4][1] - era[4][0])
        if spec.get('piece') == 'commercial/gas-station': sb = 9.0
        got = place(W0, fmid, nf, spec, sb, (r() - 0.5) * max(0.0, span - size_of(spec)[0] - 8))
        if not got: got = place(W0, fmid, nf, spec, sb, 0.0)
        if not got or not bldg_ok(got[2], spec): continue
        prev[key] = (kk, spec['variant'])
        CLAIM_IDS.add(l['id'])
        nm = None
        if r() < 0.55:
            lst = TR_NAMES[kk]; cnt[kk] = cnt.get(kk, 0) + 1; nm = lst[(cnt[kk] * 7 + hstr(l['id'])) % len(lst)]
        o = add_lot(W0, TR_USE[kk], spec, got[0], got[1], name=nm, note='The South Trail: %s (the kit\'s strip lot %s, claimed and listed whole).' % (era[2], l['id']))
        n += 1
        u = (math.cos(got[1]), -math.sin(got[1]))
        if sb > 9:
            K = [add(add(fmid, mul(u, -span / 2 + 2)), mul(nf, -1.5)), add(add(fmid, mul(u, span / 2 - 2)), mul(nf, -1.5)),
                 add(add(fmid, mul(u, span / 2 - 2)), mul(nf, -(sb - 1.5))), add(add(fmid, mul(u, -span / 2 + 2)), mul(nf, -(sb - 1.5)))]
            if cs.area(K) < 0: K = K[::-1]
            ground('parking', K, note='a Trail car park')
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in K], 'spaces': int(abs(cs.area(K)) / 30), 'entrance': pt(add(fmid, mul(nf, -1.0))), 'lot': o['id']})
        FURN.append({'kind': 'sign', 'at': pt(add(add(fmid, mul(u, -span / 2 + 4)), mul(nf, -1.5))), 'rot': round(got[1], 4), 'note': 'pole sign (an anchor for the signs kit)'})
        for i in range(1 + int(r() * 2)):
            q = add(add(fmid, mul(u, (-1 if i % 2 else 1) * (span / 2 - 3))), mul(nf, -(sb * 0.5)))
            PLANT.append({'kind': era[5][int(r() * len(era[5]))], 'at': pt(q), 'scale': round(0.9 + r() * 0.3, 2)})
        if kk == 'commercial/motel':
            back = add(fmid, mul(nf, -(sb + size_of(spec)[1] + 8)))
            pool = [add(add(back, mul(u, -8)), mul(nf, 0)), add(add(back, mul(u, 8)), mul(nf, 0)), add(add(back, mul(u, 8)), mul(nf, -14)), add(add(back, mul(u, -8)), mul(nf, -14))]
            if all(cs.inside_tol(q, [list(p) for p in W0], 0.1) for q in pool):
                if cs.area(pool) < 0: pool = pool[::-1]
                ground('pool', pool, note='the motel pool', occ=False)
        if nm and n % 3 == 0:
            PLACES.append({'id': nid('P'), 'name': nm, 'kind': 'restaurant' if kk == 'commercial/outparcel' else 'shop', 'at': pt(add(fmid, mul(nf, -2.0))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})
    return n

# ==================================================================================================== 7. THE SOUTH TRAIL: deep sites and the land behind the strip
TR_WHY_MH = 'A mobile-home park behind the Trail (the kit has no manufactured home: the low flat-roofed Sarasota-School house and the duplex stand in; fl-commercial-strip lists neither).'
TR_WHY_CH = 'A church behind the Trail (medrev is made for the civic and waterfront zones).'
def trail_x(z): return x_at('gulf-trail-south', z)
TX0, TX1 = DIST['trail-south']['_bb'][0] + 2, DIST['trail-south']['_bb'][2] - 2      # -1248, -752
def deep(side, z0, z1, spec, use, name, why=None, back=None, place_kind='shop', sb=None, note=None, parking=True):
    """A deep site from the Trail's kerb to the back of the district (claims the kit's strip lots there)."""
    zc = (z0 + z1) / 2; xt = trail_x(zc)
    if side > 0: P = rect_poly(max(trail_x(z0), trail_x(z1)) + HW_ART + 1.0, z0, back or TX1, z1); face = 'W'
    else: P = rect_poly(back or TX0, z0, min(trail_x(z0), trail_x(z1)) - HW_ART - 1.0, z1); face = 'E'
    return site(P, face, spec, use, name, sb=sb, why=why, place_kind=place_kind, note=note, parking=parking)
TRW = 'Behind the Trail (fl-commercial-strip): %s'
r = rng(3001)
o = deep(1, 1150, 1330, {'style': 'modern', 'w': 4, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'fascia'}, 'other', 'Sunset Drive-In Theatre', sb=12, parking=False, place_kind='landmark', note='a 1950s drive-in: the screen at the back, rows of car stalls')
if o:
    b = bbox(o['poly']); ground('field', rect_poly(b[0] + 50, b[1] + 6, b[2] - 30, b[3] - 6), note='the drive-in\'s car stalls (grass and shell rows)')
    COLL.append({'kind': 'wall', 'line': [[r2(b[2] - 20), r2(b[1] + 40)], [r2(b[2] - 20), r2(b[3] - 40)]], 'height': 14.0, 'note': 'the drive-in screen'})
    for z in frange(b[1] + 20, b[3] - 20, 16): FURN.append({'kind': 'bollard', 'at': [r2(b[0] + 120), r2(z)], 'rot': -PI / 2, 'note': 'speaker post'})
deep(1, 2440, 2620, {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'shop', 'Gulf Trail Motors', sb=48, note='a car dealer: the display lot in front, the service bays behind')
deep(1, 3150, 3320, {'style': 'modern', 'w': 12, 'd': 7, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'slab'}, 'shop', 'Trail Lanes (bowling)', note='a 1960s bowling alley with a googie sign')
deep(1, 4480, 4660, {'style': 'modern', 'w': 12, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'fascia'}, 'shop', 'Bayshore Auto Mall', sb=48)
deep(1, 5560, 5700, {'piece': 'commercial/motel', 'seed': seed(), 'variant': 3}, 'motel', 'The Sandpiper Inn', sb=30, place_kind='other', note='a resort motel court: the pool behind the wing')
deep(1, 5704, 5840, {'piece': 'commercial/motel', 'seed': seed(), 'variant': 1}, 'motel', 'Royal Palm Motor Lodge', sb=30, place_kind='other')
deep(1, 7420, 7600, {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'shop', 'Gulf Coast Imports', sb=48)
deep(1, 8200, 8380, {'style': 'strip', 'w': 22, 'd': 7, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'parapet'}, 'shop', 'Trail Flea Market', note='the weekend flea market under one long roof')
deep(-1, 3000, 3170, {'style': 'modern', 'w': 8, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'fascia'}, 'office', 'Siesta Professional Park', place_kind='work')
deep(-1, 6200, 6380, {'style': 'modern', 'w': 10, 'd': 5, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'fascia'}, 'shop', 'Trailside Motors', sb=48)
deep(-1, 9000, 9180, {'style': 'medrev', 'w': 5, 'd': 8, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'mission', 'crown': 'crown/campanile'}, 'church', 'Trail Community Church', why=TR_WHY_CH, place_kind='civic')
deep(-1, 10300, 10480, {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 0, 'top': 'slab'}, 'other', 'Trail\'s End RV Resort', sb=10, parking=False, place_kind='other', note='the office; the RV pads behind')
for (pz0, pz1) in ((10300, 10480),):
    xa = TX0 + 4; xb = min(trail_x(pz0), trail_x(pz1)) - HW_ART - 40
    ground('field', rect_poly(xa, pz0 + 6, xb, pz1 - 6), note='RV pads under live oaks')
    clump((xa + xb) / 2, (pz0 + pz1) / 2, 60, 16, ['live-oak', 'sabal-palm'], rng(3010), 1.1)
n_trail = trail_strip()
# the strip behind the kit's lots, each side, in stretches: mobile-home parks, self-storage, offices, churches, RV and boat
# storage, and the old pine flatwoods
def back_band(side, z):
    xt = trail_x(z)
    if side > 0: return xt + HW_ART + 101.0, TX1
    return TX0, xt - HW_ART - 101.0
def band_rect(side, z0, z1):
    a0, b0 = back_band(side, z0); a1, b1 = back_band(side, z1)
    return (max(a0, a1), min(b0, b1))
def mhp(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 70: return 0
    spine = (xa, xa + 8) if side > 0 else (xb - 8, xb)
    nsp = 0
    for zz in frange(z0, z1 - 24, 24):
        g = rect_poly(spine[0], zz, spine[1], zz + 24)
        if occupied(g) or not clear_ground(g, 0.4, MINE) or kit_hit(g): continue
        ground('pavement', g, note=name + ': the park\'s main lane'); nsp += 1
    if nsp < 4: return 0
    hx0, hx1 = (xa + 10, xb - 2) if side > 0 else (xa + 2, xb - 10)
    n = 0; zl = z0 + 25
    while zl + 22 < z1:
        lane = rect_poly(hx0 - (2 if side > 0 else 0), zl - 3.5, hx1 + (0 if side > 0 else 2), zl + 3.5)
        if occupied(lane) or not clear_ground(lane, 0.4, MINE) or kit_hit(lane): zl += 46; continue
        ground('pavement', lane, note=name + ': a lane')
        for sgn in (-1, 1):
            x = hx0
            while x + 20 <= hx1:
                P = rect_poly(x, zl + sgn * 4.0, x + 20, zl + sgn * 22.0)
                if not occupied(P) and clear_ground(P, 0.3, MINE) and not kit_hit(P):
                    sp = {'piece': 'house/midcentury' if r() < 0.7 else 'house/duplex', 'seed': seed(), 'variant': int(r() * 7)}
                    nf = (0.0, -sgn * 1.0)
                    fm = (x + 10, zl + sgn * 4.0)
                    got = place(P, fm, (0.0, -1.0) if sgn > 0 else (0.0, 1.0), sp, 2.0, (r() - 0.5) * 0.8)
                    if got and bldg_ok(got[2], sp):
                        add_lot(P, 'house', sp, got[0], got[1], styleOverride=TR_WHY_MH); n += 1
                        if r() < 0.45: PLANT.append({'kind': ['sabal-palm', 'palm', 'shrub', 'live-oak'][int(r() * 4)], 'at': [r2(x + 2 + r() * 16), r2(zl + sgn * 21.0)], 'scale': round(0.8 + r() * 0.3, 2)})
                x += 21
        zl += 46
    ground_note = None
    PLACES.append({'id': nid('P'), 'name': name, 'kind': 'home', 'at': [r2((spine[0] + spine[1]) / 2), r2(z0 + 10)], 'facing': 0.0})
    return n
def storage(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 60: return 0
    n = 0; x = xa + 4
    k = 0
    while x + 18 <= xb - 4:
        z = z0 + 8
        while z + 108 <= z1 - 8:
            sp = {'style': 'modern', 'w': 18, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': k % 4, 'top': 'fascia'}
            P = rect_poly(x - 1, z - 1, x + 19, z + 109)
            if not occupied(P) and clear_ground(P, 0.3, MINE) and not kit_hit(P):
                got = place(P, (x, z + 54), (-1.0, 0.0), sp, 1.0)
                if got: add_lot(P, 'warehouse', sp, got[0], got[1], name=name if n == 0 else None, note='self-storage units'); n += 1
            z += 116
        ground('pavement', rect_poly(x + 19.5, z0 + 4, min(x + 28, xb - 1), z1 - 4), note=name + ': a drive between the units')
        x += 29; k += 1
    if n: PLACES.append({'id': nid('P'), 'name': name, 'kind': 'work', 'at': [r2(xa + 24), r2(z0 + 6)], 'facing': 0.0})
    return n
def rv_storage(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 50: return 0
    P = rect_poly(xa + 3, z0 + 3, xb - 3, z1 - 3)
    if occupied(P) or kit_hit(P) or not clear_ground(P, 0.3, MINE): return 0
    car_park(P, name, note='boat and RV storage behind a chain-link fence', islands=False)
    COLL.append({'kind': 'fence', 'line': [pt(p) for p in P + [P[0]]], 'height': 2.0, 'note': name})
    return 1
def office_park(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 70: return 0
    n = 0; z = z0 + 6
    while z + 70 <= z1 - 6:
        P = rect_poly(xa + 2, z, xb - 2, z + 70)
        sp = {'style': 'modern', 'w': 7 + int(r() * 3), 'd': 4, 'storeys': 1 + int(r() * 2), 'seed': seed(), 'variant': int(r() * 4), 'top': ['fascia', 'slab'][int(r() * 2)]}
        o = site(P, 'W' if side > 0 else 'E', sp, 'office', name if n == 0 else None, sb=None, place_kind='work' if n == 0 else None, claimit=False, quiet=True)
        if o: n += 1
        z += 76
    return n
def flatwoods(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 20: return 0
    P = rect_poly(xa + 1, z0 + 1, xb - 1, z1 - 1)
    if occupied(P) or kit_hit(P) or not clear_ground(P, 0.3, MINE): return 0
    ground('field', P, note=name + ': pine flatwoods and saw palmetto, left as it was')
    for k in range(int((z1 - z0) * (xb - xa) / 900)):
        q = (xa + 3 + r() * (xb - xa - 6), z0 + 3 + r() * (z1 - z0 - 6))
        PLANT.append({'kind': ['pine', 'pine', 'sabal-palm', 'shrub', 'pine', 'live-oak'][int(r() * 6)], 'at': pt(q), 'scale': round(0.8 + r() * 0.5, 2)})
    return 1
def church_back(side, z0, z1, name, r):
    xa, xb = band_rect(side, z0, z1)
    if xb - xa < 70: return 0
    P = rect_poly(xa + 2, z0 + 2, xb - 2, z1 - 2)
    o = site(P, 'W' if side > 0 else 'E', {'style': 'medrev', 'w': 5, 'd': 7, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 5), 'top': 'mission', 'crown': 'crown/campanile' if r() < 0.5 else 'crown/tile-hip'},
             'church', name, sb=None, why=TR_WHY_CH, place_kind='civic', claimit=False, quiet=True)
    return 1 if o else 0
BACK_KINDS = [(4, mhp), (2, storage), (2, flatwoods), (1, office_park), (1, rv_storage), (1, church_back)]
MHP_NAMES = iter(['Palm Aire Mobile Home Park', 'Sunny Shores Estates', 'Bay Breeze Village', 'Pelican Cove Mobile Park', 'Tropical Gardens Estates', 'Coconut Palms Park',
                  'Seminole Pines Village', 'Gulf Trail Estates', 'Sabal Shores', 'Orange Blossom Village', 'Heron Bay Mobile Park', 'Citrus Grove Estates'] * 3)
OTHER_NAMES = {storage: iter(['Trail Self Storage', 'Gulf Gate Mini Storage', 'Keep-It-Safe Storage', 'Southside Storage', 'Bayou Self Storage', 'A-1 Storage'] * 4),
               office_park: iter(['Trail Professional Park', 'Royal Palm Office Center', 'Laurel Executive Park', 'Bayou Office Commons'] * 4),
               rv_storage: iter(['Trail RV & Boat Storage', 'Gulf Boat Barn', 'Snowbird RV Storage', 'Laurel Boat & RV'] * 4),
               church_back: iter(['First Baptist of the Trail', 'St. Jude\'s Mission', 'Gulf Coast Methodist', 'Bayou Assembly', 'Grace Lutheran'] * 4),
               flatwoods: iter(['Trail flatwoods'] * 40)}
nb = {f.__name__: 0 for _, f in BACK_KINDS}
for side in (1, -1):
    r = rng(3100 + side)
    z = 900.0 if side > 0 else 1700.0
    prev = None
    while z < 10990:
        L = 220 + int(r() * 260)
        z1 = min(10995.0, z + L)
        f = pick_w(r, BACK_KINDS)
        if f is prev: f = pick_w(r, BACK_KINDS)
        nm = next(MHP_NAMES) if f is mhp else next(OTHER_NAMES[f])
        got = f(side, z, z1, nm, r)
        if not got and f is not flatwoods: got = flatwoods(side, z, z1, 'Trail flatwoods', r); f = flatwoods if got else f
        if got: nb[f.__name__] += got if f is not mhp else 1
        prev = f
        z = z1 + 6
# the Trail itself: royal palms down the median, lamps along both kerbs, bus stops
L = ROADBY['gulf-trail-south']['line']; acc = 0.0; accl = 0.0; accb = 0.0
for i in range(1, len(L)):
    a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
    acc += seg; accl += seg; accb += seg
    if not (866 < b[1] < 11000): continue
    if acc >= 28: acc = 0.0; PLANT.append({'kind': 'royal-palm', 'at': pt(b), 'scale': 1.15, 'note': 'the median'})
    if accl >= 50:
        accl = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (HW_ART - 1.0))); FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
    if accb >= 600:
        accb = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (HW_ART - 1.6))); FURN.append({'kind': 'bus-stop', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
for nm, z in (('The South Trail at Mill Road', 2030.0), ('The South Trail at Coquina Road', 3640.0), ('The South Trail at the golf club', 5300.0), ('The South Trail at Bayou Road', 7030.0), ('The South Trail at Laurel Road', 9630.0)):
    place_pt(nm, 'stop', (trail_x(z) + HW_ART + 2.0, z), -PI / 2)

# ==================================================================================================== 8. ROYAL PALM GOLF CLUB
GOLF_WHY = 'The golf club\'s own buildings (the club is a park district).'
ck_lot, ck_b = landmark('golf-clubhouse', 'other', (470.0, 5255.0), PI, margin=8.0, note='The clubhouse looks south over the eighteenth green.')
xBg = beneva_x(5200.0) + HW_ART + 2.0
car_park(rect_poly(xBg, 5010, ck_b[0] - 14, 5170), 'Royal Palm clubhouse car park', entrance=(xBg, 5090.0))
drive((xBg, 5180.0), (ck_b[0] - 8, 5180.0), 10.0, 'the clubhouse drive')
ground('pool', rect_poly(ck_b[2] + 14, 5195, ck_b[2] + 44, 5220), note='the club pool'); ground('plaza', rect_poly(ck_b[2] + 10, 5182, ck_b[2] + 48, 5193), note='pool terrace')
for k in range(4): ground('field', rect_poly(xBg + 2 + k * 36, 5265, xBg + 32 + k * 36, 5330), note='tennis court (clay)')
bld(xBg + 30, 5390, 'E', {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 1, 'top': 'slab'}, 'garage', 'Golf cart barn', why=GOLF_WHY)
bld(xBg + 100, 5400, 'S', {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 4}, 'restaurant', 'The Turn (halfway house)', why=GOLF_WHY, place_kind='restaurant')
bld(-690, 6440, 'N', {'piece': 'industrial/shed', 'seed': seed(), 'variant': 1}, 'warehouse', 'Royal Palm grounds barn', why=GOLF_WHY)
ground('pavement', rect_poly(-730, 6400, -640, 6418), note='the grounds crew\'s yard')
# the driving range
rng_P = rect_poly(ck_b[2] + 60, 5010, 1120, 5200)
ground('field', rng_P, note='the driving range')
bld(ck_b[2] + 60 + 9, 5105, 'E', {'style': 'modern', 'w': 8, 'd': 2, 'storeys': 1, 'seed': seed(), 'variant': 2, 'top': 'slab'}, 'other', 'Driving range tee shelter', why=GOLF_WHY, margin=2.0)
for z in frange(5030, 5180, 30): FURN.append({'kind': 'sign', 'at': [r2(900 + (z - 5030) * 0.3), r2(z)], 'rot': -PI / 2, 'note': 'range yardage marker'})
# the extra ponds (the map has two)
for P in (rect_poly(600, 5585, 720, 5655), rect_poly(-620, 5895, -470, 5965), rect_poly(1240, 6100, 1400, 6165), rect_poly(-200, 6330, -60, 6390)):
    ground('water', P, note='a golf pond'); MYPONDS.append(P)
    COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in P + [P[0]]], 'height': 0.3})
# eighteen holes: rows of fairways, tee to green (west of Beneva Road the front nine, east of it the back nine)
GR = rng(4001)
xBw2 = beneva_x(5800.0) - HW_ART - 8; xBe2 = beneva_x(5800.0) + HW_ART + 8
HOLES = [  # (tee, green) in play order
    ((xBw2 - 20, 5110), (-160, 5090)), ((-230, 5130), (-720, 5110)),
    ((-710, 5360), (-250, 5340)), ((-180, 5350), (xBw2 - 40, 5380)),
    ((xBw2 - 30, 5800), (-30, 5770)), ((-120, 5790), (-720, 5820)),
    ((-700, 6060), (-210, 6050)), ((-140, 6040), (xBw2 - 30, 6070)),
    ((xBw2 - 40, 6300), (-700, 6310)),
    ((xBe2 + 250, 5300), (1040, 5320)), ((1110, 5290), (1610, 5270)),
    ((1600, 5520), (1110, 5500)), ((1040, 5510), (xBe2 + 20, 5540)),
    ((xBe2 + 30, 5730), (760, 5720)), ((1020, 5720), (1610, 5710)),
    ((1600, 6000), (1050, 5990)), ((980, 6010), (xBe2 + 20, 6000)),
    ((xBe2 + 40, 6260), (1600, 6290)),
]
def octagon(c, rad): return [(c[0] + rad * math.cos(k * PI / 4 + PI / 8), c[1] + rad * math.sin(k * PI / 4 + PI / 8)) for k in range(8)]
fairways = 0
for h, (tee, green) in enumerate(HOLES):
    d = norm(sub(green, tee)); n = (-d[1], d[0]); Lh = math.hypot(*sub(green, tee))
    ground('lawn', rect_poly(tee[0] - 9, tee[1] - 7, tee[0] + 9, tee[1] + 7), note='hole %d: the tee' % (h + 1))
    FURN.append({'kind': 'sign', 'at': pt(add(tee, mul(n, 11))), 'rot': round(rot_of(d), 4), 'note': 'hole %d tee sign' % (h + 1)})
    # the fairway in 30 m pieces, left out over water (a carry)
    t = 40.0; wid = 34 + GR() * 10
    while t < Lh - 32:
        t1 = min(Lh - 32, t + 30)
        a = add(tee, mul(d, t)); b = add(tee, mul(d, t1))
        Q = [add(a, mul(n, wid / 2)), add(b, mul(n, wid / 2)), add(b, mul(n, -wid / 2)), add(a, mul(n, -wid / 2))]
        if not any(wet(q) for q in samples(Q, 8)) and not occupied(Q, GOCC):
            if cs.area(Q) < 0: Q = Q[::-1]
            ground('lawn', Q, note='hole %d: fairway' % (h + 1), occ=False); fairways += 1
        t = t1
    occupy('fairway%d' % h, [add(tee, mul(n, wid / 2)), add(green, mul(n, wid / 2)), add(green, mul(n, -wid / 2)), add(tee, mul(n, -wid / 2))], GOCC)
    ground('lawn', octagon(green, 17), note='hole %d: the green' % (h + 1))
    FURN.append({'kind': 'other', 'at': pt(green), 'rot': 0.0, 'note': 'hole %d: the flagstick' % (h + 1)})
    for k in range(2 + int(GR() * 2)):
        side = 1 if k % 2 == 0 else -1
        c = add(add(green, mul(d, -14 + GR() * 18)), mul(n, side * (24 + GR() * 6)))
        ground('sand', octagon(c, 6 + GR() * 3), note='hole %d: a bunker' % (h + 1))
    if Lh > 380:
        c = add(add(tee, mul(d, Lh * 0.55)), mul(n, (1 if h % 2 else -1) * (wid / 2 + 8)))
        ground('sand', octagon(c, 7), note='hole %d: a fairway bunker' % (h + 1))
    # trees down both sides of the hole, in clumps
    for t in frange(30, Lh - 20, 45):
        for side in (1, -1):
            if GR() < 0.25: continue
            q = add(add(tee, mul(d, t)), mul(n, side * (wid / 2 + 26 + GR() * 30)))
            if wet(q): continue
            PLANT.append({'kind': ['pine', 'live-oak', 'sabal-palm', 'royal-palm', 'pine', 'cypress'][int(GR() * 6)], 'at': pt(q), 'scale': round(0.9 + GR() * 0.5, 2)})
    if h in (0, 4, 9, 13): place_pt('Royal Palm, hole %d' % (h + 1), 'park', add(tee, mul(n, -14)), rot_of(d))
PLACES.append({'id': nid('P'), 'name': 'Royal Palm Golf Club', 'kind': 'park', 'at': [r2(ck_b[0] - 20), 5250.0], 'facing': PI})
# the cart paths between the holes and the tunnel under Beneva Road
for z in (5230, 5450, 5640, 5930, 6180, 6410):
    path((-735, z), (xBw2 + 6, z), 2.4, note='cart path'); path((xBe2 - 6, z), (1630, z), 2.4, note='cart path')
# (the rough between the holes is the streets kit's golf park, style "golf": no ground here, so the map's ponds show)

# ==================================================================================================== 9. what is left: marked ground
def fill_leftovers(cell=40.0, dists=('medical', 'fairgrounds', 'gulf-gate', 'pinecrest', 'trail-south')):
    x0, z0, x1, z1 = SEC['bbox']; nx = int((x1 - x0) // cell) + 1; nz = int((z1 - z0) // cell) + 1
    used = [l for l in KLOTS if l['id'] not in DROP and l['id'] not in CLAIM_IDS]
    KG2 = {}
    for l in used:
        Q = l.get('whole') or l['poly']
        for c in occ_cells(bbox(Q)): KG2.setdefault(c, []).append(Q)
    free = {}
    for d0 in dists:
        b = DIST[d0]['_bb']
        for j in range(int((b[1] - z0) // cell), int((b[3] - z0) // cell) + 1):
            for i in range(int((b[0] - x0) // cell), int((b[2] - x0) // cell) + 1):
                if (i, j) in free: continue
                P = rect_poly(x0 + i * cell, z0 + j * cell, x0 + (i + 1) * cell, z0 + (j + 1) * cell)
                if not all(district_of(q) == d0 for q in P): continue
                if occupied(P, GOCC) or occupied(P, LAWNLESS): continue
                bb = bbox(P)
                if any(cs.polys_overlap(P, Q) for cc in occ_cells(bb) for Q in KG2.get(cc, [])): continue
                if not clear_ground(P, 0.3): continue
                free[(i, j)] = d0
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
            P = rect_poly(x0 + i * cell, z0 + j * cell, x0 + (i + w) * cell, z0 + (j + h) * cell)
            kind = 'lawn' if dd in ('medical', 'fairgrounds', 'pinecrest', 'gulf-gate') else 'park' if dd == 'royal-palm' else 'field'
            GROUND.append({'kind': kind, 'poly': [pt(p) for p in P], 'note': {'lawn': 'lawn and verge', 'field': 'scrub, pines and palmetto', 'park': 'the rough between the holes (the streets kit\'s golf park)'}[kind]})
            rr = rng(i * 7919 + j * 31 + 17)
            area = w * h * cell * cell
            for k in range(min(14, int(area / 2200))):
                q = (P[0][0] + rr() * (P[1][0] - P[0][0]), P[0][1] + rr() * (P[2][1] - P[0][1]))
                PLANT.append({'kind': ['live-oak', 'sabal-palm', 'pine', 'shrub', 'live-oak'][int(rr() * 5)] if kind == 'lawn' else ['pine', 'shrub', 'sabal-palm', 'pine'][int(rr() * 4)], 'at': pt(q), 'scale': round(0.8 + rr() * 0.5, 2)})
            n += 1
    return n
LAWNLESS = {}
for o in LOTS:
    if o.get('use') in ('petrol',) or (o.get('name') or '').endswith('pond') or o.get('landmark'): occupy(o['id'], [tuple(p) for p in o['poly']], LAWNLESS)
# the yards: one lawn per run of the kit's apartment lots along a street side (a pool lot's lawn goes round its deck)
def yards():
    n = 0; runs = {}
    for l in KLOTS:
        if l['kind'] != 'apartment' or l['id'] in DROP or l['id'] in CLAIM_IDS: continue
        if any(wet(q) for q in samples(l['poly'], 6)): continue
        rd, sd, st = l['id'].split('-')[1], l['id'].split('-')[2], int(l['id'].split('-')[3])
        runs.setdefault((rd, sd), []).append((st, l))
    for key in sorted(runs):
        L = sorted(runs[key], key=lambda t: t[0]); cur = []
        def flush():
            nonlocal n
            if cur:
                b = bbox([p for l in cur for p in l['poly']]); ground('lawn', rect_poly(*b), note='the yards of the apartment lots on this side of the street', occ=False); n += 1
        for st, l in L:
            b = bbox(l['poly'])
            if l['id'] in POOLDECK:
                flush(); cur = []
                d = POOLDECK[l['id']]
                for R in ((b[0], b[1], b[2], d[1]), (b[0], d[3], b[2], b[3]), (b[0], d[1], d[0], d[3]), (d[2], d[1], b[2], d[3])):
                    if R[2] - R[0] > 0.5 and R[3] - R[1] > 0.5: ground('lawn', rect_poly(*R), note='the complex\'s lawn', occ=False); n += 1
                continue
            if cur and abs(bbox(cur[-1]['poly'])[2] - b[0]) > 1.0 and abs(bbox(cur[-1]['poly'])[0] - b[2]) > 1.0: flush(); cur = []
            cur.append(l)
        flush()
    return n
n_yards = yards()
n_fill = fill_leftovers() + fill_leftovers(20.0, ('royal-palm',))

# ==================================================================================================== 10. the arterials: bus stops, median palms on Beneva Road and Orange Boulevard
for rid, step, zone_ok in (('beneva-road', 520, lambda q: district_of(q) in ('gulf-gate', 'royal-palm')), ('orange-boulevard', 480, lambda q: district_of(q) in ('medical',)),
                           ('mill-road', 520, lambda q: district_of(q) in ('pinecrest', 'medical')), ('ranch-road', 520, lambda q: district_of(q) == 'pinecrest'),
                           ('coquina-road', 560, lambda q: district_of(q) in ('gulf-gate', 'trail-south')), ('sabal-road', 500, lambda q: district_of(q) == 'fairgrounds')):
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; acc = 0.0; accp = 0.0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
        acc += seg; accp += seg
        if rid in ('beneva-road', 'orange-boulevard') and accp >= 32 and (zone_ok(add(b, mul(n, hw + 3))) or zone_ok(add(b, mul(n, -hw - 3)))):
            accp = 0.0; PLANT.append({'kind': 'royal-palm' if rid == 'beneva-road' else 'sabal-palm', 'at': pt(b), 'scale': 1.1, 'note': 'the median'})
        if acc < step: continue
        acc = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (hw - 1.6)))
            if zone_ok(add(b, mul(n, side * (hw + 3)))) and not wet(q):
                FURN.append({'kind': 'bus-stop', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
for nm, at, f in (('Bay General Hospital, Orange Boulevard', (XO + 3, 1395.0), -PI / 2), ('Tamarind College, Mill Road', (2600.0, zMs + 3), PI),
                  ('Fairgrounds, Sabal Road', (2300.0, zSs + 2), PI), ('Royal Palm, Beneva Road', (xBg + 2, 5200.0), -PI / 2)):
    place_pt(nm, 'stop', at, f)
# a few homes as places
AL = sorted([l for l in KLOTS if l['kind'] == 'apartment' and l['id'] not in DROP], key=lambda l: l['id'])
for l in AL[::160]:
    nf = (l['front']['dx'], l['front']['dz'])
    PLACES.append({'id': nid('P'), 'name': 'an apartment in ' + DIST[l['district']]['name'], 'kind': 'home', 'at': pt((l['front']['x'] - nf[0] * 3, l['front']['z'] - nf[1] * 3)), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})

# ------------------------------------------------------------------ the kit's lots no rule may build on
# (a) lots on water: the streets kit lays a few apartment lots across Cedar Creek (a kit weak point, reported); (b) lots whose
# own pad's centroid falls outside the section's districts (the Trail's lots on its curve near downtown reach into Bayou Oaks)
n_wetlots = 0; n_outlots = 0
for l in KLOTS:
    if l['id'] in DROP or l['id'] in USED: continue
    if any(wet(q) for q in samples(l['poly'], 6)): CLAIM_IDS.add(l['id']); n_wetlots += 1; continue
    if district_of(cs.centroid(l['poly'])) not in MINE: CLAIM_IDS.add(l['id']); n_outlots += 1

# ------------------------------------------------------------------ write (and list the few rule lots whose front misses the road)
for p in PROBLEMS: print('PROBLEM', p)
def write():
    S = {'format': 'midtown-city-section', 'version': 1.2, 'id': SID, 'name': SEC['name'], 'districts': MINE,
         'author': 'section 10 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
         'note': ('South of downtown, in the manner of Sarasota and Bradenton: the county fairgrounds and the spring-training ballpark; '
                  'Bay General\'s campus and Tamarind College\'s either side of Cedar Creek; the apartment districts of Pinecrest and '
                  'Gulf Gate (round its shopping centre) on the streets kit\'s own lots; ten kilometres of the South Trail; the Royal Palm '
                  'golf course. The apartments and the Trail\'s strip lots are street-lot rules (format v1.2, assets/city/street-lots.js); '
                  'the listed lots whose id is in `streetsLot` are the kit\'s lots as they are (complexes round their pools, and the few '
                  'Trail lots whose front is too far from the road for a street front); `claims` holds the ground built over kit lots and '
                  'the kit lots no building may use (on Cedar Creek, or outside the districts). All names of businesses and institutions '
                  'are invented.'),
         'claims': {'lots': sorted(CLAIM_IDS), 'areas': CLAIMS},
         'lots': LOTS, 'rules': RULES, 'landmarks': LANDMARKS, 'ground': GROUND, 'furniture': FURN, 'planting': PLANT,
         'places': PLACES, 'parking': PARKING, 'collision': COLL}
    json.dump(S, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'))
D['_locals'] = cs.locals_of(E); D['_ltok'] = 1
n_fixed = 0
for it in range(4):
    write()
    _, X, err = cs.ensure_streets(SID, OUT)
    if err: print('EXPAND ERROR', err); break
    bad = []
    for h in X['houses']:
        b = {'spec': h['spec'], 'at': h['at'], 'rot': h['rot']}
        mid, out = cs.front_out(b)
        if not any(cs.road_hit(D, [mid[0] + out[0] * t, mid[1] + out[1] * t], 0) for t in (3, 8, 14, 22, 30)): bad.append(h)
    if not bad: break
    for h in bad:
        spec = dict(h['spec']); spec['faces'] = ['side', 'side', 'back', 'side']
        o = {'id': nid('L'), 'poly': h['poly'], 'use': h['use'], 'building': {'spec': spec, 'at': h['at'], 'rot': h['rot']}, 'streetsLot': h['lots'][0] if len(h['lots']) == 1 else h['lots'],
             'note': 'Laid out as its rule (%s) lays it, listed so its front is a side face: the lot\'s front edge is more than 30 m from the road (the Trail\'s curve, a cross road).' % h['rule']}
        r0 = next(r for r in RULES if r['id'] == h['rule'])
        if r0.get('styleOverride'): o['styleOverride'] = True; o['note'] += ' ' + r0['note']
        LOTS.append(o); n_fixed += 1
from collections import Counter
bp = Counter((l['building']['spec'].get('piece') or l['building']['spec'].get('style')) for l in LOTS if l.get('building'))
print('wrote', os.path.relpath(OUT, ROOT), '%.2f MB' % (os.path.getsize(OUT) / 1e6))
print('lots %d (built %d), rules %d (%d buildings, %d skipped), kit lots %d (claimed areas over %d, claimed by id %d: %d on water, %d outside), listed as they are %d, pools %d, side-front fixes %d'
      % (len(LOTS), sum(1 for l in LOTS if l.get('building')), len(RULES), len(X['houses']), len(X['skipped']), len(KLOTS), len(DROP), len(CLAIM_IDS), n_wetlots, n_outlots, len(USED), n_pools, n_fixed))
print('ground %d (leftover fill %d), planting %d, furniture %d, places %d, parking %d' % (len(GROUND), n_fill, len(PLANT), len(FURN), len(PLACES), len(PARKING)))
print('the Trail\'s strip lots listed:', n_trail, ' behind the Trail:', nb)
print(dict(bp.most_common()))
print('expansion hash', X.get('hash'))
