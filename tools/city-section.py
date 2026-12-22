"""THE CITY'S SECTIONS (2026-12-22): the split of the approved map into sections, one helper each, and the checker for the
file each helper hands in. Stdlib only (the picture also comes out as a PNG when Pillow happens to be installed).

  python tools/city-section.py split            proposes the split: writes assets/city/sections/index.json and
                                                 assets/city/sections/split.svg (and split.png with Pillow)
  python tools/city-section.py check FILE...    checks section files (assets/city/sections/<id>.json) against the map
                                                 and the index; prints a PASS/FAIL table per file, exit 1 on any FAIL
  python tools/city-section.py check --all      checks every section file the index lists that exists, and then the
                                                 files together (shared tiles, overlaps, furniture doubled at a boundary)
  python tools/city-section.py status           each section's status, derived: built / in-progress / not-started

The format and what a section helper hands in: docs/city-sections.md. The engine that reads these files: assets/city/engine.js (branch city-engine).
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
RH_CELL = 100.0
def _road_grid(roads):
    g = {}
    for n, r in enumerate(roads):
        L = r['line']; h = r['width'] / 2 + 4
        for i in range(len(L) - 1):
            a, b = L[i], L[i + 1]
            for gx in range(int(math.floor((min(a[0], b[0]) - h) / RH_CELL)), int(math.floor((max(a[0], b[0]) + h) / RH_CELL)) + 1):
                for gz in range(int(math.floor((min(a[1], b[1]) - h) / RH_CELL)), int(math.floor((max(a[1], b[1]) + h) / RH_CELL)) + 1):
                    s = g.setdefault((gx, gz), [])
                    if not s or s[-1][0] != n or s[-1][1] != i: s.append((n, i))
    return g
def road_hit(d, p, margin=0.0, local=True):
    """The first road whose corridor (half its width plus margin) holds p, or None: the map's roads, and (v1.2) the streets
    kit's local streets round the section being checked, when they are loaded (d['_locals'], from tools/city-streets-export.mjs)."""
    roads = d['_roads'] + (d.get('_locals') or [] if local else [])
    key = (len(d['_roads']), d.get('_ltok', 0) if local else 0)
    if d.get('_rgk') != key: d['_rg'] = _road_grid(roads); d['_rgk'] = key; d['_rgroads'] = roads
    roads = d['_rgroads']; best = None
    for n, i in d['_rg'].get((int(math.floor(p[0] / RH_CELL)), int(math.floor(p[1] / RH_CELL))), []):
        if margin > 4 - 1e-9: break
        r = roads[n]
        if seg_dist(p, r['line'][i], r['line'][i + 1]) < r['width'] / 2 + margin and (best is None or n < best): best = n
    if margin > 4 - 1e-9:   # (wide margins: the plain scan)
        for r in roads:
            h = r['width'] / 2 + margin; bb = bbox(r['line'])
            if p[0] < bb[0] - h or p[0] > bb[2] + h or p[1] < bb[1] - h or p[1] > bb[3] + h: continue
            if line_dist(p, r['line']) < h: return r
        return None
    return roads[best] if best is not None else None
def broadway_corridor(d):
    """The game's own street (THE STREET): its built stretch, building line to building line, as a ring."""
    B = d['existing']['broadway']; return [B['northLine'][0], B['northLine'][1], B['southLine'][1], B['southLine'][0]]

# ------------------------------------------------------------------ the split
# How much hand work a district is, in "lot-equivalents": a downtown block is about 22 lots (84 x 234 m at ~24 m frontage)
# times how hard its zone's buildings are; outside downtown the lots are laid out by rules, so the work goes with the area
# (rules, streets, planting, landmarks) and the sites in it. The figures are a judgement, not a measurement: the point is
# that sections come out comparable.
BLOCK_LOTS = 22   # work weighting only (kept so the split does not move)
# lots per full 84 x 234 m block, by zone, for the planning estimate (s02, s03, s04 measured: towers ~10.5, midrise ~16, Old Town ~21)
BLOCK_LOTS_ZONE = {'downtown-tower': 10.5, 'downtown-midrise': 16, 'theatre-district': 15, 'downtown-shopfront': 21}
ZONE_EFFORT = {'downtown-tower': 3.0, 'downtown-midrise': 2.0, 'theatre-district': 3.0, 'downtown-shopfront': 1.6}
ZONE_RATE = {'suburb-house': 55, 'suburb-apartment': 85, 'fl-commercial-strip': 75, 'fl-civic': 120, 'fl-waterfront': 130,
             'fl-resort': 140, 'industrial': 55, 'park': 14}
SITE_WORK = 45
# buildings per km2 outside downtown (an estimate for planning: the lot count each helper will roughly place)
LOT_DENSITY = {'suburb-house': 700, 'suburb-apartment': 140, 'fl-commercial-strip': 60, 'fl-civic': 30, 'fl-waterfront': 350,
               'fl-resort': 120, 'industrial': 45, 'park': 2}
WAVE_NOTE = {1: 'next to the theatres: build first', 2: 'the rest of downtown', 3: 'the mainland round downtown', 4: 'north of the river and the keys'}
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
        lots_est = 0
        for x in ds:
            if x.get('downtown'):
                bl = [b for b in d['blocks'] if b['district'] == x['id'] and (not p['clip'] or p['clip']['z0'] <= centroid(b['poly'])[1] < p['clip']['z1'])]
                lots_est += sum(BLOCK_LOTS_ZONE.get(b['zone'], 16) * area(b['poly']) / (84 * 234) for b in bl)
            else:
                lots_est += area(x['poly']) / 1e6 * LOT_DENSITY.get(x['zone'], 50)
        reg = ds[0]['_region'] if ds[0]['id'] != 'bayfront' else 'downtown'
        wave = 1 if i == 0 else 2 if reg == 'downtown' else 3 if reg == 'south' else 4
        out.append({'id': sid, 'order': i + 1, 'name': p['name'], 'region': ds[0]['_region'] if ds[0]['id'] != 'bayfront' else 'downtown',
                    'districts': p['districts'], 'clip': p['clip'], 'bbox': [round(v, 1) for v in bb],
                    'areaKm2': round(a / 1e6, 2), 'work': round(w), 'blocks': len(blocks), 'lotsEstimate': int(round(lots_est, -1)),
                    'buildOrder': i + 1, 'wave': wave, 'waveNote': WAVE_NOTE[wave],
                    'zones': sorted({x['zone'] for x in ds}), 'tiles': len(tiles),
                    'file': 'assets/city/sections/%s.json' % sid, 'note': p['note']})
    idx = {'format': 'midtown-city-sections', 'version': 1, 'map': 'assets/city/city-map.json', 'tile': TILE,
           'made': '2026-12-22', 'by': 'tools/city-section.py split',
           'rule': 'A lot belongs to the section whose districts hold its centroid (and, for a clipped section, whose z range '
                   'holds it). A section file holds only its own lots. Status is derived, not kept '
                   'here: a section is built when its file exists and passes tools/city-section.py check (`status` lists them).',
           'targetWork': round(target), 'totalWork': round(total), 'sections': out}
    os.makedirs(SECT, exist_ok=True)
    json.dump(idx, open(INDEX, 'w', encoding='utf-8'), indent=1)
    draw_split(d, idx)
    print('%-36s %-9s %4s %6s %6s %6s %5s  %s' % ('section', 'region', 'wave', 'work', 'lots~', 'km2', 'tiles', 'districts'))
    for s in out: print('%-36s %-9s %4d %6d %6d %6.2f %5d  %s' % (s['id'][:36], s['region'], s['wave'], s['work'], s['lotsEstimate'], s['areaKm2'], s['tiles'], ' '.join(s['districts'])))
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
# The building kit (assets/city/segments.js, docs/city-segments.md) as the checker needs it: its styles with the zones
# and storey ranges they are made for, its whole pieces with their bays and heights, the face kinds. If the kit changes,
# change these tables.
KIT_STYLES = {
    'tenement': (['downtown-midrise', 'downtown-shopfront', 'theatre-district'], (4, 7)),
    'brownstone': (['downtown-midrise'], (3, 5)),
    'castiron': (['downtown-midrise', 'downtown-shopfront'], (5, 8)),
    'prewar': (['downtown-tower', 'downtown-midrise'], (8, 22)),
    'deco': (['downtown-tower', 'theatre-district'], (16, 48)),
    'glass': (['downtown-tower'], (20, 70)),
    'theatre': (['theatre-district'], (3, 6)),
    'medrev': (['fl-civic', 'fl-waterfront', 'fl-resort', 'downtown-shopfront'], (2, 8)),
    'modern': (['fl-civic', 'fl-commercial-strip', 'suburb-apartment', 'fl-waterfront'], (1, 4)),
    'strip': (['fl-commercial-strip'], (1, 2)),
    'condo': (['fl-resort', 'fl-waterfront', 'suburb-apartment'], (6, 24)),
    'civic': (['fl-civic'], (2, 5)),
    'industrial': (['industrial'], (1, 4)),
}
KIT_PIECES = {   # id: (zones, bays [front, side], height m)
    'house/ranch': (['suburb-house'], (3, 2), 5.4), 'house/ranch-tile': (['suburb-house'], (3, 2), 5.8),
    'house/bungalow': (['suburb-house'], (2, 2), 6.6), 'house/cracker': (['suburb-house'], (2, 2), 7.6),
    'house/midcentury': (['suburb-house'], (3, 2), 3.8), 'house/mediterranean': (['suburb-house'], (3, 2), 8.8),
    'house/colonial': (['suburb-house'], (3, 2), 9.2), 'house/duplex': (['suburb-house', 'suburb-apartment'], (3, 2), 5.0),
    'apartment/townhouses': (['suburb-apartment'], (4, 2), 9.5), 'apartment/garden': (['suburb-apartment'], (5, 2), 9.2),
    'commercial/motel': (['fl-commercial-strip', 'fl-waterfront'], (5, 2), 8.0), 'commercial/gas-station': (['fl-commercial-strip'], (4, 3), 5.6),
    'commercial/outparcel': (['fl-commercial-strip'], (3, 3), 5.6), 'industrial/shed': (['industrial'], (5, 4), 9.0),
    'industrial/sawtooth': (['industrial'], (5, 4), 10.5), 'industrial/tanks': (['industrial', 'fl-waterfront'], (2, 2), 11.0),
    'civic/portico': (['fl-civic'], (3, 1), 12.5),
}
FACES = {'street', 'side', 'back', 'party'}
SPEC_KEYS = {'style', 'zone', 'piece', 'w', 'd', 'storeys', 'seed', 'corner', 'faces', 'variant', 'top', 'tiers', 'crown',
             'roofItems', 'signs', 'lettering', 'landscape', 'words'}
BAY = 6.0
RULE_KINDS = {'houses', 'apartments', 'strip', 'civic', 'industrial', 'resort', 'waterfront'}
STREET_LOT_KINDS = {'houses', 'apartments', 'strip', 'industrial'}   # v1.2: the kinds with streets-kit lots (street-lots.js RULE_LOT_KIND)
KINDS = {
    'use': {'office', 'apartments', 'hotel', 'shop', 'restaurant', 'theatre-front', 'house', 'townhouse', 'civic', 'church',
            'school', 'hospital', 'warehouse', 'factory', 'garage', 'mixed', 'motel', 'mall', 'stadium', 'terminal', 'petrol', 'other'},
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
# the engine's budget for one 250 m tile at full detail (docs/city-sections.md): buildings, and kit instances estimated as
# 2(w+d) bays x storeys + w x d roof cells per building (the kit's 41 downtown buildings came to 10,752 instances: ~262 each)
TILE_BUILDINGS = 150
TILE_INSTANCES = 30000
LOWRISE_SHARE = 0.25   # lots marked lowrise (a bank hall, a church among towers) may go under the block's band: this share of a block's buildings

def load_index():
    return json.load(open(INDEX, encoding='utf-8')) if os.path.exists(INDEX) else None

# ------------------------------------------------------------------ the streets kit and the street-lot rules, through node (v1.2)
# The streets kit (assets/city/streets/net.js) and the shared expansion of `layout: "street-lots"` rules
# (assets/city/street-lots.js) are JavaScript: tools/city-streets-export.mjs runs them in node and writes, under .claude/
# (gitignored), the section's local streets and kit lots, and its rules laid out. They are made again when missing or
# when an input changed (each file records the sha1 of its inputs).
STREETS_DIR = os.path.join(ROOT, '.claude', 'city-streets')
EXPORT_JS = os.path.join(ROOT, 'tools', 'city-streets-export.mjs')
KIT_INPUTS = ['assets/city/city-map.json', 'assets/city/streets/net.js', 'tools/city-streets-export.mjs']
_sha_cache = {}
def _sha(rel):
    import hashlib
    p = os.path.join(ROOT, rel); st = os.stat(p); k = (p, st.st_mtime_ns, st.st_size)
    if k not in _sha_cache: _sha_cache[k] = hashlib.sha1(open(p, 'rb').read()).hexdigest()
    return _sha_cache[k]
def _fresh(path, inputs):
    if not os.path.exists(path): return False
    try: got = json.load(open(path, encoding='utf-8')).get('inputs') or {}
    except Exception: return False
    return all(got.get(k) == _sha(k) for k in inputs) and set(got) == set(inputs)
def ensure_streets(sid, path=None, streets_only=False):
    """The section's streets export and (unless streets_only) its rules laid out: (streets, expanded or None, error or None)."""
    sp = os.path.join(STREETS_DIR, sid + '.streets.json'); ep = os.path.join(STREETS_DIR, sid + '.expanded.json')
    rel = os.path.relpath(path, ROOT).replace('\\', '/') if path else None
    need_s = not _fresh(sp, KIT_INPUTS)
    need_e = not streets_only and rel and not _fresh(ep, KIT_INPUTS + ['assets/city/street-lots.js', rel])
    if need_s or need_e:
        import subprocess
        cmd = ['node', EXPORT_JS, path or sid] + (['--streets-only'] if streets_only or not rel else [])
        try: res = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8')
        except FileNotFoundError: return None, None, 'node not found: tools/city-streets-export.mjs needs node'
        if res.returncode != 0: return None, None, 'tools/city-streets-export.mjs failed: ' + (res.stderr or res.stdout)[-400:]
    S = json.load(open(sp, encoding='utf-8')) if os.path.exists(sp) else None
    E = json.load(open(ep, encoding='utf-8')) if (rel and not streets_only and os.path.exists(ep)) else None
    return S, E, None
def locals_of(streets):
    """The kit's local streets as the checker's roads: {id, width (building line to building line), line, local}."""
    out = []
    for r in (streets or {}).get('roads') or []:
        if r.get('local'): out.append({'id': r['id'], 'class': r['cls'], 'name': r.get('name'), 'width': 2 * r['hw'], 'line': r['line'], 'local': True, '_bb': bbox(r['line'])})
    return out

def building_rect(b):
    """The building's footprint in the world: the kit's frame (x 0..W along the front, z 0..D back, the front on z = 0
    facing -z) placed at `at` and turned by `rot` (radians about y) exactly as KIT.pool().add / Batch.add do it."""
    spec = b.get('spec') or {}
    if spec.get('piece') in KIT_PIECES: bw, bd = KIT_PIECES[spec['piece']][1]
    else: bw, bd = max(2, int(spec.get('w', 3))), max(2, int(spec.get('d', 3)))
    W, D = bw * BAY, bd * BAY
    x, z = b['at']; r = b.get('rot', 0.0); c, s = math.cos(r), math.sin(r)
    P = lambda px, pz: [x + c * px + s * pz, z - s * px + c * pz]
    return [P(0, 0), P(W, 0), P(W, D), P(0, D)], (W, D), None

def front_out(b):
    """The middle of the front face and the way it faces (out to the street) in the world."""
    spec = b.get('spec') or {}
    W = (KIT_PIECES[spec['piece']][1][0] if spec.get('piece') in KIT_PIECES else max(2, int(spec.get('w', 3)))) * BAY
    x, z = b['at']; r = b.get('rot', 0.0); c, s = math.cos(r), math.sin(r)
    mid = [x + c * W / 2, z - s * W / 2]
    out = [-s, -c]           # the local front normal (0, -1), turned as the kit turns directions
    return mid, out

def tiers_of(spec):
    """The kit's tiers for a style spec: as given, or its automatic setbacks (prewar, deco, glass at 14+ storeys: segments.js planBuilding)."""
    n, w, d = spec['storeys'], spec['w'], spec['d']
    if spec.get('tiers'): return [(int(t[0]), int(t[1])) for t in spec['tiers']]
    if spec['style'] in ('prewar', 'deco', 'glass') and n >= 14 and w >= 4 and d >= 4:
        a = round(n * 0.55); t = [(a, 0), (n - a, 1)]
        if n >= 30 and w >= 6 and d >= 6: b = round((n - a) * 0.6); t = [(a, 0), (b, 1), (n - a - b, 2)]
        return t
    return [(n, 0)]

def instances(spec):
    """Kit instances a building adds (an estimate): per tier, its facade bays (2(w+d) less the insets) x its storeys, plus
    its roof cells once; whole pieces count as a few dozen."""
    if spec.get('piece'): bw, bd = KIT_PIECES[spec['piece']][1]; return 2 * (bw + bd) + bw * bd + 6
    out, w, d = 0, spec['w'], spec['d']
    for n, inset in tiers_of(spec):
        tw, td = w - 2 * inset, d - 2 * inset
        if tw < 2 or td < 2: break
        out += 2 * (tw + td) * n + 2 * (tw + td)   # the bays, and the top row
    return out + w * d // 2 + 4                   # roof surface and items

def building_height(spec):
    if spec.get('piece') in KIT_PIECES: return KIT_PIECES[spec['piece']][2]
    n = int(spec.get('storeys', 1)); return 5.0 + 4.0 * (n - 1) + 2.0   # ground 5 m, upper 4 m, a top row ~2 m (crowns extra)

def inside_tol(p, P, tol=0.3):
    return inside(p, P) or ring_dist(p, P) <= tol

def check(path, d=None, idx=None):
    d = d or load_map(); idx = idx or load_index()
    rows = []
    def row(name, ok, detail=''): rows.append((name, bool(ok), detail))
    try: S = json.load(open(path, encoding='utf-8'))
    except Exception as e:
        row('reads as JSON', False, str(e)); return rows
    row('reads as JSON', True, os.path.relpath(path, ROOT))
    row('format and version (1, 1.1 or 1.2)', S.get('format') == 'midtown-city-section' and S.get('version') in (1, 1.1, 1.2), '%s v%s' % (S.get('format'), S.get('version')))
    sec = next((s for s in idx['sections'] if s['id'] == S.get('id')), None) if idx else None
    sample = S.get('sample') is True
    # v1.2: the streets kit's local streets round the section (road clearance, 'street' fronts) and its street-lot rules laid
    # out by the shared function, both from tools/city-streets-export.mjs (node)
    slr = [r for r in S.get('rules') or [] if r.get('layout') == 'street-lots']
    streets, X, xerr = (None, None, None)
    if sec or slr:
        streets, X, xerr = ensure_streets(S.get('id') or 'section', path)
    d['_locals'] = locals_of(streets); d['_ltok'] = d.get('_ltok', 0) + 1
    houses = (X or {}).get('houses') or []
    if slr or xerr:
        det = xerr or ('%d rules: %d buildings on %d kit lots, %d lots left empty (nothing in the mix fits), %d kit lots claimed; hash %s' % (
            len(slr), len(houses), sum(v['lots'] for v in (X or {}).get('rules', {}).values()), sum(1 for k in (X or {}).get('skipped') or [] if k.get('lot')), len((X or {}).get('claimed') or []), (X or {}).get('hash')))
        row('street-lot rules laid out (assets/city/street-lots.js, the shared function)', not xerr and X is not None, det)
    row('id in the index (or a marked sample)', sec is not None or sample, S.get('id'))
    miss = [k for k in ('id', 'name', 'lots') if k not in S]
    row('required keys (id, name, lots)', not miss, 'missing ' + ', '.join(miss) if miss else '')
    lots = S.get('lots') or []
    pre = (S.get('id') or '').split('-')[0] + '-'
    ids = [o.get('id') for k in ('lots', 'landmarks', 'places', 'parking') for o in (S.get(k) or [])]
    dup = sorted({i for i in ids if ids.count(i) > 1})
    bad = [i for i in ids if not isinstance(i, str) or not i.startswith(pre)]
    row('ids unique and prefixed with the section number', not dup and not bad, ('dup %s ' % dup[:4] if dup else '') + ('unprefixed %s' % bad[:4] if bad else '%d ids' % len(ids)))
    badp = []
    for o in lots + (S.get('landmarks') or []) + (S.get('ground') or []) + [c for c in (S.get('collision') or []) if 'poly' in c]:
        P = o.get('poly') or o.get('footprint')
        if P is None: continue
        if len(P) < 3 or self_intersects(P) or area(P) < 1.0: badp.append(o.get('id') or o.get('kind'))
    row('every polygon a simple ring over 1 m2', not badp, ', '.join(map(str, badp[:6])) or '%d lots' % len(lots))
    def mine(p):
        if not sec and not sample: return False
        x = district_at(d, p)
        if not x or x['id'] not in (sec['districts'] if sec else S.get('districts') or []): return False
        c = sec.get('clip') if sec else None
        return not c or c['z0'] <= p[1] < c['z1']
    out = [o['id'] for o in lots if o.get('poly') and not mine(centroid(o['poly']))]
    row("lots' centroids in the section's districts", not out, ', '.join(out[:6]) or 'all %d' % len(lots))
    # the building spec, against the kit
    badspec, badzone, badh, notin, uses = [], [], [], [], []
    lowr = {}
    built = [o for o in lots if o.get('building')]
    rects = []
    for o in built:
        b = o['building']; spec = b.get('spec') or {}; lid = o['id']
        if o.get('use') not in KINDS['use']: uses.append('%s:%s' % (lid, o.get('use')))
        extra = set(spec) - SPEC_KEYS
        one = [k for k in ('style', 'piece') if spec.get(k)]
        if len(one) != 1 or extra or 'at' not in b or not isinstance(spec.get('seed'), int):
            badspec.append('%s%s%s%s' % (lid, ' style or piece (exactly one; zone alone is not pinned)' if len(one) != 1 else '', ' unknown keys %s' % sorted(extra) if extra else '', ' no seed' if not isinstance(spec.get('seed'), int) else '')); continue
        if spec.get('style') and spec['style'] not in KIT_STYLES: badspec.append(lid + ' no style ' + spec['style']); continue
        if spec.get('piece') and spec['piece'] not in KIT_PIECES: badspec.append(lid + ' no piece ' + spec['piece']); continue
        if spec.get('style'):
            if not all(isinstance(spec.get(k), int) and spec[k] >= 2 for k in ('w', 'd')): badspec.append(lid + ' w and d whole bays >= 2'); continue
            if not isinstance(spec.get('storeys'), int) or spec['storeys'] < 1: badspec.append(lid + ' storeys (a whole number)'); continue
        if spec.get('faces') and (len(spec['faces']) != 4 or any(f not in FACES for f in spec['faces'])): badspec.append(lid + ' faces'); continue
        zone = o.get('zone') or (district_at(d, centroid(o['poly'])) or {}).get('zone')
        zl = KIT_STYLES[spec['style']][0] if spec.get('style') else KIT_PIECES[spec['piece']][0]
        if zone not in zl and not o.get('styleOverride'): badzone.append('%s %s in %s' % (lid, spec.get('style') or spec.get('piece'), zone))
        if spec.get('style'):
            lo, hi = KIT_STYLES[spec['style']][1]; n = spec['storeys']
            if not (max(1, lo // 2) <= n <= hi + max(2, hi // 4)): badh.append('%s %s storeys for %s (%d-%d)' % (lid, n, spec['style'], lo, hi))
            blk = next((k for k in d['blocks'] if k['id'] == o.get('block')), None)
            if blk and not ((o.get('lowrise') or blk['storeys'][0] * 0.5 <= n) and n <= blk['storeys'][1] * 1.25): badh.append('%s %s outside block %s' % (lid, n, blk['storeys']))
            if o.get('lowrise') and o.get('block'): lowr.setdefault(o.get('block'), 0); lowr[o.get('block')] += 1   # (v1.2: a lot with no block has no band to go under: lowrise is allowed and not counted)
        R4, size, _ = building_rect(b)
        if any(not inside_tol(p, o['poly']) for p in R4): notin.append(lid)
        rects.append((lid, R4, bbox(R4), spec, b))
    nlisted = len(rects)
    rule_by = {r.get('id'): r for r in slr}
    for h in houses:
        r = rule_by.get(h['rule']) or {}; spec = h['spec']; lid = h['id']
        if h.get('use') not in KINDS['use']: uses.append('%s:%s' % (lid, h.get('use')))
        zl = KIT_STYLES[spec['style']][0] if spec.get('style') in KIT_STYLES else KIT_PIECES[spec['piece']][0] if spec.get('piece') in KIT_PIECES else []
        zone = (district_at(d, centroid(h['poly'])) or {}).get('zone')
        if zone not in zl and not r.get('styleOverride'): badzone.append('%s %s in %s' % (lid, spec.get('style') or spec.get('piece'), zone))
        b = {'spec': spec, 'at': h['at'], 'rot': h['rot']}
        R4, size, _ = building_rect(b)
        if any(not inside_tol(p, h['poly']) for p in R4): notin.append(lid)
        rects.append((lid, R4, bbox(R4), spec, b))
    row('every building lot has a use from the list', not uses, ', '.join(uses[:6]))
    row("building specs are the kit's (style or piece, w/d bays, storeys, seed, faces)", not badspec, '; '.join(badspec[:4]) or '%d buildings' % len(built))
    row("style or piece made for the lot's zone (or styleOverride)", not badzone, ', '.join(badzone[:5]))
    per_blk = {}
    for o in built: per_blk[o.get('block')] = per_blk.get(o.get('block'), 0) + 1
    for k, v in lowr.items():
        if v > max(1, int(per_blk.get(k, 0) * LOWRISE_SHARE)): badh.append('%s: %d lowrise of %d (at most %d%%, or one)' % (k, v, per_blk.get(k, 0), LOWRISE_SHARE * 100))
    row("storeys in the style's range and the block's band (lowrise: true for a few)", not badh, ', '.join(badh[:5]))
    row('each footprint (at, rot, w x d bays) inside its lot', not notin, ', '.join(notin[:6]) or '%d listed, %d by rules' % (nlisted, len(rects) - nlisted))
    # footprints apart, lots apart
    ov = []
    rects.sort(key=lambda t: t[2][0])
    for i in range(len(rects)):
        for j in range(i + 1, len(rects)):
            if rects[j][2][0] >= rects[i][2][2]: break
            if bb_overlap(rects[i][2], rects[j][2], -0.05) and polys_overlap(rects[i][1], rects[j][1]): ov.append(rects[i][0] + '/' + rects[j][0])
    lp = sorted([(o['id'], o['poly'], bbox(o['poly'])) for o in lots if o.get('poly') and len(o['poly']) >= 3], key=lambda t: t[2][0])
    for i in range(len(lp)):
        for j in range(i + 1, len(lp)):
            if lp[j][2][0] >= lp[i][2][2]: break
            if bb_overlap(lp[i][2], lp[j][2], -0.05) and polys_overlap(lp[i][1], lp[j][1]): ov.append(lp[i][0] + '/' + lp[j][0])
            if len(ov) > 20: break
    row('no two lots and no two buildings overlap', not ov, ', '.join(ov[:5]))
    # roads, water, the page's own street and theatres
    onroad, onwater, ontheatre, noface = [], [], [], []
    theatres = [t['poly'] for t in d['existing']['theatres']] + [f['poly'] for f in d['existing']['fronts']] + [broadway_corridor(d)]
    for n, (lid, R4, bb, spec, b) in enumerate(rects):
        c = centroid(R4)
        probe = [c] + [[(q[0] * 3 + c[0]) / 4, (q[1] * 3 + c[1]) / 4] for q in R4]
        if any(road_hit(d, q, -0.5) for q in probe): onroad.append(lid)
        if n >= nlisted and wet(d, c): onwater.append(lid)
        if (spec.get('faces') or ['street'])[0] == 'street':
            mid, out = front_out(b)
            if not any(road_hit(d, [mid[0] + out[0] * t, mid[1] + out[1] * t], 0) for t in (3, 8, 14, 22, 30)): noface.append(lid)
    for lid, P, bb in lp:
        if wet(d, centroid(P)): onwater.append(lid)
        if any(polys_overlap(P, T) for T in theatres if bb_overlap(bb, bbox(T))): ontheatre.append(lid)
    nloc = len(d.get('_locals') or [])
    row('no building on a road corridor (the map\'s roads and the kit\'s local streets)', not onroad, ', '.join(onroad[:6]) or '%d buildings; %d local streets round the section' % (len(rects), nloc))
    row("a 'street' front faces a road or a local street (within 30 m, out of the front)", not noface, ', '.join(noface[:6]))
    row('no lot on open water', not onwater, ', '.join(onwater[:6]))
    row("nothing on the theatres, the street's fronts or Broadway's built stretch", not ontheatre, ', '.join(ontheatre[:6]))
    # places
    badpl = []
    builtP = [r[1] for r in rects] + [l['footprint'] for l in S.get('landmarks') or [] if l.get('footprint')]
    for p in S.get('places') or []:
        at = p.get('at')
        if not at or p.get('kind') not in KINDS['place']: badpl.append(str(p.get('id'))); continue
        if wet(d, at): badpl.append(p['id'] + ' wet')
        elif any(inside(at, P) for P in builtP): badpl.append(p['id'] + ' in a building')
    row('places on walkable ground (land, outside buildings)', not badpl, ', '.join(badpl[:6]) or '%d places' % len(S.get('places') or []))
    badk = []
    for key, kind in (('ground', 'ground'), ('furniture', 'furniture'), ('planting', 'planting'), ('parking', 'parking'), ('collision', 'collision')):
        for o in S.get(key) or []:
            if o.get('kind') not in KINDS[kind]: badk.append('%s:%s' % (key, o.get('kind')))
    row('ground, furniture, planting, parking, collision kinds known', not badk, ', '.join(badk[:6]))
    badl = [l.get('id') for l in S.get('landmarks') or [] if not (l.get('footprint') and (l.get('model') or l.get('spec')) and l.get('height'))]
    lot_ids = {o.get('id'): o for o in lots}; site_ids = {x['id'] for x in d['sites']}
    for l in S.get('landmarks') or []:
        lid = l.get('id')
        if l.get('lot') and (l['lot'] not in lot_ids or (lot_ids[l['lot']].get('building'))): badl.append('%s lot %s (a lot of this file, building null)' % (lid, l['lot']))
        m = l.get('model')
        if m and not (m.startswith('assets/city/landmarks.js#') or os.path.exists(os.path.join(ROOT, m.split('#')[0]))): badl.append('%s model %s' % (lid, m))
        if l.get('site') and l['site'] not in site_ids: badl.append('%s site %s' % (lid, l['site']))
        sp = l.get('spec')
        if sp and (sp.get('style') or sp.get('piece')):
            if (sp.get('style') and sp['style'] not in KIT_STYLES) or (sp.get('piece') and sp['piece'] not in KIT_PIECES) or not isinstance(sp.get('seed'), int): badl.append(lid + ' spec not the kit\'s'); continue
            at = l.get('specAt') or l.get('at'); rot = l.get('specRot', l.get('rot', 0))
            R4, _, _ = building_rect({'spec': sp, 'at': at, 'rot': rot})
            home = lot_ids[l['lot']]['poly'] if l.get('lot') in lot_ids else l['footprint']
            if any(not inside_tol(q, home, 1.0) for q in R4): badl.append(lid + ' its kit stand-in (spec at specAt/specRot) leaves its lot or footprint')
    for o in lots:
        if o.get('landmark') and o['landmark'] not in {l.get('id') for l in S.get('landmarks') or []}: badl.append('%s landmark %s' % (o['id'], o['landmark']))
        if o.get('site') and o['site'] not in site_ids: badl.append('%s site %s' % (o['id'], o['site']))
    row('landmarks: footprint, height, model or spec; lot / landmark / site links resolve; kit stand-ins fit', not badl, ', '.join(map(str, badl[:6])))
    # the budget per 250 m tile
    per = {}
    for lid, R4, bb, spec, b in rects:
        c = centroid(R4); k = (int(math.floor(c[0] / TILE)), int(math.floor(c[1] / TILE)))
        a = per.setdefault(k, [0, 0]); a[0] += 1; a[1] += instances(spec)
    over = ['%s: %d buildings, ~%d instances' % (k, a[0], a[1]) for k, a in per.items() if a[0] > TILE_BUILDINGS or a[1] > TILE_INSTANCES]
    worst = max(per.values(), key=lambda a: a[1]) if per else [0, 0]
    row('per 250 m tile: <= %d buildings, <= %d kit instances (estimate)' % (TILE_BUILDINGS, TILE_INSTANCES), not over, '; '.join(over[:3]) or 'busiest tile %d buildings, ~%d instances' % tuple(worst))
    # rules: lots laid out by the engine from a rule (the suburbs: thousands of houses are not listed one by one)
    badr = []
    for r in S.get('rules') or []:
        rid = r.get('id', '?')
        if not str(rid).startswith(pre): badr.append(str(rid) + ' id'); continue
        if r.get('kind') not in RULE_KINDS: badr.append('%s kind %s' % (rid, r.get('kind'))); continue
        dists = r.get('districts') or []
        polys = ([r['poly']] if r.get('poly') else []) + list(r.get('polys') or [])
        if not (dists or polys): badr.append(rid + ' no districts or poly'); continue
        if sec and any(x not in sec['districts'] for x in dists): badr.append(rid + ' a district not in this section'); continue
        if any(not isinstance(P, list) or len(P) < 3 or self_intersects(P) for P in polys): badr.append(rid + ' poly / polys: simple rings'); continue
        if r.get('layout') == 'street-lots':
            # v1.2: the streets kit's own lots of the rule's kind (no pitch: the lots are the kit's)
            if r.get('kind') not in STREET_LOT_KINDS: badr.append('%s kind %s has no street lots (%s)' % (rid, r.get('kind'), ', '.join(sorted(STREET_LOT_KINDS)))); continue
            if not isinstance(r.get('seed'), int): badr.append(rid + ' seed'); continue
            sb, sy = r.get('setback', 6), r.get('sideYard', 1.5)
            rng_ok = lambda v, lo: (isinstance(v, (int, float)) and v >= lo) or (isinstance(v, list) and len(v) == 2 and all(isinstance(x, (int, float)) for x in v) and lo <= v[0] <= v[1])
            if not rng_ok(sb, 1) or not rng_ok(sy, 0): badr.append(rid + ' setback / sideYard (metres, or [min, max])'); continue
            if r.get('join') not in (None, 2) or not isinstance(r.get('variants', 1), int) or r.get('variants', 1) < 1: badr.append(rid + ' join (2) / variants (>= 1)'); continue
            if r.get('styleOverride') and not r.get('note'): badr.append(rid + ' styleOverride wants a note'); continue
            if any(t not in KINDS['planting'] for t in r.get('trees') or []): badr.append(rid + ' trees: planting kinds'); continue
            if r.get('use') and r['use'] not in KINDS['use']: badr.append(rid + ' use'); continue
        elif r.get('layout') not in (None, 'grid'): badr.append('%s layout %s (grid or street-lots)' % (rid, r.get('layout'))); continue
        elif not isinstance(r.get('seed'), int) or not isinstance(r.get('pitch'), (int, float)) or r['pitch'] < 12: badr.append(rid + ' seed / pitch (>= 12 m)'); continue
        for m in r.get('mix') or []:
            sp = m.get('spec') or {}
            ok = (sp.get('piece') in KIT_PIECES) or (sp.get('style') in KIT_STYLES and isinstance(sp.get('storeys'), (int, list)))
            if not ok or not isinstance(m.get('weight', 1), (int, float)): badr.append(rid + ' mix ' + json.dumps(sp)[:40])
        if not r.get('mix'): badr.append(rid + ' no mix')
    # v1.2 claims: lot ids and areas the section built over (no rule builds there, the kit draws no driveway there)
    cl = S.get('claims')
    if cl is not None:
        okc = isinstance(cl, dict) and set(cl) <= {'lots', 'areas', 'note'} and all(isinstance(x, str) for x in cl.get('lots') or []) and all(isinstance(P, list) and len(P) >= 3 and not self_intersects(P) for P in cl.get('areas') or [])
        if not okc: badr.append('claims: {lots: [kit lot ids], areas: [rings]}')
    row('rules (kind, districts or poly, seed, pitch or street-lots, a mix of kit specs; claims)', not badr, '; '.join(badr[:4]) or '%d rules (%d on street lots)' % (len(S.get('rules') or []), len(slr)))
    far = S.get('far')
    row('baked far level (optional) exists', not far or os.path.exists(os.path.join(ROOT, far.get('uri', ''))), (far or {}).get('uri', 'none'))
    return rows

def cross(files, d):
    """Checks across section files: two sections share 250 m tiles at their edges, and nothing else sees both."""
    rows = []
    def row(name, ok, detail=''): rows.append((name, bool(ok), detail))
    per, rects, lots, furn = {}, [], [], []
    for f in files:
        try: S = json.load(open(f, encoding='utf-8'))
        except Exception: continue
        sid = S.get('id')
        for o in S.get('lots') or []:
            if o.get('poly') and len(o['poly']) >= 3: lots.append((sid, o['id'], o['poly'], bbox(o['poly'])))
            b = o.get('building')
            if b and b.get('spec') and b.get('at') and (b['spec'].get('style') in KIT_STYLES or b['spec'].get('piece') in KIT_PIECES):
                R4 = building_rect(b)[0]; rects.append((sid, o['id'], R4, bbox(R4)))
                c = centroid(R4); k = (int(math.floor(c[0] / TILE)), int(math.floor(c[1] / TILE)))
                a = per.setdefault(k, [0, 0, set()]); a[0] += 1; a[2].add(sid)
                try: a[1] += instances(b['spec'])
                except Exception: pass
        if any(r.get('layout') == 'street-lots' for r in S.get('rules') or []):   # v1.2: the rules' buildings count too
            _, X, _ = ensure_streets(sid, f)
            for h in (X or {}).get('houses') or []:
                b = {'spec': h['spec'], 'at': h['at'], 'rot': h['rot']}; R4 = building_rect(b)[0]; rects.append((sid, h['id'], R4, bbox(R4)))
                c = centroid(R4); k = (int(math.floor(c[0] / TILE)), int(math.floor(c[1] / TILE)))
                a = per.setdefault(k, [0, 0, set()]); a[0] += 1; a[2].add(sid); a[1] += instances(h['spec'])
        for l in S.get('landmarks') or []:
            if l.get('footprint'): rects.append((sid, l.get('id'), l['footprint'], bbox(l['footprint'])))
        for x in S.get('furniture') or []:
            if x.get('at'): furn.append((sid, x.get('kind'), x['at']))
    over = ['%s (%s): %d buildings, ~%d instances' % (k, '+'.join(sorted(a[2])), a[0], a[1]) for k, a in per.items() if len(a[2]) > 1 and (a[0] > TILE_BUILDINGS or a[1] > TILE_INSTANCES)]
    shared = sum(1 for a in per.values() if len(a[2]) > 1)
    row('shared tiles within the budget, all sections together', not over, '; '.join(over[:3]) or '%d tiles shared by two or more sections' % shared)
    def pairs(items, P, B):
        items = sorted(items, key=lambda t: t[B][0]); out = []
        for i in range(len(items)):
            for j in range(i + 1, len(items)):
                if items[j][B][0] >= items[i][B][2]: break
                if items[i][0] != items[j][0] and bb_overlap(items[i][B], items[j][B], -0.05) and polys_overlap(items[i][P], items[j][P]): out.append('%s/%s' % (items[i][1], items[j][1]))
                if len(out) > 20: return out
        return out
    ov = pairs(rects, 2, 3); lov = pairs(lots, 2, 3)
    row('no building or landmark overlaps one from another section', not ov, ', '.join(ov[:5]))
    row('no lot overlaps a lot of another section', not lov, ', '.join(lov[:5]))
    cell = {}; dup = []
    for sid, kind, at in furn:
        k = (kind, int(at[0] // 4), int(at[1] // 4))
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for sid2, at2 in cell.get((kind, k[1] + dx, k[2] + dz), []):
                    if sid2 != sid and math.hypot(at[0] - at2[0], at[1] - at2[1]) < 2.0: dup.append('%s %s/%s at %.0f,%.0f' % (kind, sid, sid2, at[0], at[1]))
        cell.setdefault(k, []).append((sid, at))
    row('no furniture doubled across a boundary (same kind within 2 m: traffic lights at shared corners)', not dup, '; '.join(dup[:4]) + (' (+%d)' % (len(dup) - 4) if len(dup) > 4 else ''))
    return rows

def status(d, idx):
    """A section's status, derived: built (its file exists and passes), in-progress (exists, fails), not-started."""
    out = []
    for sec in idx['sections']:
        f = os.path.join(ROOT, sec['file'])
        if not os.path.exists(f): out.append((sec['id'], 'not-started', '')); continue
        rows = check(f, d, idx); bad = [r[0] for r in rows if not r[1]]
        out.append((sec['id'], 'built' if not bad else 'in-progress', '%d checks fail' % len(bad) if bad else ''))
    return out

def table(path, rows):
    print('\n' + path)
    w = max(len(r[0]) for r in rows)
    for n, ok, det in rows: print('  %-*s  %s  %s' % (w, n, 'PASS' if ok else 'FAIL', det))
    return all(r[1] for r in rows)

if __name__ == '__main__':
    try: sys.stdout.reconfigure(encoding='utf-8')
    except Exception: pass
    a = sys.argv[1:]
    if not a or a[0] not in ('split', 'check', 'status'): print(__doc__); sys.exit(2)
    if a[0] == 'split': split(); sys.exit(0)
    if a[0] == 'status':
        for sid, st, det in status(load_map(), load_index()): print('  %-38s %-12s %s' % (sid, st, det))
        sys.exit(0)
    files = a[1:]
    if files == ['--all']:
        idx = load_index(); files = [os.path.join(ROOT, s['file']) for s in idx['sections'] if os.path.exists(os.path.join(ROOT, s['file']))]
    if not files: print('no section files to check'); sys.exit(0)
    d = load_map(); idx = load_index(); ok = True
    for f in files: ok = table(f, check(f, d, idx)) and ok
    if a[1:] == ['--all'] and len(files) > 1: ok = table('across the %d section files' % len(files), cross(files, d)) and ok
    sys.exit(0 if ok else 1)
