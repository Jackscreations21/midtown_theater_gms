"""SECTION 3: THE EXCHANGE, NORTH (2026-12-22). Writes assets/city/sections/s03-the-exchange-north.json from the map
(assets/city/city-map.json) and the design tables below. Stdlib only, deterministic: the same tables always write the same
file.

    python -I tools/sections/s03.py            writes the section and prints its counts and the busiest tiles
    python -I tools/sections/s03.py --stats    prints the counts only

The design (docs/city-sections.md is the format; docs/city-segments.md the kit):
  - The Exchange north of Exchange Avenue: two rows of 84 x 234 m blocks, Tamarind Avenue (z -1246) to Palmetto Avenue
    (z -982) and Palmetto to Exchange Avenue (z -718), 4th Street (k -8) to 24th (k 12); 15th Street's two blocks between
    Palmetto and Exchange are Founders Park (left empty for the streets-and-landscape kit, marked as ground and a place).
  - The peak is round the park: Exchange Tower (west) and The Meridian Building (east) are the landmarks kit's
    (assets/city/landmarks.js); their lots are left for them with a kit-built stand-in spec. Round them the tallest kit
    towers (glass with masts, deco with spires) on through-block lots and corners; the park's sides are faced with the
    grandest fronts (the Stock Exchange and a deco tower across Palmetto Avenue on its north side).
  - The heights follow each block's band from the map (x 0.5 to x 1.25, the checker's rule) and fall away from the park;
    along Tamarind Avenue (the north edge, toward Northgate) the blocks step down to 10-14 storey lofts and older
    commercial buildings (pre-war, and cast-iron lofts by styleOverride).
  - Lots: each block is two half-blocks 7 bays deep back to back; the avenue ends are corners (one building across the
    whole end, or one per half), the long street sides are cut into fronts of 3-10 bays, and the bigger blocks get
    through-block lots for their towers. Faces come from the layout: 'street' on a block edge, 'party' where another
    building abuts, 'back' / 'side' elsewhere.
"""
import json, math, os, random, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
MAP = os.path.join(ROOT, 'assets', 'city', 'city-map.json')
OUT = os.path.join(ROOT, 'assets', 'city', 'sections', 's03-the-exchange-north.json')
SID = 's03'
BAY = 6.0
TILE = 250.0
PI = math.pi
PARK_C = (311.6, -850.0)                         # Founders Park (the map's site)
PARK_BLOCKS = {'block-2--3', 'block-3--3'}
TAMARIND_Z, PALMETTO_Z, EXCHANGE_Z = -1246.0, -982.0, -718.0

# The landmarks kit's two Exchange towers in this section (assets/city/landmarks.js PLACEMENTS: 'r' [cx, cz, w, d] about
# 'at'). Their lots are through-block lots of 13 bays left for them.
LANDMARKS = [
    {'key': 'exchange-tower', 'name': 'Exchange Tower', 'block': 'block-1--3', 'at': [159.0, -850.0], 'size': [74.0, 74.0], 'h': 294,
     'lot_z': (13, 26), 'front': 'E',
     'note': "The landmarks kit's blue glass tower (assets/city/landmarks.js, id exchange-tower): the tallest thing in the city, facing Founders Park across 14th Street.",
     'stand_in': {'style': 'glass', 'w': 12, 'd': 12, 'storeys': 66, 'seed': 30001, 'corner': 'chamfer', 'crown': 'glass-mast', 'top': 'screen',
                  'tiers': [[8, 0], [22, 1], [18, 2], [12, 3], [6, 4]], 'variant': 4}},
    {'key': 'meridian-building', 'name': 'The Meridian Building', 'block': 'block-4--3', 'at': [465.0, -850.0], 'size': [72.0, 72.0], 'h': 263,
     'lot_z': (13, 26), 'front': 'W',
     'note': "The landmarks kit's art-deco setback tower (assets/city/landmarks.js, id meridian-building), facing Founders Park across 16th Street.",
     'stand_in': {'style': 'deco', 'w': 12, 'd': 12, 'storeys': 60, 'seed': 30002, 'corner': 'chamfer', 'crown': 'deco-spire', 'top': 'stepped',
                  'tiers': [[14, 0], [18, 1], [14, 2], [8, 3], [6, 4]], 'variant': 2}},
]

# Names for the prominent buildings (invented; none is the landmarks kit's). Handed out in order of height.
TOWER_NAMES = ['Commodore Tower', 'Gulf National Bank Tower', 'Seaboard Building', 'Pelican Life Building', 'One Palmetto Avenue',
               'Mangrove Trust Building', 'Tarpon Tower', 'Coquina Tower', 'Bayshore Federal Building', 'Founders Plaza',
               'Pinnacle at Founders Park', 'Lighthouse Mutual Building', 'Heron Tower', 'Northstar Building', 'Royal Poinciana Tower',
               'Citrus Exchange Building', 'Two Palmetto Avenue', 'Osprey Tower', 'Tamarind Savings Bank', 'Cypress Tower',
               'Admiralty Building', 'Gulfstream Tower', 'The Wrenfield', 'Sunbelt Center', 'Mariner Building', 'Hibiscus Tower',
               'Palm Life Building', 'Key Harbor Tower', 'Columbia Building', 'Calusa Tower']
LOFT_NAMES = ['The Tamarind Lofts', 'Northgate Commercial Building', 'Cigar Factory Lofts', 'Seaboard Freight Building',
              'Ice House Lofts', 'Packing Company Building', 'The Printworks', 'Citrus Warehouse Lofts']

# ------------------------------------------------------------------ geometry helpers
def r3(v): return round(v + 0.0, 3)
def rect(x0, z0, x1, z1): return [[r3(x0), r3(z0)], [r3(x1), r3(z0)], [r3(x1), r3(z1)], [r3(x0), r3(z1)]]
OPP = {'N': 'S', 'S': 'N', 'E': 'W', 'W': 'E'}
LOCAL_W = {'N': 'W', 'S': 'E', 'W': 'S', 'E': 'N'}   # the world side of the kit's local x = 0 face, per front side
ROT = {'N': 0.0, 'S': PI, 'W': PI / 2, 'E': -PI / 2}

def placement(x0, z0, x1, z1, front):
    """at / rot / w / d for a building filling the box with its front on the given world side (docs/city-sections.md)."""
    if front == 'N': at, w, d = (x0, z0), (x1 - x0) / BAY, (z1 - z0) / BAY
    elif front == 'S': at, w, d = (x1, z1), (x1 - x0) / BAY, (z1 - z0) / BAY
    elif front == 'W': at, w, d = (x0, z1), (z1 - z0) / BAY, (x1 - x0) / BAY
    else: at, w, d = (x1, z0), (z1 - z0) / BAY, (x1 - x0) / BAY
    return [r3(at[0]), r3(at[1])], round(ROT[front], 6), int(round(w)), int(round(d))

def faces_for(front, kinds):
    lw = LOCAL_W[front]
    return [kinds[front], kinds[lw], kinds[OPP[front]], kinds[OPP[lw]]]

# ------------------------------------------------------------------ the design
def blocks_of(m):
    out = []
    for b in m['blocks']:
        if b['district'] != 'dt-exchange': continue
        zs = [p[1] for p in b['poly']]
        if sum(zs) / len(zs) >= -718: continue
        xs = [p[0] for p in b['poly']]
        k, j = (int(t) for t in b['id'][len('block-'):].replace('--', ' -').split(' '))
        out.append({'id': b['id'], 'k': k, 'j': j, 'x0': min(xs), 'x1': max(xs), 'z0': min(zs), 'z1': max(zs),
                    'band': b['storeys'], 'name': b.get('name')})
    return sorted(out, key=lambda b: (b['j'], b['k']))

def partition(n, rng, lo=3, hi=10, pref=(4, 5, 5, 6, 6, 7, 8)):
    """Cut n bays into fronts of lo..hi bays, seeded."""
    out = []; left = n
    while left > 0:
        if lo <= left <= hi and (left <= max(pref) or rng.random() < 0.5): out.append(left); break
        w = rng.choice(pref)
        if 0 < left - w < lo: w = left - lo if left - lo >= lo else left
        w = max(1, min(w, left)); out.append(w); left -= w
    while any(v < lo for v in out) and len(out) > 1:
        i = next(i for i, v in enumerate(out) if v < lo)
        jn = i - 1 if i > 0 else i + 1
        out[jn] += out[i]; out.pop(i)
    return out

def block_program(b, rng):
    """The lots of one block as boxes in bays from its north-west corner: (bx0, bz0, bx1, bz1, kind, front)."""
    j = b['j']
    lots = []
    dpark = math.hypot((b['x0'] + b['x1']) / 2 - PARK_C[0], (b['z0'] + b['z1']) / 2 - PARK_C[1])
    core = j == -3 and dpark < 450
    lm = next((L for L in LANDMARKS if L['block'] == b['id']), None)
    def end_choice(north):
        if j == -4 and north: return ('split', rng.choice([5, 6, 6, 7]), rng.choice([5, 6, 7]))   # Tamarind: small corner lofts
        if j == -4 and not north and b['id'] == 'block-2--4': return ('full', 12, 12)   # facing the park: a deco tower
        if j == -4 and not north and b['id'] == 'block-3--4': return ('full', 8, 8)     # facing the park: the Stock Exchange
        p_full = 0.55 if core else 0.35
        if rng.random() < p_full: c = rng.choice([7, 8, 9, 10]); return ('full', c, c)
        return ('split', rng.choice([6, 7, 8, 9]), rng.choice([6, 7, 8, 9]))
    nE, sE = end_choice(True), end_choice(False)
    occW = [False] * 39; occE = [False] * 39
    def take(side, a, z):
        for i in range(a, z): (occW if side == 'W' else occE)[i] = True
    if nE[0] == 'full':
        lots.append((0, 0, 14, nE[1], 'full', 'N')); take('W', 0, nE[1]); take('E', 0, nE[1])
    else:
        lots.append((0, 0, 7, nE[1], 'corner', 'N' if rng.random() < 0.5 else 'W')); take('W', 0, nE[1])
        lots.append((7, 0, 14, nE[2], 'corner', 'N' if rng.random() < 0.5 else 'E')); take('E', 0, nE[2])
    if sE[0] == 'full':
        lots.append((0, 39 - sE[1], 14, 39, 'full', 'S')); take('W', 39 - sE[1], 39); take('E', 39 - sE[1], 39)
    else:
        lots.append((0, 39 - sE[1], 7, 39, 'corner', 'S' if rng.random() < 0.5 else 'W')); take('W', 39 - sE[1], 39)
        lots.append((7, 39 - sE[2], 14, 39, 'corner', 'S' if rng.random() < 0.5 else 'E')); take('E', 39 - sE[2], 39)
    throughs = []
    if lm: throughs.append((lm['lot_z'][0], lm['lot_z'][1], 'landmark', lm['front']))
    else:
        n_th = (rng.choice([1, 1, 2]) if core else (1 if rng.random() < (0.45 if j == -3 else 0.3) else 0))
        free0 = max(nE[1], nE[2]) + 3; free1 = 39 - max(sE[1], sE[2]) - 3
        tries = 0
        while len(throughs) < n_th and tries < 60:
            tries += 1
            L = rng.choice([11, 12, 12, 13]); a = rng.randint(free0, max(free0, free1 - L))   # near-square floor plates (14 x 11-13)
            if a + L > free1: continue
            if j == -4 and a < 14: continue
            if any(not (a + L + 3 <= t[0] or t[1] + 3 <= a) for t in throughs): continue
            throughs.append((a, a + L, 'through', 'W' if rng.random() < 0.5 else 'E'))
    for a, z, kind, fr in throughs:
        lots.append((0, a, 14, z, kind, fr)); take('W', a, z); take('E', a, z)
    for side, occ, bx0, bx1 in (('W', occW, 0, 7), ('E', occE, 7, 14)):
        i = 0
        while i < 39:
            if occ[i]: i += 1; continue
            s = i
            while i < 39 and not occ[i]: i += 1
            pref = (3, 3, 4, 4, 5, 6) if j == -4 else (3, 4, 5, 6, 6, 7) if not core else (4, 5, 6, 7, 8, 9)
            for w in partition(i - s, rng, 3, max(pref) + 1, pref):
                lots.append((bx0, s, bx1, s + w, 'mid', side)); s += w
    return lots

def style_for(n, b, rng, kind, near_tamarind):
    k = b['k']
    if near_tamarind and math.ceil(b['band'][0] * 0.5) <= 10 and rng.random() < 0.4: return 'castiron'   # 10 storeys: the band's floor
    if n <= 15: return 'prewar'
    w = {'prewar': 0.45, 'deco': 0.35, 'glass': 0.2} if k <= -4 else {'prewar': 0.25, 'deco': 0.35, 'glass': 0.4} if k <= 7 else \
        {'prewar': 0.35, 'deco': 0.3, 'glass': 0.35}
    if n > 27: w['prewar'] = 0
    if n < 16: w['deco'] = 0
    if n < 18: w['glass'] = 0
    if n > 60: w['deco'] = 0
    if kind in ('through', 'full') and n >= 30: w['glass'] *= 1.4
    t = sum(w.values()); r = rng.random() * t
    for s, v in w.items():
        r -= v
        if r <= 0: return s
    return 'prewar'

def tiers_for(style, n, w, d, rng):
    m = min(w, d)
    def fit(parts):
        """parts: [(share or None for the rest, inset)] -> [[storeys, inset]] summing to n, insets that leave 2 bays."""
        out = []; left = n
        for i, (share, inset) in enumerate(parts):
            if m - 2 * inset < 2: break
            last = i == len(parts) - 1 or m - 2 * parts[i + 1][1] < 2
            s = left if last else max(1, min(left - 1, int(round(n * share * rng.uniform(0.8, 1.2)))))   # no two cakes alike
            out.append([s, inset]); left -= s
            if left <= 0: break
        if left > 0 and out: out[-1][0] += left
        return out
    if style == 'deco' and n >= 18:
        if m >= 10: return fit([(0.2, 0), (0.25, 2), (0.25, 3), (0.15, 4), (None, 5)])
        return fit([(0.32, 0), (0.3, 1), (0.2, 2), (None, 3)] if m >= 8 else [(0.38, 0), (0.37, 1), (None, 2)])
    if style == 'glass' and n >= 18:
        pod = rng.choice([0.08, 0.12, 0.16])
        if m >= 10: return fit([(pod, 0), (0.55, 3), (None, 4)] if rng.random() < 0.6 else [(pod, 0), (0.4, 2), (0.3, 3), (None, 4)])
        if m >= 6: return fit([(pod, 0), (0.7, 1), (None, 2)] if rng.random() < 0.5 else [(pod, 0), (None, 1)])
        return fit([(pod, 0), (None, 1)]) if m >= 4 else [[n, 0]]
    if style == 'prewar' and n >= 14 and m >= 4:
        if m >= 10: return fit([(0.4, 0), (0.25, 2), (0.2, 3), (None, 4)])
        return fit([(rng.choice([0.55, 0.65, 0.72]), 0), (None, 1)] if m < 8 else [(0.5, 0), (0.3, 1), (None, 2)])
    return [[n, 0]]

def build(m):
    blocks = blocks_of(m)
    lots, parking, ground, furniture, planting, collision, landmarks = [], [], [], [], [], [], []
    seq = 0
    recs = []
    for b in blocks:
        if b['id'] in PARK_BLOCKS: continue
        rng = random.Random(hash_str(b['id']))
        lo, hi = b['band']
        for (bx0, bz0, bx1, bz1, kind, front) in block_program(b, rng):
            x0, x1 = b['x0'] + bx0 * BAY, b['x0'] + bx1 * BAY
            z0, z1 = b['z0'] + bz0 * BAY, b['z0'] + bz1 * BAY
            seq += 1
            lid = '%s-L%03d' % (SID, seq)
            lot = {'id': lid, 'block': b['id'], 'poly': rect(x0, z0, x1, z1)}
            if kind == 'landmark':
                L = next(L for L in LANDMARKS if L['block'] == b['id'])
                lot.update({'use': 'office', 'name': L['name'], 'landmark': '%s-M%03d' % (SID, len(landmarks) + 1), 'building': None,
                            'note': 'Left for the landmarks kit (%s); see landmarks[].' % L['key']})
                lots.append(lot)
                cx, cz = L['at']; hw, hd = L['size'][0] / 2, L['size'][1] / 2
                si = dict(L['stand_in']); si['lettering'] = False; si['faces'] = ['street', 'side', 'side', 'side']
                sw, sd = si['w'] * BAY, si['d'] * BAY
                at, rot, _, _ = placement(cx - sw / 2, cz - sd / 2, cx + sw / 2, cz + sd / 2, L['front'])
                landmarks.append({'id': lot['landmark'], 'name': L['name'], 'at': [cx, cz], 'rot': 0, 'footprint': rect(cx - hw, cz - hd, cx + hw, cz + hd),
                                  'height': L['h'], 'model': 'assets/city/landmarks.js#' + L['key'], 'landmarkKit': L['key'], 'lot': lid,
                                  'spec': si, 'specAt': at, 'specRot': rot,
                                  'note': L['note'] + ' Until the landmarks kit is loaded, spec (a kit building placed at specAt / specRot) stands in.'})
                ground.append({'kind': 'plaza', 'poly': rect(x0, z0, x1, z1), 'note': 'the forecourt round ' + L['name']})
                continue
            zc = ((z0 + z1) / 2 - b['z0']) / 234.0                    # 0 at the block's north end, 1 at its south end
            near_tam = b['j'] == -4 and zc < 0.24
            mid_tam = b['j'] == -4 and 0.24 <= zc < 0.45
            wb = (bz1 - bz0) if front in ('W', 'E') else (bx1 - bx0)
            # prominence: the towers stand on the through-block lots; the avenue ends and the corners are the dignified
            # middle; the fronts between are the low ground of the block, so the towers read
            if kind == 'through': p = rng.uniform(0.78, 1.0)
            elif kind == 'full': p = rng.uniform(0.3, 0.6)
            elif kind == 'corner': p = rng.uniform(0.2, 0.55)
            elif wb >= 8: p = rng.uniform(0.15, 0.55)
            elif wb >= 6: p = rng.uniform(0.05, 0.4)
            else: p = rng.uniform(0.0, 0.25)
            park_face = ((b['id'] == 'block-1--3' and bx0 >= 7) or (b['id'] == 'block-4--3' and bx1 <= 7) or
                         (b['id'] in ('block-2--4', 'block-3--4') and bz1 == 39))
            if park_face: p = min(1.0, p + 0.25)
            if near_tam: p = rng.uniform(0.0, 0.12)
            elif mid_tam: p *= 0.55
            nmin, nmax = math.ceil(lo * 0.5), math.floor(hi * 1.25)
            n = max(nmin, min(nmax, int(round(lo * 0.5 + p * (hi * 1.25 - lo * 0.5)))))
            if near_tam: n = max(nmin, min(n, 14))
            if kind == 'full': n = min(n, max(nmin, 30))          # avenue ends 14 bays wide stay below slab height
            bx = [x0, z0, x1, z1]
            st = style_for(n, b, rng, kind, near_tam)
            special = None
            if b['id'] == 'block-3--4' and kind == 'full' and bz1 == 39: special = 'exchange'; st = 'prewar'; n = max(nmin, 14)
            if b['id'] == 'block-2--4' and kind == 'full' and bz1 == 39: special = 'park-deco'; st = 'deco'; n = min(nmax, 44)
            if st == 'castiron': n = 10
            if st == 'prewar': n = min(n, 27)
            if st == 'glass' and kind == 'through' and rng.random() < 0.6:
                if front == 'W': bx[0] += 2 * BAY
                else: bx[2] -= 2 * BAY
                pa = (x0, z0, bx[0], z1) if front == 'W' else (bx[2], z0, x1, z1)
                ground.append({'kind': 'plaza', 'poly': rect(*pa), 'note': 'the tower plaza of ' + lid})
                pz = (pa[0] + pa[2]) / 2
                for zz in (z0 + 8, z1 - 8): planting.append({'kind': 'live-oak', 'at': [r3(pz), r3(zz)], 'scale': 1.0})
                for zz in (z0 + 4, z1 - 4):
                    collision.append({'kind': 'wall', 'line': [[r3(pz - 3), r3(zz)], [r3(pz + 3), r3(zz)]], 'height': 0.6, 'note': 'planter wall, ' + lid})
                furniture.append({'kind': 'bench', 'at': [r3(pz), r3((z0 + z1) / 2 - 6)], 'rot': 0.0})
                furniture.append({'kind': 'bench', 'at': [r3(pz), r3((z0 + z1) / 2 + 6)], 'rot': round(PI, 6)})
                furniture.append({'kind': 'fountain', 'at': [r3(pz), r3((z0 + z1) / 2)], 'rot': 0.0})
            elif kind == 'mid' and st == 'prewar' and n <= 22 and rng.random() < 0.3 and (bx1 - bx0) == 7:
                if front == 'W': bx[2] -= BAY                         # a light court behind
                elif front == 'E': bx[0] += BAY
            at, rot, w, d = placement(bx[0], bx[1], bx[2], bx[3], front)
            spec = {'style': st, 'w': w, 'd': d, 'storeys': n, 'seed': 3000 + seq * 7, 'lettering': False}
            tiers = tiers_for(st, n, w, d, rng)
            if len(tiers) > 1: spec['tiers'] = tiers
            if kind in ('corner', 'full'):
                spec['corner'] = {'prewar': rng.choice(['square', 'chamfer', 'round']), 'deco': rng.choice(['chamfer', 'square']),
                                  'glass': rng.choice(['round', 'chamfer']), 'castiron': rng.choice(['square', 'chamfer'])}[st]
            if st == 'prewar': spec['top'] = rng.choice(['cornice', 'cornice', 'balustrade'])
            if st == 'glass': spec['top'] = rng.choice(['screen', 'flat'])
            if st == 'castiron': spec['top'] = rng.choice(['cornice', 'pediment'])
            if st == 'deco': spec['top'] = 'stepped'
            top_m = min(w, d) - 2 * tiers[-1][1]
            if st == 'deco':
                spec['crown'] = ('deco-spire' if n >= 40 and top_m <= 5 else 'deco-ziggurat') if n >= 26 else rng.choice(['deco-ziggurat', False])
            elif st == 'glass':
                spec['crown'] = 'glass-mast' if n >= 52 else (rng.choice(['glass-slope', False, False]) if n >= 30 else False)
            elif st == 'prewar':
                spec['crown'] = 'prewar-penthouse' if n >= 18 and rng.random() < 0.6 else False
            if special == 'exchange':
                spec.update({'top': 'balustrade', 'corner': 'square', 'variant': 2, 'crown': False}); spec.pop('tiers', None)
            if special == 'park-deco':
                spec.update({'corner': 'chamfer', 'crown': 'deco-spire', 'variant': 2})
            use = 'office'
            if st == 'castiron': use = rng.choice(['mixed', 'apartments', 'apartments'])
            elif st == 'prewar' and b['j'] == -4: use = rng.choice(['office', 'apartments', 'mixed', 'hotel' if n >= 16 else 'office'])
            elif st == 'prewar' and rng.random() < 0.12: use = 'hotel'
            elif st == 'glass' and rng.random() < 0.15: use = 'apartments'
            elif st == 'deco' and rng.random() < 0.1: use = 'hotel'
            if special == 'exchange': use = 'civic'
            lot['use'] = use
            if st == 'castiron': lot['styleOverride'] = True
            lot['building'] = {'spec': spec, 'at': at, 'rot': rot}
            lots.append(lot)
            recs.append({'lot': lot, 'box': bx, 'front': front, 'block': b, 'kind': kind, 'special': special, 'park': park_face,
                         'n': n, 'style': st})
    # faces: 'street' on the block's edge, 'party' where another building abuts, else 'back' / 'side'
    by_block = {}
    for r in recs: by_block.setdefault(r['block']['id'], []).append(r)
    for bid, rs in by_block.items():
        b = rs[0]['block']
        for r in rs:
            x0, z0, x1, z1 = r['box']; kinds = {}
            for side in 'NSEW':
                on_edge = {'N': abs(z0 - b['z0']) < 0.01, 'S': abs(z1 - b['z1']) < 0.01, 'W': abs(x0 - b['x0']) < 0.01, 'E': abs(x1 - b['x1']) < 0.01}[side]
                if on_edge: kinds[side] = 'street'; continue
                cover = 0.0
                for o in rs:
                    if o is r: continue
                    ox0, oz0, ox1, oz1 = o['box']
                    if side == 'N' and abs(oz1 - z0) < 0.01: cover += max(0, min(x1, ox1) - max(x0, ox0))
                    if side == 'S' and abs(oz0 - z1) < 0.01: cover += max(0, min(x1, ox1) - max(x0, ox0))
                    if side == 'W' and abs(ox1 - x0) < 0.01: cover += max(0, min(z1, oz1) - max(z0, oz0))
                    if side == 'E' and abs(ox0 - x1) < 0.01: cover += max(0, min(z1, oz1) - max(z0, oz0))
                length = (x1 - x0) if side in 'NS' else (z1 - z0)
                kinds[side] = 'party' if cover >= 0.5 * length else ('back' if side == OPP[r['front']] else 'side')
            r['kinds'] = kinds
            r['lot']['building']['spec']['faces'] = faces_for(r['front'], kinds)
            r['neigh'] = []
        for r in rs:
            x0, z0, x1, z1 = r['box']
            for o in rs:
                if o is r: continue
                ox0, oz0, ox1, oz1 = o['box']
                if ox0 <= x1 + 0.01 and x0 <= ox1 + 0.01 and oz0 <= z1 + 0.01 and z0 <= oz1 + 0.01: r['neigh'].append(o)
    # colour: no two touching neighbours with the same style and palette
    NPAL = {'prewar': 5, 'deco': 4, 'glass': 5, 'castiron': 4}
    for r in recs:
        spec = r['lot']['building']['spec']
        if r['special']: continue
        taken = {o['lot']['building']['spec'].get('variant') for o in r['neigh'] if o['style'] == r['style']}
        choices = [v for v in range(NPAL[r['style']]) if v not in taken] or list(range(NPAL[r['style']]))
        spec['variant'] = random.Random(spec['seed']).choice(choices)
    # names: the tallest and the park's fronts
    for r in recs:
        if r['special'] == 'exchange': r['lot']['name'] = 'Tamarind Stock Exchange'
        if r['special'] == 'park-deco': r['lot']['name'] = 'Founders Park Building'
    named = sorted([r for r in recs if r['style'] != 'castiron' and not r['special']], key=lambda r: (-(r['n'] + (12 if r['park'] else 0)), r['lot']['id']))
    for r, nm in zip(named, TOWER_NAMES): r['lot']['name'] = nm
    lofts = [r for r in recs if r['block']['j'] == -4 and r['kind'] == 'corner' and abs(r['box'][1] - r['block']['z0']) < 0.01 and 'name' not in r['lot']]
    for r, nm in zip(lofts[::3], LOFT_NAMES): r['lot']['name'] = nm
    # garages: below the biggest towers, and parking buildings in the north row
    kseq = 0
    for r in [r for r in recs if r['kind'] in ('through', 'full') and r['n'] >= 30][::3]:
        kseq += 1
        x0, z0, x1, z1 = r['box']; k = r['kinds']
        ent = ([r3((x0 + x1) / 2), r3(z0 - 1.0)] if k['N'] == 'street' else [r3((x0 + x1) / 2), r3(z1 + 1.0)] if k['S'] == 'street'
               else [r3(x1 + 1.0), r3((z0 + z1) / 2)] if r['front'] == 'W' else [r3(x0 - 1.0), r3((z0 + z1) / 2)])
        parking.append({'id': '%s-K%03d' % (SID, kseq), 'kind': 'garage', 'poly': rect(x0, z0, x1, z1), 'levels': 3, 'below': True,
                        'spaces': int((x1 - x0) * (z1 - z0) / 30 * 3), 'entrance': ent, 'lot': r['lot']['id'],
                        'note': 'three levels below ' + r['lot'].get('name', r['lot']['id'])})
    for r in [r for r in recs if r['block']['j'] == -4 and r['kind'] == 'mid' and r['style'] == 'prewar' and r['n'] <= 16
              and (r['box'][3] - r['box'][1]) >= 30 and 'name' not in r['lot']][::6][:4]:
        kseq += 1; r['lot']['use'] = 'garage'; r['lot']['name'] = '%s Garage' % street_name(r['block']['k'] + (0 if r['front'] == 'W' else 1))
        x0, z0, x1, z1 = r['box']
        ent = [r3(x0 - 1.0), r3((z0 + z1) / 2)] if r['front'] == 'W' else [r3(x1 + 1.0), r3((z0 + z1) / 2)]
        parking.append({'id': '%s-K%03d' % (SID, kseq), 'kind': 'garage', 'poly': rect(x0, z0, x1, z1), 'levels': r['n'],
                        'spaces': int((x1 - x0) * (z1 - z0) / 30 * r['n']), 'entrance': ent, 'lot': r['lot']['id']})
    for b in blocks:
        if b['j'] != -4 or b['k'] % 2: continue
        kseq += 1
        parking.append({'id': '%s-K%03d' % (SID, kseq), 'kind': 'street', 'line': [[r3(b['x0'] - 3.5), b['z0'] + 30], [r3(b['x0'] - 3.5), b['z1'] - 30]],
                        'spaces': int((234 - 60) / 6.5), 'note': 'kerbside, along the west side of ' + b['id']})
    # the park: ground for the streets-and-landscape kit, its lots marked and empty
    for b in blocks:
        if b['id'] not in PARK_BLOCKS: continue
        seq += 1
        lots.append({'id': '%s-L%03d' % (SID, seq), 'block': b['id'], 'poly': rect(b['x0'], b['z0'], b['x1'], b['z1']), 'use': 'other',
                     'name': 'Founders Park', 'building': None, 'site': 'founders-park',
                     'note': "Founders Park (the map's site founders-park): left empty for the streets-and-landscape kit."})
        ground.append({'kind': 'park', 'poly': rect(b['x0'], b['z0'], b['x1'], b['z1']), 'site': 'founders-park',
                       'note': 'Founders Park: lawn, fountains and plane trees, laid out by the streets-and-landscape kit.'})
    street_furniture(blocks, furniture, planting)
    places = make_places(recs, landmarks, blocks)
    return {'lots': lots, 'landmarks': landmarks, 'ground': ground, 'furniture': furniture, 'planting': planting, 'places': places,
            'parking': parking, 'collision': collision, 'recs': recs, 'blocks': blocks}

def street_furniture(blocks, furniture, planting):
    for b in blocks:
        x0, x1, z0, z1 = b['x0'], b['x1'], b['z0'], b['z1']
        park = b['id'] in PARK_BLOCKS
        # streetlights every ~30 m, 2.5 m out from the block edge; rot as a building front (the way the arm reaches)
        for z in frange(z0 + 12, z1 - 12, 30):
            furniture.append({'kind': 'streetlight', 'at': [r3(x0 - 2.5), r3(z)], 'rot': round(PI / 2, 6)})
            furniture.append({'kind': 'streetlight', 'at': [r3(x1 + 2.5), r3(z)], 'rot': round(-PI / 2, 6)})
        for x in frange(x0 + 12, x1 - 12, 30):
            furniture.append({'kind': 'streetlight', 'at': [r3(x), r3(z0 - 2.5)], 'rot': 0.0})
            furniture.append({'kind': 'streetlight', 'at': [r3(x), r3(z1 + 2.5)], 'rot': round(PI, 6)})
        for (cx, cz, rx, rz) in ((x0, z0, -1, -1), (x1, z0, 1, -1), (x0, z1, -1, 1), (x1, z1, 1, 1)):
            furniture.append({'kind': 'traffic-light', 'at': [r3(cx + rx * 2.2), r3(cz + rz * 2.2)], 'rot': 0.0 if rz < 0 else round(PI, 6)})
            furniture.append({'kind': 'bin', 'at': [r3(cx + rx * 1.4), r3(cz + rz * 4.5)]})
            furniture.append({'kind': 'hydrant', 'at': [r3(cx + rx * 4.5), r3(cz + rz * 1.4)]})
        if not park:
            for z in frange(z0 + 27, z1 - 20, 30):
                planting.append({'kind': 'street-tree', 'at': [r3(x0 - 1.8), r3(z)], 'scale': 1.0})
                planting.append({'kind': 'street-tree', 'at': [r3(x1 + 1.8), r3(z)], 'scale': 1.0})
        for side_z, out in ((z0, -1), (z1, 1)):
            av = 'tamarind' if abs(side_z - (TAMARIND_Z + 15)) < 1 else 'exchange' if abs(side_z - (EXCHANGE_Z - 15)) < 1 else 'palmetto'
            kind = {'tamarind': 'sabal-palm', 'palmetto': 'royal-palm', 'exchange': 'live-oak'}[av]
            for x in frange(x0 + 7, x1 - 7, 14 if av == 'palmetto' else 21):
                planting.append({'kind': kind, 'at': [r3(x), r3(side_z + out * 1.8)], 'scale': 1.1 if kind == 'royal-palm' else 1.0})
        if b['k'] % 2 == 0 and b['j'] == -4:
            zz = z1 + 2.6
            furniture.append({'kind': 'bus-stop', 'at': [r3((x0 + x1) / 2 + 8), r3(zz)], 'rot': round(PI, 6)})
    for x, z in ((209.55 - 9 + 2.6 - 6, -960), (209.55 - 9 + 2.6 - 6, -740), (413.55 + 9 - 2.6 + 6, -960), (413.55 + 9 - 2.6 + 6, -740)):
        furniture.append({'kind': 'newsstand', 'at': [r3(x), r3(z)], 'rot': 0.0})
    for z in frange(-940, -760, 24):
        if -895 < z < -805: continue          # the landmarks' forecourts
        furniture.append({'kind': 'bench', 'at': [r3(200.55 + 2.4), r3(z)], 'rot': round(-PI / 2, 6)})
        furniture.append({'kind': 'bench', 'at': [r3(422.55 - 2.4), r3(z)], 'rot': round(PI / 2, 6)})

def make_places(recs, landmarks, blocks):
    out = []; n = 0
    def add(name, kind, at, facing):
        nonlocal n; n += 1
        out.append({'id': '%s-P%03d' % (SID, n), 'name': name, 'kind': kind, 'at': [r3(at[0]), r3(at[1])], 'facing': round(facing, 4)})
    add('Founders Park', 'park', (262.0, -850.0), PI / 2)
    add('Founders Park, east lawn', 'park', (360.0, -850.0), -PI / 2)
    add('Founders Park, Palmetto Avenue gate', 'park', (311.55, -962.0), PI)
    for L in landmarks:
        fp = L['footprint']
        if L['landmarkKit'] == 'exchange-tower': add(L['name'], 'landmark', (fp[1][0] + 2.0, -850.0), PI / 2)
        else: add(L['name'], 'landmark', (fp[0][0] - 2.0, -850.0), -PI / 2)
    for r in recs:
        nm = r['lot'].get('name')
        if not nm: continue
        x0, z0, x1, z1 = r['box']; f = r['front']
        at = {'N': ((x0 + x1) / 2, z0 - 2.0), 'S': ((x0 + x1) / 2, z1 + 2.0), 'W': (x0 - 2.0, (z0 + z1) / 2), 'E': (x1 + 2.0, (z0 + z1) / 2)}[f]
        facing = {'N': PI, 'S': 0.0, 'W': -PI / 2, 'E': PI / 2}[f]     # standing in the street, looking at the front
        use = r['lot']['use']
        kind = 'landmark' if r['special'] else 'parking' if use == 'garage' else 'home' if use == 'apartments' else 'work'
        add(nm, kind, at, facing)
    for b in blocks:
        if b['k'] % 2 == 0 and b['j'] == -4:
            add('Palmetto Av & %s (bus)' % street_name(b['k']), 'stop', ((b['x0'] + b['x1']) / 2 + 8, b['z1'] + 4.0), 0.0)
    add('Palmetto Avenue at 15th Street (the view down to the park)', 'viewpoint', (311.55, -1000.0), PI)
    return out

STREETS = {-8: '4th Street', -7: '5th Street', -6: '6th Street', -5: '7th Street', -4: '8th Street', -3: '9th Street', -2: '10th Street',
           -1: '11th Street', 0: '12th Street', 1: '13th Street', 2: '14th Street', 3: '15th Street', 4: '16th Street', 5: '17th Street',
           6: '18th Street', 7: '19th Street', 8: '20th Street', 9: '21st Street', 10: '22nd Street', 11: '23rd Street', 12: '24th Street'}
def street_name(k): return STREETS.get(k, 'street %d' % k)

def frange(a, b, s):
    v = a; out = []
    while v <= b + 1e-9: out.append(v); v += s
    return out

def hash_str(s):
    h = 2166136261
    for c in s.encode(): h = ((h ^ c) * 16777619) & 0xffffffff
    return h

# ------------------------------------------------------------------ write and report
def main():
    m = json.load(open(MAP, encoding='utf-8'))
    R = build(m)
    S = {'format': 'midtown-city-section', 'version': 1, 'id': 's03-the-exchange-north',
         'name': 'The Exchange North (Tamarind to Exchange Avenue)', 'author': 'section 3 helper (tools/sections/s03.py)',
         'made': '2026-12-22', 'status': 'in-progress', 'districts': ['dt-exchange'],
         'note': 'Generated by tools/sections/s03.py from the map and its design tables: change the script, not this file. '
                 'Founders Park is left to the streets-and-landscape kit; Exchange Tower and The Meridian Building to the landmarks kit '
                 '(their lots are empty; their landmarks carry a kit-built stand-in spec).',
         'lots': R['lots'], 'rules': [], 'landmarks': R['landmarks'], 'ground': R['ground'], 'furniture': R['furniture'],
         'planting': R['planting'], 'places': R['places'], 'parking': R['parking'], 'collision': R['collision']}
    if '--stats' not in sys.argv:
        with open(OUT, 'w', encoding='utf-8', newline='\n') as f: json.dump(S, f, indent=None, separators=(',', ':'))
        print('wrote', os.path.relpath(OUT, ROOT), '%.0f kB' % (os.path.getsize(OUT) / 1024))
    stats(R, S)

def stats(R, S):
    recs = R['recs']
    print('lots %d (buildings %d, open %d), landmarks %d, places %d, parking %d, furniture %d, planting %d' % (
        len(S['lots']), len(recs), len(S['lots']) - len(recs), len(S['landmarks']), len(S['places']), len(S['parking']),
        len(S['furniture']), len(S['planting'])))
    by = {}
    for r in recs: by[r['style']] = by.get(r['style'], 0) + 1
    print('by style', by)
    tall = max(recs, key=lambda r: r['n'])
    print('tallest kit building', tall['lot']['id'], tall['lot'].get('name'), tall['style'], tall['n'], 'storeys')
    per = {}; inst = 0
    for r in recs:
        sp = r['lot']['building']['spec']; x0, z0, x1, z1 = r['box']
        c = ((x0 + x1) / 2, (z0 + z1) / 2); k = (math.floor(c[0] / TILE), math.floor(c[1] / TILE))
        e = 2 * (sp['w'] + sp['d']) * sp['storeys'] + sp['w'] * sp['d']; inst += e
        a = per.setdefault(k, [0, 0]); a[0] += 1; a[1] += e
    print('instances (checker estimate) %d; busiest tiles:' % inst)
    for k, a in sorted(per.items(), key=lambda t: -t[1][1])[:6]: print('  ', k, a)
    hs = sorted(r['n'] for r in recs)
    print('storeys: min %d median %d max %d; over 40: %d' % (hs[0], hs[len(hs) // 2], hs[-1], sum(1 for h in hs if h > 40)))

if __name__ == '__main__':
    main()
