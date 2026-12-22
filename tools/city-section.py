"""THE CITY'S SECTIONS (2026-12-22): the split of the approved map into sections, one helper each, and the checker for the
file each helper hands in. Stdlib only (the picture also comes out as a PNG when Pillow happens to be installed).

  python tools/city-section.py split            proposes the split: writes assets/city/sections/index.json and
                                                 assets/city/sections/split.svg (and split.png with Pillow)
  python tools/city-section.py check FILE...    checks section files (assets/city/sections/<id>.json) against the map
                                                 and the index; prints a PASS/FAIL table per file, exit 1 on any FAIL
  python tools/city-section.py check --all      checks every section file the index lists that exists

The format is in docs/city-engine.md (THE SECTION FORMAT). The engine that reads these files is assets/city/engine.js.
Everything is in the game's world metres: x east, north is -z (the map's own frame, docs/city-map.md).
"""
import importlib.util, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
MAP = os.path.join(ROOT, 'assets', 'city', 'city-map.json')
SECT = os.path.join(ROOT, 'assets', 'city', 'sections')
INDEX = os.path.join(SECT, 'index.json')
TILE = 250.0          # the engine's tile (assets/city/engine.js CITY.tile)

_spec = importlib.util.spec_from_file_location('citymap', os.path.join(HERE, 'city-map.py'))
cm = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(cm)

# ------------------------------------------------------------------ geometry (rings listed once, [x, z])
def bbox(P):
    xs = [p[0] for p in P]; zs = [p[1] for p in P]
    return [min(xs), min(zs), max(xs), max(zs)]
def bb_overlap(a, b, m=0): return a[0] - m < b[2] and b[0] - m < a[2] and a[1] - m < b[3] and b[1] - m < a[3]
def area(P): return abs(cm.area(P))
inside = cm.inside; centroid = cm.centroid
def seg_dist(p, a, b): return cm.seg_dist(p, a, b)
def segs_cross(a, b, c, d):
    def o(p, q, r): return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    d1, d2, d3, d4 = o(c, d, a), o(c, d, b), o(a, b, c), o(a, b, d)
    return (d1 > 0) != (d2 > 0) and (d3 > 0) != (d4 > 0) and d1 * d2 < 0 and d3 * d4 < 0
def edges(P): return [(P[i], P[(i + 1) % len(P)]) for i in range(len(P))]
def polys_overlap(A, B):
    """True if two simple rings share interior (edges crossing, or one inside the other); touching edges do not count."""
    if not bb_overlap(bbox(A), bbox(B), -0.01): return False
    for a, b in edges(A):
        for c, d in edges(B):
            if segs_cross(a, b, c, d): return True
    # one inside the other: test a point just inside each ring (its centroid if inside, else an edge midpoint nudged in)
    for P, Q in ((A, B), (B, A)):
        c = centroid(P)
        if inside(c, P) and inside(c, Q): return True
    return False
def self_intersects(P): return cm.self_intersects(P)
def line_dist(p, L): return min(seg_dist(p, L[i], L[i + 1]) for i in range(len(L) - 1))
def ring_dist(p, P): return min(seg_dist(p, a, b) for a, b in edges(P))

# ------------------------------------------------------------------ the map, prepared
def load_map():
    d = json.load(open(MAP, encoding='utf-8'))
    d['_grid'] = cm.grid_roads(d)
    d['_roads'] = [r for r in d['roads']] + d['_grid']
    d['_open'] = [w for w in d['water'] if w['kind'] in ('gulf', 'bay', 'river')]
    d['_ponds'] = [w for w in d['water'] if w['kind'] in ('lake', 'pond')]
    for w in d['_open'] + d['_ponds'] + d['islands'] + d['districts']: w['_bb'] = bbox(w['poly'])
    for r in d['_roads']: r['_bb'] = bbox(r['line'])
    return d
def wet(d, p):
    """On water: in the gulf, bay or river and not on a key, or in a pond, or in a creek."""
    for w in d['_ponds']:
        if bb_overlap(w['_bb'], [p[0], p[1], p[0], p[1]]) and inside(p, w['poly']): return True
    for c in d['water']:
        if c['kind'] == 'creek' and line_dist(p, c['line']) < c['width'] / 2: return True
    if not any(bb_overlap(w['_bb'], [p[0], p[1], p[0], p[1]]) and inside(p, w['poly']) for w in d['_open']): return False
    return not any(bb_overlap(i['_bb'], [p[0], p[1], p[0], p[1]]) and inside(p, i['poly']) for i in d['islands'])
def district_at(d, p):
    for x in d['districts']:
        if bb_overlap(x['_bb'], [p[0], p[1], p[0], p[1]]) and inside(p, x['poly']): return x
    return None
def road_hit(d, p, margin=0.0):
    """The first road whose corridor (half its width plus margin) holds p, or None."""
    for r in d['_roads']:
        h = r['width'] / 2 + margin
        bb = r['_bb']
        if p[0] < bb[0] - h or p[0] > bb[2] + h or p[1] < bb[1] - h or p[1] > bb[3] + h: continue
        if line_dist(p, r['line']) < h: return r
    return None
def broadway_corridor(d):
    """The game's own street (THE STREET): its built stretch, building line to building line, as a ring."""
    B = d['existing']['broadway']; return [B['northLine'][0], B['northLine'][1], B['southLine'][1], B['southLine'][0]]

# ------------------------------------------------------------------ the split
# How much hand work a district is, in "lot-equivalents": a downtown block is about 22 lots (84 x 234 m at ~24 m frontage)
# times how hard its zone's buildings are; outside downtown the lots are laid out by rules, so the work goes with the area
# (rules, streets, planting, landmarks) and the sites in it. The figures are a judgement, not a measurement: the point is
# that sections come out comparable.
BLOCK_LOTS = 22
ZONE_EFFORT = {'downtown-tower': 3.0, 'downtown-midrise': 2.0, 'theatre-district': 3.0, 'downtown-shopfront': 1.6}
ZONE_RATE = {'suburb-house': 55, 'suburb-apartment': 85, 'fl-commercial-strip': 75, 'fl-civic': 120, 'fl-waterfront': 130,
             'fl-resort': 140, 'industrial': 55, 'park': 14}
SITE_WORK = 45
TARGET_SECTIONS = 16

def district_work(d, x):
    if x.get('downtown'):
        bl = [b for b in d['blocks'] if b['district'] == x['id']]
        w = sum(BLOCK_LOTS * area(b['poly']) / (84 * 234) * ZONE_EFFORT.get(b['zone'], 1.5) for b in bl)
        if x['zone'] == 'fl-waterfront': w = area(x['poly']) / 1e6 * ZONE_RATE['fl-waterfront']
    else:
        w = area(x['poly']) / 1e6 * ZONE_RATE.get(x['zone'], 60)
    sites = [s for s in d['sites'] if s.get('at') and inside(s['at'], x['poly'])]
    return w + SITE_WORK * len(sites), len(sites)

def region_of(d, x):
    if x.get('downtown') or x['id'] == 'bayfront': return 'downtown'
    c = centroid(x['poly'])
    if any(inside(c, i['poly']) for i in d['islands']): return 'keys'
    return 'north' if c[1] < -5300 else 'south'

def adjacent(a, b, tol=40.0):
    if not bb_overlap(a['_bb'], b['_bb'], tol): return False
    A, B = a['poly'], b['poly']
    step = max(1, len(A) // 60)
    for p in A[::step]:
        if bb_overlap([p[0], p[1], p[0], p[1]], b['_bb'], tol) and ring_dist(p, B) < tol: return True
    step = max(1, len(B) // 60)
    for p in B[::step]:
        if bb_overlap([p[0], p[1], p[0], p[1]], a['_bb'], tol) and ring_dist(p, A) < tol: return True
    return False

# The order sections are numbered in: the theatre district first, then out from it.
REGION_ORDER = ['downtown', 'south', 'north', 'keys']
HOME = (100.0, -20.0)

def split():
    d = load_map()
    D = {x['id']: x for x in d['districts']}
    for x in d['districts']:
        x['_work'], x['_sites'] = district_work(d, x); x['_region'] = region_of(d, x)
    total = sum(x['_work'] for x in d['districts']); target = total / TARGET_SECTIONS
    # downtown: the theatre district alone; the Exchange (the heavy one) in two halves at Exchange Avenue's line (z -454)
    parts = []   # (districts, clip or None, name)
    def part(ids, name, clip=None, note=None): parts.append({'districts': ids, 'clip': clip, 'name': name, 'note': note})
    part(['dt-theatre-district'], 'Theatre District',
         note='First: the blocks round the four theatres, both squares, the far row along Broadway (the game keeps its own fronts on '
              'the built stretch, u -130 to 320).')
    ex = D['dt-exchange']; z_cut = -454.0 - 264.0   # Palmetto Avenue (j -3) at z -982 is too far north; cut at Exchange Avenue j -2
    z_cut = -190.0 - 264.0 * 2
    part(['dt-exchange'], 'The Exchange South (Exchange Avenue to Broadway)', clip={'z0': z_cut, 'z1': 1e9},
         note='The tower core round Founders Park: 20-60 storeys. Split from its north half along Exchange Avenue (z %.0f).' % z_cut)
    part(['dt-exchange'], 'The Exchange North (Tamarind to Exchange Avenue)', clip={'z0': -1e9, 'z1': z_cut})
    part(['dt-old-town'], 'Old Town')
    part(['dt-bayside', 'bayfront'], 'Bayside and the Bayfront')
    part(['dt-eastside'], 'Eastside North (the market, the art school)', clip={'z0': -1e9, 'z1': 74.0},
         note='Lofts, the market and the art school; split from its south half along Curtain Avenue (z 74).')
    part(['dt-eastside'], 'Eastside South (Curtain Avenue to Hibiscus)', clip={'z0': 74.0, 'z1': 1e9})
    used = {'dt-theatre-district', 'dt-exchange', 'dt-old-town', 'dt-bayside', 'bayfront', 'dt-eastside'}
    # outside downtown: grow sections greedily through neighbours, nearest-to-downtown first, until each is near the target;
    # then fold any section under half the target into its smallest neighbour in the same region
    def dist(x):
        c = centroid(x['poly']); return math.hypot(c[0] - HOME[0], c[1] - HOME[1])
    for reg in ['south', 'north', 'keys']:
        pool = [x for x in d['districts'] if x['_region'] == reg and x['id'] not in used]
        groups = []
        while pool:
            pool.sort(key=dist)
            seed = pool.pop(0); grp = [seed]; w = seed['_work']
            while w < target * 0.85:
                cand = [x for x in pool if any(adjacent(x, g) for g in grp)]
                if not cand: break
                cand.sort(key=lambda x: (abs(w + x['_work'] - target), dist(x)))
                nxt = cand[0]
                if w + nxt['_work'] > target * 1.35 and w > target * 0.5: break
                grp.append(nxt); pool.remove(nxt); w += nxt['_work']
            groups.append(grp)
        gw = lambda g: sum(x['_work'] for x in g)
        while True:
            small = sorted([g for g in groups if gw(g) < target * 0.5], key=gw)
            if not small: break
            g = small[0]
            nb = [h for h in groups if h is not g and any(adjacent(a, b, 120) for a in g for b in h)]
            if not nb: nb = [h for h in groups if h is not g]
            if not nb: break
            h = min(nb, key=gw); h.extend(g); groups.remove(g)
        for grp in groups:
            grp.sort(key=lambda x: -x['_work'])
            names = [g['name'] for g in grp]
            part([g['id'] for g in grp], names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1])
    # number them, measure them, write the index
    out = []
    for i, p in enumerate(parts):
        ds = [D[k] for k in p['districts']]
        w = 0.0; sites = 0; bb = None; a = 0.0
        for x in ds:
            frac = 1.0
            if p['clip']:
                bl = [b for b in d['blocks'] if b['district'] == x['id']]
                tot = sum(area(b['poly']) for b in bl) or 1
                frac = sum(area(b['poly']) for b in bl if p['clip']['z0'] <= centroid(b['poly'])[1] < p['clip']['z1']) / tot
            w += x['_work'] * frac; a += area(x['poly']) * frac
            xb = list(x['_bb'])
            if p['clip']: xb[1] = max(xb[1], p['clip']['z0']); xb[3] = min(xb[3], p['clip']['z1'])
            bb = xb if bb is None else [min(bb[0], xb[0]), min(bb[1], xb[1]), max(bb[2], xb[2]), max(bb[3], xb[3])]
        sid = 's%02d-%s' % (i + 1, slug(p['name'].split(',')[0].split(' and ')[0].split(' (')[0]))
        blocks = [b['id'] for b in d['blocks'] if b['district'] in p['districts'] and
                  (not p['clip'] or p['clip']['z0'] <= centroid(b['poly'])[1] < p['clip']['z1'])]
        tiles = tiles_of(bb)
        out.append({'id': sid, 'order': i + 1, 'name': p['name'], 'region': ds[0]['_region'] if ds[0]['id'] != 'bayfront' else 'downtown',
                    'districts': p['districts'], 'clip': p['clip'], 'bbox': [round(v, 1) for v in bb],
                    'areaKm2': round(a / 1e6, 2), 'work': round(w), 'blocks': len(blocks),
                    'zones': sorted({x['zone'] for x in ds}), 'tiles': len(tiles),
                    'file': 'assets/city/sections/%s.json' % sid, 'status': 'not-started', 'note': p['note']})
    idx = {'format': 'midtown-city-sections', 'version': 1, 'map': 'assets/city/city-map.json', 'tile': TILE,
           'made': '2026-12-22', 'by': 'tools/city-section.py split',
           'rule': 'A lot belongs to the section whose districts hold its centroid (and, for a clipped section, whose z range '
                   'holds it). A section file holds only its own lots. Status: not-started | in-progress | done (done = the '
                   'fast-travel map shows it and the engine loads it).',
           'targetWork': round(target), 'totalWork': round(total), 'sections': out}
    os.makedirs(SECT, exist_ok=True)
    json.dump(idx, open(INDEX, 'w', encoding='utf-8'), indent=1)
    draw_split(d, idx)
    print('%-40s %-9s %6s %6s %5s  %s' % ('section', 'region', 'work', 'km2', 'tiles', 'districts'))
    for s in out: print('%-40s %-9s %6d %6.2f %5d  %s' % (s['id'][:40], s['region'], s['work'], s['areaKm2'], s['tiles'], ' '.join(s['districts'])))
    print('\n%d sections; target work %d each; the spread %d .. %d' % (len(out), target, min(s['work'] for s in out), max(s['work'] for s in out)))

def slug(s):
    t = ''.join(c.lower() if c.isalnum() else '-' for c in s.split(' (')[0].replace(' and ', ' '))
    while '--' in t: t = t.replace('--', '-')
    return t.strip('-')[:32].strip('-')
def tiles_of(bb):
    return [(i, j) for i in range(int(math.floor(bb[0] / TILE)), int(math.floor(bb[2] / TILE)) + 1)
            for j in range(int(math.floor(bb[1] / TILE)), int(math.floor(bb[3] / TILE)) + 1)]

PAL = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#46a0a0', '#f032e6', '#9a6324', '#808000', '#000075',
       '#e6a800', '#008080', '#aa6e28', '#7f3fbf', '#d2385a', '#2f8f4f', '#5b6fd8', '#c06a1a', '#6b8e23', '#8b0000']
def draw_split(d, idx):
    """The split over the map, as SVG (north up: -z is up on the page, as the viewer draws it)."""
    B = d['bounds']; W = 1300; S = W / (B['x1'] - B['x0']); H = int((B['z1'] - B['z0']) * S)
    X = lambda x: (x - B['x0']) * S; Z = lambda z: (z - B['z0']) * S
    pts = lambda P: ' '.join('%.1f,%.1f' % (X(p[0]), Z(p[1])) for p in P)
    o = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d" font-family="Segoe UI, sans-serif">' % (W, H + 40, W, H + 40),
         '<rect width="100%" height="100%" fill="#efeadf"/>']
    for w in d['water']:
        if w['kind'] == 'creek': o.append('<polyline points="%s" fill="none" stroke="#a9d3e5" stroke-width="%.1f"/>' % (pts(w['line']), max(1, w['width'] * S)))
        else: o.append('<polygon points="%s" fill="%s"/>' % (pts(w['poly']), '#93c4dc' if w['kind'] == 'gulf' else '#a9d3e5'))
    for i in d['islands']: o.append('<polygon points="%s" fill="#efeadf"/>' % pts(i['poly']))
    secOf = {}
    for k, s in enumerate(idx['sections']):
        for dd in s['districts']: secOf.setdefault(dd, []).append((k, s))
    for x in d['districts']:
        for k, s in secOf.get(x['id'], []):
            col = PAL[k % len(PAL)]
            if s['clip']:
                cid = 'c%d' % k; z0 = max(s['clip']['z0'], B['z0']); z1 = min(s['clip']['z1'], B['z1'])
                o.append('<clipPath id="%s"><rect x="0" y="%.1f" width="%d" height="%.1f"/></clipPath>' % (cid, Z(z0), W, Z(z1) - Z(z0)))
                o.append('<polygon points="%s" fill="%s" fill-opacity="0.55" stroke="%s" stroke-width="0.6" clip-path="url(#%s)"/>' % (pts(x['poly']), col, col, cid))
            else:
                o.append('<polygon points="%s" fill="%s" fill-opacity="0.55" stroke="%s" stroke-width="0.6"/>' % (pts(x['poly']), col, col))
    for r in d['roads']:
        o.append('<polyline points="%s" fill="none" stroke="#fffaf0" stroke-width="%.1f" stroke-linejoin="round"/>' % (pts(r['line']), max(1.0, r['width'] * S * 1.5)))
    for k, s in enumerate(idx['sections']):
        b = s['bbox']; cx, cz = X((b[0] + b[2]) / 2), Z((b[1] + b[3]) / 2)
        if s['region'] == 'downtown':   # downtown is small at this scale: label in a column to its right, with leader lines
            ly = Z(-1300) + 16 * (s['order'] - 1); lx = X(2000)
            o.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#333" stroke-width="0.6"/>' % (cx, cz, lx - 4, ly - 4))
            o.append('<text x="%.1f" y="%.1f" font-size="11" fill="%s" font-weight="700" stroke="#fff" stroke-width="2.5" paint-order="stroke">%d %s</text>' % (lx, ly, PAL[k % len(PAL)], s['order'], s['name']))
        else:
            o.append('<text x="%.1f" y="%.1f" font-size="13" text-anchor="middle" font-weight="700" fill="#111" stroke="#fff" stroke-width="3" paint-order="stroke">%d</text>' % (cx, cz, s['order']))
    th = d['existing']['theatres'][0]['poly']
    o.append('<circle cx="%.1f" cy="%.1f" r="4" fill="#f2c14e" stroke="#8a5200"/>' % (X(th[0][0]), Z(th[0][1])))
    y = H + 26
    o.append('<text x="10" y="%d" font-size="13" fill="#333">The city in %d sections (tools/city-section.py split). Downtown inset labels at right; work units are lot-equivalents (target %d).</text>' % (y, len(idx['sections']), idx['targetWork']))
    o.append('</svg>')
    svg = os.path.join(SECT, 'split.svg'); open(svg, 'w', encoding='utf-8').write('\n'.join(o))
    print('wrote', os.path.relpath(svg, ROOT))

# ------------------------------------------------------------------ the checker
KINDS = {
    'building': {'office', 'apartments', 'hotel', 'shop', 'restaurant', 'theatre-front', 'house', 'townhouse', 'civic', 'church',
                 'school', 'hospital', 'warehouse', 'factory', 'garage', 'mixed', 'motel', 'mall', 'stadium', 'terminal', 'other'},
    'ground': {'plaza', 'pavement', 'park', 'lawn', 'parking', 'sand', 'water', 'pool', 'track', 'field', 'road-override', 'rail'},
    'furniture': {'streetlight', 'traffic-light', 'bench', 'bin', 'hydrant', 'bus-stop', 'kiosk', 'bollard', 'planter', 'sign',
                  'newsstand', 'phone', 'fountain', 'statue', 'dock', 'fence', 'other'},
    'planting': {'palm', 'royal-palm', 'sabal-palm', 'oak', 'live-oak', 'banyan', 'pine', 'cypress', 'mangrove', 'shrub', 'hedge',
                 'grass', 'flowerbed', 'street-tree', 'other'},
    'place': {'theatre-door', 'square', 'park', 'landmark', 'shop', 'restaurant', 'beach', 'station', 'stop', 'parking',
              'viewpoint', 'civic', 'home', 'work', 'other'},
    'parking': {'lot', 'garage', 'street', 'driveway'},
    'collision': {'solid', 'wall', 'kerb', 'rail', 'fence', 'water-edge', 'bridge-deck', 'ramp'},
}
MAX_TRIS_TILE = {'near': 400000, 'mid': 60000, 'far': 12000}   # what one 250 m tile may cost at each level (engine budget)

def load_index():
    return json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else None

def check(path, d=None, idx=None):
    d = d or load_map(); idx = idx or load_index()
    rows = []
    def row(name, ok, detail=''): rows.append((name, bool(ok), detail))
    try: S = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        row('reads as JSON', False, str(e)); return rows
    row('reads as JSON', True, os.path.relpath(path, ROOT))
    row('format and version', S.get('format') == 'midtown-city-section' and S.get('version') == 1, '%s v%s' % (S.get('format'), S.get('version')))
    sec = None
    if idx: sec = next((s for s in idx['sections'] if s['id'] == S.get('id')), None)
    sample = S.get('sample') is True
    row('id in the index (or a marked sample)', sec is not None or sample, S.get('id'))
    req = ['id', 'name', 'lots']
    miss = [k for k in req if k not in S]
    row('required keys', not miss, 'missing ' + ', '.join(miss) if miss else ', '.join(req))
    lots = S.get('lots') or []
    pre = (S.get('id') or '').split('-')[0] + '-'
    # ids
    ids = [o.get('id') for k in ('lots', 'landmarks', 'places', 'parking') for o in (S.get(k) or [])]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    bad = [i for i in ids if not isinstance(i, str) or not i.startswith(pre)]
    row('ids unique and prefixed with the section number', not dup and not bad, ('dup %s ' % dup[:4] if dup else '') + ('unprefixed %s' % bad[:4] if bad else '%d ids' % len(ids)))
    # polygons
    badp = []
    for o in lots + (S.get('landmarks') or []) + (S.get('ground') or []) + [c for c in (S.get('collision') or []) if 'poly' in c]:
        P = o.get('poly') or o.get('footprint')
        if P is None: continue
        if len(P) < 3 or self_intersects(P) or area(P) < 1.0: badp.append(o.get('id') or o.get('kind'))
    row('every polygon a simple ring over 1 m2', not badp, ', '.join(map(str, badp[:6])) or '%d lots' % len(lots))
    # inside the section's own ground
    def mine(p):
        if not sec and not sample: return False
        x = district_at(d, p)
        if not x or x['id'] not in (sec['districts'] if sec else S.get('districts') or []): return False
        c = sec.get('clip') if sec else None
        return not c or c['z0'] <= p[1] < c['z1']
    out = [o['id'] for o in lots if o.get('poly') and not mine(centroid(o['poly']))]
    row("lots' centroids in the section's districts", not out, ', '.join(out[:6]) or 'all %d' % len(lots))
    # zones and heights
    D = {x['id']: x for x in d['districts']}
    badz = []; badh = []
    for o in lots:
        if not o.get('poly'): continue
        x = district_at(d, centroid(o['poly']))
        z = o.get('zone') or (x and x['zone'])
        if z not in d['zoneTypes']: badz.append(o['id'])
        b = o.get('building')
        if b:
            st = b.get('storeys')
            if not isinstance(st, (int, float)) or st < 1 or st > 80: badh.append(o['id'])
            if b.get('kind') not in KINDS['building']: badz.append(o['id'] + ':' + str(b.get('kind')))
            blk = next((k for k in d['blocks'] if k['id'] == o.get('block')), None)
            if blk and isinstance(st, (int, float)) and not (blk['storeys'][0] * 0.5 <= st <= blk['storeys'][1] * 1.25):
                badh.append('%s %s outside %s' % (o['id'], st, blk['storeys']))
    row('zones and building kinds from the shared lists', not badz, ', '.join(badz[:6]))
    row("storeys 1-80 and within the block's band (x0.5 .. x1.25)", not badh, ', '.join(badh[:6]))
    # overlaps between lots (bbox prefilter)
    lp = [(o['id'], o['poly'], bbox(o['poly'])) for o in lots if o.get('poly') and len(o['poly']) >= 3]
    ov = []
    lp.sort(key=lambda t: t[2][0])
    for i in range(len(lp)):
        for j in range(i + 1, len(lp)):
            if lp[j][2][0] >= lp[i][2][2]: break
            if bb_overlap(lp[i][2], lp[j][2], -0.05) and polys_overlap(lp[i][1], lp[j][1]): ov.append(lp[i][0] + '/' + lp[j][0])
            if len(ov) > 20: break
    row('no two lots overlap', not ov, ', '.join(ov[:5]))
    # roads, water, theatres, the game's street
    onroad = []; onwater = []; ontheatre = []
    theatres = [t['poly'] for t in d['existing']['theatres']] + [f['poly'] for f in d['existing']['fronts']] + [broadway_corridor(d)]
    for lid, P, bb in lp:
        built = next(o for o in lots if o['id'] == lid).get('building')
        probe = [centroid(P)] + [P[k] for k in range(len(P))]
        probe = [[(q[0] * 3 + centroid(P)[0]) / 4, (q[1] * 3 + centroid(P)[1]) / 4] for q in probe]   # a quarter in from each corner
        if built and any(road_hit(d, q, -0.5) for q in probe): onroad.append(lid)
        if any(wet(d, q) for q in probe[:1]): onwater.append(lid)
        if any(polys_overlap(P, T) for T in theatres if bb_overlap(bb, bbox(T))): ontheatre.append(lid)
    row('no building lot on a road corridor', not onroad, ', '.join(onroad[:6]))
    row('no lot on open water', not onwater, ', '.join(onwater[:6]))
    row("nothing on the theatres, the street's fronts or Broadway's built stretch", not ontheatre, ', '.join(ontheatre[:6]))
    # places: on land, not in a building, not in the road's middle unless a stop
    badpl = []
    builtP = [o['poly'] for o in lots if o.get('poly') and o.get('building')] + [l['footprint'] for l in S.get('landmarks') or [] if l.get('footprint')]
    for p in S.get('places') or []:
        at = p.get('at')
        if not at or p.get('kind') not in KINDS['place']: badpl.append(str(p.get('id'))); continue
        if wet(d, at): badpl.append(p['id'] + ' wet')
        elif any(inside(at, P) for P in builtP): badpl.append(p['id'] + ' in a building')
    row('places on walkable ground (land, outside buildings)', not badpl, ', '.join(badpl[:6]) or '%d places' % len(S.get('places') or []))
    # kinds of the rest
    badk = []
    for key, kind in (('ground', 'ground'), ('furniture', 'furniture'), ('planting', 'planting'), ('parking', 'parking'), ('collision', 'collision')):
        for o in S.get(key) or []:
            if o.get('kind') not in KINDS[kind]: badk.append('%s:%s' % (key, o.get('kind')))
    row('ground, furniture, planting, parking, collision kinds known', not badk, ', '.join(badk[:6]))
    # landmarks: a footprint and a model or a spec
    badl = [l.get('id') for l in S.get('landmarks') or [] if not (l.get('footprint') and (l.get('model') or l.get('spec')) and l.get('height'))]
    row('landmarks have a footprint, a height and a model or a spec', not badl, ', '.join(map(str, badl[:6])))
    # budget: triangles per tile from the lots' declared estimates (building.tris = {near, mid, far}) where given
    per = {}
    for o in lots:
        t = (o.get('building') or {}).get('tris')
        if not t or not o.get('poly'): continue
        c = centroid(o['poly']); k = (int(math.floor(c[0] / TILE)), int(math.floor(c[1] / TILE)))
        acc = per.setdefault(k, {'near': 0, 'mid': 0, 'far': 0})
        for lv in acc: acc[lv] += t.get(lv, 0)
    over = ['%s %s %d' % (k, lv, v) for k, a in per.items() for lv, v in a.items() if v > MAX_TRIS_TILE[lv]]
    row('triangles per 250 m tile within the engine budget', not over, ', '.join(over[:4]) or '%d tiles with estimates' % len(per))
    # the far level, if baked
    far = S.get('far')
    row('baked far level (optional) exists', not far or os.path.exists(os.path.join(ROOT, far.get('uri', ''))), (far or {}).get('uri', 'none'))
    return rows

def table(path, rows):
    print('\n' + path)
    w = max(len(r[0]) for r in rows)
    for n, ok, det in rows: print('  %-*s  %s  %s' % (w, n, 'PASS' if ok else 'FAIL', det))
    return all(r[1] for r in rows)

if __name__ == '__main__':
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    a = sys.argv[1:]
    if not a or a[0] not in ('split', 'check'): print(__doc__); sys.exit(2)
    if a[0] == 'split': split(); sys.exit(0)
    files = a[1:]
    if files == ['--all']:
        idx = load_index(); files = [os.path.join(ROOT, s['file']) for s in idx['sections'] if os.path.exists(os.path.join(ROOT, s['file']))]
    if not files: print('no section files to check'); sys.exit(0)
    d = load_map(); idx = load_index(); ok = True
    for f in files: ok = table(f, check(f, d, idx)) and ok
    if '--json' in a: pass
    sys.exit(0 if ok else 1)
