"""SECTION 8, THE AIRPORT AND THE NORTH SIDE (2026-12-22): writes assets/city/sections/s08-tamarind-international-airport.json.
Stdlib only, deterministic: the same map, the same streets-kit export and these tables always write the same file.

  node tools/sections/s08-streets-export.mjs          the streets kit's local streets and empty lots in s08's bounds
                                                      (.claude/s08-streets.json, about 3 MB, not committed)
  python -I tools/sections/s08.py                     writes the section file
  python -I tools/city-section.py check assets/city/sections/s08-tamarind-international-airport.json

The first mainland section: where the New York downtown gives way to the Gulf coast (Bradenton, Sarasota). Six districts:
  Northgate (suburb-apartment)  the transition across Tamarind Avenue from the towers: low commercial frontage on the avenue,
                                a few condo towers and Mediterranean-revival apartment blocks behind it, garden apartments
                                and townhouses further north, motels, car dealers and a petrol station on Airport Road.
  The airport (fl-civic)        everything inside the fence belongs to the airport helper (branch city-airport,
                                assets/city/airport.js): one ground polygon with site "airport", the three landmark
                                references kept. Built here: the hotels and park-and-fly lots on Airport Road, the
                                rental-car row on Center Boulevard. Nothing tall under the runways' extended centre lines.
  Union Yards (industrial)      the freight line's yard, Union Station, the old packing houses (some now breweries),
                                warehouses on yard roads.
  Riverside Works (industrial)  boatyards on the river, a concrete plant, warehouses.
  Myrtle Park (suburb-house)    7,500 houses on the streets kit's own local streets, a shopping corner with petrol stations
                                at Ranch Road and Airport Road, a school, a church, retention ponds.
  Sapphire Shores (suburb-house) older and grander bayside houses (Mediterranean toward the bay, paired lots), the Gulf
                                Trail's strip of motels, plazas and petrol stations.

HOW THE HOUSES ARE TIED TO THE STREETS: the streets kit (assets/city/streets/net.js) makes the suburbs' local streets and
their lots on demand. s08-streets-export.mjs runs it in node and exports exactly NET.lotsIn() over s08's bounds. Every
house below stands on one of THOSE lots (its poly is the kit's lot, unchanged), set back from the lot's front edge, facing
the kit's own street (the lot's `front`). The format's `rules` (a jittered grid facing the nearest MAP road) cannot do that:
the viewer's and the engine's expansions both ignore the local streets and would put houses on them. So the houses are
listed, each tagged with the street-lot rule that chose it (`rule`), and the rules themselves are kept under `ruleSources`
(not `rules`, which every reader would expand a second time). See the PR for the format change that would let a file say
just the rules.
"""
import importlib.util, json, math, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's08-tamarind-international-airport'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
EXPORT = os.path.join(ROOT, '.claude', 's08-streets.json')
BAY = 6.0
PI = math.pi
MINE = ['airport', 'bayou-oaks-north', 'rail-yards', 'northgate', 'sapphire-shores', 'riverside-works']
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
def rect_poly(x0, z0, x1, z1): return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

# ------------------------------------------------------------------ the inputs
if not os.path.exists(EXPORT):
    subprocess.run(['node', os.path.join(HERE, 's08-streets-export.mjs'), EXPORT], check=True)
E = json.load(open(EXPORT, encoding='utf-8'))
D = cs.load_map()
IDX = cs.load_index()
SEC = next(s for s in IDX['sections'] if s['id'] == SID)
DIST = {x['id']: x for x in D['districts']}
_lm = open(os.path.join(ROOT, 'assets', 'city', 'landmarks.js'), encoding='utf-8').read()
LMK = {p['id']: p for p in json.loads(_lm[_lm.index('/*JSON-BEGIN*/') + 14:_lm.index('/*JSON-END*/')])}

class BandPoly:
    """A point-in-polygon test for the big water polygons (the bay has 4,000 points): its edges bucketed by z band."""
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
def wet(p):
    x, z = p[0], p[1]
    if any(w.inside(x, z) for w in PONDW): return True
    for c in CREEKS:
        if cs.line_dist([x, z], c['line']) < c['width'] / 2: return True
    if not any(w.inside(x, z) for w in OPENW): return False
    return not any(i.inside(x, z) for i in ISLW)
def district_of(p):
    x = cs.district_at(D, list(p)); return x['id'] if x else None
def mine(p): return district_of(p) in MINE

# every road the ground will draw (the streets kit's smoothed outline roads, the grid, the local streets) AND the map's own
# raw lines (what the checker reads): a lot must clear both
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
def clear_ground(P, margin=0.4, districts=None):
    for q in samples(P):
        if road_near(q, margin) or wet(q): return False
    if districts is not None:
        c = cs.centroid(P)
        if district_of(c) not in districts: return False
    return True

# the approach surfaces: nothing tall under a runway's extended centre line (the map's two outline runways; the airport
# helper may lay them out again, so the limit is generous): 1:50 from 6 m at the runway's end, a corridor widening 15 %
RUNWAYS = [s['line'] for s in D['sites'] if s.get('kind') == 'runway']
def height_cap(p):
    cap = 1e9
    for L in RUNWAYS:
        for E0, E1 in ((L[0], L[1]), (L[1], L[0])):
            v = norm(sub(E0, E1)); d = sub(p, E0); t = dot(d, v); lat = abs(d[0] * v[1] - d[1] * v[0])
            if 0 < t < 3500 and lat < 90 + 0.15 * t: cap = min(cap, 6 + 0.02 * t)
    return cap
def height(spec): return cs.building_height(spec)

# ------------------------------------------------------------------ occupancy: every lot of this file, kept apart
OCC = {}; OC = 60.0
def occ_cells(bb):
    for gx in range(int(math.floor(bb[0] / OC)), int(math.floor(bb[2] / OC)) + 1):
        for gz in range(int(math.floor(bb[1] / OC)), int(math.floor(bb[3] / OC)) + 1): yield (gx, gz)
def occupied(P):
    bb = bbox(P)
    seen = set()
    for c in occ_cells(bb):
        for k, Q, qb in OCC.get(c, []):
            if k in seen: continue
            seen.add(k)
            if cs.bb_overlap(bb, qb, -0.05) and cs.polys_overlap(P, Q): return True
    return False
def occupy(key, P):
    bb = bbox(P)
    for c in occ_cells(bb): OCC.setdefault(c, []).append((key, P, bb))

# ------------------------------------------------------------------ the file's parts
LOTS, LANDMARKS, GROUND, FURN, PLANT, PLACES, PARKING, COLL, RULESRC = [], [], [], [], [], [], [], [], []
CNT = {'L': 0, 'P': 0, 'K': 0, 'M': 0}
def nid(k):
    CNT[k] += 1; return '%s-%s%05d' % ('s08', k, CNT[k]) if k == 'L' else '%s-%s%03d' % ('s08', k, CNT[k])
SEED = [80000]
def seed(): SEED[0] += 1; return SEED[0]

def front_test(at, rot, W):
    """The checker's own test of a 'street' front: a MAP road within 30 m straight out of the front's middle."""
    c, s = math.cos(rot), math.sin(rot); mid = [at[0] + c * W / 2, at[1] - s * W / 2]; out = [-s, -c]
    return any(cs.road_hit(D, [mid[0] + out[0] * t, mid[1] + out[1] * t], 0) for t in (3, 8, 14, 22, 30))
def foot(at, rot, W, Dp):
    c, s = math.cos(rot), math.sin(rot); P = lambda px, pz: [at[0] + c * px + s * pz, at[1] - s * px + c * pz]
    return [P(0, 0), P(W, 0), P(W, Dp), P(0, Dp)]
def size_of(spec):
    if spec.get('piece'): bw, bd = PIECE_BAYS[spec['piece']]
    else: bw, bd = spec['w'], spec['d']
    return bw * BAY, bd * BAY
def place(lot_poly, fmid, nf, spec, setback, lateral=0.0, tol=0.25):
    """A building in a lot: its front parallel to the lot's front edge (middle fmid, facing out nf), `setback` back from it,
    `lateral` along it. Returns (at, rot, footprint) or None if it leaves the lot."""
    W, Dp = size_of(spec); rot = rot_of(nf); u = (math.cos(rot), -math.sin(rot))
    F = add(fmid, mul(nf, -setback)); at = add(F, mul(u, lateral - W / 2))
    R4 = foot(at, rot, W, Dp)
    if any(not cs.inside_tol(q, lot_poly, tol) for q in R4): return None
    return [r2(at[0]), r2(at[1])], round(rot, 6), R4

def add_lot(poly, use, spec=None, at=None, rot=0.0, name=None, styleOverride=None, note=None, rule=None, extra=None, occ=True):
    lid = nid('L'); o = {'id': lid, 'poly': [pt(p) for p in poly], 'use': use}
    if name: o['name'] = name
    if styleOverride: o['styleOverride'] = True; o['note'] = styleOverride
    if note: o['note'] = (o.get('note', '') + ' ' + note).strip()
    if rule: o['rule'] = rule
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
    c = cs.centroid(R4)
    return height(spec) <= height_cap(c) and not any(road_near(q, 0.2) for q in samples(R4, 6))

# ------------------------------------------------------------------ 1. the landmarks (positions from the landmarks kit)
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

AIRFIELD = rect_poly(-1100.0, -4100.0, 762.0, -2180.0)   # the fence: x -1100 (Sapphire Shores) to 762, z -2180 to the district's north edge
for kid in ('airport-terminal', 'control-tower', 'hangars'):
    p = LMK[kid]; b = bbox(lm_world(p))
    at = {'airport-terminal': (b[2] + 14, (b[1] + b[3]) / 2), 'control-tower': (b[2] + 14, (b[1] + b[3]) / 2), 'hangars': ((b[0] + b[2]) / 2, b[1] - 14)}[kid]
    landmark(kid, 'terminal' if kid == 'airport-terminal' else 'other', at, PI / 2 if kid != 'hangars' else 0.0, margin=6.0,
             note='Inside the airport fence: the airport helper (city-airport, assets/city/airport.js) owns the airfield and may move it.')
GROUND.append({'kind': 'field', 'site': 'airport', 'poly': [pt(p) for p in AIRFIELD],
               'note': 'The airfield inside the fence: left empty here. Runways, taxiways, aprons, the terminal road loop, cargo, fuel and the airport\'s own car parks are the airport helper\'s (branch city-airport, assets/city/airport.js). The three landmark lots inside are kept as references.'})
occupy('airfield', AIRFIELD)
PLACES.append({'id': nid('P'), 'name': 'Tamarind International Airport', 'kind': 'station', 'at': [380.0, -3020.0], 'facing': PI / 2})
us_lot, us_b = landmark('union-station', 'terminal', ((us_b := bbox(lm_world(LMK['union-station'])))[2] + 12, -1915.0), -PI / 2, margin=6.0,
                        note='Its platform canopies face west, away from the freight line (165 m east, across Orange Boulevard); the station tracks drawn here are a spur.')

# ------------------------------------------------------------------ 2. the streets kit's lots
KLOTS = [l for l in E['lots'] if l['district'] in MINE and mine(cs.centroid(l.get('whole') or l['poly']))]
DROP = set()
def claim(P):
    """Hand-placed ground wins: drop every kit lot under P."""
    bb = bbox(P)
    for l in KLOTS:
        Q = l.get('whole') or l['poly']
        if l['id'] not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): DROP.add(l['id'])
for l in KLOTS:
    if cs.polys_overlap(AIRFIELD, l.get('whole') or l['poly']) or cs.polys_overlap(us_lot['poly'], l.get('whole') or l['poly']): DROP.add(l['id'])
# the kit makes lots road by road and does not see another road's lots: at a corner a cross street's lots can overlap
# the long street's (a streets-kit weak point). The first one (by the kit's own id order) keeps the corner.
KIT_CORNER_OVERLAPS = []
_acc = {}
for l in sorted(KLOTS, key=lambda l: l['id']):
    Q = l.get('whole') or l['poly']; bb = bbox(Q); hit = False
    for c in occ_cells(bb):
        for Q2 in _acc.get(c, []):
            if cs.bb_overlap(bb, bbox(Q2), -0.05) and cs.polys_overlap(Q, Q2): hit = True; break
        if hit: break
    if hit: DROP.add(l['id']); KIT_CORNER_OVERLAPS.append(l['id']); continue
    for c in occ_cells(bb): _acc.setdefault(c, []).append(Q)
KG = {}
for l in KLOTS:
    Q = l.get('whole') or l['poly']
    for c in occ_cells(bbox(Q)): KG.setdefault(c, []).append((l['id'], Q))
def kit_hit(P):
    bb = bbox(P)
    for c in occ_cells(bb):
        for lid, Q in KG.get(c, []):
            if lid not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): return True
    return False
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
LOCAL_X = {}
for r in E['roads']:
    if r['local'] and r['district'] == 'bayou-oaks-north' and abs(r['line'][0][0] - r['line'][-1][0]) < 1: LOCAL_X[r['name']] = r['line'][0][0]
LOCAL_Z = {}
for r in E['roads']:
    if r['local'] and r['district'] == 'bayou-oaks-north' and abs(r['line'][0][1] - r['line'][-1][1]) < 1: LOCAL_Z[r['name']] = r['line'][0][1]
HW_LOCAL, HW_ART = 7.5, 15.0

# ------------------------------------------------------------------ 3. MYRTLE PARK's set pieces (claimed before the houses)
def strip_lot(P, fmid, nf, spec, name, use='shop', setback=None, why='', parking_front=True, trees=True):
    """A Florida strip lot: the building at the back, its car park in front with palm islands and lamps."""
    W, Dp = size_of(spec)
    depth = max(dot(sub(q, fmid), mul(nf, -1)) for q in P)
    sb = setback if setback is not None else max(3.0, depth - Dp - 4.0)
    got = place(P, fmid, nf, spec, sb)
    if not got: got = place(P, fmid, nf, spec, max(2.0, sb - 6))
    if not got: return None
    at, rot, R4 = got
    if not bldg_ok(R4, spec): return None
    o = add_lot(P, use, spec, at, rot, name=name, styleOverride=why or None)
    if parking_front and sb > 14:
        u = (math.cos(rot), -math.sin(rot)); half = max(dot(sub(q, fmid), u) for q in P)
        lo = min(dot(sub(q, fmid), u) for q in P)
        A = add(fmid, mul(u, lo + 2)); B = add(fmid, mul(u, half - 2)); inn = mul(nf, -(sb - 2)); off = mul(nf, -1.5)
        K = [pt(add(A, off)), pt(add(B, off)), pt(add(B, inn)), pt(add(A, inn))]
        spaces = int((half - lo - 4) * (sb - 3.5) / 30)
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': K, 'spaces': spaces, 'entrance': pt(add(fmid, mul(nf, -1.0))), 'lot': o['id']})
        if trees:
            n = max(1, int((half - lo) / 30))
            for k in range(n + 1):
                q = add(add(fmid, mul(u, lo + 4 + (half - lo - 8) * k / max(1, n))), mul(nf, -(sb / 2)))
                PLANT.append({'kind': 'sabal-palm' if k % 2 else 'royal-palm', 'at': pt(q), 'scale': 1.0})
            for k in range(2):
                q = add(add(fmid, mul(u, lo + 3 + (half - lo - 6) * k)), mul(nf, -2.5))
                FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot, 4)})
            FURN.append({'kind': 'sign', 'at': pt(add(add(fmid, mul(u, lo + 3)), mul(nf, -1.2))), 'rot': round(rot, 4), 'note': 'the plaza\'s pylon sign (an anchor for the signs kit)'})
    return o

MP_WHY = 'Myrtle Park is suburb-house; its arterial corner (Ranch Road and Airport Road) gets the neighbourhood\'s shopping strip and petrol stations, a Florida pattern the zone list leaves out.'
def ranch_x(z): return x_at('ranch-road', z)
def airport_z(x): return z_at('airport-road', x)
def corner_lots():
    xA, xH, xM, xS = LOCAL_X['Anchor Way'], LOCAL_X['Harbor Ln'], LOCAL_X['Mariner Ct'], LOCAL_X['Seaside Ave']
    zr = airport_z(3300.0)
    jobs = []
    for sgn in (1, -1):                       # 1: south of Airport Road (toward Eastgate), -1: north
        z0 = zr + sgn * (HW_ART + 0.6); z1 = z0 + sgn * 132.0
        zs = sorted([z0, z1])
        rx = ranch_x(zr)
        west_c = rect_poly(xA + HW_LOCAL + 0.6, zs[0], rx - HW_ART - 0.6, zs[1])
        west_b = rect_poly(xH + HW_LOCAL + 0.6, zs[0], xA - HW_LOCAL - 0.6, zs[1])
        east_c = rect_poly(rx + HW_ART + 0.6, zs[0], xM - HW_LOCAL - 0.6, zs[1])
        east_b = rect_poly(xM + HW_LOCAL + 0.6, zs[0], xS - HW_LOCAL - 0.6, zs[1])
        jobs.append((sgn, west_c, west_b, east_c, east_b, z0))
    return jobs
NAMES_PLAZA = ['Myrtle Square', 'Ranch Road Commons', 'Airport Road Plaza', 'Oak Hollow Center']
k_pl = 0
for sgn, wc, wb, ec, eb, z0 in corner_lots():
    nf = (0.0, -1.0) if sgn > 0 else (0.0, 1.0)            # the fronts face Airport Road
    for P in (wc, wb, ec, eb): claim(P)
    fm = lambda P: ((P[0][0] + P[1][0]) / 2, z0)
    if sgn > 0:
        strip_lot(wb, fm(wb), nf, {'style': 'strip', 'w': 10, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 1}, NAMES_PLAZA[0], why=MP_WHY)
        strip_lot(wc, fm(wc), nf, {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': 2}, 'Myrtle Park Fuel', use='petrol', setback=10, why=MP_WHY, parking_front=False)
        strip_lot(ec, fm(ec), nf, {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': 4}, 'Ranch Road Gas', use='petrol', setback=10, why=MP_WHY, parking_front=False)
        o = strip_lot(eb, fm(eb), nf, {'style': 'medrev', 'w': 4, 'd': 7, 'storeys': 2, 'seed': seed(), 'variant': 2, 'top': 'mission', 'crown': 'crown/campanile'}, 'St. Anne\'s Church', use='church', setback=30,
                      why='A Mission-revival parish church on the arterial (medrev is made for the civic and waterfront zones; Myrtle Park is suburb-house).')
    else:
        strip_lot(wb, fm(wb), nf, {'style': 'strip', 'w': 10, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 3, 'top': 'mansard'}, NAMES_PLAZA[1], why=MP_WHY)
        strip_lot(wc, fm(wc), nf, {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 1}, 'Myrtle Park Pharmacy', why=MP_WHY)
        strip_lot(ec, fm(ec), nf, {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': 3}, 'Ranch Road Diner', use='restaurant', why=MP_WHY)
        strip_lot(eb, fm(eb), nf, {'style': 'strip', 'w': 10, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': 0}, NAMES_PLAZA[2], why=MP_WHY)
PLACES.append({'id': nid('P'), 'name': 'Myrtle Square shops', 'kind': 'shop', 'at': [r2(ranch_x(-1990) - 40), -1990.0], 'facing': PI})

# the school: two blocks between Harbor Lane, Anchor Way and Ranch Road, from Wren Street up to the kit's park
zW = LOCAL_Z['Wren St']; zP = -3459.0
sch_a = rect_poly(LOCAL_X['Harbor Ln'] + HW_LOCAL + 0.6, zW + HW_LOCAL + 0.6, LOCAL_X['Anchor Way'] - HW_LOCAL - 0.6, zP)
rxs = ranch_x(-3550.0)
sch_b = rect_poly(LOCAL_X['Anchor Way'] + HW_LOCAL + 0.6, zW + HW_LOCAL + 0.6, rxs - HW_ART - 0.6, zP)
claim(sch_a); claim(sch_b)
spec = {'style': 'civic', 'w': 12, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': 1, 'top': 'attic'}
fmid = (rxs - HW_ART - 0.6, (sch_b[0][1] + sch_b[2][1]) / 2)
got = place(sch_b, fmid, (1.0, 0.0), spec, 6.0)
if got:
    add_lot(sch_b, 'school', spec, got[0], got[1], name='Myrtle Park Elementary School',
            styleOverride='A 1950s public school in the civic style on Ranch Road (civic is made for fl-civic; Myrtle Park is suburb-house).')
sf = add_lot(sch_a, 'school', name='Myrtle Park Elementary playing fields', note='The school\'s ball field and track.')
GROUND.append({'kind': 'field', 'poly': [pt(p) for p in sch_a], 'note': 'school playing field'})
GROUND.append({'kind': 'track', 'poly': [pt(p) for p in rect_poly(sch_a[0][0] + 6, sch_a[0][1] + 20, sch_a[1][0] - 6, sch_a[0][1] + 110)], 'note': 'running track'})
PLACES.append({'id': nid('P'), 'name': 'Myrtle Park Elementary School', 'kind': 'civic', 'at': [r2(rxs - HW_ART - 2), r2((zW + zP) / 2)], 'facing': -PI / 2})
for k in range(5): FURN.append({'kind': 'bench', 'at': [r2(sch_a[0][0] + 3), r2(sch_a[0][1] + 20 + k * 30)], 'rot': -PI / 2})

# the kit's neighbourhood park (Myrtle Park Green) straddles Ranch Road and Mariner Court: mark its land as park
for P in E['parks']:
    if P['id'] == 'park-bayou-oaks-north':
        GROUND.append({'kind': 'park', 'poly': P['poly'], 'site': None, 'note': 'Myrtle Park Green: the streets kit lays out this neighbourhood park (paths, a playground, a ball field). Its square crosses Ranch Road and Mariner Court (a streets-kit weak point, reported).'})
        GROUND[-1].pop('site')
        c = cs.centroid(P['poly']); PLACES.append({'id': nid('P'), 'name': 'Myrtle Park Green', 'kind': 'park', 'at': [r2(c[0] - 45), r2(c[1])], 'facing': 0.0})
        occupy('kitpark', P['poly'])

# retention ponds: four lots in a row on a street, a few in each part of the neighbourhood
POND_AT = [('Sunset Dr', -2400, 1), ('Driftwood Dr', -3900, -1), ('Lagoon Dr', -2900, 1), ('Gulfview Dr', -4400, -1), ('Palmetto Ln', -2550, 1),
           ('Hickory Ln', -3350, -1), ('Shell Rd', -4700, 1), ('Myrtle St', -1600, -1), ('Beacon St', -4100, 1)]
for name, zc, side in POND_AT:
    x = LOCAL_X[name]; x0 = x + side * (HW_LOCAL + 0.6); x1 = x + side * (HW_LOCAL + 35.0)
    P = rect_poly(min(x0, x1), zc - 48, max(x0, x1), zc + 48)
    if not clear_ground(P, 0.4, MINE): continue
    claim(P)
    lot = add_lot(P, 'other', name='retention pond', note='A stormwater retention pond in place of four lots (the streets kit still draws their driveway aprons).')
    inner = rect_poly(min(x0, x1) + 5, zc - 42, max(x0, x1) - 4, zc + 42)
    GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in P]}); GROUND.append({'kind': 'water', 'poly': [pt(p) for p in inner], 'note': 'retention pond'})
    for k in range(6):
        PLANT.append({'kind': 'sabal-palm' if k % 3 else 'live-oak', 'at': [r2(max(x0, x1) - 2 if side > 0 else min(x0, x1) + 2), r2(zc - 40 + k * 16)], 'scale': 1.0})
    COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in inner + [inner[0]]], 'height': 0.3})

# ------------------------------------------------------------------ 4. THE HOUSES on the kit's lots (the street-lot rules)
MP_MAIN = 'Townhouse rows and garden apartments on two of the streets kit\'s lots, near Ranch Road and Airport Road (these pieces are made for suburb-apartment; Myrtle Park is suburb-house).'
ERA = {   # weighted mixes of the kit's eight houses: one per street stretch (between cross streets), seeded
    'ranch-1950s': [(4, 'house/ranch'), (2, 'house/midcentury'), (1, 'house/duplex'), (2, 'house/bungalow'), (1, 'house/ranch-tile'), (1, 'house/cracker')],
    'ranch-1970s': [(3, 'house/ranch'), (3, 'house/ranch-tile'), (2, 'house/duplex'), (1, 'house/midcentury'), (2, 'house/colonial')],
    'old-river': [(3, 'house/bungalow'), (3, 'house/cracker'), (2, 'house/ranch'), (1, 'house/colonial'), (1, 'house/midcentury')],
    'infill-1990s': [(4, 'house/ranch-tile'), (3, 'house/mediterranean'), (2, 'house/colonial'), (1, 'house/ranch')],
    'shores-bay': [(4, 'house/mediterranean'), (3, 'house/midcentury'), (2, 'house/ranch-tile'), (1, 'house/colonial')],
    'shores-old': [(3, 'house/bungalow'), (3, 'house/cracker'), (2, 'house/mediterranean'), (2, 'house/ranch-tile'), (1, 'house/midcentury'), (1, 'house/colonial')],
}
TREES = {'ranch-1950s': ['live-oak', 'sabal-palm', 'oak'], 'ranch-1970s': ['live-oak', 'palm', 'sabal-palm'], 'old-river': ['live-oak', 'live-oak', 'sabal-palm'],
         'infill-1990s': ['royal-palm', 'palm', 'shrub'], 'shores-bay': ['royal-palm', 'palm', 'sabal-palm'], 'shores-old': ['live-oak', 'live-oak', 'sabal-palm']}
RULE_IDS = {}
def rule_id(district, era):
    k = (district, era)
    if k not in RULE_IDS:
        rid = 's08-R%03d' % (len(RULE_IDS) + 1); RULE_IDS[k] = rid
        RULESRC.append({'id': rid, 'kind': 'houses', 'layout': 'street-lots', 'districts': [district], 'seed': 8000 + len(RULE_IDS), 'pitch': 24,
                        'lots': 'the streets kit\'s house lots (STREETS.prepare(map).lotsIn, kind "house") in the district, this stretch\'s era',
                        'era': era, 'setback': [5.5, 10.5], 'sideYard': 1.5, 'noTwinNeighbours': True, 'treesPerLot': [1, 2],
                        'mix': [{'weight': w, 'spec': {'piece': p}} for w, p in ERA[era]], 'variants': 7})
    return RULE_IDS[k]
def era_of(l, r):
    c = cs.centroid(l['poly'])
    if l['district'] == 'sapphire-shores':
        return 'shores-bay' if c[0] < -1680 else 'shores-old'
    if c[1] < -4650: return 'old-river'
    band = int((c[1] + 1246) // -478)          # the stretches between the kit's cross streets (~478 m apart)
    return ['ranch-1970s', 'ranch-1950s', 'infill-1990s', 'ranch-1950s', 'ranch-1970s', 'ranch-1950s', 'infill-1990s', 'ranch-1950s'][(band * 3 + int(c[0] // 88) // 3 + hstr(l['road'])) % 8]

# order each street side's lots along it, so neighbours are known
HL = [l for l in KLOTS if l['kind'] == 'house' and l['id'] not in DROP]
by_side = {}
for l in HL:
    side = l['id'].split('-')[2]; s0 = float(l['id'].split('-')[3]); by_side.setdefault((l['road'], side), []).append((s0, l))
# Sapphire Shores toward the bay: pairs of lots become one wider lot (grander houses); in Myrtle Park, pairs near Ranch Road
# and Airport Road become townhouse rows and garden apartments (the denser housing along the main roads)
def near_main(l):
    if l['district'] != 'bayou-oaks-north': return False
    c = cs.centroid(l['poly'])
    return abs(c[0] - ranch_x(c[1])) < 120 or abs(c[1] - airport_z(c[0])) < 110
def pair_up(lst):
    out = []; i = 0
    while i < len(lst):
        s0, l = lst[i]
        if i + 1 < len(lst) and abs(lst[i + 1][0] - s0 - 24) < 0.6 and lst[i + 1][1]['district'] == l['district'] and (
                (l['district'] == 'sapphire-shores' and cs.centroid(l['poly'])[0] < -1680) or near_main(l)):
            out.append((s0, [l, lst[i + 1][1]])); i += 2
        else: out.append((s0, [l])); i += 1
    return out
house_count = 0
for key in sorted(by_side):
    lst = sorted(by_side[key], key=lambda t: t[0])
    prev = None
    rr = rng(hstr(key[0] + key[1]))
    sb_base = 6.0 + rr() * 3.0
    for s0, grp in pair_up(lst):
        l = grp[0]
        if len(grp) == 1: P = [tuple(p) for p in l['poly']]
        else:
            A, B = grp[0]['poly'], grp[1]['poly']
            # both lots share an edge: the union is the outer corners (front edge from A's start to B's end)
            pa = [tuple(p) for p in A]; pb = [tuple(p) for p in B]
            if math.hypot(pa[1][0] - pb[0][0], pa[1][1] - pb[0][1]) < 0.05: P = [pa[0], pb[1], pb[2], pa[3]]
            elif math.hypot(pb[1][0] - pa[0][0], pb[1][1] - pa[0][1]) < 0.05: P = [pb[0], pa[1], pa[2], pb[3]]
            else: P = pa
        fr = l['front']; nf = (fr['dx'], fr['dz']); fmid = ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2)
        era = era_of(l, rr); mix = ERA[era]
        if len(grp) > 1 and l['district'] == 'bayou-oaks-north':
            pc = 'apartment/townhouses' if rr() < 0.6 else 'apartment/garden'
            spec = {'piece': pc, 'seed': seed(), 'variant': int(rr() * 7)}
            got = place(P, fmid, nf, spec, 7.0 + rr() * 2, (rr() - 0.5) * 8)
            if got:
                add_lot(P, 'townhouse' if pc.endswith('townhouses') else 'apartments', spec, got[0], got[1], styleOverride=MP_MAIN, extra={'streetsLot': [g['id'] for g in grp]}, occ=False)
                house_count += 1; prev = None
                for k in range(2): PLANT.append({'kind': 'sabal-palm', 'at': pt(add(fmid, add(mul(nf, -3.0), mul((math.cos(got[1]), -math.sin(got[1])), -20 + 40 * k)))), 'scale': 1.0})
                continue
        # pick a piece and a palette that differ from the neighbour's
        for tries in range(8):
            pc = pick_w(rr, mix); var = int(rr() * 7)
            if prev is None or (pc, var) != prev and not (pc == prev[0] and tries < 3): break
        prev = (pc, var)
        spec = {'piece': pc, 'seed': seed(), 'variant': var}
        W, Dp = size_of(spec); frontage = 24.0 * len(grp)
        slack = frontage - W - 3.0
        lat = (rr() - 0.5) * max(0.0, slack)
        sb = sb_base + (rr() - 0.5) * 2.4 + (3.0 if len(grp) > 1 else 0.0)
        got = place(P, fmid, nf, spec, sb, lat)
        if not got: got = place(P, fmid, nf, spec, 6.0, 0.0)
        if not got: continue
        at, rot, R4 = got
        if height(spec) > height_cap(cs.centroid(R4)): spec['piece'] = 'house/ranch'; got = place(P, fmid, nf, spec, sb, 0.0); at, rot, R4 = got
        rid = rule_id(l['district'], era)
        o = add_lot(P, 'house', spec, at, rot, rule=rid, extra={'streetsLot': [g['id'] for g in grp] if len(grp) > 1 else l['id']}, occ=False)
        house_count += 1
        # yard trees: one or two, in the front yard clear of the house, and one at the back
        u = (math.cos(rot), -math.sin(rot)); kinds = TREES[era]
        nt = 1 + int(rr() * 2)
        for k in range(nt):
            along = (-frontage / 2 + 2.5) if (lat > 0) == (k == 0) else (frontage / 2 - 2.5)
            q = add(add(fmid, mul(u, along * 0.85)), mul(nf, -(min(sb, 6.0) * 0.5 + 1.0)))
            PLANT.append({'kind': kinds[int(rr() * len(kinds))], 'at': pt(q), 'scale': round(0.8 + rr() * 0.45, 2)})
        if rr() < 0.55:
            q = add(add(fmid, mul(u, (rr() - 0.5) * frontage * 0.6)), mul(nf, -(sb + Dp + 5.0)))
            if cs.inside_tol(q, P, 0): PLANT.append({'kind': kinds[0], 'at': pt(q), 'scale': round(0.9 + rr() * 0.4, 2)})

# ------------------------------------------------------------------ 5. NORTHGATE on the kit's apartment lots
NG_WHY_COM = 'Northgate (suburb-apartment) is the transition from the towers: its avenue and Airport Road frontages carry low commercial buildings, a Florida pattern the zone list leaves out.'
NG_WHY_MED = 'Mediterranean-revival apartment blocks of the 1920s boom (medrev is made for civic, waterfront and resort zones); Northgate keeps a few, as the brief asks.'
AL = sorted([l for l in KLOTS if l['kind'] == 'apartment' and l['id'] not in DROP], key=lambda l: (round(cs.centroid(l['poly'])[1]), cs.centroid(l['poly'])[0]))
ng_names = iter(['Palm Court', 'The Coronado', 'Las Palmas', 'Bay Vista', 'The Alcazar', 'Casa Northgate', 'Tamarind Gardens', 'Sea Grape Villas',
                 'Gulfstream Apartments', 'Pelican Arms', 'The Biltmore', 'Villa Serena', 'The Granada', 'Royal Poinciana', 'Mirasol', 'The Cortez'] * 4)
condos = 0
for l in AL:
    P = [tuple(p) for p in l['poly']]; c = cs.centroid(P); r = rng(hstr(l['id']))
    fr = l['front']; nf = (fr['dx'], fr['dz']); fmid = ((P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2)
    back = ((P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2)
    onAirport = cs.road_hit(D, [back[0] - nf[0] * 6, back[1] - nf[1] * 6], 0) is not None
    row = int((-1246 - c[1]) // 150)            # 0 by Tamarind Avenue … 4 by Airport Road
    if onAirport:                                # turn to Airport Road
        nf2 = (-nf[0], -nf[1]); fm2 = back
        choice = pick_w(r, [(3, 'motel'), (2, 'dealer'), (1, 'outparcel'), (1, 'gas'), (2, 'strip')])
        spec, use, name, why = None, 'shop', None, NG_WHY_COM
        if choice == 'motel': spec = {'piece': 'commercial/motel', 'seed': seed(), 'variant': int(r() * 5)}; use = 'motel'; name = next(ng_names) + ' Motel'
        elif choice == 'dealer': spec = {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4)}; name = ['Tamarind Motors', 'Gulf Coast Ford', 'Airport Road Toyota', 'Suncoast Chevrolet', 'Bayside Honda'][int(r() * 5)]
        elif choice == 'gas': spec = {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': int(r() * 5)}; use = 'petrol'; name = 'Northgate Fuel'
        elif choice == 'outparcel': spec = {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': int(r() * 5)}; use = 'restaurant'; name = ['Airport Diner', 'Sabal Grill', 'The Runway Cafe'][int(r() * 3)]
        else: spec = {'style': 'strip', 'w': 7, 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4)}; name = 'Northgate Plaza'
        if spec.get('style') == 'modern': why = None
        o = strip_lot(P, fm2, nf2, spec, name, use=use, why=why if spec.get('piece', '').startswith('commercial') or spec.get('style') == 'strip' else None,
                      setback=10 if choice == 'gas' else None, parking_front=choice != 'gas')
        if o and choice == 'dealer':
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': PARKING[-1]['poly'], 'spaces': 60, 'entrance': PARKING[-1]['entrance'], 'lot': o['id'], 'note': 'the dealer\'s display lot'}) if False else None
        continue
    # by row: taller and denser toward Tamarind Avenue, lower and more spread out toward the airport
    mixes = [
        [(3, 'condo'), (4, 'medrev'), (4, 'modern-office'), (2, 'garden')],
        [(1, 'condo'), (4, 'medrev'), (3, 'garden'), (3, 'modern-apt'), (1, 'townhouses')],
        [(4, 'garden'), (2, 'medrev'), (3, 'townhouses'), (2, 'modern-apt')],
        [(4, 'garden'), (4, 'townhouses'), (2, 'duplex'), (1, 'modern-apt')],
        [(3, 'garden'), (4, 'townhouses'), (3, 'duplex')]]
    kind = pick_w(r, mixes[min(row, 4)])
    if kind == 'condo' and condos >= 6: kind = 'medrev'
    why, use, name = None, 'apartments', None
    if kind == 'condo': spec = {'style': 'condo', 'w': 6, 'd': 4, 'storeys': 8 + int(r() * 7), 'seed': seed(), 'variant': int(r() * 4)}; name = next(ng_names) + ' Towers'
    elif kind == 'medrev': spec = {'style': 'medrev', 'w': 6 + int(r() * 2), 'd': 4, 'storeys': 3 + int(r() * 3), 'seed': seed(), 'variant': int(r() * 5), 'top': ['eave', 'mission', 'coping'][int(r() * 3)]}; why = NG_WHY_MED; name = next(ng_names)
    elif kind == 'modern-office': spec = {'style': 'modern', 'w': 7, 'd': 4, 'storeys': 2 + int(r() * 3), 'seed': seed(), 'variant': int(r() * 4)}; use = 'office'
    elif kind == 'modern-apt': spec = {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 2 + int(r() * 2), 'seed': seed(), 'variant': int(r() * 4)}
    elif kind == 'garden': spec = {'piece': 'apartment/garden', 'seed': seed(), 'variant': int(r() * 7)}
    elif kind == 'townhouses': spec = {'piece': 'apartment/townhouses', 'seed': seed(), 'variant': int(r() * 7)}; use = 'townhouse'
    else: spec = {'piece': 'house/duplex', 'seed': seed(), 'variant': int(r() * 7)}; use = 'house'
    cap = height_cap(c)
    while height(spec) > cap and spec.get('storeys', 1) > 2: spec['storeys'] -= 1
    if height(spec) > cap: spec = {'piece': 'apartment/garden', 'seed': spec['seed'], 'variant': int(r() * 7)}; kind = 'garden'; why = None
    if kind == 'condo': condos += 1
    got = place(P, fmid, nf, spec, 9.0 + r() * 4, (r() - 0.5) * 6)
    if not got: got = place(P, fmid, nf, spec, 6.0, 0.0)
    if not got: continue
    o = add_lot(P, use, spec, got[0], got[1], name=name, styleOverride=why, extra={'streetsLot': l['id']}, occ=False)
    # the court behind: parking and a pool deck feel (palms)
    W, Dp = size_of(spec); depth = 66.0
    rest = depth - (9.0 + Dp)
    if rest > 14:
        u = (math.cos(got[1]), -math.sin(got[1])); f0 = add(fmid, mul(nf, -(depth - 2))); f1 = add(fmid, mul(nf, -(depth - min(rest - 3, 20))))
        K = [pt(add(f0, mul(u, -24))), pt(add(f0, mul(u, 24))), pt(add(f1, mul(u, 24))), pt(add(f1, mul(u, -24)))]
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': K, 'spaces': int(48 * (min(rest - 3, 20) - 2) / 30), 'entrance': pt(add(fmid, mul(u, 25))), 'lot': o['id']})
    for k in range(3): PLANT.append({'kind': ['royal-palm', 'sabal-palm', 'live-oak'][k], 'at': pt(add(fmid, add(mul(nf, -4.0), mul((math.cos(got[1]), -math.sin(got[1])), -22 + k * 22)))), 'scale': 1.0})

# ------------------------------------------------------------------ 6. FRONTAGE: lots in a row along an outline road
def frontage(rid, side, s_from, s_to, width, depth, kinds, districts, name_fn, gap=0.5, min_depth=40.0, region=None, seed0=1, setback=None, why=None, use_fn=None):
    """Lots along one side of a road (its smoothed line from the streets kit): each `width` m along it, `depth` deep, cut
    shorter where something is behind. kinds: a weighted mix of specs (callables of r)."""
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']
    cum = [0.0]
    for i in range(1, len(L)): cum.append(cum[-1] + math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]))
    def at(s):
        s = max(0.0, min(cum[-1], s))
        for i in range(1, len(L)):
            if cum[i] >= s:
                t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) or 1); a, b = L[i - 1], L[i]
                d = norm(sub(b, a)); return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), d
        return tuple(L[-1]), norm(sub(L[-1], L[-2]))
    r = rng(seed0); out = []; s = max(0.0, s_from)
    while s + width <= min(s_to, cum[-1]):
        (p0, d0), (p1, d1) = at(s), at(s + width)
        n0 = (-d0[1] * side, d0[0] * side); n1 = (-d1[1] * side, d1[0] * side)
        ok = None
        for dep in (depth, depth * 0.8, depth * 0.62, min_depth):
            if dep < min_depth: continue
            P = [add(p0, mul(n0, hw + 0.6)), add(p1, mul(n1, hw + 0.6)), add(p1, mul(n1, hw + dep)), add(p0, mul(n0, hw + dep))]
            c = cs.centroid(P)
            if region and not region(c): break
            if not clear_ground(P, 0.4, districts) or occupied(P): continue
            if kit_hit(P): continue
            ok = P; break
        if not ok: s += 12.0; continue
        nf = norm((-(n0[0] + n1[0]) / 2, -(n0[1] + n1[1]) / 2)); fmid = ((ok[0][0] + ok[1][0]) / 2, (ok[0][1] + ok[1][1]) / 2)
        spec, use, nm, sb, wy = kinds(r, cs.centroid(ok))
        if spec is None:
            o = add_lot(ok, use, name=nm, note=wy)
            q = [pt(p) for p in ok]
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': q, 'spaces': int(abs(cs.area(ok)) / 30), 'entrance': pt(add(fmid, mul(nf, -1))), 'lot': o['id'], 'note': wy or ''})
            for k in range(int(width // 30) + 1):
                FURN.append({'kind': 'streetlight', 'at': pt(add(add(fmid, mul(norm(sub(ok[1], ok[0])), -width / 2 + 3 + k * 30)), mul(nf, -3))), 'rot': round(rot_of(nf), 4)})
            out.append(o)
        else:
            cap = height_cap(cs.centroid(ok))
            while height(spec) > cap and spec.get('storeys', 1) > 1: spec['storeys'] -= 1
            if height(spec) > cap: spec = {'style': 'modern', 'w': min(spec.get('w', 4), 6), 'd': 3, 'storeys': 1, 'seed': spec['seed'], 'variant': 1}
            o = strip_lot(ok, fmid, nf, spec, nm, use=use, setback=sb, why=wy)
            if o: out.append(o)
        s += width + gap
    return out

# --- Sapphire Shores: the Gulf Trail's strip (both sides, between the old bayside streets)
SS_WHY = 'Sapphire Shores is suburb-house; the Gulf Trail through it is the coast\'s old highway, lined with motels, plazas and petrol stations (the commercial-strip kit pieces).'
def gt_kinds(r, c):
    k = pick_w(r, [(4, 'motel'), (3, 'strip'), (2, 'outparcel'), (1, 'gas'), (2, 'medrev-shops'), (1, 'modern')])
    if k == 'motel': return {'piece': 'commercial/motel', 'seed': seed(), 'variant': int(r() * 5)}, 'motel', ['The Flamingo', 'Sea Breeze Motel', 'The Sandpiper', 'Gulf Trail Inn', 'The Blue Heron', 'Starlite Motel', 'Palm Aire Motel', 'Coral Reef Inn'][int(r() * 8)], 16.0, SS_WHY
    if k == 'strip': return {'style': 'strip', 'w': 8 + int(r() * 4), 'd': 4, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4)}, 'shop', ['Sapphire Plaza', 'Trail Shopping Center', 'Bayshore Plaza', 'Shell Point Plaza'][int(r() * 4)], None, SS_WHY
    if k == 'outparcel': return {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': int(r() * 5)}, 'restaurant', ['Crab Shack', 'Taco Trail', 'Sapphire Pharmacy', 'Bait & Tackle', 'Key Lime Cafe'][int(r() * 5)], None, SS_WHY
    if k == 'gas': return {'piece': 'commercial/gas-station', 'seed': seed(), 'variant': int(r() * 5)}, 'petrol', 'Gulf Trail Fuel', 10.0, SS_WHY
    if k == 'medrev-shops': return {'style': 'medrev', 'w': 6 + int(r() * 3), 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': int(r() * 5), 'top': 'mission'}, 'shop', 'Sapphire Arcade', None, 'Boom-time Mediterranean-revival shops on the old Trail (medrev is made for the civic and waterfront zones).'
    return {'style': 'modern', 'w': 6, 'd': 4, 'storeys': 2, 'seed': seed(), 'variant': int(r() * 4)}, 'office', 'Trail Professional Center', None, 'A Sarasota-School office on the Trail (modern is made for civic, strip, apartment and waterfront zones).'
for side in (1, -1):
    frontage('gulf-trail-north', side, 0, 3700, 72, 90, gt_kinds, ['sapphire-shores', 'northgate'], None, seed0=830 + side, min_depth=36)
# --- Northgate: Tamarind Avenue's frontage (the strip between the avenue and Poinciana Drive)
NG_LOW = 'Northgate (suburb-apartment) faces the towers across Tamarind Avenue with low commercial blocks, a pattern the zone list leaves out.'
def tam_kinds(r, c):
    k = pick_w(r, [(4, 'modern'), (3, 'strip'), (2, 'medrev'), (1, 'dealer'), (1, 'outparcel')])
    if k == 'modern': return {'style': 'modern', 'w': 7 + int(r() * 3), 'd': 3, 'storeys': 2 + int(r() * 3), 'seed': seed(), 'variant': int(r() * 4)}, 'office', None, 3.0, None
    if k == 'strip': return {'style': 'strip', 'w': 8, 'd': 3, 'storeys': 1 + int(r() * 2), 'seed': seed(), 'variant': int(r() * 4)}, 'shop', None, 3.0, NG_LOW
    if k == 'medrev': return {'style': 'medrev', 'w': 7, 'd': 3, 'storeys': 3 + int(r() * 2), 'seed': seed(), 'variant': int(r() * 5), 'top': 'eave'}, 'mixed', None, 3.0, NG_WHY_MED
    if k == 'dealer': return {'style': 'modern', 'w': 6, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': 2}, 'shop', 'Tamarind Motors', 3.0, None
    return {'piece': 'commercial/outparcel', 'seed': seed(), 'variant': int(r() * 5)}, 'restaurant', 'Northgate Grill', 3.0, NG_LOW
ROADBY['avenue--4'] = next(r for r in E['roads'] if r['id'] == 'avenue--4')
frontage('avenue--4', -1, 120, 2700, 54, 40, tam_kinds, ['northgate'], None, seed0=840, min_depth=30)
# --- the airport, outside the fence: Airport Road's north side (hotels, park-and-fly), Center Boulevard's west side (rental cars)
AP_HOTEL = ['Airport Marriott', 'Hampton Inn Tamarind Airport', 'Courtyard Tamarind', 'Holiday Inn Airport', 'Best Western Runway Inn', 'Hyatt Place Tamarind', 'The Aviator Hotel', 'Comfort Suites Airport', 'La Quinta Tamarind', 'Embassy Suites Airport']
hotel_i = [0]
def ap_kinds(r, c):
    k = pick_w(r, [(3, 'hotel'), (2, 'parkfly'), (1, 'outparcel')])
    if k == 'hotel' and height_cap(c) > 20:
        nm = AP_HOTEL[hotel_i[0] % len(AP_HOTEL)]; hotel_i[0] += 1
        return {'style': ['modern', 'medrev'][hotel_i[0] % 2], 'w': 10, 'd': 3, 'storeys': 4 + int(r() * 3), 'seed': seed(), 'variant': int(r() * 4)}, 'hotel', nm, 34.0, None
    if k == 'outparcel': return {'style': 'modern', 'w': 4, 'd': 3, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4)}, 'restaurant', 'Airport Road Cafe', None, None
    return None, 'garage', ['Park \'N Fly', 'Airport Economy Parking', 'SkyPark Lot'][int(r() * 3)], None, 'off-airport parking (park and fly)'
frontage('airport-road', -1, 100, 1990, 96, 150, ap_kinds, ['airport'], None, region=lambda c: c[1] > -2180 and c[0] < 900, seed0=850, min_depth=60)
def rc_kinds(r, c):
    k = pick_w(r, [(4, 'rental'), (1, 'gas')])
    if k == 'gas' and height_cap(c) > 6: return {'style': 'modern', 'w': 3, 'd': 2, 'storeys': 1, 'seed': seed(), 'variant': 3}, 'petrol', 'Airport Fuel', None, None
    nm = ['Hertz', 'Avis', 'Enterprise', 'National', 'Budget', 'Alamo', 'Sixt', 'Dollar', 'Thrifty'][int(r() * 9)]
    return {'style': 'modern', 'w': 4, 'd': 2, 'storeys': 1, 'seed': seed(), 'variant': int(r() * 4)}, 'garage', nm + ' rental cars', None, None
frontage('center-boulevard', -1, 760, 2880, 80, 140, rc_kinds, ['airport'], None, region=lambda c: c[0] > 762, seed0=860, min_depth=60)

# ------------------------------------------------------------------ 7. THE INDUSTRIAL DISTRICTS
# the kit's industrial lots along the arterials: a warehouse, a factory or a depot on the pad behind the car park
IL = [l for l in KLOTS if l['kind'] == 'industrial' and l['id'] not in DROP]
BREW = iter(['Union Yards Brewing Co.', 'Packing House Brewery', 'Seaboard Ale Works', 'Citrus Exchange Taproom'])
for l in IL:
    r = rng(hstr(l['id'])); P = [tuple(p) for p in l['whole']]; pad = [tuple(p) for p in l['poly']]
    fr = l['front']; nf = (fr['dx'], fr['dz']); fmid = ((pad[0][0] + pad[1][0]) / 2, (pad[0][1] + pad[1][1]) / 2)
    c = cs.centroid(pad)
    k = pick_w(r, [(3, 'shed'), (2, 'sawtooth'), (3, 'brick'), (1, 'tanks')])
    near_station = math.hypot(c[0] - 1545, c[1] + 1915) < 600
    if near_station and k != 'tanks': k = 'brick'
    if k == 'shed': spec = {'piece': 'industrial/shed', 'seed': seed(), 'variant': int(r() * 4)}
    elif k == 'sawtooth': spec = {'piece': 'industrial/sawtooth', 'seed': seed(), 'variant': int(r() * 4)}
    elif k == 'tanks': spec = {'piece': 'industrial/tanks', 'seed': seed()}
    else: spec = {'style': 'industrial', 'w': 8 + int(r() * 4), 'd': 6 + int(r() * 4), 'storeys': 1 + int(r() * 3), 'seed': seed(), 'variant': int(r() * 4)}
    cap = height_cap(c)
    while height(spec) > cap and spec.get('storeys', 1) > 1: spec['storeys'] -= 1
    if height(spec) > cap: spec = {'piece': 'industrial/shed', 'seed': spec['seed']} if cap >= 9 else {'style': 'industrial', 'w': 8, 'd': 6, 'storeys': 1, 'seed': spec['seed']}
    got = place(P, fmid, nf, spec, 1.0)
    if not got: continue
    use = 'warehouse' if spec.get('piece') in ('industrial/shed', 'industrial/tanks') else 'factory'
    name = None
    if near_station and spec.get('style') == 'industrial' and r() < 0.5:
        try: name = next(BREW); use = 'restaurant'
        except StopIteration: pass
    o = add_lot(P, use, spec, got[0], got[1], name=name, extra={'streetsLot': l['id']},
                note='An old packing house turned brewery.' if use == 'restaurant' else None)
    cp = l['carpark']
    PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': cp, 'spaces': int(abs(cs.area(cp)) / 30), 'entrance': pt(add(fmid, mul(nf, 20))), 'lot': o['id'], 'note': 'the streets kit paints this car park'})
    if name: PLACES.append({'id': nid('P'), 'name': name, 'kind': 'restaurant', 'at': pt(add(fmid, mul(nf, 6))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})

# yards inside the districts, off private yard roads (ground "pavement"); fronts face the yard road ('side': not a map road)
def yard_road(P, note):
    GROUND.append({'kind': 'pavement', 'poly': [pt(p) for p in P], 'note': note}); occupy('yardroad%d' % len(GROUND), P)
    b = bbox(P); horiz = (b[2] - b[0]) > (b[3] - b[1])
    n = int(((b[2] - b[0]) if horiz else (b[3] - b[1])) // 40)
    for k in range(n):
        x = b[0] + 20 + k * 40 if horiz else b[0] - 0.8
        z = b[1] - 0.8 if horiz else b[1] + 20 + k * 40
        FURN.append({'kind': 'streetlight', 'at': [r2(x), r2(z)], 'rot': 0.0 if horiz else PI / 2})
def yard_plots(x0, x1, z0, z1, road_z_list, districts, seed0, mixes, plot_w=96, plot_d=90, label='yard'):
    """Plots facing E-W yard roads at road_z_list (each 12 m wide), between x0 and x1, z0..z1."""
    r = rng(seed0); built = 0
    for zr in road_z_list:
        RP = rect_poly(x0, zr - 6, x1, zr + 6)
        # the yard road is kept only where it is clear (water, kit lots and arterials cut it)
        segs = []; x = x0
        while x < x1:
            q = rect_poly(x, zr - 6, min(x1, x + 20), zr + 6)
            ok = clear_ground(q, 0.3, districts) and not occupied(q)
            if ok and not kit_hit(q):
                if segs and abs(segs[-1][1] - x) < 0.01: segs[-1][1] = min(x1, x + 20)
                else: segs.append([x, min(x1, x + 20)])
            x += 20
        for a, b in segs:
            if b - a < 100: continue
            yard_road(rect_poly(a, zr - 6, b, zr + 6), 'a private yard road (%s)' % label)
            for sgn in (1, -1):
                xx = a + 4
                while xx + plot_w <= b - 4:
                    z_in = zr + sgn * 6.5; P = rect_poly(xx, min(z_in, z_in + sgn * plot_d), xx + plot_w, max(z_in, z_in + sgn * plot_d))
                    dep = plot_d
                    while dep >= 50 and (not clear_ground(P, 0.4, districts) or occupied(P) or kit_hit(P)):
                        dep -= 12; P = rect_poly(xx, min(z_in, z_in + sgn * dep), xx + plot_w, max(z_in, z_in + sgn * dep))
                    if dep < 50: xx += 24; continue
                    nf = (0.0, -sgn * 1.0) if sgn > 0 else (0.0, 1.0)
                    nf = (0.0, -1.0) if sgn > 0 else (0.0, 1.0)
                    fmid = (xx + plot_w / 2, z_in)
                    k = pick_w(r, mixes)
                    spec = k(r, dep)
                    cap = height_cap(cs.centroid(P))
                    while height(spec) > cap and spec.get('storeys', 1) > 1: spec['storeys'] -= 1
                    if height(spec) > cap: spec = {'style': 'industrial', 'w': 8, 'd': 5, 'storeys': 1, 'seed': spec['seed'], 'variant': 1}
                    got = place(P, fmid, nf, spec, 8.0, (r() - 0.5) * 8)
                    if not got: got = place(P, fmid, nf, spec, 4.0, 0.0)
                    if not got: xx += 24; continue
                    use = 'warehouse' if spec.get('piece') in ('industrial/shed', 'industrial/tanks') or spec.get('storeys', 1) == 1 else 'factory'
                    add_lot(P, use, spec, got[0], got[1]); built += 1
                    if r() < 0.6:
                        W, Dp = size_of(spec)
                        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in rect_poly(xx + 2, min(z_in + sgn * 1, z_in + sgn * 7.5), xx + plot_w - 2, max(z_in + sgn * 1, z_in + sgn * 7.5))], 'spaces': int((plot_w - 4) / 2.6), 'entrance': [r2(fmid[0]), r2(fmid[1])], 'lot': LOTS[-1]['id']})
                    xx += plot_w + 0.5
    return built
IND = lambda r, dep: {'style': 'industrial', 'w': 10 + int(r() * 5), 'd': max(4, min(int((dep - 14) // 6), 8 + int(r() * 5))), 'storeys': 1 + int(r() * 2), 'seed': seed(), 'variant': int(r() * 4)}
SHED = lambda r, dep: {'piece': 'industrial/shed', 'seed': seed(), 'variant': int(r() * 4)}
SAW = lambda r, dep: {'piece': 'industrial/sawtooth', 'seed': seed(), 'variant': int(r() * 4)}
TANK = lambda r, dep: {'piece': 'industrial/tanks', 'seed': seed()}

# Union Yards: the freight line's band and its yard (ground "rail"), the station spur
RAIL = D['rail'][0]['line']
def rail_x(z):
    for i in range(len(RAIL) - 1):
        a, b = RAIL[i], RAIL[i + 1]
        if (a[1] - z) * (b[1] - z) <= 0 and a[1] != b[1]: return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])
    return None
zz = -1262.0
while zz > -4925:
    z2 = max(zz - 100, -4925.0); half = 70.0 if -3400 < zz < -2250 else 22.0
    xa, xb = rail_x(zz), rail_x(z2)
    P = [[xa - half, zz], [xa + half, zz], [xb + half, z2], [xb - half, z2]]
    # cut back where the band would cross Airport Road (the level crossing is the road's)
    if not (z2 < -1985 and zz > -2015):
        GROUND.append({'kind': 'rail', 'poly': [pt(p) for p in P], 'note': 'the Seaboard freight line' + (' and Union Yards\' classification yard' if half > 30 else '')})
        occupy('rail%d' % len(GROUND), P)
    zz = z2 - 0.5 if not (-2015 < z2 - 0.5 < -1985) else -2016.0
COLL.append({'kind': 'rail', 'line': [pt(p) for p in RAIL if -4930 < p[1] < -1250], 'height': 0.3, 'note': 'the freight line\'s rails'})
ub = us_b
GROUND.append({'kind': 'rail', 'poly': [pt(p) for p in rect_poly(ub[0] - 22, ub[1] - 10, ub[0] - 2, ub[3] + 10)], 'note': 'Union Station\'s platform tracks (a spur: its link to the main line across Orange Boulevard is not drawn)'})
PLACES.append({'id': nid('P'), 'name': 'Union Yards', 'kind': 'work', 'at': [r2(rail_x(-2800) + 80), -2800.0], 'facing': PI / 2})
# yard roads every ~240 m, west of the line (Center Boulevard's lots to the line) and east of it (to Myrtle Park)
UY_MIX = [(6, IND), (2, SHED), (2, SAW), (1, TANK)]
n_uy = 0
for zr in [-2215 - 196 * k for k in range(14)]:
    xr = rail_x(zr); half = 70.0 if -3400 < zr < -2250 else 22.0
    n_uy += yard_plots(1070, xr - half - 2, 0, 0, [zr], ['rail-yards'], 900 + int(-zr), UY_MIX, label='Union Yards')
    n_uy += yard_plots(xr + half + 2, 2196, 0, 0, [zr], ['rail-yards'], 950 + int(-zr), UY_MIX, label='Union Yards')
for zr in [-1440, -1700]:
    n_uy += yard_plots(1070, 1500, 0, 0, [zr], ['rail-yards'], 990 + int(-zr), [(4, IND), (1, SAW)], label='the packing houses')
    xr = rail_x(zr); n_uy += yard_plots(xr + 24, 2196, 0, 0, [zr], ['rail-yards'], 995 + int(-zr), UY_MIX, label='Union Yards')
# Riverside Works: boatyards on the river, a concrete plant, warehouses
RW_MIX = [(5, IND), (2, SHED), (1, SAW), (2, TANK)]
for zr in [-4215, -4411, -4607]:
    yard_plots(-1085, 820, 0, 0, [zr], ['riverside-works'], 700 + int(-zr), RW_MIX, label='Riverside Works')
PLACES.append({'id': nid('P'), 'name': 'Riverside Works', 'kind': 'work', 'at': [0.0, -4470.0], 'facing': 0.0})

# boatyards: sheds facing the river, their slipways and docks
def shore_z(x):
    for z in range(-4700, -5200, -4):
        if wet((x, float(z))): return float(z) + 4
    return None
by_i = 0
for x in range(-1060, 860, 130):
    zs = shore_z(x + 48.0); zs2 = shore_z(float(x)); zs3 = shore_z(x + 96.0)
    if zs is None or zs2 is None or zs3 is None: continue
    zt = max(zs, zs2, zs3) - 1.0
    P = rect_poly(x, zt + 0.5, x + 96, zt + 84)
    if not clear_ground(P, 0.4, ['riverside-works']) or occupied(P): continue
    spec = {'piece': 'industrial/shed', 'seed': seed(), 'variant': by_i % 4}
    got = place(P, (x + 48, zt + 0.5), (0.0, -1.0), spec, 18.0, -12.0)
    if not got: continue
    by_i += 1
    add_lot(P, 'warehouse', spec, got[0], got[1], name=['Riverside Boat Works', 'Tamarind Marine', 'Gulf Yacht Yard', 'Pelican Boatyard', 'Seaboard Marine Ways', 'River Bend Boats'][by_i % 6],
            note='A boatyard: the shed faces its slipway down to the river.')
    GROUND.append({'kind': 'pavement', 'poly': [pt(p) for p in rect_poly(x + 60, zt + 0.5, x + 90, zt + 17)], 'note': 'slipway apron'})
    for k in range(4): FURN.append({'kind': 'dock', 'at': [r2(x + 62 + k * 8), r2(zt - 6)], 'rot': 0.0})
    PLANT.append({'kind': 'sabal-palm', 'at': [r2(x + 4), r2(zt + 80)], 'scale': 1.0})
    PLACES.append({'id': nid('P'), 'name': LOTS[-1]['name'], 'kind': 'work', 'at': [r2(x + 75), r2(zt + 9)], 'facing': 0.0}) if by_i <= 3 else None

# ------------------------------------------------------------------ 8. what is left: marked ground (every part accounted for)
def fill_leftovers(cell=40.0):
    x0, z0, x1, z1 = SEC['bbox']; nx = int((x1 - x0) // cell) + 1; nz = int((z1 - z0) // cell) + 1
    used_k = [l for l in KLOTS if l['id'] not in DROP]
    KG = {}
    for l in used_k:
        Q = l.get('whole') or l['poly']
        for c in occ_cells(bbox(Q)): KG.setdefault(c, []).append(Q)
    free = {}
    for j in range(nz):
        for i in range(nx):
            P = rect_poly(x0 + i * cell, z0 + j * cell, x0 + (i + 1) * cell, z0 + (j + 1) * cell)
            c = cs.centroid(P)
            if not all(district_of(q) in MINE for q in P): continue
            if not clear_ground(P, 0.3) or occupied(P): continue
            bb = bbox(P)
            if any(cs.polys_overlap(P, Q) for cc in occ_cells(bb) for Q in KG.get(cc, [])): continue
            free[(i, j)] = district_of(c)
    # greedy rectangles of the same district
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
            zone = DIST[dd]['zone']
            kind = 'park' if zone == 'suburb-house' else 'lawn' if zone in ('suburb-apartment', 'fl-civic') else 'field'
            GROUND.append({'kind': kind, 'poly': [pt(p) for p in P], 'note': {'park': 'green space (verges, greenbelts and scrub between the streets kit\'s lots)', 'lawn': 'lawn and verge', 'field': 'open yard land, gravel and scrub'}[kind]})
            rr = rng(i * 7919 + j)
            area = w * h * cell * cell
            for k in range(min(12, int(area / 2500 * (0.5 if kind == 'field' else 1.2)))):
                q = (P[0][0] + rr() * (P[1][0] - P[0][0]), P[0][1] + rr() * (P[2][1] - P[0][1]))
                PLANT.append({'kind': ['live-oak', 'sabal-palm', 'pine', 'shrub'][int(rr() * 4)] if kind != 'field' else ['pine', 'shrub', 'sabal-palm'][int(rr() * 3)], 'at': pt(q), 'scale': round(0.8 + rr() * 0.5, 2)})
            n += 1
    return n
n_fill = fill_leftovers()

# ------------------------------------------------------------------ 9. bus stops and places along the arterials
for rid, step in (('ranch-road', 480), ('airport-road', 520), ('gulf-trail-north', 520), ('center-boulevard', 560)):
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; acc = 0.0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
        acc += seg
        if acc < step: continue
        acc = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (hw - 1.2)))
            if mine(q) and not wet(q) and not occupied(rect_poly(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1)):
                FURN.append({'kind': 'bus-stop', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
for nm, at, f in (('Northgate, Tamarind Avenue', (0.0, -1264.0), 0.0), ('Sapphire Shores, the Gulf Trail', (-1250.0, -3000.0), PI / 2),
                  ('Myrtle Park, Ranch Road', (3282.0, -2900.0), -PI / 2), ('Airport Road hotels', (-300.0, -2018.0), PI)):
    PLACES.append({'id': nid('P'), 'name': nm, 'kind': 'stop', 'at': [r2(at[0]), r2(at[1])], 'facing': round(f, 4)})
# a few named homes and streets as places for people and traffic
for l in LOTS[::900]:
    if l['use'] == 'house' and l.get('building'):
        b = l['building']; c = cs.centroid(l['poly']); rot = b['rot']
        PLACES.append({'id': nid('P'), 'name': 'a house in ' + DIST[district_of(c)]['name'], 'kind': 'home', 'at': pt(add((l['poly'][0][0], l['poly'][0][1]), mul((l['poly'][1][0] - l['poly'][0][0], l['poly'][1][1] - l['poly'][0][1]), 0.5))), 'facing': round(rot + PI, 4)})

# ------------------------------------------------------------------ write
for g in GROUND: g.pop('site', None) if g.get('site') is None else None
S = {'format': 'midtown-city-section', 'version': 1.1, 'id': SID, 'name': SEC['name'], 'districts': MINE,
     'author': 'section 8 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
     'note': ('The first mainland section, built on the streets kit\'s own local streets and lots (tools/sections/s08-streets-export.mjs, '
              'NET.lotsIn): every house, apartment and industrial lot whose id is in `streetsLot` is the kit\'s lot, unchanged. The '
              'format\'s `rules` cannot tie houses to those streets (both the viewer and the engine lay a jittered grid facing the '
              'nearest MAP road), so the houses are listed, each tagged with its street-lot rule (`rule`); the rules are under '
              '`ruleSources`, not `rules`, so no reader lays them out twice. Fronts on the kit\'s local streets are marked '
              '"side" (the checker only knows the map\'s roads, so a "street" front on a local street fails it). The airfield inside '
              'the fence is the airport helper\'s (one ground polygon, site "airport").'),
     'lots': LOTS, 'rules': [], 'ruleSources': RULESRC, 'landmarks': LANDMARKS, 'ground': GROUND, 'furniture': FURN, 'planting': PLANT,
     'places': PLACES, 'parking': PARKING, 'collision': COLL}
json.dump(S, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'))
from collections import Counter
bp = Counter((l['building']['spec'].get('piece') or l['building']['spec'].get('style')) for l in LOTS if l.get('building'))
print('kit lots dropped for overlapping another road\'s lot at a corner:', len(KIT_CORNER_OVERLAPS))
print('wrote', os.path.relpath(OUT, ROOT), '%.1f MB' % (os.path.getsize(OUT) / 1e6))
print('lots %d (built %d, houses %d), kit lots used %d of %d (dropped %d), ground %d (leftover fill %d), planting %d, furniture %d, places %d, parking %d'
      % (len(LOTS), sum(1 for l in LOTS if l.get('building')), house_count, len(KLOTS) - len(DROP), len(KLOTS), len(DROP), len(GROUND), n_fill, len(PLANT), len(FURN), len(PLACES), len(PARKING)))
print(dict(bp.most_common()))
