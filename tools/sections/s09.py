"""SECTION 9, MILL CREEK, LAUREL PARK AND SOUTHSIDE VILLAGE (2026-12-22): writes assets/city/sections/s09-mill-creek.json.
Stdlib only, deterministic: the same map, the same streets-kit export and these tables always write the same file.

  python -I tools/sections/s09.py                     writes the section file (it runs tools/city-streets-export.mjs
                                                      for the streets kit's local streets and lots in s09's bounds,
                                                      .claude/city-streets/<id>.streets.json, not committed)
  python -I tools/city-section.py check assets/city/sections/s09-mill-creek.json

Three suburb-house districts south of downtown, Sarasota and Bradenton in the manner of their eras, each on the streets
kit's own grid of local streets (88 m apart, a collector every ~477 m):
  Southside Village (1920s to 1960s)  bungalows, cracker cottages and postwar ranches on a fine grid; a village main street
                                      on Beneva Road (two-storey Mediterranean-revival shopfronts, a cinema, a hotel, a green,
                                      churches, the library and the post office); Mill Road's plazas; an elementary school;
                                      Cedar Creek's park in the south-east corner.
  Laurel Park (1980s and 90s)         tile-roofed ranches and stucco Mediterraneans, villas, lake estates round Laurel Lake;
                                      the high school, a church, the library branch and a fire station on Ranch Road; the
                                      Coquina Road shopping centres; retention ponds; a swim and racquet club.
  Mill Creek (2000s and 2010s)        two-storey colonials and Mediterraneans under pines, estates on paired lots, townhomes
                                      along Laurel Road; the town centre at Laurel and Beneva; plazas, a megachurch and a fire
                                      station on Bayou Road; middle and elementary schools; a sports park; the creek's greenway.
No map sites fall in these districts and no landmark of the landmarks kit stands here.

THE HOUSES are street-lot rules (format v1.2, assets/city/street-lots.js lays them out): each district is cut into cells (the
collectors and arterials in x, the mid-lines between streets in z, so a street reads as one subdivision), and each cell gets
an era of its district, never the same as its west or north neighbour. Paired-lot estates, the lake estates, the creekside
streets and the townhome rows come first. Everything built over kit lots is in `claims`.
"""
import importlib.util, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

SID = 's09-mill-creek'
PFX = 's09'
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', SID + '.json')
EXPORT = os.path.join(ROOT, '.claude', 'city-streets', SID + '.streets.json')
BAY = 6.0
PI = math.pi
MINE = ['mill-creek', 'laurel-park', 'southside']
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
cs.ensure_streets(SID, streets_only=True)
E = json.load(open(EXPORT, encoding='utf-8'))
D = cs.load_map()
IDX = cs.load_index()
SEC = next(s for s in IDX['sections'] if s['id'] == SID)
DIST = {x['id']: x for x in D['districts']}

class BandPoly:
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
WATER = {w['id']: w for w in D['water']}
for c in CREEKS:
    _b = bbox(c['line']); c['_bbw'] = [_b[0] - c['width'], _b[1] - c['width'], _b[2] + c['width'], _b[3] + c['width']]
def wet(p, pad=0.0):
    x, z = p[0], p[1]
    if any(w.inside(x, z) for w in PONDW): return True
    for c in CREEKS:
        b = c['_bbw']
        if b[0] - pad <= x <= b[2] + pad and b[1] - pad <= z <= b[3] + pad and cs.line_dist([x, z], c['line']) < c['width'] / 2 + pad: return True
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
def clear_ground(P, margin=0.4, districts=None):
    for q in samples(P):
        if road_near(q, margin) or wet(q): return False
    if districts is not None:
        if district_of(cs.centroid(P)) not in districts: return False
    return True
def height(spec): return cs.building_height(spec)

# ------------------------------------------------------------------ occupancy: every lot of this file, kept apart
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
def occupy(key, P):
    bb = bbox(P)
    for c in occ_cells(bb): OCC.setdefault(c, []).append((key, P, bb))

# ------------------------------------------------------------------ the file's parts
LOTS, GROUND, FURN, PLANT, PLACES, PARKING, COLL = [], [], [], [], [], [], []
CNT = {'L': 0, 'P': 0, 'K': 0}
def nid(k):
    CNT[k] += 1; return '%s-%s%05d' % (PFX, k, CNT[k]) if k == 'L' else '%s-%s%03d' % (PFX, k, CNT[k])
SEED = [90000]
def seed(): SEED[0] += 1; return SEED[0]
def place_at(name, kind, at, facing):
    PLACES.append({'id': nid('P'), 'name': name, 'kind': kind, 'at': pt(at), 'facing': round(facing, 4)})

def front_test(at, rot, W):
    """The checker's own test of a 'street' front: a map road or a local street within 30 m straight out of the front's middle."""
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

def add_lot(poly, use, spec=None, at=None, rot=0.0, name=None, why=None, note=None, faces=None, extra=None):
    lid = nid('L'); o = {'id': lid, 'poly': [pt(p) for p in poly], 'use': use}
    if name: o['name'] = name
    if why: o['styleOverride'] = True; o['note'] = why
    if note: o['note'] = (o.get('note', '') + ' ' + note).strip()
    if spec is not None:
        spec = dict(spec); spec['lettering'] = False
        W, _ = size_of(spec)
        ft = 'street' if front_test(at, rot, W) else 'side'
        f = list(faces) if faces else [ft, 'side', 'back', 'side']
        f[0] = ft
        spec['faces'] = f
        o['building'] = {'spec': spec, 'at': at, 'rot': rot}
    else: o['building'] = None
    if extra: o.update(extra)
    LOTS.append(o); occupy(lid, o['poly'])
    return o

def bldg_ok(R4):
    return not any(road_near(q, 0.2) for q in samples(R4, 6)) and not any(wet(q) for q in samples(R4, 6))

# ------------------------------------------------------------------ the streets kit's lots and the claims
KLOTS = [l for l in E['lots'] if l['district'] in MINE and mine(cs.centroid(l.get('whole') or l['poly']))]
DROP = set()
CLAIMS = []
def claim(P):
    CLAIMS.append([pt(p) for p in P])
    bb = bbox(P)
    for l in KLOTS:
        Q = l.get('whole') or l['poly']
        if l['id'] not in DROP and cs.bb_overlap(bb, bbox(Q), -0.05) and cs.polys_overlap(P, Q): DROP.add(l['id'])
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
HW_ART = 15.0; HW_LOC = 7.5
M_ART = HW_ART + 1.2; M_LOC = 8.1      # the clear margins from a road's centre line to a lot's edge
def edge_w(rid, z): return x_at(rid, z) - M_ART      # the west kerb-side lot edge of a north-south arterial
def edge_e(rid, z): return x_at(rid, z) + M_ART
def blk(za, zb, ma=M_LOC, mb=M_LOC): return (za + ma, zb - mb)    # a block's interior between two east-west streets

def check_free(P, what):
    if not clear_ground(P, 0.3):
        why = [(q, (road_near(q, 0.3) or {}).get('id'), wet(q)) for q in samples(P) if road_near(q, 0.3) or wet(q)][:2]
        print('  (not clear ground: %s %s)' % (what, why)); return False
    if occupied(P): print('  (occupied: %s)' % what); return False
    return True

# ------------------------------------------------------------------ building rows: a rectangle cut into lots along its front
FACE = {'N': (0.0, -1.0), 'S': (0.0, 1.0), 'W': (-1.0, 0.0), 'E': (1.0, 0.0)}
def front_of(R, face):
    x0, z0, x1, z1 = R
    return {'N': ((x0, z0), (x1, z0)), 'S': ((x1, z1), (x0, z1)), 'W': ((x0, z1), (x0, z0)), 'E': ((x1, z0), (x1, z1))}[face]
def sub_rect(R, face, a, b):
    """The part of rectangle R from a to b metres along its front (measured from the front's start corner)."""
    x0, z0, x1, z1 = R
    if face == 'N': return (x0 + a, z0, x0 + b, z1)
    if face == 'S': return (x1 - b, z0, x1 - a, z1)
    if face == 'W': return (x0, z1 - b, x1, z1 - a)
    return (x0, z0 + a, x1, z0 + b)
def depth_of(R, face): return (R[3] - R[1]) if face in 'NS' else (R[2] - R[0])
def length_of(R, face): return (R[2] - R[0]) if face in 'NS' else (R[3] - R[1])

def lot_with(R, face, it, row_faces=None):
    """One lot (rectangle R) fronting `face`: the building `it['spec']` set back `it['sb']`, car park in front or behind."""
    P = rect_poly(*R); nf = FACE[face]; F0, F1 = front_of(R, face); fmid = ((F0[0] + F1[0]) / 2, (F0[1] + F1[1]) / 2)
    spec = it.get('spec'); use = it.get('use', 'shop')
    if spec is None:
        o = add_lot(P, use, name=it.get('name'), why=None, note=it.get('note'))
        return o, None
    spec = dict(spec); spec.setdefault('seed', seed())
    W, Dp = size_of(spec); dep = depth_of(R, face)
    sb = it.get('sb')
    if sb is None: sb = max(2.0, dep - Dp - 4.0)
    sb = min(sb, dep - Dp - 0.5)
    got = place(P, fmid, nf, spec, sb, it.get('lat', 0.0))
    if not got or not bldg_ok(got[2]):
        print('  (no fit: %s %s)' % (it.get('name') or spec.get('style') or spec.get('piece'), [round(v) for v in R])); return None, None
    at, rot, R4 = got
    o = add_lot(P, use, spec, at, rot, name=it.get('name'), why=it.get('why'), note=it.get('note'), faces=row_faces)
    if it.get('name') and it.get('place', True):
        place_at(it['name'], it.get('pkind', 'shop' if use in ('shop', 'mixed', 'petrol') else 'restaurant' if use == 'restaurant' else 'civic' if use in ('civic', 'school', 'church') else 'work'),
                 add(fmid, mul(nf, -0.8)), rot_of((-nf[0], -nf[1])))
    u = norm(sub(F1, F0)); L = length_of(R, face)
    park = it.get('park', 'front' if sb > 14 else ('rear' if dep - sb - Dp > 14 else None))
    if park == 'front' and sb > 10:
        A = add(F0, mul(u, 2)); B = add(F1, mul(u, -2)); K = [A, B, add(B, mul(nf, -(sb - 2))), add(A, mul(nf, -(sb - 2)))]
        K = [add(p, mul(nf, -1.0)) for p in K]
        PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in K], 'spaces': int((L - 4) * (sb - 3) / 28), 'entrance': pt(add(fmid, mul(nf, -0.8))), 'lot': o['id']})
        if it.get('islands', True):
            n = max(1, int(L / 34))
            for k in range(n + 1):
                q = add(add(F0, mul(u, 4 + (L - 8) * k / n)), mul(nf, -(sb / 2)))
                PLANT.append({'kind': it.get('palm', 'sabal-palm' if k % 2 else 'royal-palm'), 'at': pt(q), 'scale': 1.0})
            for k in range(max(2, int(L / 40)) + 1):
                q = add(add(F0, mul(u, 3 + (L - 6) * k / max(2, int(L / 40)))), mul(nf, -2.5))
                FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': round(rot, 4)})
        if it.get('pylon', True) and it.get('name'):
            FURN.append({'kind': 'sign', 'at': pt(add(add(F0, mul(u, 3)), mul(nf, -1.2))), 'rot': round(rot, 4), 'note': 'the pylon sign of %s (an anchor for the signs kit)' % it['name']})
    elif park == 'rear':
        back = sb + Dp + 2
        if dep - back > 8:
            A = add(F0, mul(u, 1.5)); B = add(F1, mul(u, -1.5))
            K = [add(A, mul(nf, -back)), add(B, mul(nf, -back)), add(B, mul(nf, -(dep - 1.0))), add(A, mul(nf, -(dep - 1.0)))]
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in K], 'spaces': int((L - 3) * (dep - back - 1) / 28), 'entrance': pt(K[0]), 'lot': o['id'], 'note': 'behind the building'})
    return o, R4

def row(R, face, items, gap=0.3, start=0.0, end_pad=0.0, party=False, claim_it=True, what='row'):
    """Lots side by side along the front of rectangle R. Each item: spec, use, name, why, sb, lw (lot width, default the
    building's width + 2 x pad), pad. The space left over is shared out among the lots."""
    if claim_it:
        if not check_free(rect_poly(*R), what): return []
        claim(rect_poly(*R))
    L = length_of(R, face) - start - end_pad
    widths = []
    for it in items:
        if it.get('lw'): widths.append(it['lw'])
        elif it.get('spec'): widths.append(size_of(it['spec'])[0] + 2 * it.get('pad', 1.0))
        else: widths.append(it.get('min', 20.0))
    tot = sum(widths) + gap * (len(items) - 1)
    while tot > L + 1e-6 and items:
        print('  (row too long, dropped the last of %s)' % what); items = items[:-1]; widths = widths[:-1]; tot = sum(widths) + gap * (len(items) - 1)
    extra = (L - tot) / max(1, len(items))
    out = []; a = start
    for k, (it, w) in enumerate(zip(items, widths)):
        b = a + w + extra
        Rk = sub_rect(R, face, a, b)
        rf = None
        if party:
            rf = ['street', 'party' if k > 0 else 'side', 'back', 'party' if k < len(items) - 1 else 'side']
            # (the kit's local x runs from each row's start corner, so faces[1] is always the side toward the row's start)
        o, R4 = lot_with(Rk, face, it, rf)
        if o: out.append(o)
        a = b + gap
    return out

# ------------------------------------------------------------------ the local streets
def ew_streets(district):
    zs = {}
    for r in E['roads']:
        if r['local'] and r['district'] == district and abs(r['line'][0][1] - r['line'][-1][1]) < 1:
            zs.setdefault(round(r['line'][0][1], 3), []).append((min(r['line'][0][0], r['line'][-1][0]), max(r['line'][0][0], r['line'][-1][0]), r['name']))
    return zs
EW = {d: ew_streets(d) for d in MINE}
def zs_of(d): return sorted(EW[d].keys())
def st_z(d, name):
    for z, segs in EW[d].items():
        for a, b, n in segs:
            if n == name: return z
    raise KeyError(name)
def ns_x(d, name):
    for r in E['roads']:
        if r['local'] and r['district'] == d and r['name'] == name and abs(r['line'][0][0] - r['line'][-1][0]) < 1: return r['line'][0][0]
    raise KeyError(name)

# shared names: invented, no real brands
SV, LP, MC = 'southside', 'laurel-park', 'mill-creek'
WHY_SHOP = {SV: 'Southside Village is suburb-house; its main street and the Mill Road corners carry shops (Mediterranean revival, the 1950s and the plazas), a pattern the zone list leaves out.',
            LP: 'Laurel Park is suburb-house; its arterial corners carry the shopping plazas and petrol stations of a Florida suburb, a pattern the zone list leaves out.',
            MC: 'Mill Creek is suburb-house; its arterial corners carry the town centre, the plazas and petrol stations of a Florida suburb, a pattern the zone list leaves out.'}
WHY_CIVIC = 'A public building (school, library, fire station, post office) in a suburb: the civic style is made for fl-civic.'
WHY_CHURCH = 'A church in a suburb (the style is made for the civic zones).'
WHY_MODERN = 'A Sarasota-School modern building in a suburb (modern is made for civic, strip, apartment and waterfront zones).'

def medrev(w, d, st, top=None, r=None, **k):
    s = {'style': 'medrev', 'w': w, 'd': d, 'storeys': st, 'seed': seed(), 'variant': int((r() if r else 0.3) * 5)}
    if top: s['top'] = top
    s.update(k); return s
def modern(w, d, st, r=None, **k):
    s = {'style': 'modern', 'w': w, 'd': d, 'storeys': st, 'seed': seed(), 'variant': int((r() if r else 0.5) * 4)}; s.update(k); return s
def strip(w, d, st=1, r=None, **k):
    s = {'style': 'strip', 'w': w, 'd': d, 'storeys': st, 'seed': seed(), 'variant': int((r() if r else 0.2) * 4)}; s.update(k); return s
def civic(w, d, st, **k):
    s = {'style': 'civic', 'w': w, 'd': d, 'storeys': st, 'seed': seed(), 'variant': k.pop('variant', 1)}; s.update(k); return s
def piece(p, r=None, **k):
    s = {'piece': p, 'seed': seed(), 'variant': int((r() if r else 0.4) * 5)}; s.update(k); return s

def park_lot(R, name, note, kind='park', trees=('live-oak', 'sabal-palm'), ntrees=None, benches=4, extra_furn=None, r=None, place_kind='park', claim_it=True, what=None):
    P = rect_poly(*R)
    if claim_it:
        if not check_free(P, what or name): return None
        claim(P)
    o = add_lot(P, 'other', name=name, note=note)
    if kind: GROUND.append({'kind': kind, 'poly': [pt(p) for p in P], 'note': note})
    r = r or rng(hstr(name))
    x0, z0, x1, z1 = R; A = (x1 - x0) * (z1 - z0)
    n = ntrees if ntrees is not None else max(3, int(A / 450))
    for k in range(n):
        q = (x0 + 3 + r() * (x1 - x0 - 6), z0 + 3 + r() * (z1 - z0 - 6))
        PLANT.append({'kind': trees[int(r() * len(trees))], 'at': pt(q), 'scale': round(0.85 + r() * 0.4, 2)})
    for k in range(benches):
        q = (x0 + 4 + (x1 - x0 - 8) * (k + 0.5) / benches, z0 + 2.5)
        FURN.append({'kind': 'bench', 'at': pt(q), 'rot': PI})
    for f in extra_furn or []: FURN.append(f)
    if name: place_at(name, place_kind, ((x0 + x1) / 2, z0 + 1.5), 0.0)
    return o

print('southside village')
# ====================================================================================================== SOUTHSIDE VILLAGE
r = rng(9001)
BEN_SV = 311.6
assert abs(x_at('beneva-road', 1500) - BEN_SV) < 0.5
ZS = zs_of(SV)                                                        # 920, 1008, ... 2944
z_hib = 866.0 + M_ART                                                 # Hibiscus Avenue's south lot edge
WX0, WX1 = 226.3, BEN_SV - M_ART                                      # the main street's west parcels (two kit lots deep + the verge)
EX0, EX1 = BEN_SV + M_ART, 386.8                                      # the east parcels
MS_WX0, MS_EX1 = 250.3, 362.8                                          # the main street's own parcels: one kit lot deep (the houses behind stay)
def mainstreet_items(r, L, n_special=None):
    """Two-storey shopfronts of the 1920s with 1950s infill: widths in bays until the block side is full."""
    items = []; used = 0.0
    while True:
        maxb = int((L - 2 - used - 0.3 - 0.4) // BAY)
        if maxb < 2: break
        b = min(pick_w(r, [(3, 3), (3, 4), (2, 5), (2, 6), (1, 2)]), maxb)
        k = pick_w(r, [(6, 'medrev'), (2, 'modern'), (1, 'strip')])
        if k == 'strip' and b < 3: k = 'medrev'
        if k == 'medrev': sp = medrev(b, pick_w(r, [(2, 4), (1, 5)]), pick_w(r, [(5, 2), (1, 3), (1, 1)]), top=pick_w(r, [(2, 'mission'), (2, 'eave'), (2, 'coping'), (1, None)]), r=r)
        elif k == 'modern': sp = modern(b, 4, pick_w(r, [(2, 1), (1, 2)]), r=r)
        else: sp = strip(b, 4, 1, r=r)
        items.append({'spec': sp, 'use': pick_w(r, [(5, 'shop'), (3, 'restaurant'), (2, 'mixed'), (1, 'office')]), 'sb': 1.5, 'pad': 0.2, 'park': 'rear', 'why': WHY_SHOP[SV]})
        used += b * BAY + 0.4 + 0.3
    return items
MS_SPECIAL = {   # (block's north street, side) -> the special buildings of the main street
    (920.075, 'W'): [{'spec': medrev(6, 5, 3, top='coping', corner='square'), 'use': 'hotel', 'name': 'Hotel Beneva', 'sb': 1.5, 'pad': 0.2, 'park': 'rear', 'why': 'The village\'s 1926 hotel, three storeys of Mediterranean revival (made for the civic and resort zones; Southside is suburb-house).'}],
    (1096.075, 'W'): [{'spec': medrev(5, 6, 2, top='mission', crown='crown/campanile'), 'use': 'theatre-front', 'name': 'The Village Picture House', 'sb': 1.5, 'pad': 0.2, 'park': 'rear', 'pkind': 'landmark', 'why': 'The village cinema of 1928, a Mission-revival front with a bell tower (medrev is made for the civic zones).'}],
    (1184.075, 'W'): [{'spec': civic(4, 4, 2, top='attic'), 'use': 'office', 'name': 'Southside Savings and Loan', 'sb': 3.0, 'pad': 0.2, 'park': 'rear', 'why': 'The village bank of the 1920s in the civic style (made for fl-civic).'}],
    (1008.075, 'E'): [{'spec': modern(5, 4, 1, variant=2), 'use': 'shop', 'name': 'Tanager Hardware', 'sb': 1.5, 'pad': 0.2, 'park': 'rear', 'why': WHY_SHOP[SV]}],
}
for zn in (920.075, 1008.075, 1096.075, 1184.075):
    zs_ = ZS[ZS.index(zn) + 1]; za, zb = blk(zn, zs_)
    for side, (x0, x1) in (('W', (MS_WX0, WX1)), ('E', (EX0, MS_EX1))):
        R = (x0, za, x1, zb); face = 'E' if side == 'W' else 'W'
        sp = MS_SPECIAL.get((zn, side), [])
        L = zb - za - sum(size_of(i['spec'])[0] + 0.7 for i in sp)
        items = mainstreet_items(rng(hstr('ms%g%s' % (zn, side))), L)
        k = int(r() * (len(items) + 1)); items = items[:k] + sp + items[k:]
        row(R, face, items, gap=0.3, start=1.0, end_pad=1.0, party=True, what='main street %g %s' % (zn, side))
        # the sidewalk: royal palms and lamps along the kerb
        xk = x1 - 1.5 if side == 'W' else x0 + 1.5
        for k in range(4):
            zq = za + 6 + (zb - za - 12) * k / 3
            FURN.append({'kind': 'streetlight', 'at': [r2(xk), r2(zq)], 'rot': round(-PI / 2 if side == 'W' else PI / 2, 4)})
        for k in range(3):
            zq = za + 14 + (zb - za - 28) * k / 2
            PLANT.append({'kind': 'royal-palm', 'at': [r2(xk + (0.6 if side == 'E' else -0.6)), r2(zq)], 'scale': 1.1})
        FURN.append({'kind': 'bench', 'at': [r2(xk), r2((za + zb) / 2)], 'rot': round(-PI / 2 if side == 'W' else PI / 2, 4)})
place_at('Southside Village main street (Beneva Road)', 'shop', (BEN_SV + 17.0, 1140.0), -PI / 2)
# Hibiscus Avenue corners: a 1930s service station and a bank
za, zb = z_hib, 920.075 - M_LOC
row((WX0 - 13.0, za, WX1, zb), 'E', [{'spec': piece('commercial/gas-station', r, variant=1), 'use': 'petrol', 'name': 'Hibiscus Service Station', 'sb': 6.0, 'park': None, 'why': WHY_SHOP[SV]}], what='hibiscus gas')
row((EX0, za, EX1, zb), 'W', [{'spec': modern(4, 3, 1, variant=1), 'use': 'restaurant', 'name': 'The Hibiscus Diner', 'sb': 4.0, 'park': 'rear', 'why': WHY_SHOP[SV]}], what='hibiscus diner')
# the civic blocks of the village
z1272, z1360, z1448, z1536 = 1272.075, 1360.075, 1448.075, 1536.075
za, zb = blk(z1272, z1360)
park_lot((EX0, za, EX1, zb), 'Southside Village Green', 'The village green: a bandstand, oaks and palms, benches round the edge.', kind='park', trees=('live-oak', 'live-oak', 'royal-palm', 'sabal-palm'), ntrees=14, benches=5,
         extra_furn=[{'kind': 'other', 'at': [r2((EX0 + EX1) / 2), r2((za + zb) / 2)], 'rot': PI / 2, 'note': 'the bandstand (an octagonal gazebo)'},
                     {'kind': 'fountain', 'at': [r2(EX0 + 8), r2((za + zb) / 2)], 'rot': 0.0}])
row((WX0, za, WX1, zb), 'E', [{'spec': medrev(4, 8, 2, top='mission', crown='crown/campanile', variant=0), 'use': 'church', 'name': 'Church of the Good Shepherd', 'sb': 9.0, 'park': 'rear', 'why': WHY_CHURCH + ' A Mission-revival parish church of 1925 facing the green.'},
                              {'spec': medrev(3, 3, 1, top='eave', variant=0), 'use': 'church', 'name': 'Good Shepherd parish hall', 'sb': 6.0, 'park': None, 'why': WHY_CHURCH, 'place': False}], what='good shepherd')
za, zb = blk(z1360, z1448)
row((EX0, za, EX1, zb), 'W', [{'spec': civic(6, 4, 2, top='attic', variant=0), 'use': 'civic', 'name': 'Southside Branch Library', 'sb': 7.0, 'park': 'rear', 'why': WHY_CIVIC},
                              {'spec': civic(4, 4, 1, top='balustrade', variant=2), 'use': 'civic', 'name': 'Southside Post Office', 'sb': 5.0, 'park': 'rear', 'why': WHY_CIVIC}], what='library')
row((WX0, za, WX1, zb), 'E', [{'spec': modern(9, 4, 1, variant=1), 'use': 'civic', 'name': 'Southside Community Center', 'sb': 5.0, 'park': 'rear', 'why': WHY_MODERN + ' The 1958 community centre.'}], what='community center')
za, zb = blk(z1448, z1536)
row((WX0, za, WX1, zb), 'E', [{'spec': piece('commercial/motel', r, variant=3), 'use': 'motel', 'name': 'Beneva Motor Court', 'sb': 16.0, 'why': 'A 1950s motor court on Beneva Road (the motel piece is made for the strip and waterfront zones; Southside is suburb-house).'}], what='motor court')
row((EX0, za, MS_EX1, zb), 'W', mainstreet_items(rng(9010), zb - za - 2), start=1.0, end_pad=1.0, party=True, what='main street 1448 E')
za, zb = blk(1624.075, 1712.075)
row((EX0, za, EX1, zb), 'W', [{'spec': medrev(5, 8, 2, top='mission', crown='crown/campanile', variant=3), 'use': 'church', 'name': 'St. Agnes Church', 'sb': 8.0, 'park': 'rear', 'why': WHY_CHURCH + ' The Catholic parish church of 1931.'},
                              {'spec': medrev(3, 3, 2, top='eave', variant=3), 'use': 'school', 'name': 'St. Agnes School', 'sb': 5.0, 'park': None, 'why': WHY_CHURCH}], what='st agnes')
za, zb = blk(1712.075, 1800.075)
row((WX0, za, WX1, zb), 'E', [{'spec': civic(5, 4, 2, top='attic', variant=2), 'use': 'civic', 'name': 'Fire Station No. 6', 'sb': 12.0, 'park': None, 'why': WHY_CIVIC + ' The apron in front is the engine bay\'s.'}], what='fire 6')
GROUND.append({'kind': 'pavement', 'poly': [pt(p) for p in rect_poly(WX1 - 12.0, za + 8, WX1 - 0.5, zb - 8)], 'note': 'the fire station\'s apron'})
za, zb = blk(1800.075, 1888.075)
row((EX0, za, EX1, zb), 'W', [{'spec': strip(8, 4, 1, variant=2, top='mansard'), 'use': 'shop', 'name': 'Beneva Feed and Hardware', 'sb': 16.0, 'why': WHY_SHOP[SV]}], what='feed')
# Mill Road: the village's plazas at Beneva and at Orange Boulevard
Z_MILL = 2000.0
zN0, zN1 = 1888.075 + M_LOC, Z_MILL - M_ART
zS0, zS1 = Z_MILL + M_ART, 2064.075 - M_LOC
XCY = 205.0 + M_LOC
XMG0 = 682.5 - M_LOC
row((XCY, zN0, WX1, zN1), 'S', [{'spec': piece('commercial/gas-station', r, variant=2), 'use': 'petrol', 'name': 'Mill Road Fuel', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[SV]}], what='mill gas')
row((EX0, zN0, XMG0, zN1), 'S', [{'spec': strip(17, 4, 1, variant=1, top='mansard'), 'use': 'shop', 'name': 'Southside Shopping Center', 'why': WHY_SHOP[SV]},
                                 {'spec': modern(4, 3, 1, variant=3), 'use': 'office', 'name': 'Gulf Coast Credit Union', 'sb': 24.0, 'why': WHY_SHOP[SV]},
                                 {'spec': piece('commercial/outparcel', r, variant=0), 'use': 'restaurant', 'name': 'Pelican Pizza', 'sb': 20.0, 'why': WHY_SHOP[SV]}], what='southside sc')
row((XCY, zS0, WX1, zS1), 'N', [{'spec': piece('commercial/outparcel', r, variant=2), 'use': 'restaurant', 'name': 'Mill Road Diner', 'sb': 9.0, 'why': WHY_SHOP[SV]}], what='mill diner')
row((EX0, zS0, XMG0, zS1), 'N', [{'spec': strip(8, 3, 1, variant=3), 'use': 'shop', 'name': 'Beneva Corners', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[SV]},
                                 {'spec': piece('commercial/outparcel', r, variant=4), 'use': 'restaurant', 'name': 'Taco Lagoon', 'sb': 9.0, 'why': WHY_SHOP[SV]},
                                 {'spec': modern(5, 3, 1, variant=0), 'use': 'shop', 'name': 'Southside Pharmacy', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[SV]},
                                 {'spec': strip(6, 3, 1, variant=0), 'use': 'shop', 'name': 'Suds and Duds Laundromat', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[SV]}], what='beneva corners')
XLO = 1160.0 + M_LOC; XOR_W = 1637.5 - M_ART
row((XLO, zN0, XOR_W, zN1), 'S', [{'spec': strip(10, 6, 1, variant=2), 'use': 'shop', 'name': 'Orange Grove Plaza', 'why': WHY_SHOP[SV] + ' The supermarket.'},
                                  {'spec': strip(16, 3, 1, variant=0, top='mansard'), 'use': 'shop', 'name': 'Orange Grove Plaza shops', 'why': WHY_SHOP[SV], 'place': False},
                                  {'spec': piece('commercial/gas-station', r, variant=4), 'use': 'petrol', 'name': 'Orange and Mill Gas', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[SV]}], what='orange grove')
row((XLO, zS0, XOR_W, zS1), 'N', [{'spec': piece('commercial/outparcel', r, variant=1), 'use': 'restaurant', 'name': 'Grouper Grill', 'sb': 9.0, 'why': WHY_SHOP[SV]},
                                  {'spec': strip(7, 3, 1, variant=1), 'use': 'shop', 'name': 'Mill Road Auto Parts', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[SV]},
                                  {'spec': modern(4, 3, 1, variant=2), 'use': 'office', 'name': 'Southside Animal Clinic', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[SV]},
                                  {'spec': piece('commercial/outparcel', r, variant=3), 'use': 'restaurant', 'name': 'Key Lime Donuts', 'sb': 9.0, 'why': WHY_SHOP[SV]}], what='orange mill S')
# Southside Elementary: the building on Ibis Court, its fields across Osprey Lane
XMG1 = 682.5 + M_LOC; XLO0 = 1160.0 - M_LOC
za, zb = blk(2152.075, 2240.075)
row((XMG1, za, XLO0, zb), 'N', [{'spec': civic(14, 4, 2, top='attic', variant=1), 'use': 'school', 'name': 'Southside Elementary School', 'sb': 14.0, 'why': WHY_CIVIC + ' A 1950s elementary school.', 'pkind': 'civic', 'palm': 'live-oak'},
                                {'spec': modern(6, 3, 1, variant=1), 'use': 'school', 'name': 'Southside Elementary cafeteria', 'sb': 10.0, 'park': None, 'why': WHY_MODERN, 'place': False}], what='sv elementary')
za, zb = blk(2240.075, 2328.075)
park_lot((XMG1, za, XLO0, zb), 'Southside Elementary playing fields', 'The school\'s ball field, a playground and a basketball court.', kind='field', trees=('live-oak', 'live-oak'), ntrees=6, benches=3, place_kind='park')
# pocket parks and Cedar Creek Park
def pocket(d, z_street, side, x0, n, name, trees, r):
    """n kit lots on one side of a street become a little park (a playground, benches, shade trees)."""
    zf = z_street + (8.0 if side > 0 else -8.0); zb = z_street + side * (7.7 + 35.8)
    R = (x0 + 0.3, min(zf, zb), x0 + n * 24 - 0.3, max(zf, zb))
    return park_lot(R, name, 'A neighbourhood park in place of %d lots: a playground, benches, shade trees.' % n, trees=trees, ntrees=5 + n, benches=2, r=r,
                    extra_furn=[{'kind': 'other', 'at': [r2((R[0] + R[2]) / 2), r2((R[1] + R[3]) / 2)], 'rot': 0.0, 'note': 'playground'}])
def lot_x0(d, z_street, side, x_target):
    """The west edge of the kit lot on a street side that holds x_target (so a pocket of lots lines up with the kit's)."""
    best = None
    for l in KLOTS:
        if l['district'] != d or l['kind'] != 'house': continue
        P = l['poly']; xs = [p[0] for p in P]; zs = [p[1] for p in P]
        if abs(l['front']['z'] - (z_street + (7.7 if side > 0 else -7.7))) > 0.6: continue
        if min(xs) - 0.1 <= x_target <= max(xs) + 0.1:
            best = min(xs); break
    return best
for (nm, zst, side, xt, n) in (('Tanager Park', 1008.075, 1, -560.0, 4), ('Poinciana Park', 2680.075, 1, 420.0, 3), ('Pelican Park', 1800.075, -1, 890.0, 4)):
    x0 = lot_x0(SV, zst, side, xt)
    if x0 is None: print('  (no lot for %s)' % nm); continue
    pocket(SV, zst, side, x0, n, nm, ('live-oak', 'live-oak', 'sabal-palm'), rng(hstr(nm)))
place_at('Cedar Creek Park', 'park', (1300.0, 2700.0), 0.0)
# Bethel church south of Mill Road
za, zb = blk(2416.075, 2504.075)
row((WX0, za, WX1, zb), 'E', [{'spec': civic(4, 6, 1, top='balustrade', variant=0), 'use': 'church', 'name': 'Bethel A.M.E. Church', 'sb': 10.0, 'park': 'rear', 'why': WHY_CHURCH + ' A brick church of 1949 in the civic style.'}], what='bethel')
za, zb = blk(2856.075, 2944.075)
row((EX0, za, EX1, zb), 'W', [{'spec': modern(6, 4, 1, variant=0), 'use': 'office', 'name': 'Southside Medical Clinic', 'sb': 18.0, 'why': WHY_MODERN}], what='sv clinic')

print('laurel park')
# ====================================================================================================== LAUREL PARK
r = rng(9002)
Z_COQ = 3600.0
cN0, cN1 = 3492.075 + M_LOC, Z_COQ - M_ART
cS0, cS1 = Z_COQ + M_ART, 3668.075 - M_LOC
XSP = 3068.75 + M_LOC; XWG = 3545.833 - M_LOC
rx = x_at('ranch-road', Z_COQ)
row((XSP, cN0, rx - M_ART, cN1), 'S', [{'spec': strip(16, 5, 1, variant=3, top='mansard'), 'use': 'shop', 'name': 'Laurel Park Commons', 'why': WHY_SHOP[LP] + ' The supermarket-anchored plaza.'},
                                       {'spec': piece('commercial/gas-station', r, variant=0), 'use': 'petrol', 'name': 'Coquina Fuel Stop', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[LP]}], what='lp commons')
row((rx + M_ART, cN0, XWG, cN1), 'S', [{'spec': piece('commercial/outparcel', r, variant=2), 'use': 'office', 'name': 'Laurel Park Savings Bank', 'sb': 30.0, 'why': WHY_SHOP[LP]},
                                       {'spec': strip(18, 4, 1, variant=0), 'use': 'shop', 'name': 'Coquina Crossing', 'why': WHY_SHOP[LP]},
                                       {'spec': piece('commercial/outparcel', r, variant=0), 'use': 'restaurant', 'name': 'Snapper\'s Seafood Grill', 'sb': 30.0, 'why': WHY_SHOP[LP]}], what='coquina crossing')
row((XSP, cS0, rx - M_ART, cS1), 'N', [{'spec': piece('commercial/outparcel', r, variant=4), 'use': 'restaurant', 'name': 'Burger Bayou', 'sb': 9.0, 'why': WHY_SHOP[LP]},
                                       {'spec': strip(6, 3, 1, variant=1), 'use': 'shop', 'name': 'Laurel Tire and Lube', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[LP]},
                                       {'spec': modern(5, 3, 1, variant=1), 'use': 'school', 'name': 'Little Pelicans Day School', 'sb': 9.0, 'park': None, 'why': WHY_MODERN}], what='coq SW')
row((rx + M_ART, cS0, XWG, cS1), 'N', [{'spec': piece('commercial/gas-station', r, variant=3), 'use': 'petrol', 'name': 'Ranch Road Gas', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[LP]},
                                       {'spec': modern(6, 3, 1, variant=2), 'use': 'shop', 'name': 'Coquina Drugs', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[LP]},
                                       {'spec': strip(5, 3, 1, variant=2), 'use': 'shop', 'name': 'Sparkle Car Wash', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[LP]}], what='coq SE')
XOR_E = 1637.5 + M_ART; XHK = 2114.583 - M_LOC
row((XOR_E, cN0, XHK, cN1), 'S', [{'spec': piece('commercial/gas-station', r, variant=1), 'use': 'petrol', 'name': 'Orange Blossom Gas', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[LP]},
                                  {'spec': strip(14, 4, 1, variant=1), 'use': 'shop', 'name': 'Orange Blossom Plaza', 'why': WHY_SHOP[LP]},
                                  {'spec': piece('commercial/outparcel', r, variant=3), 'use': 'restaurant', 'name': 'The Grove Cafe', 'sb': 28.0, 'why': WHY_SHOP[LP]}], what='orange blossom')
row((XOR_E, cS0, XHK, cS1), 'N', [{'spec': modern(5, 3, 2, variant=3), 'use': 'office', 'name': 'Coquina Professional Center', 'sb': 9.0, 'park': None, 'why': WHY_MODERN},
                                  {'spec': piece('commercial/outparcel', r, variant=1), 'use': 'restaurant', 'name': 'Mango Tango Cantina', 'sb': 9.0, 'why': WHY_SHOP[LP]},
                                  {'spec': strip(8, 3, 1, variant=3), 'use': 'shop', 'name': 'Laurel Square', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[LP]}], what='orange coq S')
# Laurel Park High School on Ranch Road (west side), five blocks from Live Oak Lane
HS = [3932.075, 4020.075, 4108.075, 4196.075, 4284.075, 4372.075]
for k in range(5):
    za, zb = blk(HS[k], HS[k + 1]); rxk = x_at('ranch-road', (za + zb) / 2) - M_ART
    R = (XSP, za, rxk, zb)
    if k == 0:
        row(R, 'E', [{'spec': civic(11, 7, 2, top='attic', variant=0), 'use': 'school', 'name': 'Laurel Park High School', 'sb': 36.0, 'why': WHY_CIVIC + ' The 1987 high school.', 'pylon': True, 'palm': 'royal-palm'}], what='hs main', claim_it=True)
    elif k == 1:
        Ra = (XSP, za, XSP + 82.0, zb); Rb = (XSP + 82.3, za, rxk, zb)
        if check_free(rect_poly(*R), 'hs gym'):
            claim(rect_poly(*R))
            lot_with(Rb, 'E', {'spec': civic(8, 6, 2, top='balustrade', variant=1), 'use': 'school', 'name': 'Laurel Park High gymnasium', 'sb': 22.0, 'why': WHY_CIVIC})
            lot_with(Ra, 'N', {'spec': modern(9, 5, 2, variant=1), 'use': 'school', 'name': 'Laurel Park High performing arts', 'sb': 8.0, 'park': None, 'why': WHY_MODERN})
    elif k == 2:
        o = park_lot(R, 'Laurel Park High stadium', 'The football field and its bleachers.', kind=None, trees=('sabal-palm',), ntrees=0, benches=0, place_kind='park')
        if o:
            cx = (R[0] + R[2]) / 2; F = rect_poly(cx - 55, za + 6, cx + 55, za + 55)
            GROUND.append({'kind': 'field', 'poly': [pt(p) for p in F], 'note': 'football field'})
            GROUND.append({'kind': 'track', 'poly': [pt(p) for p in rect_poly(cx - 62, za + 2, cx + 62, za + 5.5)], 'note': 'running lanes along the field'})
            sp = modern(12, 2, 1, variant=0); W, Dp = size_of(sp)
            got = place(R and rect_poly(*R), (cx, zb), (0.0, 1.0), sp, 2.0)
            st = add_lot(rect_poly(cx - 37, za + 57, cx + 37, zb), 'stadium', sp, got[0], got[1], name='Laurel Park High bleachers', why=WHY_MODERN + ' The home stands.')
            for q in ((cx - 58, za + 4), (cx + 58, za + 4), (cx - 58, za + 57), (cx + 58, za + 57)): FURN.append({'kind': 'streetlight', 'at': pt(q), 'rot': 0.0, 'note': 'stadium light'})
            # (the bleachers' lot lies inside the stadium lot: a lot of its own would overlap it; it is listed and the stadium lot shrinks)
    elif k == 3:
        park_lot(R, 'Laurel Park High ball fields', 'Baseball and softball diamonds.', kind='field', trees=('sabal-palm', 'live-oak'), ntrees=6, benches=4, place_kind='park')
    else:
        if check_free(rect_poly(*R), 'hs parking'):
            claim(rect_poly(*R))
            o = add_lot(rect_poly(*R), 'school', name='Laurel Park High student car park and courts')
            K = rect_poly(R[2] - 110, za + 2, R[2] - 2, zb - 2)
            PARKING.append({'id': nid('K'), 'kind': 'lot', 'poly': [pt(p) for p in K], 'spaces': 260, 'entrance': [r2(R[2] - 0.8), r2((za + zb) / 2)], 'lot': o['id']})
            GROUND.append({'kind': 'pavement', 'poly': [pt(p) for p in rect_poly(R[0] + 4, za + 4, R[2] - 116, zb - 4)], 'note': 'tennis courts'})
            for k2 in range(6): FURN.append({'kind': 'fence', 'at': [r2(R[0] + 4 + k2 * 12), r2(za + 3)], 'rot': 0.0, 'note': 'court fence post'})
# the stadium: the bleachers have their own lot, so cut the stadium lot round them (replace it by two lots)
for i, o in enumerate(LOTS):
    if o.get('name') == 'Laurel Park High stadium':
        x0, z0 = o['poly'][0]; x1, z1 = o['poly'][2]
        st = next(l for l in LOTS if l.get('name') == 'Laurel Park High bleachers'); sx0, sz0 = st['poly'][0]; sx1, sz1 = st['poly'][2]
        o['poly'] = [pt(p) for p in [[x0, z0], [x1, z0], [x1, z1], [sx1 + 0.2, z1], [sx1 + 0.2, sz0 - 0.2], [sx0 - 0.2, sz0 - 0.2], [sx0 - 0.2, z1], [x0, z1]]]
        break
# Ranch Road's east side opposite the school
for k, it in enumerate([
        {'spec': modern(8, 6, 2, variant=2), 'use': 'church', 'name': 'Laurel Park Community Church', 'sb': 34.0, 'why': WHY_MODERN + ' A 1980s church.'},
        {'spec': modern(7, 4, 1, variant=1), 'use': 'civic', 'name': 'Laurel Park Branch Library', 'sb': 26.0, 'why': WHY_MODERN},
        {'spec': civic(5, 4, 2, top='attic', variant=2), 'use': 'civic', 'name': 'Fire Station No. 14', 'sb': 13.0, 'park': None, 'why': WHY_CIVIC},
        {'spec': modern(8, 4, 2, variant=0), 'use': 'office', 'name': 'Laurel Park Medical Plaza', 'sb': 30.0, 'why': WHY_MODERN}]):
    za, zb = blk(HS[k + 1], HS[k + 2]); rxk = x_at('ranch-road', (za + zb) / 2) + M_ART
    row((rxk, za, XWG, zb), 'W', [it], what=it['name'])
# Laurel Park Elementary and the swim club
XHK1 = 2114.583 + M_LOC; XPN0 = 2591.667 - M_LOC
za, zb = blk(5956.075, 6044.075)
row((XHK1, za, XPN0, zb), 'N', [{'spec': civic(12, 4, 2, top='attic', variant=2), 'use': 'school', 'name': 'Laurel Park Elementary School', 'sb': 15.0, 'why': WHY_CIVIC + ' A 1990 elementary school.', 'palm': 'sabal-palm'},
                                {'spec': modern(5, 4, 1, variant=3), 'use': 'school', 'name': 'Laurel Park Elementary media centre', 'sb': 12.0, 'park': None, 'why': WHY_MODERN, 'place': False}], what='lp elem')
za, zb = blk(6044.075, 6132.075)
park_lot((XHK1, za, XPN0, zb), 'Laurel Park Elementary fields', 'The school\'s fields and playground.', kind='field', trees=('live-oak', 'sabal-palm'), ntrees=8, benches=3)
XPN1 = 2591.667 + M_LOC
za, zb = blk(5076.075, 5164.075)
o = row((XPN1, za, XPN1 + 150.0, zb), 'N', [{'spec': modern(5, 3, 1, variant=0), 'use': 'other', 'name': 'Laurel Oaks Swim and Racquet Club', 'sb': 6.0, 'park': None, 'why': WHY_MODERN + ' The subdivision\'s clubhouse.', 'pkind': 'park'}], what='swim club')
if o:
    x0 = XPN1
    GROUND.append({'kind': 'pool', 'poly': [pt(p) for p in rect_poly(x0 + 8, za + 30, x0 + 33, za + 45)], 'note': 'the club pool'})
    GROUND.append({'kind': 'pavement', 'poly': [pt(p) for p in rect_poly(x0 + 44, za + 26, x0 + 144, za + 68)], 'note': 'four tennis courts'})
    for k in range(4): PLANT.append({'kind': 'royal-palm', 'at': [r2(x0 + 6 + k * 10), r2(za + 23)], 'scale': 1.0})

print('mill creek')
# ====================================================================================================== MILL CREEK
r = rng(9003)
Z_LAU, Z_BAY = 9600.0, 7000.0
lN0, lN1 = 9541.075 + M_LOC, Z_LAU - M_ART
lS0, lS1 = Z_LAU + M_ART, 9717.075 - M_LOC
XCO = 178.571 + M_LOC; XIB = 642.857 - M_LOC
bl = x_at('beneva-road', Z_LAU)
WHY_TC = 'Mill Creek Town Center (2004): Mediterranean-revival shops round a bell tower, a lifestyle centre of the Florida suburbs (medrev is made for the civic and resort zones; Mill Creek is suburb-house).'
row((bl + M_ART, lS0, XIB, lS1), 'N', [{'spec': medrev(6, 4, 2, top='mission', variant=1), 'use': 'shop', 'name': 'Mill Creek Town Center', 'sb': None, 'why': WHY_TC},
                                      {'spec': medrev(3, 3, 3, top='coping', crown='crown/campanile', variant=2), 'use': 'shop', 'name': 'Town Center clock tower', 'sb': None, 'why': WHY_TC, 'place': False, 'pylon': False},
                                      {'spec': strip(11, 6, 1, variant=1), 'use': 'shop', 'name': 'Sunfresh Market', 'sb': None, 'why': WHY_SHOP[MC] + ' The supermarket.', 'pylon': False},
                                      {'spec': medrev(6, 4, 2, top='eave', variant=4), 'use': 'restaurant', 'name': 'Town Center restaurants', 'sb': None, 'why': WHY_TC, 'place': False, 'pylon': False}], what='town center')
row((XCO, lS0, bl - M_ART, lS1), 'N', [{'spec': piece('commercial/gas-station', r, variant=2), 'use': 'petrol', 'name': 'Laurel Road Fuel', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[MC]},
                                      {'spec': modern(4, 4, 1, variant=1), 'use': 'office', 'name': 'Mill Creek Community Bank', 'sb': 24.0, 'why': WHY_SHOP[MC]}], what='laurel SW')
row((bl + M_ART, lN0, XIB, lN1), 'S', [{'spec': piece('commercial/outparcel', r, variant=3), 'use': 'restaurant', 'name': 'Cypress Coffee House', 'sb': 9.0, 'why': WHY_SHOP[MC]},
                                      {'spec': modern(5, 3, 1, variant=3), 'use': 'office', 'name': 'Mill Creek Urgent Care', 'sb': 9.0, 'park': None, 'why': WHY_MODERN},
                                      {'spec': piece('commercial/outparcel', r, variant=0), 'use': 'restaurant', 'name': 'Sawgrass Sub Shop', 'sb': 9.0, 'why': WHY_SHOP[MC]},
                                      {'spec': strip(8, 3, 1, variant=2), 'use': 'shop', 'name': 'Laurel Road Shoppes', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[MC]}], what='laurel NE')
row((XCO, lN0, bl - M_ART, lN1), 'S', [{'spec': piece('commercial/gas-station', r, variant=4), 'use': 'petrol', 'name': 'Beneva Express', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[MC]}], what='laurel NW')
za, zb = blk(9717.075, 9805.075); blz = x_at('beneva-road', (za + zb) / 2)
xc1 = (lot_x0(MC, 9717.075, 1, blz + 160.0) or (blz + 150.0)) - 0.3
row((blz + M_ART, za, xc1, zb), 'W', [{'spec': modern(10, 7, 2, variant=2), 'use': 'other', 'name': 'Mill Creek Cinema 12', 'sb': None, 'why': WHY_MODERN + ' A multiplex of 2006.', 'pkind': 'landmark'}], what='cinema')
# Laurel Road at Orange Boulevard
XGA = 1571.429 + M_LOC; XPO = 2035.714 - M_LOC
row((XOR_E, lS0, XPO, lS1), 'N', [{'spec': strip(15, 4, 1, variant=3, top='mansard'), 'use': 'shop', 'name': 'Laurel Crossing', 'why': WHY_SHOP[MC]},
                                  {'spec': piece('commercial/gas-station', r, variant=1), 'use': 'petrol', 'name': 'Orange and Laurel Gas', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[MC]}], what='laurel crossing')
row((XOR_E, lN0, XPO, lN1), 'S', [{'spec': modern(5, 3, 1, variant=0), 'use': 'office', 'name': 'Pine Ridge Pediatrics', 'sb': 9.0, 'park': None, 'why': WHY_MODERN},
                                  {'spec': piece('commercial/outparcel', r, variant=2), 'use': 'restaurant', 'name': 'The Smoky Heron BBQ', 'sb': 9.0, 'why': WHY_SHOP[MC]},
                                  {'spec': strip(7, 3, 1, variant=0), 'use': 'shop', 'name': 'Orange Boulevard Cleaners', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[MC]}], what='laurel orange N')
# Bayou Road at Orange Boulevard and at Beneva
bN0, bN1 = 6901.075 + M_LOC, Z_BAY - M_ART
bS0, bS1 = Z_BAY + M_ART, 7077.075 - M_LOC
XOS = 1107.143 + M_LOC
row((XOR_E, bN0, XPO, bN1), 'S', [{'spec': piece('commercial/gas-station', r, variant=0), 'use': 'petrol', 'name': 'Bayou Road Gas', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[MC]},
                                  {'spec': strip(13, 4, 1, variant=2), 'use': 'shop', 'name': 'Bayou Commons', 'why': WHY_SHOP[MC]},
                                  {'spec': piece('commercial/outparcel', r, variant=4), 'use': 'restaurant', 'name': 'Gator Tail Wings', 'sb': 26.0, 'why': WHY_SHOP[MC]}], what='bayou commons')
XJA0, XJA1 = 1571.429 - M_LOC, 1571.429 + M_LOC
row((XJA1, bN0, XOR_W, bN1), 'S', [{'spec': strip(5, 3, 1, variant=3), 'use': 'shop', 'name': 'Pine Ridge Car Wash', 'sb': 9.0, 'park': None, 'why': WHY_SHOP[MC]}], what='car wash')
row((XOS, bN0, XJA0, bN1), 'S', [{'spec': modern(13, 6, 2, variant=1), 'use': 'church', 'name': 'Bayou Road Fellowship', 'sb': 30.0, 'why': WHY_MODERN + ' A 2000s church with a big car park.'},
                                  {'spec': modern(6, 4, 1, variant=1), 'use': 'church', 'name': 'Bayou Road Fellowship hall', 'sb': 30.0, 'why': WHY_MODERN, 'place': False, 'pylon': False}], what='fellowship')
row((XOR_E, bS0, XPO, bS1), 'N', [{'spec': modern(5, 3, 1, variant=2), 'use': 'office', 'name': 'Sawgrass Veterinary Hospital', 'sb': 9.0, 'park': None, 'why': WHY_MODERN},
                                  {'spec': modern(6, 3, 1, variant=3), 'use': 'school', 'name': 'Bright Pines Learning Center', 'sb': 9.0, 'park': None, 'why': WHY_MODERN},
                                  {'spec': piece('commercial/outparcel', r, variant=1), 'use': 'restaurant', 'name': 'Front Porch Kitchen', 'sb': 9.0, 'why': WHY_SHOP[MC]}], what='bayou orange S')
row((XOS, bS0, XJA0, bS1), 'N', [{'spec': civic(6, 4, 2, top='attic', variant=0), 'use': 'civic', 'name': 'Fire Station No. 21', 'sb': 14.0, 'park': None, 'why': WHY_CIVIC},
                                  {'spec': modern(8, 3, 1, variant=0), 'use': 'civic', 'name': 'Mill Creek Library', 'sb': 9.0, 'park': None, 'why': WHY_MODERN}], what='fire 21')
bb_ = x_at('beneva-road', Z_BAY)
row((bb_ + M_ART, bN0, XIB, bN1), 'S', [{'spec': piece('commercial/gas-station', r, variant=3), 'use': 'petrol', 'name': 'Bayou and Beneva Fuel', 'sb': 10.0, 'park': None, 'why': WHY_SHOP[MC]},
                                        {'spec': strip(12, 4, 1, variant=1), 'use': 'shop', 'name': 'Bayou Village Shops', 'why': WHY_SHOP[MC]}], what='bayou village')
row((XCO, bS0, bb_ - M_ART, bS1), 'N', [{'spec': piece('commercial/outparcel', r, variant=2), 'use': 'restaurant', 'name': 'Pinecone Pancake House', 'sb': 9.0, 'why': WHY_SHOP[MC]},
                                        {'spec': modern(4, 3, 1, variant=2), 'use': 'office', 'name': 'Mill Creek Dental', 'sb': 9.0, 'park': None, 'why': WHY_MODERN}], what='bayou beneva SW')
# Mill Creek Middle School: building on Sandpiper Court, fields, courts and car park behind
XMA1 = 642.857 + M_LOC; XOS0 = 1107.143 - M_LOC
za, zb = blk(7253.075, 7341.075)
row((XMA1, za, XOS0, zb), 'N', [{'spec': civic(16, 4, 2, top='attic', variant=1), 'use': 'school', 'name': 'Mill Creek Middle School', 'sb': 16.0, 'why': WHY_CIVIC + ' A 2003 middle school.', 'palm': 'sabal-palm'},
                                {'spec': modern(7, 5, 2, variant=2), 'use': 'school', 'name': 'Mill Creek Middle gymnasium', 'sb': 10.0, 'park': None, 'why': WHY_MODERN, 'place': False}], what='mc middle')
za, zb = blk(7341.075, 7429.075)
park_lot((XMA1, za, XOS0, zb), 'Mill Creek Middle fields', 'A football field and a ball diamond.', kind='field', trees=('pine', 'sabal-palm'), ntrees=8, benches=4)
# Mill Creek Elementary
XSG1 = -285.714 + M_LOC; XPE0 = 178.571 - M_LOC
za, zb = blk(10157.075, 10245.075)
row((XSG1, za, XPE0, zb), 'S', [{'spec': civic(13, 4, 2, top='attic', variant=0), 'use': 'school', 'name': 'Mill Creek Elementary School', 'sb': 14.0, 'why': WHY_CIVIC + ' A 2012 elementary school.', 'palm': 'pine'}], what='mc elem')
za, zb = blk(10245.075, 10333.075)
park_lot((XSG1, za, XPE0, zb), 'Mill Creek Elementary fields', 'Playing fields and a playground.', kind='field', trees=('pine', 'live-oak'), ntrees=8, benches=3)
# the sports park
XPO1 = 2035.714 + M_LOC; XEND = 2445.5
for k, (zst, zst2) in enumerate(((10597.075, 10685.075), (10685.075, 10773.075))):
    za, zb = blk(zst, zst2)
    park_lot((XPO1, za, XEND, zb), 'Mill Creek Sports Park' if k == 0 else 'Mill Creek Sports Park, south fields', 'Ball diamonds and soccer fields, pines round the edge.', kind='field', trees=('pine', 'pine', 'sabal-palm'), ntrees=10, benches=6)
za, zb = blk(10773.075, 10861.075)
row((XPO1, za, XPO1 + 120, zb), 'N', [{'spec': modern(3, 2, 1, variant=0), 'use': 'other', 'name': 'Sports Park concession stand', 'sb': 30.0, 'why': WHY_MODERN, 'place': False}], what='concession')

# ------------------------------------------------------------------ retention ponds (Laurel Park and Mill Creek)
def pond_block(d, za_st, zb_st, x0, n, name):
    """A block-deep stormwater pond: n kit lots on each side of the block, back to back."""
    z0, z1 = za_st + 7.7 + 0.3, zb_st - 7.7 - 0.3
    R = (x0 + 0.3, z0, x0 + n * 24 - 0.3, z1); P = rect_poly(*R)
    if not clear_ground(P, 0.3) or occupied(P): return False
    claim(P)
    add_lot(P, 'other', name=name, note='A stormwater retention pond in place of %d lots, the houses round it backing on to the water (claimed: no driveway aprons).' % (2 * n))
    inner = [(R[0] + 6, z0 + 7), (R[2] - 6, z0 + 7), (R[2] - 6, z1 - 7), (R[0] + 6, z1 - 7)]
    # the lawn round the water in four bands (ground areas do not overlap: the viewer draws them all at one height)
    for B in ((R[0], z0, R[2], z0 + 7), (R[0], z1 - 7, R[2], z1), (R[0], z0 + 7, R[0] + 6, z1 - 7), (R[2] - 6, z0 + 7, R[2], z1 - 7)):
        GROUND.append({'kind': 'lawn', 'poly': [pt(p) for p in rect_poly(*B)]})
    # a softer shape: the corners cut
    c = 9.0
    soft = [(inner[0][0] + c, inner[0][1]), (inner[1][0] - c, inner[1][1]), (inner[1][0], inner[1][1] + c), (inner[2][0], inner[2][1] - c),
            (inner[2][0] - c, inner[2][1]), (inner[3][0] + c, inner[3][1]), (inner[3][0], inner[3][1] - c), (inner[0][0], inner[0][1] + c)]
    GROUND.append({'kind': 'water', 'poly': [pt(p) for p in soft], 'note': 'retention pond'})
    COLL.append({'kind': 'water-edge', 'line': [pt(p) for p in soft + [soft[0]]], 'height': 0.3})
    rr = rng(hstr(name + str(x0)))
    for k in range(7):
        t = rr(); W_, H_ = R[2] - R[0] - 6, z1 - z0 - 6; per = 2 * (W_ + H_); u_ = t * per      # a point on the lawn band, 3 m in
        q = (R[0] + 3 + u_, z0 + 3) if u_ < W_ else (R[2] - 3, z0 + 3 + u_ - W_) if u_ < W_ + H_ else (R[2] - 3 - (u_ - W_ - H_), z1 - 3) if u_ < 2 * W_ + H_ else (R[0] + 3, z1 - 3 - (u_ - 2 * W_ - H_))
        PLANT.append({'kind': pick_w(rr, [(3, 'sabal-palm'), (2, 'cypress'), (1, 'live-oak')]), 'at': pt(q), 'scale': round(0.8 + rr() * 0.4, 2)})
    if rr() < 0.5: FURN.append({'kind': 'fountain', 'at': pt(((R[0] + R[2]) / 2, (z0 + z1) / 2)), 'rot': 0.0, 'note': 'an aerator fountain in the pond'})
    return True
PONDS = []
POND_NAMES = (['Heron Pond', 'Egret Pond', 'Lily Pond', 'Turtle Pond', 'Otter Pond', 'Willow Pond', 'Gator Pond', 'Moorhen Pond', 'Cattail Pond',
                   'Anhinga Pond', 'Limpkin Pond', 'Cypress Pond', 'Bream Pond', 'Mullet Pond', 'Tarpon Pond', 'Pickerel Pond', 'Spatterdock Pond',
                   'Sandhill Pond', 'Wood Stork Pond', 'Snowy Pond', 'Coot Pond', 'Kingfisher Pond', 'Rail Pond', 'Teal Pond', 'Grebe Pond', 'Bittern Pond', 'Gallinule Pond', 'Mallard Pond', 'Crane Pond', 'Ibis Pond', 'Rush Pond', 'Fern Pond', 'Sawgrass Pond', 'Bulrush Pond'])
def ponds_in(d, cols, want, seed0):
    rr = rng(seed0); zs = zs_of(d); got = 0; tries = 0; placed = []
    while got < want and tries < 400:
        tries += 1
        i = int(rr() * (len(zs) - 1)); za, zb = zs[i], zs[i + 1]
        if zb - za > 90: continue
        c0, c1 = cols[int(rr() * len(cols))]
        xt = c0 + 30 + rr() * (c1 - c0 - 140)
        x0 = lot_x0(d, za, 1, xt)
        if x0 is None or x0 + 4 * 24 > c1 - 8: continue
        cx, cz = x0 + 48, (za + zb) / 2
        if any(math.hypot(cx - a, cz - b) < 520 for a, b in placed): continue
        if pond_block(d, za, zb, x0, 4, POND_NAMES[len(PONDS) % len(POND_NAMES)]): got += 1; placed.append((cx, cz)); PONDS.append((cx, cz))
    return got
LP_COLS = [(1653.6, 2114.583), (2114.583, 2591.667), (2591.667, 3068.75), (3068.75, 3270.0), (3300.0, 3545.833), (3545.833, 4022.917), (4022.917, 4452.0)]
MC_COLS = [(-702.0, -285.714), (-285.714, 178.571), (178.571, 300.0), (330.0, 642.857), (642.857, 1107.143), (1107.143, 1571.429), (1653.0, 2035.714), (2035.714, 2452.0)]
SV_COLS = [(-702.0, -272.5), (-272.5, 205.0), (400.0, 682.5), (682.5, 1160.0)]
n_ponds = ponds_in(LP, LP_COLS, 13, 9101) + ponds_in(MC, MC_COLS, 15, 9102) + ponds_in(SV, SV_COLS, 2, 9103)
print('  ponds', n_ponds)

# ------------------------------------------------------------------ the water: creeks, lakes (planting and places on free ground)
def free_spot(q, pad=2.0):
    P = rect_poly(q[0] - pad, q[1] - pad, q[0] + pad, q[1] + pad)
    return mine(q) and not wet(q) and not road_near(q, 1.0) and not occupied(P) and not kit_hit(P)
def creek_planting(cid, kinds, every=22.0, off=(13.0, 19.0), seed0=1):
    w = WATER[cid]; L = w['line']; rr = rng(seed0); n = 0; acc = 0.0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]; seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); nrm = (-d[1], d[0])
        k = 0.0
        while k < seg:
            p = add(a, mul(d, k))
            for s in (1, -1):
                o = w['width'] / 2 + off[0] + rr() * (off[1] - off[0])
                q = add(p, mul(nrm, s * o))
                if free_spot(q): PLANT.append({'kind': kinds[int(rr() * len(kinds))], 'at': pt(q), 'scale': round(0.85 + rr() * 0.45, 2)}); n += 1
            k += every
    return n
creek_planting('mill-creek', ['cypress', 'cypress', 'pine', 'live-oak', 'sabal-palm'], seed0=91)
creek_planting('cedar-creek', ['live-oak', 'cypress', 'sabal-palm'], seed0=92)
creek_planting('bayou-rosa', ['live-oak', 'cypress', 'mangrove'], seed0=93)
place_at('Mill Creek Greenway', 'park', (642.857 - 12.0, 8330.0), 0.0) if free_spot((631.0, 8330.0)) else None
def lake_ring(wid, name, kinds, seed0, dock_at=None):
    w = WATER[wid]; P = w['poly']; c = cs.centroid(P); rr = rng(seed0); n = 0
    for k in range(0, len(P), 2):
        q = P[k]; v = norm(sub(q, c))
        for off in (6.0, 14.0):
            qq = add(q, mul(v, off))
            if free_spot(qq): PLANT.append({'kind': kinds[int(rr() * len(kinds))], 'at': pt(qq), 'scale': round(0.85 + rr() * 0.4, 2)}); n += 1; break
    # a fishing pier where the shore is free, and the place
    best = None
    for q in P:
        v = norm(sub(q, c)); qq = add(q, mul(v, 4.0))
        if free_spot(qq, 3.0): best = (q, v, qq); break
    if best:
        q, v, qq = best
        FURN.append({'kind': 'dock', 'at': pt(add(q, mul(v, -3.0))), 'rot': round(rot_of(v), 4), 'note': 'a fishing pier'})
        FURN.append({'kind': 'bench', 'at': pt(qq), 'rot': round(rot_of(mul(v, -1)), 4)})
        place_at(name, 'park', qq, rot_of(mul(v, -1)))
    return n
lake_ring('pond-5', 'Laurel Lake', ['sabal-palm', 'cypress', 'live-oak', 'royal-palm'], 94)
lake_ring('pond-4', 'Cocoplum Pond', ['sabal-palm', 'cypress', 'live-oak'], 95)
lake_ring('pond-10', 'Heron Lake', ['pine', 'cypress', 'sabal-palm'], 96)

# subdivision entry signs on the collectors at the arterials (anchors for the signs kit)
SUBDIV = {LP: ['Laurel Oaks', 'The Lakes at Laurel Park', 'Coquina Ridge', 'Palmetto Trace', 'Wiregrass Commons', 'Cardinal Woods', 'Mockingbird Hollow'],
          MC: ['Pine Ridge', 'Heron Bay', 'Cypress Hammock', 'Mill Creek Preserve', 'Willow Bend', 'Stonebridge', 'Sawgrass Pointe', 'Osprey Run', 'Tarpon Landing']}
for d, collectors, arts in ((LP, [2114.583, 2591.667, 3068.75, 3545.833, 4022.917], [Z_COQ, 3000.0, 6500.0]), (MC, [-285.714, 178.571, 642.857, 1107.143, 1571.429, 2035.714], [Z_BAY, Z_LAU, 6500.0])):
    names = SUBDIV[d]; ni = [0]
    for xc in collectors:
        for za in arts:
            for s in (1, -1):
                q = (xc + 10.5, za + s * (M_ART + 4.0 if za in (Z_COQ, Z_BAY, Z_LAU) else 12.0))
                if not free_spot(q, 1.5): continue
                FURN.append({'kind': 'sign', 'at': pt(q), 'rot': 0.0 if s > 0 else PI, 'note': 'subdivision entry sign: ' + names[ni[0] % len(names)]}); ni[0] += 1
                for t in (-3.0, 3.0): PLANT.append({'kind': 'royal-palm' if d == LP else 'sabal-palm', 'at': pt((q[0] + t, q[1])), 'scale': 1.0})

# kit lots that reach the water (the bay's edge by Bayou Rosa, the creeks): claimed by id, left as shore
WET_LOTS = sorted(l['id'] for l in KLOTS if l['id'] not in DROP and any(wet(q) for q in samples(l['poly'], 4.0)))
for lid in WET_LOTS: DROP.add(lid)
print('  kit lots on the water, claimed:', WET_LOTS)

# ------------------------------------------------------------------ THE HOUSES: street-lot rules on the kit's lots (v1.2)
ERA = {   # weighted mixes of the kit's eight houses
    'sv-boom':     [(4, 'house/bungalow'), (2, 'house/mediterranean'), (2, 'house/cracker'), (1, 'house/colonial')],
    'sv-cracker':  [(4, 'house/cracker'), (3, 'house/bungalow'), (1, 'house/ranch')],
    'sv-postwar':  [(4, 'house/ranch'), (2, 'house/midcentury'), (2, 'house/bungalow'), (1, 'house/duplex')],
    'sv-workers':  [(3, 'house/duplex'), (3, 'house/bungalow'), (2, 'house/ranch'), (1, 'house/cracker')],
    'sv-1960s':    [(3, 'house/midcentury'), (3, 'house/ranch'), (1, 'house/ranch-tile')],
    'lp-1980s':    [(4, 'house/ranch-tile'), (3, 'house/ranch'), (1, 'house/duplex'), (1, 'house/colonial')],
    'lp-1990s':    [(4, 'house/mediterranean'), (3, 'house/ranch-tile'), (1, 'house/colonial')],
    'lp-colonial': [(4, 'house/colonial'), (2, 'house/ranch-tile'), (2, 'house/mediterranean')],
    'lp-villas':   [(4, 'house/duplex'), (2, 'house/ranch-tile'), (1, 'house/midcentury')],
    'lp-lake':     [(4, 'house/mediterranean'), (2, 'house/colonial'), (2, 'house/ranch-tile')],
    'mc-2000s':    [(4, 'house/mediterranean'), (3, 'house/ranch-tile'), (2, 'house/colonial')],
    'mc-2010s':    [(4, 'house/colonial'), (2, 'house/midcentury'), (2, 'house/mediterranean'), (1, 'house/ranch-tile')],
    'mc-starter':  [(4, 'house/ranch-tile'), (2, 'house/ranch'), (1, 'house/duplex')],
    'mc-estate':   [(3, 'house/colonial'), (3, 'house/mediterranean'), (1, 'house/midcentury')],
    'mc-creek':    [(3, 'house/mediterranean'), (2, 'house/colonial'), (2, 'house/ranch-tile'), (1, 'house/midcentury')],
}
TREES = {'sv-boom': ['live-oak', 'royal-palm', 'live-oak', 'sabal-palm'], 'sv-cracker': ['live-oak', 'live-oak', 'oak', 'sabal-palm'],
         'sv-postwar': ['live-oak', 'oak', 'sabal-palm'], 'sv-workers': ['oak', 'sabal-palm', 'shrub'], 'sv-1960s': ['palm', 'live-oak', 'sabal-palm'],
         'lp-1980s': ['sabal-palm', 'live-oak', 'shrub'], 'lp-1990s': ['royal-palm', 'palm', 'shrub'], 'lp-colonial': ['live-oak', 'sabal-palm', 'shrub'],
         'lp-villas': ['palm', 'shrub', 'sabal-palm'], 'lp-lake': ['royal-palm', 'sabal-palm', 'palm'],
         'mc-2000s': ['pine', 'sabal-palm', 'palm'], 'mc-2010s': ['pine', 'pine', 'live-oak', 'shrub'], 'mc-starter': ['pine', 'shrub', 'sabal-palm'],
         'mc-estate': ['pine', 'live-oak', 'pine', 'royal-palm'], 'mc-creek': ['cypress', 'pine', 'live-oak', 'sabal-palm']}
SETBACK = {'sv': (4.5, 7.5), 'sv-postwar': (6.0, 9.5), 'sv-1960s': (6.5, 9.5), 'lp': (7.0, 10.0), 'lp-lake': (9.0, 13.0), 'mc': (6.0, 8.5), 'mc-estate': (8.5, 12.5)}
TPL = {'sv': [2, 3], 'lp': [1, 3], 'mc': [2, 3], 'mc-estate': [3, 4], 'lp-lake': [2, 4]}
RULES = []
def house_rule(era, note, districts, polys=None, join=None, mix=None, trees=None, extra=None, setback=None, sideYard=None):
    r_ = {'id': '%s-R%03d' % (PFX, len(RULES) + 1), 'kind': 'houses', 'layout': 'street-lots', 'districts': districts, 'seed': 9001 + len(RULES)}
    if polys: r_['polys'] = [[pt(p) for p in P] for P in polys]
    pre = era.split('-')[0] if era else 'mc'
    sb = setback or SETBACK.get(era) or SETBACK[pre]
    r_.update({'mix': mix or [{'weight': w, 'spec': {'piece': p}} for w, p in ERA[era]], 'variants': 7, 'setback': list(sb), 'sideYard': sideYard if sideYard is not None else 1.5,
               'treesPerLot': TPL.get(era) or TPL[pre], 'trees': trees or TREES[era], 'note': note})
    if join: r_['join'] = join
    if extra: r_.update(extra)
    RULES.append(r_); return r_
def band_z(L, half):
    L = sorted(L, key=lambda p: p[0]); return [(p[0], p[1] - half) for p in L] + [(p[0], p[1] + half) for p in reversed(L)]

# 1. townhome rows on paired lots along Laurel Road (Mill Creek), between Beneva and Orange Boulevard, away from the corners
TH_WHY = 'Townhome rows and garden apartments of the 2000s on pairs of the streets kit\'s lots along Laurel Road (these pieces are made for suburb-apartment; Mill Creek is suburb-house).'
house_rule(None, TH_WHY, [MC], [rect_poly(651.0, 9490.0, 1563.0, 9770.0)], join=2,
           mix=[{'weight': 3, 'spec': {'piece': 'apartment/townhouses'}}, {'weight': 2, 'spec': {'piece': 'apartment/garden'}}],
           trees=['sabal-palm', 'pine'], extra={'styleOverride': True}, setback=(7.0, 9.0))
house_rule('mc-starter', 'Laurel Road\'s band: the lots the townhome pairs left single.', [MC], [rect_poly(651.0, 9490.0, 1563.0, 9770.0)])
# 2. Laurel Park's lake estates: paired lots round Laurel Lake and Cocoplum Pond
LAKE_POLYS = [rect_poly(3150.0, 5320.0, 4060.0, 5900.0), rect_poly(2040.0, 3990.0, 2560.0, 4430.0)]
house_rule('lp-lake', 'Laurel Park\'s lake estates: pairs of lots round Laurel Lake and Cocoplum Pond as one wider lot.', [LP], LAKE_POLYS, join=2)
house_rule('lp-lake', 'Laurel Park\'s lake estates: the lots left single.', [LP], LAKE_POLYS)
# 3. Mill Creek's creekside streets (within ~170 m of the creek)
creekL = [p for p in WATER['mill-creek']['line'] if -800 < p[0] < 2560]
house_rule('mc-creek', 'Mill Creek along the creek: cypress and pines, the houses of the first phase (2001).', [MC], [band_z(creekL, 170.0)])

# 4. the cells: each district cut by its collectors and arterials (x) and the mid-lines between streets (z)
def cells_of(d, xs, zs, eras, estate=None, seed0=0):
    """Cells of district d with an era each, never the same as the cell to the west or the north."""
    b = DIST[d]['_bb']; rr = rng(seed0); grid = {}
    for j in range(len(zs) - 1):
        for i in range(len(xs) - 1):
            avoid = {grid.get((i - 1, j)), grid.get((i, j - 1))}
            choice = None
            for _ in range(20):
                e = pick_w(rr, eras)
                if e not in avoid: choice = e; break
            grid[(i, j)] = choice or next(e for _, e in eras if e not in avoid)
    out = {}
    for (i, j), e in grid.items():
        x0 = xs[i] - (10 if i == 0 else 0); x1 = xs[i + 1] + (10 if i == len(xs) - 2 else 0)
        z0 = zs[j] - (10 if j == 0 else 0); z1 = zs[j + 1] + (10 if j == len(zs) - 2 else 0)
        out.setdefault(e, []).append(rect_poly(x0, z0, x1, z1))
    return out
SVb, LPb, MCb = DIST[SV]['_bb'], DIST[LP]['_bb'], DIST[MC]['_bb']
cells_sv = cells_of(SV, [SVb[0], -272.5, BEN_SV, 682.5, 1160.0, SVb[2]], [SVb[1], 1228.0, 1580.0, 2000.0, 2372.0, 2724.0, SVb[3]],
                    [(3, 'sv-boom'), (4, 'sv-cracker'), (4, 'sv-postwar'), (2, 'sv-workers'), (2, 'sv-1960s')], seed0=9201)
cells_lp = cells_of(LP, [LPb[0], 2114.583, 2591.667, 3068.75, 3290.0, 3545.833, 4022.917, LPb[2]], [LPb[1], Z_COQ, 3976.0, 4416.0, 4856.0, 5296.0, 5736.0, 6176.0, LPb[3]],
                    [(4, 'lp-1980s'), (4, 'lp-1990s'), (3, 'lp-colonial'), (2, 'lp-villas')], seed0=9202)
cells_mc = cells_of(MC, [MCb[0], -285.714, 311.0, 642.857, 1107.143, 1637.5, 2035.714, MCb[2]], [MCb[1], Z_BAY, 7473.0, 7913.0, 8650.0, 9145.0, Z_LAU, 10025.0, 10465.0, MCb[3]],
                    [(4, 'mc-2000s'), (4, 'mc-2010s'), (2, 'mc-starter'), (1, 'mc-estate')], seed0=9203)
ERA_NOTE = {'sv-boom': 'the land-boom streets of 1925: bungalows, a few Mediterranean houses, cracker cottages', 'sv-cracker': 'cracker cottages and bungalows under old live oaks',
            'sv-postwar': 'postwar ranches of the late 1940s and 50s', 'sv-workers': 'workers\' duplexes and small bungalows', 'sv-1960s': 'the 1960s infill: mid-century ranches',
            'lp-1980s': '1980s tile-roofed ranches', 'lp-1990s': '1990s stucco Mediterraneans', 'lp-colonial': 'two-storey colonials of the 1990s', 'lp-villas': 'an over-55 villa community (paired villas)',
            'mc-2000s': 'the 2000s Mediterraneans and tile ranches', 'mc-2010s': 'the 2010s two-storey colonials and modern houses', 'mc-starter': 'starter homes of 2002',
            'mc-estate': 'estates on paired lots under the pines'}
for era, P in sorted(cells_mc.items()):
    if era == 'mc-estate':
        house_rule('mc-estate', 'Mill Creek: %s (paired lots).' % ERA_NOTE[era], [MC], P, join=2)
for d, cells in ((SV, cells_sv), (LP, cells_lp), (MC, cells_mc)):
    for era, P in sorted(cells.items()):
        house_rule(era, '%s: %s (%d cells).' % (DIST[d]['name'], ERA_NOTE[era] + (', the lots left single' if era == 'mc-estate' else ''), len(P)), [d], P)
# 5. a catch-all per district (lots whose centroids fall outside every cell, if any)
for d, era in ((SV, 'sv-postwar'), (LP, 'lp-1980s'), (MC, 'mc-2000s')):
    house_rule(era, '%s: any lot left (a catch-all).' % DIST[d]['name'], [d])
HL = [l for l in KLOTS if l['kind'] == 'house' and l['id'] not in DROP]
house_count = len(HL)

# ------------------------------------------------------------------ subdivision walls along the arterials (Laurel Park, Mill Creek)
def walls_ns(rid, d, z_from, z_to, zs, side):
    """A stucco wall in the verge where houses back or side on to a north-south arterial, broken at every street."""
    n = 0
    for i in range(len(zs) - 1):
        za, zb = zs[i] + 10.0, zs[i + 1] - 10.0
        if za < z_from or zb > z_to or zb - za < 30: continue
        zm = (za + zb) / 2; x = x_at(rid, zm) + side * (HW_ART + 2.2)
        P = rect_poly(x - 1, za, x + 1, zb)
        if occupied(rect_poly(x - 6 if side < 0 else x - 1, za, x + 1 if side < 0 else x + 6, zb)): continue
        if any(road_near(q, 0.0) for q in ((x, za), (x, zb), (x, zm))) or any(wet(q) for q in ((x, za), (x, zb), (x, zm))): continue
        if not mine((x, zm)): continue
        COLL.append({'kind': 'wall', 'line': [[r2(x), r2(za)], [r2(x), r2(zb)]], 'height': 1.8, 'note': 'a subdivision wall'})
        for k in range(int((zb - za) / 30)): PLANT.append({'kind': 'hedge', 'at': [r2(x + side * 1.6), r2(za + 15 + k * 30)], 'scale': 1.0})
        n += 1
    return n
zl = zs_of(MC); zp = zs_of(LP)
nw = 0
for side in (1, -1):
    nw += walls_ns('beneva-road', MC, 6500, 11000, zl, side)
    nw += walls_ns('orange-boulevard', MC, 6500, 11000, zl, side) if side < 0 else 0
    nw += walls_ns('ranch-road', LP, 3000, 6500, zp, side)
nw += walls_ns('orange-boulevard', LP, 3000, 6500, zp, 1) + walls_ns('orange-boulevard', MC, 6500, 11000, zl, 1)
print('  walls', nw)

# ------------------------------------------------------------------ what is left: marked ground
def fill_leftovers(cell=40.0):
    x0, z0, x1, z1 = SEC['bbox']; nx = int((x1 - x0) // cell) + 1; nz = int((z1 - z0) // cell) + 1
    used_k = [l for l in KLOTS if l['id'] not in DROP]
    KG2 = {}
    for l in used_k:
        Q = l.get('whole') or l['poly']
        for c in occ_cells(bbox(Q)): KG2.setdefault(c, []).append(Q)
    free = {}
    for j in range(nz):
        for i in range(nx):
            P = rect_poly(x0 + i * cell, z0 + j * cell, x0 + (i + 1) * cell, z0 + (j + 1) * cell)
            if not all(district_of(q) in MINE for q in P): continue
            if not clear_ground(P, 0.3) or occupied(P): continue
            bb = bbox(P)
            if any(cs.polys_overlap(P, Q) for cc in occ_cells(bb) for Q in KG2.get(cc, [])): continue
            free[(i, j)] = district_of(cs.centroid(P))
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
            GROUND.append({'kind': 'park', 'poly': [pt(p) for p in P], 'note': 'green space (creek banks, lake shores and verges between the streets kit\'s lots)'})
            rr = rng(i * 7919 + j)
            area = w * h * cell * cell
            kinds = {'southside': ['live-oak', 'live-oak', 'sabal-palm', 'shrub'], 'laurel-park': ['sabal-palm', 'live-oak', 'cypress', 'shrub'], 'mill-creek': ['pine', 'pine', 'cypress', 'sabal-palm', 'shrub']}[dd]
            for k in range(min(14, int(area / 2200))):
                q = (P[0][0] + rr() * (P[1][0] - P[0][0]), P[0][1] + rr() * (P[2][1] - P[0][1]))
                PLANT.append({'kind': kinds[int(rr() * len(kinds))], 'at': pt(q), 'scale': round(0.8 + rr() * 0.5, 2)})
            n += 1
    return n
n_fill = fill_leftovers()

# ------------------------------------------------------------------ bus stops and places along the arterials
def bus_stops(rid, step, lo, hi, axis):
    L = ROADBY[rid]['line']; hw = ROADBY[rid]['hw']; acc = 0.0
    for i in range(1, len(L)):
        a, b = L[i - 1], L[i]
        v = b[1] if axis == 'z' else b[0]
        if not (lo <= v <= hi): continue
        seg = math.hypot(b[0] - a[0], b[1] - a[1]); d = norm(sub(b, a)); n = (-d[1], d[0])
        acc += seg
        if acc < step: continue
        acc = 0.0
        for side in (1, -1):
            q = add(b, mul(n, side * (hw - 1.2)))
            if mine(q) and not wet(q) and not occupied(rect_poly(q[0] - 1, q[1] - 1, q[0] + 1, q[1] + 1)):
                FURN.append({'kind': 'bus-stop', 'at': pt(q), 'rot': round(rot_of((-n[0] * side, -n[1] * side)), 4)})
for rid, step, lo, hi, axis in (('beneva-road', 440, 866, 11000, 'z'), ('orange-boulevard', 480, 866, 11000, 'z'), ('ranch-road', 480, 3000, 6500, 'z'),
                                ('mill-road', 460, -750, 1637, 'x'), ('coquina-road', 460, 1637, 4500, 'x'), ('bayou-road', 460, -750, 2500, 'x'), ('laurel-road', 460, -750, 2500, 'x')):
    bus_stops(rid, step, lo, hi, axis)
for nm, at, f in (('Southside Village, Beneva and Mill', (BEN_SV + 14.0, 1990.0), -PI / 2), ('Laurel Park, Ranch and Coquina', (x_at('ranch-road', 3590.0) + 14.0, 3590.0), -PI / 2),
                  ('Mill Creek, Laurel and Beneva', (x_at('beneva-road', 9590.0) + 14.0, 9590.0), -PI / 2), ('Mill Creek, Bayou and Orange', (1637.5 + 14.0, 6990.0), -PI / 2)):
    PLACES.append({'id': nid('P'), 'name': nm, 'kind': 'stop', 'at': [r2(at[0]), r2(at[1])], 'facing': round(f, 4)})
HLs = sorted(HL, key=lambda l: l['id'])
for l in HLs[::1500]:
    nf = (l['front']['dx'], l['front']['dz']); c = cs.centroid(l['poly'])
    PLACES.append({'id': nid('P'), 'name': 'a house in ' + DIST[district_of(c)]['name'], 'kind': 'home', 'at': pt(add((l['poly'][0][0], l['poly'][0][1]), mul((l['poly'][1][0] - l['poly'][0][0], l['poly'][1][1] - l['poly'][0][1]), 0.5))), 'facing': round(rot_of((-nf[0], -nf[1])), 4)})

# ------------------------------------------------------------------ write
S = {'format': 'midtown-city-section', 'version': 1.2, 'id': SID, 'name': SEC['name'], 'districts': MINE,
     'author': 'section 9 helper (Claude)', 'made': '2026-12-22', 'status': 'done',
     'note': ('Three suburb-house districts on the streets kit\'s own local streets and lots (tools/city-streets-export.mjs, NET.lotsIn). '
              'The houses are street-lot rules (format v1.2, assets/city/street-lots.js lays them out), an era per cell of each district; '
              '`claims` holds the ground the section built over kit lots (the main street, the plazas, the schools, parks and ponds). '
              'No map site and no landmark of the landmarks kit falls in these districts.'),
     'claims': {'lots': WET_LOTS, 'areas': CLAIMS},
     'lots': LOTS, 'rules': RULES, 'landmarks': [], 'ground': GROUND, 'furniture': FURN, 'planting': PLANT,
     'places': PLACES, 'parking': PARKING, 'collision': COLL}
json.dump(S, open(OUT, 'w', encoding='utf-8'), separators=(',', ':'))
from collections import Counter
bp = Counter((l['building']['spec'].get('piece') or l['building']['spec'].get('style')) for l in LOTS if l.get('building'))
print('wrote', os.path.relpath(OUT, ROOT), '%.2f MB' % (os.path.getsize(OUT) / 1e6))
print('lots %d (built %d), rules %d, house lots for the rules %d, kit lots used %d of %d (claimed %d), ground %d (leftover fill %d), planting %d, furniture %d, places %d, parking %d, claims %d'
      % (len(LOTS), sum(1 for l in LOTS if l.get('building')), len(RULES), house_count, len(KLOTS) - len(DROP), len(KLOTS), len(DROP), len(GROUND), n_fill, len(PLANT), len(FURN), len(PLACES), len(PARKING), len(CLAIMS)))
print(dict(bp.most_common()))
