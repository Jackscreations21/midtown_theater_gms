"""THE LANDMARKS' MAP CHECK (2026-12-22): every landmark in assets/city/landmarks.js against the city map.

  python tools/city-landmarks-check.py          the table (exit 1 if any row fails)
  python tools/city-landmarks-check.py --json   the same rows as JSON (the preview page shows its own, computed in the page)

It reads PLACEMENTS and NOT_BUILDINGS from landmarks.js (the plain JSON between the markers) and the map from
assets/city/city-map.json, and uses the map validator's own geometry (tools/city-map.py: inside, edge_dist, line_dist,
segs_cross, grid_roads). Stdlib only."""
import importlib.util, json, math, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('citymap', os.path.join(HERE, 'city-map.py')); cm = importlib.util.module_from_spec(spec); spec.loader.exec_module(cm)

ROAD_MARGIN = 2.0          # metres of pavement kept between a footprint and a road's edge
WATER_MARGIN = 3.0         # a dry footprint keeps this far back from open water, ponds and creeks
RUNWAY_HALF = 30.0 + 45.0  # a runway's half width plus its strip
RAIL_HALF = 6.0

def read_placements():
    src = open(os.path.join(ROOT, 'assets', 'city', 'landmarks.js'), encoding='utf-8').read()
    P = json.loads(re.search(r'/\*JSON-BEGIN\*/(.*?)/\*JSON-END\*/', src, re.S).group(1))
    NB = json.loads(re.search(r'/\*JSON2-BEGIN\*/(.*?)/\*JSON2-END\*/', src, re.S).group(1))
    return P, NB

def local_poly(f):
    if 'r' in f:
        cx, cz, w, d = f['r']; return [(cx - w / 2, cz - d / 2), (cx + w / 2, cz - d / 2), (cx + w / 2, cz + d / 2), (cx - w / 2, cz + d / 2)]
    if 'c' in f:
        cx, cz, r = f['c']; return [(cx + math.cos(a) * r, cz + math.sin(a) * r) for a in (i / 24 * math.pi * 2 for i in range(24))]
    return [tuple(p) for p in f['p']]

def world(pl, p):
    t = math.radians(pl['rot']); c, s = math.cos(t), math.sin(t); x, z = p
    return (pl['at'][0] + x * c + z * s, pl['at'][1] - x * s + z * c)       # three.js rotation.y

def footprints(pl):
    return [([world(pl, p) for p in local_poly(f)], bool(f.get('wet'))) for f in pl['foot']]

def seg_seg(a, b, c, d):
    if cm.segs_cross(a, b, c, d): return 0.0
    return min(cm.seg_dist(a, c, d), cm.seg_dist(b, c, d), cm.seg_dist(c, a, b), cm.seg_dist(d, a, b))

def poly_line_dist(P, L):
    if any(cm.inside(tuple(p), P) for p in L): return 0.0
    best = 1e18
    for i in range(len(L) - 1):
        for j in range(len(P)):
            best = min(best, seg_seg(L[i], L[i + 1], P[j], P[(j + 1) % len(P)]))
    return best

def samples(P, step=4.0):
    xs = [p[0] for p in P]; zs = [p[1] for p in P]; out = list(P)
    x = min(xs) + step / 2
    while x < max(xs):
        z = min(zs) + step / 2
        while z < max(zs):
            if cm.inside((x, z), P): out.append((x, z))
            z += step
        x += step
    return out

def check():
    d = json.load(open(os.path.join(ROOT, 'assets', 'city', 'city-map.json'), encoding='utf-8'))
    P, NB = read_placements()
    rows = []
    def row(name, ok, detail): rows.append({'check': name, 'pass': bool(ok), 'detail': detail})
    open_w = [w for w in d['water'] if w['kind'] in ('gulf', 'bay', 'river')]
    ponds = [w for w in d['water'] if w['kind'] in ('pond', 'lake')]
    creeks = [w for w in d['water'] if w['kind'] == 'creek']
    def wet(p):
        if any(cm.inside(p, w['poly']) for w in ponds): return True
        if not any(cm.inside(p, w['poly']) for w in open_w): return False
        return not any(cm.inside(p, i['poly']) for i in d['islands'])
    # 1. every building site on the map has a landmark
    sites = {s['id']: s for s in d['sites']}
    have = {pl['site'] for pl in P if pl['site']}
    missing = [s for s in sites if s not in have and s not in NB]
    unknown = [pl['id'] + '->' + pl['site'] for pl in P if pl['site'] and pl['site'] not in sites] + [k for k in NB if k not in sites]
    row('every building site on the map has a landmark', not missing and not unknown,
        f"{len(have)} sites built, {len(NB)} not buildings ({', '.join(sorted(NB))}), {sum(1 for pl in P if not pl['site'])} proposed here"
        + (f'; missing: {missing}' if missing else '') + (f'; unknown ids: {unknown}' if unknown else ''))
    # 2. each landmark stands near its site (within 220 m of the map's point; the big ones take the room they need)
    far = []; moved = []
    for pl in P:
        if pl['site'] and 'at' in sites[pl['site']]:
            dd = math.hypot(pl['at'][0] - sites[pl['site']]['at'][0], pl['at'][1] - sites[pl['site']]['at'][1])
            if dd > 220 and not pl.get('why'): far.append(f"{pl['id']} {dd:.0f} m")
            elif dd > 220: moved.append(f"{pl['id']} {dd:.0f} m ({pl['why']})")
    row('each stands at its site (within 220 m of the map point, or says why)', not far, ('all within 220 m' if not moved else 'moved: ' + '; '.join(moved)) if not far else '; '.join(far))
    # 3. roads
    allr = d['roads'] + cm.grid_roads(d)
    hits = []; tight = []
    for pl in P:
        for poly, isw in footprints(pl):
            bx = (min(p[0] for p in poly) - 60, max(p[0] for p in poly) + 60, min(p[1] for p in poly) - 60, max(p[1] for p in poly) + 60)
            for r in allr:
                if not any(bx[0] <= q[0] <= bx[1] and bx[2] <= q[1] <= bx[3] for q in densify(r['line'], 40)): continue
                gap = poly_line_dist(poly, r['line']) - r['width'] / 2
                if gap < ROAD_MARGIN: hits.append(f"{pl['id']} on {r['id']} ({gap:.1f} m)"); break
    row(f'footprints miss the roads (kerb + {ROAD_MARGIN:.0f} m)', not hits, f"{sum(len(pl['foot']) for pl in P)} footprint parts clear of {len(allr)} roads, streets and avenues" if not hits else '; '.join(hits[:8]))
    # 4. water: the dry parts on land, the wet parts touching land
    wets = []; strays = []
    for pl in P:
        for poly, isw in footprints(pl):
            xs_ = [p[0] for p in poly]; zs_ = [p[1] for p in poly]
            S = samples(poly, max(4.0, math.sqrt((max(xs_) - min(xs_)) * (max(zs_) - min(zs_)) / 400)))
            if not isw:
                n = sum(1 for p in S if wet(p))
                cr = min((poly_line_dist(poly, c['line']) - c.get('width', 20) / 2 for c in creeks), default=1e9)
                near = [p for p in S if not wet(p) and min(cm.edge_dist(p, w['poly']) for w in open_w + ponds) < WATER_MARGIN and wet((p[0], p[1]))]
                if n or cr < WATER_MARGIN: wets.append(f"{pl['id']} ({n} samples wet, creek gap {cr:.0f} m)")
        wp = [poly for poly, isw in footprints(pl) if isw]
        if wp and not any(not wet(q) for poly in wp for q in samples(offsetbox(poly, 12), 6.0)): strays.append(pl['id'])
    row('dry footprints miss the water (open water, ponds, creeks)', not wets, 'all on land' if not wets else '; '.join(wets[:8]))
    nw = sum(1 for pl in P for f in pl['foot'] if f.get('wet'))
    row('over-water parts (piers, jetties, piles) reach land', not strays, f'{nw} parts on piles, each within 12 m of land' if not strays else 'adrift: ' + ', '.join(strays))
    # 5. runways and the railway
    rw = [s for s in d['sites'] if s['kind'] == 'runway']; rail = d['rail'][0]['line']; bad = []
    for pl in P:
        for poly, isw in footprints(pl):
            for s in rw:
                g = poly_line_dist(poly, s['line']) - RUNWAY_HALF
                if g < 0: bad.append(f"{pl['id']} in {s['id']}'s strip ({g:.0f} m)")
            g = poly_line_dist(poly, rail) - RAIL_HALF
            if g < 0: bad.append(f"{pl['id']} on the railway ({g:.0f} m)")
    row(f'clear of the runway strips ({RUNWAY_HALF:.0f} m half width) and the railway', not bad, 'clear' if not bad else '; '.join(bad[:6]))
    # 6. in their district; downtown ones inside one block (or the Bayfront)
    dname = {x['name']: x for x in d['districts']}
    dname.update({'Old Town': next(x for x in d['districts'] if x['id'] == 'dt-old-town'), 'The Exchange': next(x for x in d['districts'] if x['id'] == 'dt-exchange'),
                  'Eastside': next(x for x in d['districts'] if x['id'] == 'dt-eastside')})
    outd = []; blk = []
    for pl in P:
        D = dname.get(pl['district'])
        for poly, isw in footprints(pl):
            if isw: continue
            if not D or not all(cm.inside(p, D['poly']) or cm.edge_dist(p, D['poly']) < 0.5 for p in poly): outd.append(f"{pl['id']} ({pl['district']})"); break
        if D and D['id'].startswith('dt-'):
            inb = [b['id'] for b in d['blocks'] if all(cm.inside(p, b['poly']) for poly, _ in footprints(pl) for p in poly)]
            if not inb: blk.append(pl['id'])
            else: pl['_block'] = inb[0]
    row('each in its district', not outd, f'{len(P)} landmarks in their named districts' if not outd else 'outside: ' + '; '.join(outd))
    row('downtown landmarks inside one block each', not blk, ', '.join(f"{pl['id']} {pl['_block']}" for pl in P if '_block' in pl) if not blk else 'spilling: ' + ', '.join(blk))
    # 7. no two overlap; none on the existing theatres
    ov = []
    allp = [(pl['id'], poly) for pl in P for poly, _ in footprints(pl)]
    for i in range(len(allp)):
        for j in range(i + 1, len(allp)):
            if allp[i][0] == allp[j][0]: continue
            a, b = allp[i][1], allp[j][1]
            if any(cm.inside(p, b) for p in a) or any(cm.inside(p, a) for p in b) or any(cm.segs_cross(a[k], a[(k + 1) % len(a)], b[m], b[(m + 1) % len(b)]) for k in range(len(a)) for m in range(len(b))):
                ov.append(f'{allp[i][0]}/{allp[j][0]}')
    th = [(t['id'], t['poly']) for t in d['existing']['theatres']] + [('block-super', next(b for b in d['blocks'] if b['id'] == 'block-super')['poly'])]
    for pid, poly in allp:
        for tid, tp in th:
            if any(cm.inside(p, tp) for p in poly) or any(cm.inside(tuple(p), poly) for p in tp): ov.append(f'{pid}/{tid}')
    row('no two landmarks overlap; none on the theatres or their superblock', not ov, 'clear' if not ov else '; '.join(sorted(set(ov))[:8]))
    return rows

def densify(L, step):
    out = []
    for i in range(len(L) - 1):
        a, b = L[i], L[i + 1]; n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / step))
        out += [(a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n) for t in range(n)]
    return out + [tuple(L[-1])]

def offsetbox(P, m):
    xs = [p[0] for p in P]; zs = [p[1] for p in P]
    return [(min(xs) - m, min(zs) - m), (max(xs) + m, min(zs) - m), (max(xs) + m, max(zs) + m), (min(xs) - m, max(zs) + m)]

if __name__ == '__main__':
    rows = check()
    if '--json' in sys.argv: print(json.dumps(rows, indent=1))
    else:
        w = max(len(r['check']) for r in rows)
        for r in rows: print(f"{'PASS' if r['pass'] else 'FAIL'}  {r['check']:<{w}}  {r['detail']}")
        print(f"{sum(r['pass'] for r in rows)} of {len(rows)} pass")
    sys.exit(0 if all(r['pass'] for r in rows) else 1)
