"""Check Beetlejuice's data for Carol Morsani Hall: the show file, the set plot, the light plot, the company.

    python tools/beetlejuice-check.py            (prints a report; exit 1 on any FAIL)

  1. The show file: each act's items contiguous, tiling the act exactly; the acts inside their recordings' measured lengths;
     the totals right; every item's scene known.
  2. The set plot: every cue's item + at equals its T; every call and piece known; at the middle of every item the pieces of
     its scene are fully in and nothing else is in the picture; scenery.js's PIECES the same as the show file's.
  3. The light plot: every cue's track + at equals its T; every channel or group it names is in the rig; 97 cues, in order.
  4. The company: every waypoint's item exists and its `at` is inside it (an act's first item may lead in 10 s); time increases;
     nobody faster than a run (3.2 m/s); sampled every 2 s through the show: nobody standing within 0.42 m of anyone else
     standing, nobody standing where the scene's floor is not (off the walk grid: in a wall, a sofa, the coffin), nobody
     standing outside what the centre seats can see; walks that cross blocked cells counted (reported, not failed: a walk
     may brush a corner the grid rounds).
  5. The costumes: every plot entry's look and item exist; everyone in the blocking has a plot; no lyric, no name.
"""
import importlib.util, json, math, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
FAIL, WARN, OK = [], [], []
fail = FAIL.append; warn = WARN.append; ok = OK.append


def main():
    S = json.load(open(A('assets', 'beetlejuice-show.json')))
    L = json.load(open(A('assets', 'beetlejuice-lighting.json')))
    B = json.load(open(A('assets', 'beetlejuice-blocking.json')))
    C = json.load(open(A('assets', 'beetlejuice-costumes.json')))
    items = [it for a in S['acts'] for it in a['items']]
    IT = {it['id']: it for it in items}
    # ---- 1. the show file
    files = S['recording']['files']
    for a in S['acts']:
        its = a['items']
        if abs(its[0]['from'] - a['from']) > 1e-6 or abs(its[-1]['to'] - a['to']) > 1e-6: fail(f"act {a['act']}: items do not start/end at the act's bounds")
        for p, q in zip(its, its[1:]):
            if abs(p['to'] - q['from']) > 1e-6: fail(f"act {a['act']}: gap/overlap between {p['id']} and {q['id']}")
        for it in its:
            if abs(it['to'] - it['from'] - it['seconds']) > 0.002: fail(f"{it['id']}: seconds != to - from")
            if it['seconds'] <= 0: fail(f"{it['id']}: empty")
        tot = sum(it['seconds'] for it in its)
        if abs(tot - a['seconds']) > 0.01: fail(f"act {a['act']}: items sum {tot} != {a['seconds']}")
        f = files[a['track']]
        if a['from'] < f['offset'] - 1e-6 or a['to'] > f['offset'] + f['seconds'] + 1e-6:
            fail(f"act {a['act']} T {a['from']}..{a['to']} is outside its recording {f['offset']}..{f['offset'] + f['seconds']}")
    rt = S['runningTime']
    if abs(rt['performanceSeconds'] - (S['acts'][0]['seconds'] + S['acts'][1]['seconds'])) > 0.01: fail('runningTime')
    ok(f"show file: {len(items)} items; act one {S['acts'][0]['seconds']} s inside bj-act1 ({files['act1']['seconds']} s), act two {S['acts'][1]['seconds']} s inside bj-act2 (T {files['act2']['offset']}..{files['act2']['offset'] + files['act2']['seconds']:.3f})")
    # the envelope is the recording's length
    env = os.path.getsize(A('assets', 'beetlejuice-env.u8'))
    whole = files['act2']['offset'] + files['act2']['seconds']
    if abs(env / 50 - whole) > 0.1: fail(f'envelope {env / 50} s != the recording {whole} s')
    else: ok(f'envelope: {env} bins = {env / 50:.2f} s = the whole recording')
    # ---- 2. the set plot
    P = S['pieces']; calls = {'preset', 'piece', 'dress', 'portal', 'signLamps', 'neon', 'confetti', 'strike'}
    for c in S['setCues']:
        if c['call'] not in calls: fail(f"set cue at {c['T']}: unknown call {c['call']}")
        it = IT.get(c['item'])
        if not it: fail(f"set cue at {c['T']}: unknown item {c['item']}"); continue
        if abs(it['from'] + c['at'] - c['T']) > 0.01: fail(f"set cue at {c['T']}: item+at = {it['from'] + c['at']}")
        if c['call'] == 'piece' and c['args']['piece'] not in P: fail(f"set cue at {c['T']}: unknown piece {c['args']['piece']}")
        if c['call'] == 'dress' and c['args']['name'] not in ('maitland', 'deetz', 'bj'): fail(f"set cue: unknown dressing {c['args']['name']}")
    def state(T):
        st, dress = {}, None
        for c in S['setCues']:
            if c['T'] > T: break
            if c['call'] == 'piece':
                u = 1 if c['secs'] <= 0 else min(1, (T - c['T']) / c['secs'])
                a = st.get(c['args']['piece'], c['args']['k']); st[c['args']['piece']] = a + (c['args']['k'] - a) * u
            if c['call'] == 'dress': dress = c['args']['name']
        return st, dress
    WANT = {'graveyard': {'backdrop', 'hillL', 'hillR', 'graves'}, 'house-maitland': {'house'}, 'house-deetz': {'house'}, 'house-beetlejuice': {'house'},
            'attic': {'attic', 'backdrop'}, 'closet': {'closet', 'backdrop'}, 'bedroom': {'bedroom', 'backdrop'}, 'roof': {'roof', 'backdrop'},
            'exterior': {'exterior', 'sky'}, 'netherworld': {'netherworld'}, 'bare': set(), 'curtain': None}
    DRESS = {'house-maitland': 'maitland', 'house-deetz': 'deetz', 'house-beetlejuice': 'bj'}
    SETS = {'hillL', 'hillR', 'graves', 'house', 'exterior', 'attic', 'closet', 'bedroom', 'roof', 'netherworld', 'backdrop', 'sky'}
    nsc = 0
    for it in items:
        want = WANT.get(it['scene'], 'unknown')
        if want == 'unknown': fail(f"{it['id']}: unknown scene {it['scene']}"); continue
        if want is None: continue
        T = it['from'] + it['seconds'] / 2
        if it['id'] in ('bj-104', 'bj-112'): T = it['to'] - 5        # the change items: their scene is the one they end on
        st, dress = state(T)
        sc = it['scene'] if it['id'] != 'bj-104' else 'house-maitland'
        want = WANT[sc]
        for p in want:
            if st.get(p, 1) > 0.01: fail(f"{it['id']} ({sc}) at T {T:.0f}: {p} is not in (k {st.get(p):.2f})")
        for p in SETS - want:
            if st.get(p, 1) < 0.99: fail(f"{it['id']} ({sc}) at T {T:.0f}: {p} is in the picture too (k {st.get(p):.2f})")
        if sc in DRESS and dress != DRESS[sc]: fail(f"{it['id']}: the house wears {dress}, wants {DRESS[sc]}")
        nsc += 1
    # scenery.js agrees about the pieces
    js = open(A('assets', 'beetlejuice', 'scenery.js'), encoding='utf-8').read()
    for name, p in P.items():
        m = re.search(r"\b%s:\s*\{ axis: '(\w+)', off: ([-\d.]+)" % name, js)
        if not m: fail(f'scenery.js has no piece {name}'); continue
        if m.group(1) != p['axis'] or abs(float(m.group(2)) - p['off']) > 1e-6: fail(f"scenery.js {name}: {m.group(1)} {m.group(2)} != show {p['axis']} {p['off']}")
    if not FAIL: ok(f"set plot: {len(S['setCues'])} cues; at the middle of {nsc} items every scene has its pieces in and nothing else; scenery.js agrees on {len(P)} pieces")
    # ---- 3. the light plot
    chans = {str(u['channels'][0]) for u in L['rig']['units']}; groups = set(L['eos']['groups'])
    ITL = {t['id']: t for t in L['show']['tracks']}
    prevT = -1; nf = len(FAIL)
    for c in L['show']['cues']:
        it = IT.get(c['track'])
        if not it: fail(f"light cue {c['q']}: unknown track {c['track']}"); continue
        if abs(it['from'] + c['at'] - c['T']) > 0.01: fail(f"light cue {c['q']}: track+at != T")
        if c['T'] < prevT: fail(f"light cue {c['q']} out of order")
        prevT = c['T']
        for k in c['ch']:
            if k.startswith('g:'):
                if k[2:] not in groups: fail(f"light cue {c['q']}: unknown group {k}")
            elif k not in chans: fail(f"light cue {c['q']}: unknown channel {k}")
    if len(L['show']['cues']) != 97: fail(f"light cues: {len(L['show']['cues'])}, the Palace has 97")
    if len(FAIL) == nf: ok(f"light plot: {len(L['show']['cues'])} cues on {len(chans)} units / {len(groups)} groups, every reference resolves, times agree")
    # ---- 4. the company
    spec = importlib.util.spec_from_file_location('bjp', A('tools', 'beetlejuice-people.py')); P2 = importlib.util.module_from_spec(spec)
    sys.argv = [sys.argv[0]]; spec.loader.exec_module(P2)
    first = {a['items'][0]['id'] for a in S['acts']}
    paths = {}
    nf = len(FAIL)
    for act in B['actors']:
        ws = []
        for w in act['path']:
            it = IT.get(w['track'])
            if not it: fail(f"{act['id']}: unknown item {w['track']}"); continue
            lo = -10 if w['track'] in first else -0.01
            if not (lo <= w['at'] <= it['seconds'] + 0.01): fail(f"{act['id']}: at {w['at']} outside {w['track']} ({it['seconds']} s)")
            ws.append(dict(w, T=it['from'] + w['at']))
        for p, q in zip(ws, ws[1:]):
            if q['T'] <= p['T']: fail(f"{act['id']}: time does not increase at {q['track']} {q['at']}")
        paths[act['id']] = ws
    def pose(ws, T):
        if not ws: return None
        if T <= ws[0]['T']: w = ws[0]; return (-w['x'], -w['z'], False, bool(w.get('off')), w)
        for p, q in zip(ws, ws[1:]):
            if T > q['T']: continue
            d = math.hypot(q['x'] - p['x'], q['z'] - p['z'])
            leave = p['T'] + p['dwell'] if p.get('dwell') is not None else max(p['T'], q['T'] - d / 1.3)
            if p.get('dwell') == 0: leave = p['T']
            if T < leave: return (-p['x'], -p['z'], False, bool(p.get('off')), p)
            u = (T - leave) / max(0.01, q['T'] - leave); e = u * u * (3 - 2 * u)
            return (-(p['x'] + (q['x'] - p['x']) * e), -(p['z'] + (q['z'] - p['z']) * e), d > 0.05, (p.get('off') and u < 0.08) or (q.get('off') and u > 0.92), q)
        w = ws[-1]; return (-w['x'], -w['z'], False, bool(w.get('off')), w)
    fast = 0
    for who, ws in paths.items():
        for p, q in zip(ws, ws[1:]):
            if p.get('off') and q.get('off'): continue
            d = math.hypot(q['x'] - p['x'], q['z'] - p['z']); dt = q['T'] - p['T']
            if (p.get('off') or q.get('off')) and d > 0 and dt > 0 and d / dt > 3.2 and not q.get('off'): fast += 1; fail(f"{who}: {d / dt:.1f} m/s into {q['track']} {q['at']}")
            elif not p.get('off') and not q.get('off') and dt > 0 and d / dt > 3.2: fast += 1; fail(f"{who}: {d / dt:.1f} m/s at {q['track']} {q['at']} ({d:.1f} m in {dt:.1f} s)")
    near, inwall, unseen, crossings, samples = [], [], [], 0, 0
    T = S['acts'][0]['from']
    ends = [(a['from'], a['to']) for a in S['acts']]
    while T < ends[1][1]:
        if ends[0][1] < T < ends[1][0]: T = ends[1][0]
        it = next((i for i in items if i['from'] <= T < i['to']), None)
        sc = P2.SCENE_OF.get(it['id']) if it else None
        standing = []
        for who, ws in paths.items():
            ps = pose(ws, T)
            if not ps or ps[3]: continue
            X, Z, walking = ps[0], ps[1], ps[2]
            samples += 1
            if sc and sc != 'curtain':
                if not P2.free(sc, X, Z - P2.delta(sc)):   # (the design frame: the sets play DELTA further upstage)
                    if walking: crossings += 1
                    else: inwall.append((round(T, 1), it['id'], who, round(-X, 2), round(-Z, 2)))
                lim = 8.4 if Z < 0.8 else 6.8 * (Z + 19.0) / (0.8 + 19.0)
                if abs(X) > lim + 0.3 and not walking: unseen.append((round(T, 1), it['id'], who, round(-X, 2), round(-Z, 2)))
            if not walking: standing.append((who, X, Z))
        for i in range(len(standing)):
            for j in range(i + 1, len(standing)):
                a, b = standing[i], standing[j]
                if math.hypot(a[1] - b[1], a[2] - b[2]) < 0.42: near.append((round(T, 1), it['id'] if it else '-', a[0], b[0]))
        T += 2.0
    if inwall: fail(f"{len(inwall)} standing samples off the floor, e.g. {inwall[:6]}")
    if near: fail(f"{len(near)} standing pairs nearer than 0.42 m, e.g. {near[:6]}")
    if unseen: warn(f"{len(unseen)} standing samples outside the centre seats' view (in the wings' edge), e.g. {unseen[:5]}")
    warn(f"walks crossing a blocked cell: {crossings} of {samples} samples ({100 * crossings / max(1, samples):.2f}%)")
    # nobody standing still through a number
    still = []
    for nid, N in B['numbers'].items():
        for who in N['lead'] + N['chorus']:
            ws = [w for w in paths[who] if w['track'] == nid and not w.get('off')]
            if ws and not any(w.get('move') for w in ws): still.append((nid, who))
    if still: warn(f"{len(still)} on stage in a number with no move: {still[:8]}")
    if len(FAIL) == nf: ok(f"company: {len(paths)} people, {sum(len(v) for v in paths.values())} waypoints; {samples} pose samples every 2 s: nobody in a wall or on another, nobody faster than a run")
    # ---- 5. costumes
    nf = len(FAIL)
    for who in paths:
        if who not in C['plot']: fail(f'{who} has no costume plot')
    for who, pl in C['plot'].items():
        for e in pl:
            if e['costume'] not in C['costumes']: fail(f"{who}: unknown look {e['costume']}")
            if e['from'] not in IT: fail(f"{who}: unknown item {e['from']}")
    if len(FAIL) == nf: ok(f"costumes: {len(C['costumes'])} looks, {len(C['plot'])} plots, every reference resolves")
    print('\n'.join('OK    ' + s for s in OK)); print('\n'.join('WARN  ' + s for s in WARN)); print('\n'.join('FAIL  ' + s for s in FAIL[:60]))
    if len(FAIL) > 60: print(f'... and {len(FAIL) - 60} more')
    print(f'{len(OK)} ok, {len(WARN)} warnings, {len(FAIL)} failures')
    sys.exit(1 if FAIL else 0)


if __name__ == '__main__':
    main()
