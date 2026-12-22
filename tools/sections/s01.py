"""SECTION 1: THE THEATRE DISTRICT (2026-12-22). Writes assets/city/sections/s01-theatre-district.json from the approved map
(assets/city/city-map.json) and the design tables below. Stdlib only, deterministic: the same tables give the same file.

  python -I tools/sections/s01.py            writes the section, prints its counts, the per-tile budget and the existing
                                             street's conflicts with the map (questions for the integration step)
  python -I tools/sections/s01.py --check    the same, then runs tools/city-section.py's 23 checks on the file

How it lays a block out (docs/city-sections.md is the format; docs/city-segments.md the kit):
  1. Every edge of a block that has a road straight out of it is a frontage. Frontages are packed in order: Broadway (beyond
     the game's built stretch), then the avenues, then the numbered streets. Corner lots go first on an avenue, one at each
     end, deep enough to turn the corner; the side streets then fill between them.
  2. A frontage is walked from its start: each lot is a rectangle of whole 6 m bays, its front on the block's edge (the kit's
     frame: `at` is the front's start corner, `rot` turns the front to face the road). A lot that will not fit (outside the
     block, on a road, on the game's own street, on a lot already placed) is made narrower, then shallower, then the walk
     steps on 1.5 m. Lots are 2 cm apart, so they touch in the picture and never overlap in the check.
  3. Each lot's design comes from its block's character (the square blocks, the blocks behind Broadway's far row, the avenue
     blocks, the superblock's infill), its place (a corner, an avenue front, a side street, a front on a square or Broadway),
     and a seeded random: the style, width, depth, storeys inside the block's height band, crown, corner treatment and colour.
  4. Afterwards every face is classed from what is out of it: a road (street), a neighbour (party), or nothing (side/back);
     neighbours that touch never share a style and colour; the busiest 250 m tiles are trimmed to the engine's budget.
The theatre district's zone takes tenement, deco and theatre; prewar (hotels and office blocks), castiron (lofts) and glass (a
few towers at the district's edge) are used with `styleOverride: true`, as the format allows.
"""
import importlib.util, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', 's01-theatre-district.json')
_spec = importlib.util.spec_from_file_location('citysection', os.path.join(ROOT, 'tools', 'city-section.py'))
cs = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cs)

BAY = 6.0
GAP = 0.02                  # metres left between neighbouring lots (touching in the picture, apart in the check)
SEED0 = 101                 # the section's master seed

# ------------------------------------------------------------------ a small deterministic random (stdlib's Random is fine: seeded)
import random
def rng(*k):
    h = 2166136261
    for v in k:
        for c in str(v).encode(): h = ((h ^ c) * 16777619) & 0xffffffff
    return random.Random(h ^ SEED0)

# ------------------------------------------------------------------ the map
d = cs.load_map()
idx = cs.load_index()
SEC = next(s for s in idx['sections'] if s['id'] == 's01-theatre-district')
DIST = next(x for x in d['districts'] if x['id'] == 'dt-theatre-district')
BLOCKS = [b for b in d['blocks'] if b['district'] == 'dt-theatre-district']
BW = d['existing']['broadway']; FR = BW['frame']
O, U, N = FR['O'], FR['U'], FR['N']
def P_uw(u, w): return [O[0] + u * U[0] + w * N[0], O[1] + u * U[1] + w * N[1]]
def uw(p): return ((p[0] - O[0]) * U[0] + (p[1] - O[1]) * U[1], (p[0] - O[0]) * N[0] + (p[1] - O[1]) * N[1])
def z_north_line(x):   # Broadway's theatre-side building line (w 0), as z for an x
    a, b = BW['northLine']; return a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])
OBST = [t['poly'] for t in d['existing']['theatres']] + [f['poly'] for f in d['existing']['fronts']] + [cs.broadway_corridor(d)]
OBST_BB = [cs.bbox(p) for p in OBST]
SQUARES = {s['name']: s['at'] for s in d['downtownGrid']['squares'] if s['name'] in ('Marquee Square', 'Curtain Square')}
THEATRE_C = [cs.centroid(t['poly']) for t in d['existing']['theatres']]
STREET_NAMES = d['downtownGrid']['streetNames']; AVENUE_NAMES = d['downtownGrid']['avenueNames']

def grow(P, m):  # a convex ring pushed out by m (for the gap test)
    c = cs.centroid(P); return [[c[0] + (p[0] - c[0]) * (1 + m / max(1e-6, math.hypot(p[0] - c[0], p[1] - c[1]))), c[1] + (p[1] - c[1]) * (1 + m / max(1e-6, math.hypot(p[0] - c[0], p[1] - c[1])))] for p in P]

# ------------------------------------------------------------------ the kit's frame
def rot_of(o):        # the outward normal of a front -> the kit's rot (front faces (-sin r, -cos r))
    return math.atan2(-o[0], -o[1])
def rect(at, o, W, D):
    u = (-o[1], o[0])
    return [[at[0], at[1]], [at[0] + u[0] * W, at[1] + u[1] * W], [at[0] + u[0] * W - o[0] * D, at[1] + u[1] * W - o[1] * D], [at[0] - o[0] * D, at[1] - o[1] * D]]

def edge_frames(P):
    """Each edge of a ring: its start (where the kit's x runs from), direction u, outward normal o, length, and the road out of it."""
    out = []
    n = len(P); c = cs.centroid(P)
    for i in range(n):
        a, b = P[i], P[(i + 1) % n]; L = math.hypot(b[0] - a[0], b[1] - a[1])
        if L < 6: continue
        t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); o = (t[1], -t[0])
        m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        if cs.inside([m[0] + o[0] * 0.5, m[1] + o[1] * 0.5], P): o = (-o[0], -o[1])
        u = (-o[1], o[0])
        s0 = a if (u[0] * t[0] + u[1] * t[1]) > 0 else b
        road = None
        for dist in (4, 9, 14):
            for f in (0.25, 0.5, 0.75):
                q = [a[0] + (b[0] - a[0]) * f + o[0] * dist, a[1] + (b[1] - a[1]) * f + o[1] * dist]
                r = cs.road_hit(d, q, 0)
                if r: road = r; break
            if road: break
        out.append({'i': i, 's0': s0, 'u': u, 'o': o, 'L': L, 'road': road, 'a': a, 'b': b})
    return out

# ------------------------------------------------------------------ fitting a lot
PLACED = []      # {'id', 'R', 'bb', ...}
def fits(R, region):
    if any(not cs.inside_tol(p, region, 0.05) for p in R): return False
    bb = cs.bbox(R)
    for P, pb in zip(OBST, OBST_BB):
        if cs.bb_overlap(bb, pb, 0.6) and cs.polys_overlap(grow(R, 0.4), P): return False
    for o in PLACED:
        if cs.bb_overlap(bb, o['bb'], -0.001) and cs.polys_overlap(R, o['R']): return False
    c = cs.centroid(R)
    probe = [c] + [[(q[0] * 3 + c[0]) / 4, (q[1] * 3 + c[1]) / 4] for q in R] + R
    if any(cs.road_hit(d, q, -0.3) for q in probe): return False
    if not (cs.district_at(d, c) or {}).get('id') == 'dt-theatre-district': return False
    return True

# ------------------------------------------------------------------ the design tables
NPAL = {'tenement': 3, 'castiron': 5, 'prewar': 5, 'deco': 4, 'glass': 5, 'theatre': 4}
CORNERS = {'tenement': ['chamfer', 'round', 'square'], 'castiron': ['chamfer', 'square'], 'prewar': ['round', 'chamfer', 'square'],
           'deco': ['chamfer', 'square'], 'glass': ['round', 'chamfer'], 'theatre': ['chamfer', 'square']}
NATIVE = {'tenement', 'deco', 'theatre'}
OVERRIDE_NOTE = {   # format 1.1: an override says why
    'prewar': "pre-war hotels and office blocks on the theatre district's avenues and squares (Times Square's 1905-1930 hotels); the zone's list has no prewar",
    'castiron': "cast-iron lofts on the side streets among the walk-ups, as in the old garment and theatre blocks; the zone's list has no castiron",
    'glass': "one of the few glass towers at the theatre district's outer edge (the brief: a few glass towers at the district's edge)"}
STYLE_RANGE = {k: v[1] for k, v in cs.KIT_STYLES.items()}
# the edge blocks where a few glass towers stand (the district's far east and far west)
GLASS_LEFT = [6]   # a few glass towers, no more
GLASS_BLOCKS = {'block-6--1', 'block-6-0s', 'block-6--1s', 'block--4-1s', 'block--4-0'}

def character(b):
    if b['id'] == 'block-super': return 'super'
    if b['storeys'][0] >= 20: return 'square'
    if b['storeys'] == [4, 14]: return 'behind'     # behind Broadway's far row: the cut blocks between it and Marquee Avenue
    return 'avenue'

def allowed(b, style):
    lo, hi = b['storeys']; slo, shi = STYLE_RANGE[style]
    a = max(math.ceil(lo * 0.5), max(1, slo // 2)); z = min(math.floor(hi * 1.25), shi + max(2, shi // 4))
    return a, z

def near_theatres(c):
    return min(math.hypot(c[0] - t[0], c[1] - t[1]) for t in THEATRE_C)
def near_square(c):
    return min((math.hypot(c[0] - s[0], c[1] - s[1]), n) for n, s in SQUARES.items())

NAMES = {
    'theatre': ['The Lantern', 'The Starling', 'The Gaslight', 'The Meridian', 'The Palmetto Playhouse', 'The Calliope', 'The Kingfisher',
                'The Coquina', 'The Harbour Light', 'The Gulf Stage', 'The Saltmarsh', 'The Regent Hall', 'The Pelican', 'The Tamarind Playhouse',
                'The Bellwether', 'The Wren', 'The Mariner', 'The Sandpiper', 'The Larkspur', 'The Heron'],
    'hotel': ['Hotel Overture', 'The Bellamar Hotel', 'Hotel Proscenium', 'The Wings Hotel', 'Hotel Encore', 'The Footlight Hotel',
              'The Marquee Grand', 'Hotel Curtain Call', 'The Tamarind Plaza Hotel', 'Hotel Limelight', 'The Gulfway Hotel', 'Hotel Aria'],
    'office': ['Marquee Tower', 'The Limelight Building', 'Curtain Square Building', 'Gulf Trust Tower', 'The Impresario Building',
               'Exchange and Marquee Building', 'The Playbill Building', 'Proscenium House', 'The Showboat Building', 'Overture Tower'],
    'glass': ['One Curtain Square', 'Marquee Square East', 'The Spotlight', 'Two Curtain Square', 'Orange Grove Tower'],
    'restaurant': ['Encore Diner', 'The Green Room', 'Intermission Cafe', 'Sardine and Lemon', 'The Stage Door Deli', 'Second Act Grill'],
}
_used = {k: 0 for k in NAMES}
def name_for(kind):
    i = _used[kind]; _used[kind] += 1
    return NAMES[kind][i] if i < len(NAMES[kind]) else None

def design(b, ch, role, R, c, avail_bays, depth_max, road):
    """One lot's design: style, w, d, storeys, extras. role: corner | avenue | street | broadway | square-front."""
    lo, hi = b['storeys']
    ns, sqn = near_square(c)
    nt = near_theatres(c)
    edge = b['id'] in GLASS_BLOCKS
    st = None; w = 3; dd = min(7, depth_max); n = 5; extra = {}; use = 'mixed'
    if ch == 'square':
        if role in ('corner', 'broadway', 'square-front') or (role == 'avenue' and ns < 260):
            r = R.random()
            st = 'glass' if (edge and GLASS_LEFT[0] > 0 and r < 0.5) else ('prewar' if r > 0.72 else 'deco')
            if st == 'glass': GLASS_LEFT[0] -= 1
            w = min(avail_bays, R.choice([6, 7, 7])); dd = min(depth_max, 7)
            top = 56 if ns < 140 else 48 if ns < 260 else 40
            n = int(round(top * (0.62 + 0.38 * R.random())))
            if st == 'prewar': n = min(n, 27)
            use = R.choice(['office', 'office', 'hotel'])
            if ns < 260 and st != 'glass':   # on a square: a street wall of 8-12 storeys, then the tower set back in two steps
                extra['podium'] = R.randint(8, 12)
        elif role == 'avenue':
            st = 'prewar' if R.random() < 0.4 else 'deco'; w = min(avail_bays, R.choice([4, 5, 6])); dd = min(depth_max, 7)
            n = R.randint(18, 30) if st == 'deco' else R.randint(16, 26); use = R.choice(['office', 'hotel', 'apartments'])
        else:
            st = R.choice(['prewar', 'deco', 'deco']); w = min(avail_bays, R.choice([3, 4, 4, 5])); dd = min(depth_max, R.choice([6, 7]))
            n = R.randint(10, 18); use = R.choice(['hotel', 'apartments', 'office', 'mixed'])
    elif ch == 'behind':
        if role == 'corner':
            st = 'deco' if R.random() < 0.6 else 'prewar'; w = min(avail_bays, R.choice([4, 5, 5])); dd = min(depth_max, R.choice([6, 7]))
            n = R.randint(13, 17); use = R.choice(['hotel', 'hotel', 'office'])
        elif role == 'avenue':
            st = R.choice(['tenement', 'castiron', 'prewar']); w = min(avail_bays, R.choice([2, 3, 4])); dd = min(depth_max, R.choice([5, 6, 7]))
            n = {'tenement': R.randint(5, 7), 'castiron': R.randint(6, 8), 'prewar': R.randint(10, 14)}[st]; use = 'mixed'
        else:   # the side streets running down to Broadway: the theatres' own streets
            r = R.random()
            st = 'theatre' if r < 0.42 else 'tenement' if r < 0.72 else 'castiron' if r < 0.9 else 'deco'
            if st == 'theatre': w = min(avail_bays, R.choice([4, 5, 5, 6])); dd = min(depth_max, 7); n = R.randint(4, 6); use = 'theatre-front'
            elif st == 'deco': w = min(avail_bays, R.choice([4, 5])); dd = min(depth_max, 6); n = R.randint(11, 15); use = 'hotel'
            else: w = min(avail_bays, R.choice([2, 3, 3, 4])); dd = min(depth_max, R.choice([4, 5, 6])); n = R.randint(4, 7) if st == 'tenement' else R.randint(5, 8); use = R.choice(['apartments', 'mixed', 'restaurant'])
    elif ch == 'avenue':
        inner = road and road.get('id') in ('avenue-0', 'avenue-1')   # Marquee and Curtain Avenues face the district's core
        if role == 'corner':
            st = R.choice(['deco', 'deco', 'prewar']) if inner else R.choice(['prewar', 'prewar', 'deco'])
            w = min(avail_bays, R.choice([5, 6, 7])); dd = min(depth_max, 7)
            n = R.randint(18, 25) if inner else R.randint(14, 22); use = R.choice(['hotel', 'office', 'office'])
            if nt < 330: n = min(n, R.randint(16, 20))      # stepping down toward the theatres
        elif role == 'avenue':
            st = R.choice(['prewar', 'tenement', 'deco', 'castiron']); w = min(avail_bays, R.choice([2, 3, 4]))
            dd = min(depth_max, R.choice([6, 7]))
            n = {'prewar': R.randint(10, 18), 'tenement': R.randint(5, 7), 'deco': R.randint(16, 22), 'castiron': R.randint(6, 8)}[st]
            use = R.choice(['mixed', 'apartments', 'office'])
        else:
            # the side streets: theatres near the inner avenue and the squares, lofts and walk-ups further off
            k = c[1]
            from_inner = min(abs(k - (-205)), abs(k - 89))
            pth = 0.45 if from_inner < 90 else 0.18 if from_inner < 160 else 0.05
            r = R.random()
            st = 'theatre' if r < pth else R.choice(['tenement', 'tenement', 'tenement', 'castiron', 'castiron', 'prewar'])
            if st == 'theatre': w = min(avail_bays, R.choice([4, 5, 6])); dd = min(depth_max, 7); n = R.randint(4, 6); use = 'theatre-front'
            elif st == 'prewar': w = min(avail_bays, R.choice([3, 4])); dd = min(depth_max, R.choice([5, 6, 7])); n = R.randint(9, 15); use = R.choice(['apartments', 'hotel'])
            else: w = min(avail_bays, R.choice([2, 3, 3, 4])); dd = min(depth_max, R.choice([4, 5, 6, 7])); n = R.randint(4, 7) if st == 'tenement' else R.randint(5, 8); use = R.choice(['apartments', 'mixed', 'mixed', 'restaurant', 'shop'])
    else:   # the superblock's infill (band 3-13): low and busy, below the halls' own heights
        if role == 'broadway':
            st = 'theatre' if R.random() < 0.7 else 'tenement'; w = min(avail_bays, R.choice([4, 5])); dd = min(depth_max, 7)
            n = R.randint(4, 6) if st == 'theatre' else R.randint(5, 7); use = 'theatre-front' if st == 'theatre' else 'mixed'
        elif role == 'corner':
            st = R.choice(['deco', 'prewar']); w = min(avail_bays, R.choice([4, 5])); dd = min(depth_max, R.choice([5, 6, 7])); n = R.randint(9, 14); use = 'hotel'
        else:
            st = R.choice(['tenement', 'tenement', 'castiron', 'theatre']); w = min(avail_bays, R.choice([2, 3, 4]) if st != 'theatre' else 4)
            dd = min(depth_max, R.choice([4, 5, 6])); n = R.randint(4, 7) if st == 'tenement' else R.randint(5, 8) if st == 'castiron' else R.randint(3, 5)
            use = 'theatre-front' if st == 'theatre' else R.choice(['apartments', 'mixed', 'restaurant'])
    a, z = allowed(b, st)
    n = max(a, min(z, n))
    if st == 'deco' and n < 12 and ch != 'super': n = max(n, min(z, 12))
    if st in ('glass',): use = 'office'
    if st == 'theatre': use = 'theatre-front'
    return st, max(2, w), max(2, dd), n, use, extra

# ------------------------------------------------------------------ packing
LOTS = []
def place(b, region, f, role_fn, ch, corner_first=False):
    """Walk one frontage f of region, placing lots."""
    s0, u, o, L = f['s0'], f['u'], f['o'], f['L']
    t = 0.0; k = 0
    while t < L - 11.9:
        # how far the frontage is free from here (2 bays deep probe)
        free = 0
        for nb in range(2, 60):
            at = [s0[0] + u[0] * t, s0[1] + u[1] * t]
            if nb * BAY > L - t + 0.05 or not fits(rect(at, o, nb * BAY, 2 * BAY - 0.5), region): break
            free = nb
        if free < 2:
            t += 1.5; continue
        at = [s0[0] + u[0] * t, s0[1] + u[1] * t]
        # depth available
        dmax = 0
        for dd in range(2, 9):
            if fits(rect(at, o, 2 * BAY, dd * BAY), region): dmax = dd
            else: break
        role = role_fn(t, L, free, k)
        c = [at[0] + u[0] * 6 - o[0] * 6, at[1] + u[1] * 6 - o[1] * 6]
        R = rng(b['id'], f['i'], k, round(t, 1))
        st, w, dd, n, use, extra = design(b, ch, role, R, c, free, dmax, f['road'])
        w = min(w, free)
        if free - w == 1: w = w + 1 if w + 1 <= free and w < 8 else max(2, w - 1)
        ok = None
        for ww in range(w, 1, -1):
            for d2 in range(min(dd, dmax), 1, -1):
                R4 = rect(at, o, ww * BAY, d2 * BAY)
                if fits(R4, region): ok = (ww, d2, R4); break
            if ok: break
        if not ok:
            t += 1.5; continue
        ww, d2, R4 = ok
        if st in ('deco', 'prewar', 'glass') and min(ww, d2) < 3 and n > 12: n = max(allowed(b, st)[0], 12 if st != 'glass' else 20)
        if st == 'glass' and min(ww, d2) < 5: st = 'deco'; n = max(allowed(b, 'deco')[0], min(n, allowed(b, 'deco')[1]))
        lot = {'block': b['id'], 'R': R4, 'bb': cs.bbox(R4), 'at': at, 'rot': rot_of(o), 'w': ww, 'd': d2, 'style': st, 'storeys': n,
               'use': use, 'role': role, 'ch': ch, 'podium': extra.get('podium'), 'road': (f['road'] or {}).get('id'), 'seed': R.randint(1000, 999999), 'R_': R}
        PLACED.append(lot); LOTS.append(lot)
        t += ww * BAY + GAP; k += 1

def pack_block(b):
    ch = character(b)
    P = b['poly']
    F = [f for f in edge_frames(P) if f['road']]
    cls = lambda f: {'broadway': 0, 'avenue': 1, 'street': 2}.get(f['road']['class'], 3)
    F.sort(key=lambda f: (cls(f), -f['L']))
    road_edges = {f['i'] for f in F}
    n = len(P)
    for f in F:
        prev_road = ((f['i'] - 1) % n) in road_edges; next_road = ((f['i'] + 1) % n) in road_edges
        # with u running from s0: is the start at edge's a (then 'before' is prev edge) or at b?
        start_is_a = f['s0'] is f['a']
        start_corner = prev_road if start_is_a else next_road
        end_corner = next_road if start_is_a else prev_road
        c = f['road']['class']
        def role_fn(t, L, free, k, c=c, sc=start_corner, ec=end_corner):
            if c == 'broadway': return 'broadway'
            if c == 'avenue':
                if (k == 0 and sc and t < 7) or (ec and L - t < 7.5 * BAY): return 'corner'
                return 'avenue'
            return 'street'
        place(b, P, f, role_fn, ch)

def pack_region(region, ch_block, edges_wanted):
    F = [f for f in edge_frames(region) if f['road'] and f['road']['class'] in edges_wanted]
    cls = lambda f: {'broadway': 0, 'avenue': 1, 'street': 2}.get(f['road']['class'], 3)
    F.sort(key=lambda f: (cls(f), -f['L']))
    for f in F:
        c = f['road']['class']
        def role_fn(t, L, free, k, c=c):
            if c == 'broadway': return 'broadway'
            if c == 'avenue' and k == 0 and t < 50: return 'corner'
            return 'street' if c == 'street' else 'avenue'
        place(ch_block, region, f, role_fn, 'super')

# ------------------------------------------------------------------ the open lots: a pocket park, a surface car park, two garages
OPEN = []
def open_lot(R4, block, use, name, ground_kind):
    if any(cs.polys_overlap(R4, o['R']) for o in PLACED): return False
    OPEN.append({'R': R4, 'block': block, 'use': use, 'name': name, 'ground': ground_kind}); PLACED.append({'R': R4, 'bb': cs.bbox(R4)}); return True

RESERVED = {}
for key, R4, blk, use, nm, gk in (
        ('garage-a', [[164.6, -330.0], [200.58, -330.0], [200.58, -300.0], [164.6, -300.0]], 'block-1--1', 'garage', 'Marquee Avenue Garage', None),
        ('garage-b', [[-87.48, 180.0], [-51.5, 180.0], [-51.5, 210.0], [-87.48, 210.0]], 'block--1-1s', 'garage', 'Curtain Avenue Garage', None),
        ('park', [[14.62, 196.0], [44.6, 196.0], [44.6, 222.0], [14.62, 222.0]], 'block-0-1s', 'other', 'Understudy Park', 'park'),
        ('carpark', [[262.0, 9.0], [304.0, 9.0], [304.0, 58.98], [262.0, 58.98]], 'block-super', 'other', 'Stage Door Car Park', 'parking')):
    if open_lot(R4, blk, use, nm, gk): RESERVED[key] = R4
# the order: the squares' blocks first (their Broadway and avenue fronts are the grandest), then the rest
order = sorted(BLOCKS, key=lambda b: ({'square': 0, 'avenue': 1, 'behind': 2, 'super': 3}[character(b)], b['id']))
SUPER = next(b for b in BLOCKS if b['id'] == 'block-super')
for b in order:
    if b['id'] == 'block-super': continue
    pack_block(b)
# the superblock's infill: behind the west near-row fronts (onto Curtain Avenue), and east of Carol Morsani Hall to 16th Street
# (behind the east near-row fronts and the street's east end block, and Broadway's frontage past the built stretch).
WEST_INFILL = [[-137.0, 0.0], [-14.0, 0.0], [-14.0, 59.0], [-137.0, 59.0]]
x_e0 = 230.0
EAST_INFILL = [[x_e0, z_north_line(x_e0)], [404.55, z_north_line(404.55)], [404.55, 59.0], [x_e0, 59.0]]
pack_region(EAST_INFILL, SUPER, ('broadway', 'avenue', 'street'))
pack_region(WEST_INFILL, SUPER, ('avenue',))

def interior_rect(b, w, h, prefer):
    """An open rectangle inside block b, clear of every lot, nearest the preferred point."""
    x0, z0, x1, z1 = cs.bbox(b['poly']); best = None
    for x in [x0 + 1 + i * 3 for i in range(int((x1 - x0 - w) / 3) + 1)]:
        for z in [z0 + 1 + j * 3 for j in range(int((z1 - z0 - h) / 3) + 1)]:
            R4 = [[x, z], [x + w, z], [x + w, z + h], [x, z + h]]
            if not all(cs.inside(p, b['poly']) for p in R4): continue
            if any(cs.bb_overlap(cs.bbox(R4), o['bb'], -0.01) and cs.polys_overlap(R4, o['R']) for o in PLACED): continue
            if any(cs.bb_overlap(cs.bbox(R4), pb, 0.5) and cs.polys_overlap(R4, P) for P, pb in zip(OBST, OBST_BB)): continue
            dd = math.hypot(x + w / 2 - prefer[0], z + h / 2 - prefer[1])
            if best is None or dd < best[0]: best = (dd, R4)
    return best[1] if best else None

# ------------------------------------------------------------------ faces, corners, colours, the budget
def face_info(lot):
    """[front, west, back, east] of the kit for a placed lot, from what is outside each face."""
    R = lot['R']   # at, at+uW, at+uW-oD, at-oD : front edge R0->R1, east edge R1->R2, back R2->R3, west R3->R0
    edges = {0: (R[0], R[1]), 3: (R[1], R[2]), 2: (R[2], R[3]), 1: (R[3], R[0])}
    c = cs.centroid(R); out = []
    for k in range(4):
        a, b = edges[k]; L = math.hypot(b[0] - a[0], b[1] - a[1]); m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        n = [m[0] - c[0], m[1] - c[1]]; nn = math.hypot(*n); n = [n[0] / nn, n[1] / nn]
        # the normal must be perpendicular to the edge: use the edge's own
        e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; pn = [e[1], -e[0]]
        if pn[0] * n[0] + pn[1] * n[1] < 0: pn = [-pn[0], -pn[1]]
        street = any(cs.road_hit(d, [m[0] + pn[0] * t + e[0] * s * L, m[1] + pn[1] * t + e[1] * s * L], 0) for t in (3, 8) for s in (-0.3, 0, 0.3))
        touch = 0
        for s in (-0.35, 0, 0.35):
            q = [m[0] + pn[0] * 0.35 + e[0] * s * L, m[1] + pn[1] * 0.35 + e[1] * s * L]
            if any(o is not lot and cs.bb_overlap([q[0], q[1], q[0], q[1]], o['bb'], 0.01) and cs.inside(q, o['R']) for o in PLACED if 'R' in o): touch += 1
            elif any(cs.inside(q, P) for P in OBST[:-1]): touch += 1
        out.append('party' if touch >= 2 else 'street' if street else ('back' if k == 2 else 'side'))
    if out[0] != 'street':   # a lot packed on a frontage always fronts its road; the probe can miss at a slant
        out[0] = 'street'
    return out

for lot in LOTS:
    lot['faces'] = face_info(lot)
    R = lot['R_']
    st = lot['style']
    if lot['faces'][0] == 'street' and ('street' in (lot['faces'][1], lot['faces'][3])):
        lot['corner'] = R.choice(CORNERS[st])
    lot['variant'] = R.randrange(NPAL[st])

def neighbours(lot):
    bb = lot['bb']
    return [o for o in LOTS if o is not lot and cs.bb_overlap(bb, o['bb'], 0.3) and
            min(cs.ring_dist(p, o['R']) for p in lot['R']) < 0.3 or (o is not lot and cs.bb_overlap(bb, o['bb'], 0.3) and min(cs.ring_dist(p, lot['R']) for p in o['R']) < 0.3)]
for lot in LOTS: lot['nb'] = neighbours(lot)
for _ in range(4):
    clash = 0
    for lot in LOTS:
        for o in lot['nb']:
            if o['style'] == lot['style'] and o['variant'] == lot['variant']:
                lot['variant'] = (lot['variant'] + 1) % NPAL[lot['style']]; clash += 1
    if not clash: break
# neighbours of one style and the same height read as one building: nudge one of them
for lot in LOTS:
    for o in lot['nb']:
        if o['style'] == lot['style'] and o['storeys'] == lot['storeys']:
            a, z = allowed(next(b for b in BLOCKS if b['id'] == lot['block']), lot['style'])
            lot['storeys'] = lot['storeys'] + 1 if lot['storeys'] + 1 <= z else lot['storeys'] - 1

# crowns: the square towers carry the city's crowns; elsewhere the kit's own choice, some turned off
deco_rank = sorted([l for l in LOTS if l['style'] == 'deco' and l['ch'] == 'square'], key=lambda l: -l['storeys'])
for i, l in enumerate(deco_rank):
    l['crown'] = 'crown/deco-spire' if i < 3 else 'crown/deco-ziggurat' if i % 3 != 2 else False
for l in LOTS:
    if l['style'] == 'glass': l['crown'] = l['R_'].choice(['crown/glass-slope', 'crown/glass-mast'])
    if l['style'] == 'prewar' and l['storeys'] >= 14 and 'crown' not in l: l['crown'] = 'crown/prewar-penthouse' if l['R_'].random() < 0.5 else False

def instances(l): return 2 * (l['w'] + l['d']) * l['storeys'] + l['w'] * l['d']
def tile_of(l):
    c = cs.centroid(l['R']); return (int(math.floor(c[0] / 250)), int(math.floor(c[1] / 250)))
for _ in range(40):
    per = {}
    for l in LOTS: per.setdefault(tile_of(l), []).append(l)
    over = [(k, v) for k, v in per.items() if sum(instances(l) for l in v) > 28500 or len(v) > 145]
    if not over: break
    for k, v in over:
        v.sort(key=lambda l: -instances(l))
        for l in v[:6]:
            a, z = allowed(next(b for b in BLOCKS if b['id'] == l['block']), l['style'])
            l['storeys'] = max(a, int(l['storeys'] * 0.9))

# ------------------------------------------------------------------ names
for l in LOTS:
    if l['use'] == 'theatre-front': l['name'] = name_for('theatre')
for l in sorted([l for l in LOTS if l['style'] == 'glass'], key=lambda l: -l['storeys']): l['name'] = name_for('glass')
for l in sorted([l for l in LOTS if l['use'] == 'hotel' and l['storeys'] >= 12], key=lambda l: -l['storeys'])[:len(NAMES['hotel'])]: l['name'] = name_for('hotel')
for l in sorted([l for l in LOTS if l['use'] == 'office' and l['style'] != 'glass'], key=lambda l: -l['storeys'])[:len(NAMES['office'])]: l['name'] = name_for('office')
for l in [l for l in LOTS if l['use'] == 'restaurant'][:len(NAMES['restaurant'])]: l['name'] = name_for('restaurant')

# ------------------------------------------------------------------ the squares: their plazas (Broadway's roadbed given to people, as at
# Times Square), a landmark each, kerbs; the pocket park and the car parks
def strip_cross(z0, half):
    """Broadway's corridor (w 0 .. -22) between the avenue's two kerb lines z0 +- half: a long thin diamond (the bow-tie)."""
    pts = []
    for w in (0.0, -22.0):
        for zz in (z0 - half, z0 + half):
            # the point on Broadway's line w where z = zz
            # p = O + u U + w N; z = O1 + u U1 + w N1 -> u = (zz - O1 - w N1) / U1
            u = (zz - O[1] - w * N[1]) / U[1]; pts.append(P_uw(u, w))
    a, b, c_, e = pts   # (w0,zN) (w0,zS) (w-22,zN) (w-22,zS)
    return [a, b, e, c_]
GROUND, LANDMARKS, COLLISION, PLACES, PARKING, FURN, PLANT = [], [], [], [], [], [], []
sq_plaza = {}
for nm, at in SQUARES.items():
    z0 = at[1]; dia = strip_cross(z0, 15.0 - 2.0)
    # keep it 2 m in from each kerb line and 2 m in from each building line: the plaza proper
    c = cs.centroid(dia); dia = [[c[0] + (p[0] - c[0]) * 0.86, c[1] + (p[1] - c[1]) * 0.86] for p in dia]
    sq_plaza[nm] = dia
    GROUND.append({'kind': 'plaza', 'poly': [[round(x, 2), round(z, 2)] for x, z in dia], 'name': nm, 'site': 'square-marquee' if nm == 'Marquee Square' else 'square-curtain', 'note': "the bow-tie: Broadway's roadbed between the avenue's kerbs given to people (an integration question: traffic)"})
    COLLISION.append({'kind': 'kerb', 'line': [[round(x, 2), round(z, 2)] for x, z in dia + [dia[0]]], 'height': 0.15})
def plaza_pt(nm, f_along, f_across=0.0):
    dia = sq_plaza[nm]; a = [(dia[0][0] + dia[3][0]) / 2, (dia[0][1] + dia[3][1]) / 2]; b = [(dia[1][0] + dia[2][0]) / 2, (dia[1][1] + dia[2][1]) / 2]
    p = [a[0] + (b[0] - a[0]) * f_along, a[1] + (b[1] - a[1]) * f_along]
    return [p[0] + N[0] * f_across, p[1] + N[1] * f_across]

def box(c, w, h, ang):
    cu, su = math.cos(ang), math.sin(ang)
    return [[round(c[0] + cu * x - su * z, 2), round(c[1] + su * x + cu * z, 2)] for x, z in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
ang_b = math.atan2(U[1], U[0])
m_at = plaza_pt('Marquee Square', 0.5)
LANDMARKS.append({'id': 's01-M001', 'name': 'The Half-Price Steps (ticket booth under red glass steps)', 'at': [round(m_at[0], 2), round(m_at[1], 2)],
                  'footprint': box(m_at, 18.0, 7.0, ang_b), 'height': 5.5, 'rot': round(-ang_b, 6),
                  'spec': {'kind': 'ticket-steps', 'steps': 16, 'glass': 'red', 'booth': [6, 3]}, 'site': 'square-marquee'})
c_at = plaza_pt('Curtain Square', 0.5)
LANDMARKS.append({'id': 's01-M002', 'name': 'The Curtain Call (bronze figures on a granite drum)', 'at': [round(c_at[0], 2), round(c_at[1], 2)],
                  'footprint': box(c_at, 5.0, 5.0, ang_b), 'height': 7.0, 'rot': round(-ang_b, 6), 'spec': {'kind': 'statue', 'plinth': 2.6, 'figures': 3},
                  'site': 'square-curtain'})
PLACES.append({'id': 's01-P001', 'name': 'Marquee Square', 'kind': 'square', 'at': [round(v, 2) for v in plaza_pt('Marquee Square', 0.2)], 'facing': round(math.pi / 2 - ang_b, 4), 'site': 'square-marquee'})
PLACES.append({'id': 's01-P002', 'name': 'Curtain Square', 'kind': 'square', 'at': [round(v, 2) for v in plaza_pt('Curtain Square', 0.8)], 'facing': round(-math.pi / 2 - ang_b, 4), 'site': 'square-curtain'})
for nm in SQUARES:
    for f in (0.12, 0.3, 0.7, 0.88):
        for s in (-6.5, 6.5):
            p = plaza_pt(nm, f, s); PLANT.append({'kind': 'royal-palm', 'at': [round(p[0], 2), round(p[1], 2)], 'scale': 1.1})
    for f in (0.2, 0.4, 0.6, 0.8):
        p = plaza_pt(nm, f, 0 if nm == 'Curtain Square' else 4.5); FURN.append({'kind': 'bench', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': round(-ang_b, 4)})
    for f in (0.05, 0.95):
        p = plaza_pt(nm, f); FURN.append({'kind': 'kiosk' if f < 0.5 else 'newsstand', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': round(-ang_b, 4)})
# the doors of the game's own houses (fast-travel spots), on the theatres' pavement
for i, (nm, u) in enumerate([('The Midtown: house 1 (doors)', 12.0), ('The Midtown: Theatre 2 (doors)', 31.0), ('Van Wezel Hall (doors)', 91.6), ('Carol Morsani Hall (doors)', 185.5)]):
    p = P_uw(u, -2.6); PLACES.append({'id': 's01-P%03d' % (3 + i), 'name': nm, 'kind': 'theatre-door', 'at': [round(p[0], 2), round(p[1], 2)], 'facing': round(math.atan2(-N[0], -N[1]), 4)})

# the pocket park and the car parks
park_lot = RESERVED.get('park')
car_lot = RESERVED.get('carpark')
garages = [(blk, RESERVED[k]) for k, blk in (('garage-a', 'block-1--1'), ('garage-b', 'block--1-1s')) if k in RESERVED]

# ------------------------------------------------------------------ the streets' furniture and planting
def road_edges_of(P):
    return [f for f in edge_frames(P) if f['road']]
SEEN = set()
def along(f, every, off, fn, start=None, tag=''):
    L = f['L']; n = max(1, int(L // every)); s = (L - (n - 1) * every) / 2 if start is None else start
    for i in range(n):
        t = s + i * every
        if t > L: break
        p = [f['s0'][0] + f['u'][0] * t + f['o'][0] * off, f['s0'][1] + f['u'][1] * t + f['o'][1] * off]
        key = (tag, round(p[0] / 4), round(p[1] / 4))
        if key in SEEN: continue
        if any(cs.inside(p, P) for P in OBST): continue
        if any(cs.inside(p, dia) for dia in sq_plaza.values()): continue
        SEEN.add(key); fn(p, f)
frontages = []
for b in BLOCKS:
    if b['id'] == 'block-super': continue
    frontages += road_edges_of(b['poly'])
frontages += [f for f in road_edges_of(EAST_INFILL) + road_edges_of(WEST_INFILL) if f['road']['class'] != 'broadway' or True]
for f in frontages:
    cls = f['road']['class']; rot = round(rot_of(f['o']), 4)
    if f['road']['id'] == 'broadway' and any(cs.inside([f['s0'][0] + f['u'][0] * f['L'] / 2 + f['o'][0] * 3, f['s0'][1] + f['u'][1] * f['L'] / 2 + f['o'][1] * 3], P) for P in OBST): continue
    along(f, 30 if cls == 'avenue' else 26, 3.2 if cls != 'avenue' else 4.0, lambda p, f: FURN.append({'kind': 'streetlight', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': rot}))
    tree = 'royal-palm' if cls == 'avenue' else 'street-tree'
    along(f, 30 if cls == 'avenue' else 26, 2.6 if cls != 'avenue' else 3.4, lambda p, f: PLANT.append({'kind': tree, 'at': [round(p[0], 2), round(p[1], 2)], 'scale': 1.0}), start=15 if cls == 'avenue' else 13, tag='tree')
    along(f, 90, 1.2, lambda p, f: FURN.append({'kind': 'hydrant', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': rot}), start=20, tag='hydrant')
    along(f, 60, 3.0, lambda p, f: FURN.append({'kind': 'bin', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': rot}), start=6, tag='bin')
    if cls == 'avenue' and f['L'] > 80:
        bus = []
        along(f, 200, 4.4, lambda p, f: bus.append(p), start=f['L'] / 2, tag='bus')
        for p in bus:
            FURN.append({'kind': 'bus-stop', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': rot})
            PLACES.append({'id': 's01-P%03d' % (len(PLACES) + 1), 'name': '%s bus stop' % f['road']['name'] if f['road'].get('name') else 'Bus stop', 'kind': 'stop', 'at': [round(p[0] + f['o'][0] * 1.2, 2), round(p[1] + f['o'][1] * 1.2, 2)], 'facing': rot})
# traffic lights at the district's grid crossings
G = d['downtownGrid']
xs = [G['streetX0'] + G['streetPitch'] * k for k in range(G['streetK'][0], G['streetK'][1] + 1)]
zs = [G['avenueZ0'] + G['avenuePitch'] * j for j in range(G['avenueJ'][0], G['avenueJ'][1] + 1)]
for x in xs:
    for z in zs:
        if not cs.inside([x, z], DIST['poly']) or any(cs.inside([x, z], P) for P in OBST): continue
        if not (cs.road_hit(d, [x, z + 20], 0) and cs.road_hit(d, [x, z - 20], 0)): continue   # a street ending here is not a crossing
        for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [x + sx * 10.5, z + sz * 16.5]
            if cs.district_at(d, p) and not any(cs.inside(p, P) for P in OBST): FURN.append({'kind': 'traffic-light', 'at': [round(p[0], 2), round(p[1], 2)], 'rot': 0})

# ------------------------------------------------------------------ the file
def R2(P): return [[round(x, 3), round(z, 3)] for x, z in P]
lots_out = []
li = 0
ordered = sorted(LOTS, key=lambda l: (l['block'], round(cs.centroid(l['R'])[1]), round(cs.centroid(l['R'])[0])))
for l in ordered:
    li += 1; l['id'] = 's01-L%03d' % li
    spec = {'style': l['style'], 'w': l['w'], 'd': l['d'], 'storeys': l['storeys'], 'seed': l['seed'], 'faces': l['faces'],
            'variant': l['variant'], 'lettering': False}
    if l.get('corner'): spec['corner'] = l['corner']
    if l.get('podium') and l['style'] in ('deco', 'prewar') and min(l['w'], l['d']) >= 4 and l['storeys'] > l['podium'] + 4:
        p_ = l['podium']; rest = l['storeys'] - p_
        if min(l['w'], l['d']) >= 6 and rest >= 14: m_ = int(round(rest * 0.6)); spec['tiers'] = [[p_, 0], [m_, 1], [rest - m_, 2]]
        else: spec['tiers'] = [[p_, 0], [rest, 1]]
    if 'crown' in l: spec['crown'] = l['crown']
    o = {'id': l['id'], 'block': l['block'], 'poly': R2(l['R']), 'use': l['use']}
    if l.get('name'): o['name'] = l['name']
    if l['style'] not in NATIVE:
        o['styleOverride'] = True
        o['note'] = OVERRIDE_NOTE[l['style']]
    o['building'] = {'spec': spec, 'at': [round(l['at'][0], 3), round(l['at'][1], 3)], 'rot': round(l['rot'], 6)}
    lots_out.append(o)
for op in OPEN:
    li += 1; o = {'id': 's01-L%03d' % li, 'block': op['block'], 'poly': R2(op['R']), 'use': op['use'], 'building': None}
    if op['name']: o['name'] = op['name']
    lots_out.append(o); op['id'] = o['id']
    if op['ground']: GROUND.append({'kind': op['ground'], 'poly': R2(op['R']), 'lot': o['id']})
if park_lot:
    c = cs.centroid(park_lot)
    for dx, dz in ((-9, -7), (9, -7), (-9, 7), (9, 7), (0, 0)): PLANT.append({'kind': 'live-oak' if dx or dz else 'flowerbed', 'at': [round(c[0] + dx, 2), round(c[1] + dz, 2)], 'scale': 1.0})
    for dx in (-5, 5): FURN.append({'kind': 'bench', 'at': [round(c[0] + dx, 2), round(c[1] + 4, 2)], 'rot': 0})
    FURN.append({'kind': 'fountain', 'at': [round(c[0], 2), round(c[1] - 4, 2)], 'rot': 0})
    PLACES.append({'id': 's01-P%03d' % (len(PLACES) + 1), 'name': 'Understudy Park', 'kind': 'park', 'at': [round(c[0] + 3, 2), round(c[1] + 8, 2)], 'facing': 0})
    COLLISION.append({'kind': 'fence', 'line': R2([park_lot[0], park_lot[1], park_lot[2]]), 'height': 1.1})
if car_lot:
    c = cs.centroid(car_lot)
    PARKING.append({'id': 's01-K001', 'kind': 'lot', 'poly': R2(car_lot), 'spaces': 110, 'entrance': [round(c[0], 2), round(car_lot[2][1], 2)], 'name': 'Stage Door Car Park'})
    PLACES.append({'id': 's01-P%03d' % (len(PLACES) + 1), 'name': 'Stage Door Car Park', 'kind': 'parking', 'at': [round(c[0], 2), round(c[1], 2)], 'facing': 0})
for i, (bid, g) in enumerate(garages):
    c = cs.centroid(g)
    PARKING.append({'id': 's01-K%03d' % (2 + i), 'kind': 'garage', 'poly': R2(g), 'spaces': 260 + 40 * i, 'levels': 6 - i, 'entrance': [round(g[0][0], 2), round(c[1], 2)],
                    'name': ['Marquee Avenue Garage', 'Curtain Avenue Garage'][i]})
    COLLISION.append({'kind': 'solid', 'poly': R2(g), 'top': 3.0 * (6 - i)})
# places for the named lots: on the pavement out of the front's middle
for l in ordered:
    if not l.get('name') or len(PLACES) > 120: continue
    W = l['w'] * BAY; c, s = math.cos(l['rot']), math.sin(l['rot'])
    mid = [l['at'][0] + c * W / 2, l['at'][1] - s * W / 2]; out = [-s, -c]
    p = [mid[0] + out[0] * 2.5, mid[1] + out[1] * 2.5]
    kind = {'theatre-front': 'theatre-door', 'hotel': 'landmark', 'office': 'work', 'restaurant': 'restaurant'}.get(l['use'], 'landmark')
    PLACES.append({'id': 's01-P%03d' % (len(PLACES) + 1), 'name': l['name'], 'kind': kind, 'at': [round(p[0], 2), round(p[1], 2)], 'facing': round(l['rot'] + math.pi, 4), 'lot': l['id']})
# street parking along the side streets of the avenue blocks (a line on each kerb)
for b in BLOCKS:
    if character(b) != 'avenue': continue
    for f in road_edges_of(b['poly']):
        if f['road']['class'] != 'street': continue
        a = [f['s0'][0] + f['u'][0] * 20 + f['o'][0] * 5.5, f['s0'][1] + f['u'][1] * 20 + f['o'][1] * 5.5]
        e = [f['s0'][0] + f['u'][0] * (f['L'] - 20) + f['o'][0] * 5.5, f['s0'][1] + f['u'][1] * (f['L'] - 20) + f['o'][1] * 5.5]
        PARKING.append({'id': 's01-K%03d' % (len(PARKING) + 2), 'kind': 'street', 'line': R2([a, e]), 'spaces': int((f['L'] - 40) // 6.5)})

S = {
    'format': 'midtown-city-section', 'version': 1.1, 'id': 's01-theatre-district', 'name': 'Theatre District',
    'author': 'section helper 1 (tools/sections/s01.py)', 'made': '2026-12-22', 'status': 'done', 'districts': ['dt-theatre-district'],
    'note': 'Generated by tools/sections/s01.py from the map and its design tables: do not edit by hand, change the tables and run it again. '
            "The superblock (the game's theatres, Broadway's built stretch and its fronts) is left to the page except two infills: behind the "
            "west near-row fronts onto Curtain Avenue, and east of Carol Morsani Hall to 16th Street. The squares' plazas are Broadway's roadbed "
            'between the avenue kerbs (an integration question).',
    'lots': lots_out, 'rules': [], 'landmarks': LANDMARKS, 'ground': GROUND, 'furniture': FURN, 'planting': PLANT, 'places': PLACES,
    'parking': PARKING, 'collision': COLLISION,
}
json.dump(S, open(OUT, 'w', encoding='utf-8'), indent=None, separators=(',', ':'))

# ------------------------------------------------------------------ the report
if __name__ == '__main__':
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    from collections import Counter
    built = [l for l in LOTS]
    print('wrote', os.path.relpath(OUT, ROOT), '%.0f kB' % (os.path.getsize(OUT) / 1024))
    print('lots %d (buildings %d, open %d)' % (len(lots_out), len(built), len(OPEN)))
    print('styles', dict(Counter(l['style'] for l in built)))
    print('uses', dict(Counter(l['use'] for l in built)))
    print('by character', dict(Counter(l['ch'] for l in built)))
    print('override', sum(1 for l in built if l['style'] not in NATIVE))
    print('instances (estimate) %d' % sum(instances(l) for l in built))
    per = {}
    for l in built:
        a = per.setdefault(tile_of(l), [0, 0]); a[0] += 1; a[1] += instances(l)
    print('busiest tiles', sorted(per.items(), key=lambda kv: -kv[1][1])[:4])
    print('tallest', sorted(((l['storeys'], l['style'], l.get('name') or '', l['block']) for l in built), reverse=True)[:8])
    print('places %d, furniture %d, planting %d, parking %d, landmarks %d' % (len(PLACES), len(FURN), len(PLANT), len(PARKING), len(LANDMARKS)))
    # the existing street against the map (questions for the integration step)
    print('\nTHE EXISTING STREET AGAINST THE MAP')
    for k in d['downtownGrid']['exceptions'][0]['streetsK']:
        r = next(x for x in d['_grid'] if x['id'] == 'street-%da' % k)
        x = r['line'][0][0]; corr = [[x - 9, r['line'][0][1]], [x + 9, r['line'][0][1]], [x + 9, r['line'][1][1]], [x - 9, r['line'][1][1]]]
        hits = [f['name'] for f in d['existing']['fronts'] if cs.polys_overlap(corr, f['poly'])]
        u, _ = uw([x, z_north_line(x)])
        cross = [c for c in BW['crossingsU'] if abs(c - u) < 6]
        print('  %s (x %.2f, corridor x %.2f..%.2f, meets Broadway at u %.1f, ends z %.2f): cuts %s%s' % (STREET_NAMES[str(k)], x, x - 9, x + 9, u, r['line'][1][1], ', '.join(hits) or 'nothing',
              '; zebra at u %.2f' % cross[0] if cross else '; no zebra'))
    for f in d['existing']['fronts']:
        if f['name'] in ('the west end', 'the east end'):
            bw_hit = cs.polys_overlap(f['poly'], [[p[0], p[1]] for p in cs.broadway_corridor(d)])
            rd = [r['id'] for r in d['_roads'] if any(cs.road_hit(d, q, 0) is r for q in f['poly'] + [cs.centroid(f['poly'])])]
            print('  %s block %s (top %.1f m): on roads %s' % (f['name'], [[round(a, 2), round(b, 2)] for a, b in f['poly']], f['top'], sorted(set(rd))))
    if '--check' in sys.argv:
        rows = cs.check(OUT, d, idx); ok = cs.table(OUT, rows); print('\n%d/%d PASS' % (sum(r[1] for r in rows), len(rows)))
