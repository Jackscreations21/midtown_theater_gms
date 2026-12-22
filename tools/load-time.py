"""THE LOAD CLOCK (2026-12-22; the owner: "it takes forever to load"): how long a first visit takes, end to end, and what it spent.

One fresh-profile headless Chrome on the laptop's GPU (ANGLE / D3D11), one page load a run, and one JSON line a run (appended to
--out, default .claude/loadtime/runs.jsonl):

  paint    ms from navigation to the first contentful paint (the loading card's words)
  ready    ms to the houses built (bootStart: the engines running, the card still up and saying what is left)
  shown    ms to the card gone and the first walkable frame (#load hidden and no side card)
  settled  ms to the last request ended or the last long task (>50 ms) ended, whichever is later, once 8 s went by with neither
  bytes    transferred and decoded MB for the run; reqs: every request (url, start, ms, transfer, decoded, enc, cache, status, before)
  long     main-thread tasks over 50 ms: [start, ms, what the CPU profile found in them]

Targets: --target local (a server of --root on 127.0.0.1:8176 that answers like GitHub Pages: gzip for text AND .glb, ETag,
max-age=600) or live (the Pages site). --net 50 throttles to 50 Mbit/s down, 10 up, 20 ms. --warm loads the page once in the
same profile first (HTTP cache and shader cache warm). --side mt (the plain page), vw (the plain page, then MIDTOWN.portal.go('vw')
with the HTTP cache EMPTIED just before: the Van Wezel side cold), cross (the same with the cache on: the crossing itself; its
`cross` is ms from go() to the Van Wezel's card gone). Chrome on 9376 with --user-data-dir inside .claude/ of the checkout; both it
and the server are started and stopped by this script, by process id.

  python -I tools/load-time.py --target local --side mt --runs 2 [--warm] [--net 50] [--prof] [--root DIR] [--tag before]
"""
import argparse, importlib.util, json, os, shutil, socket, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location('perfload', os.path.join(HERE, 'perf-load.py')); PL = importlib.util.module_from_spec(spec); spec.loader.exec_module(PL)
CHROME = PL.CHROME; SPORT, CPORT = 8176, 9376
LIVE = 'https://jackscreations21.github.io/midtown_theater_gms/'
PL.GZ.update({'.glb', '.bin', '.u8'})   # GitHub Pages gzips the models too (measured: midtown-auditorium.glb 13.6 -> 9.4 MB)

INIT = r"""
(() => {
  const P = window.__lt = { t0: 0, shown: 0, long: [], frames: 0, side: %SIDE% };
  let leaving = false;
  const tick = () => { const now = performance.now(); if (P.shown) P.frames++;
    if (!P.shown && !leaving) { const l = document.getElementById('load'), sc = document.getElementById('side-card');
      if (l && l.hidden && !(sc && !sc.hidden)) { P.shown = now; P.shownWall = performance.timeOrigin + now; } }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  P.leave = () => { leaving = true; };
})();
"""

def page_state(c):
    return c.ev("""(() => { const P = window.__lt || {}; const pt = performance.getEntriesByType('paint'); const fcp = pt.find(e => e.name === 'first-contentful-paint');
      let ready = null, boot = null; try { const b = MIDTOWN.perf.state.boot; boot = b; ready = P.shown ? Math.round(P.shown - b.held * 1000) : null; } catch (e) {}
      const R = performance.getEntriesByType('resource').map(e => [e.name, Math.round(e.startTime), Math.round(e.duration), e.transferSize, e.decodedBodySize, e.initiatorType]);
      return { paint: fcp ? Math.round(fcp.startTime) : null, shown: P.shown ? Math.round(P.shown) : null, shownWall: P.shownWall || null, ready, boot, frames: P.frames || 0,
        long: P.long || [], res: R, origin: performance.timeOrigin, side: (window.MIDTOWN && MIDTOWN.portal && MIDTOWN.portal.side) || null }; })()""", 60)

def run_one(a, prof_dir, out):
    base = f'http://127.0.0.1:{SPORT}/' if a.target == 'local' else LIVE
    url = base + a.page + (a.query or '')
    proc = subprocess.Popen([CHROME, '--headless=new', f'--remote-debugging-port={CPORT}', f'--user-data-dir={prof_dir}',
        '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
        '--window-size=1600,900', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        c = PL.CDP(CPORT)
        c.call('Page.enable'); c.call('Network.enable', {'maxTotalBufferSize': 0}); c.call('Runtime.enable')
        if a.net:
            c.call('Network.emulateNetworkConditions', {'offline': False, 'latency': 20, 'downloadThroughput': a.net * 1e6 / 8, 'uploadThroughput': 10e6 / 8})
        c.call('Page.addScriptToEvaluateOnNewDocument', {'source': INIT.replace('%SIDE%', json.dumps(a.side))})
        def wait_shown(limit=240):
            t = time.time()
            while time.time() - t < limit:
                time.sleep(0.5)
                try:
                    s = c.ev('window.__lt && __lt.shown ? 1 : 0', 10)
                    if s: return True
                except Exception: pass
            return False
        if a.warm:    # the visit before: in, settled a while, out (the HTTP cache and the shader cache warm)
            c.call('Page.navigate', {'url': url}); wait_shown(); time.sleep(20)
            c.call('Page.navigate', {'url': 'about:blank'}); time.sleep(1)
        # (cold: the fresh profile's cache is empty. It is NOT disabled: the page's own early fetches (bootPrefetch) are meant to
        # land in the cache for its engines, and a disabled cache counted every one of them twice)
        # (the events of the measured load only)
        while not c.events.empty(): c.events.get()
        net = {}; errs = []; nav_ts = [None]
        def drain():
            while not c.events.empty():
                m = c.events.get(); meth = m['method']; p = m.get('params', {})
                rid = p.get('requestId')
                if meth == 'Network.requestWillBeSent':
                    if p.get('type') == 'Document' and nav_ts[0] is None: nav_ts[0] = p['timestamp']
                    r = net.setdefault(rid, {}); r.update(url=p['request']['url'], t=p['timestamp'], init=p.get('initiator', {}).get('type'), pri=p['request'].get('initialPriority'), type=p.get('type'))
                    if p.get('type') == 'Document' and a.side != 'mt' and r.get('doc') is None: r['doc'] = True
                elif meth == 'Network.responseReceived' and rid in net:
                    rs = p['response']; h = {k.lower(): v for k, v in rs.get('headers', {}).items()}
                    net[rid].update(status=rs.get('status'), enc=h.get('content-encoding', ''), cc=h.get('cache-control', ''), disk=rs.get('fromDiskCache'), mem=rs.get('fromPrefetchCache'), mime=rs.get('mimeType'))
                elif meth == 'Network.dataReceived' and rid in net: net[rid]['dec'] = net[rid].get('dec', 0) + p.get('dataLength', 0)
                elif meth == 'Network.loadingFinished' and rid in net: net[rid].update(end=p['timestamp'], xfer=p.get('encodedDataLength', 0))
                elif meth == 'Network.loadingFailed' and rid in net: net[rid].update(end=p['timestamp'], failed=p.get('errorText'))
                elif meth == 'Runtime.consoleAPICalled' and p['type'] in ('error', 'warning'): errs.append(p['type'] + ': ' + ' '.join(str(x.get('value', x.get('description', '')))[:200] for x in p['args'])[:300])
                elif meth == 'Runtime.exceptionThrown': errs.append('exception: ' + json.dumps(p['exceptionDetails'])[:300])
        if a.prof: c.call('Profiler.enable'); c.call('Profiler.setSamplingInterval', {'interval': 250})
        crossT = None
        if a.side == 'mt':
            if a.prof: c.call('Profiler.start')
            c.call('Page.navigate', {'url': url})
        else:   # the Midtown page first (as the owner arrives), then over the street
            c.call('Page.navigate', {'url': url}); wait_shown(); time.sleep(a.dwell)
            drain(); net.clear(); errs.clear(); nav_ts[0] = None
            if a.side == 'vw': c.call('Network.clearBrowserCache')   # (the Van Wezel side cold: the cache emptied, not disabled)
            if a.prof: c.call('Profiler.start')
            crossT = c.ev('(() => { const t = Date.now(); MIDTOWN.portal.go("vw"); return t; })()')
        t0 = time.time(); shown_at = None; S = None
        while time.time() - t0 < a.cap:
            time.sleep(1); drain()
            try: S = page_state(c)
            except Exception: continue
            if a.side != 'mt' and S.get('side') != 'vw': continue
            if not S['shown']: continue
            if shown_at is None: shown_at = time.time()
            # settled: nothing new for 8 s (no request ending, no long task) and at least 8 s after the card went
            last = max([e[1] + e[2] for e in S['res']] + [l[0] + l[1] for l in S['long']] + [S['shown']])
            now_pg = c.ev('performance.now()')
            if now_pg - last > 8000 and time.time() - shown_at > 8: break
        drain()
        prof = c.call('Profiler.stop') if a.prof else None
        S = page_state(c)
        # the requests on the page's clock (ms from its navigation)
        off = (S['origin'] / 1000.0)  # (wall) ; CDP timestamps are monotonic: align on the document request = timeOrigin
        T0 = nav_ts[0]
        reqs = []
        for r in net.values():
            if 'url' not in r or T0 is None: continue
            st = (r['t'] - T0) * 1000; en = (r['end'] - T0) * 1000 if r.get('end') else None
            reqs.append({'u': r['url'].replace(LIVE, '').replace(f'http://127.0.0.1:{SPORT}/', ''), 'start': round(st), 'ms': round(en - st) if en else None,
                         'xfer': r.get('xfer', 0), 'dec': r.get('dec', 0), 'enc': r.get('enc'), 'cc': r.get('cc'), 'disk': r.get('disk'), 'st': r.get('status'),
                         'fail': r.get('failed'), 'type': r.get('type'), 'pri': r.get('pri')})
        reqs.sort(key=lambda x: x['start'])
        lastReq = max([x['start'] + (x['ms'] or 0) for x in reqs] or [0])
        lastLong = max([l[0] + l[1] for l in S['long']] or [0])
        res = {'tag': a.tag, 'target': a.target, 'net': a.net, 'warm': a.warm, 'side': a.side, 'paint': S['paint'], 'ready': S['ready'], 'shown': S['shown'],
               'settled': max(lastReq, lastLong, S['shown'] or 0), 'lastReq': lastReq, 'lastLong': lastLong,
               'cross': round(S['shownWall'] - crossT) if crossT and S.get('shownWall') else None,
               'xferMB': round(sum(x['xfer'] for x in reqs) / 1048576, 2), 'decMB': round(sum(x['dec'] for x in reqs) / 1048576, 2), 'nreq': len(reqs),
               'bad': [x for x in reqs if (x['st'] or 0) >= 400 or x['fail']], 'boot': S['boot'],
               'longSum': sum(l[1] for l in S['long']), 'nlong': len(S['long']), 'errs': errs[:20], 'reqs': reqs, 'long': S['long']}
        if prof: res['longWhy'], res['incl'], res['self'] = attribute(prof, S['long'], T0, S['shown'])
        with open(out, 'a') as f: f.write(json.dumps(res) + '\n')
        return res
    finally:
        subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'], capture_output=True); time.sleep(2)

def attribute(prof, longs, T0, shown=None):
    """each long task: where its CPU samples were, by kind (GLB parse, shaders, textures, JSON, audio, building) and by function"""
    pr = prof['profile']; nodes = {n['id']: n for n in pr['nodes']}; par = {}
    for n in pr['nodes']:
        for ch in n.get('children', []): par[ch] = n['id']
    def kind(sid):
        nid = sid; names = []
        while nid in nodes:
            cf = nodes[nid]['callFrame']; names.append((cf['functionName'], cf['url'].split('/')[-1].split('?')[0])); nid = par.get(nid)
        leaf = names[0][0]
        if leaf in ('(idle)',): return None, None
        if leaf in ('(garbage collector)',): return 'gc', leaf
        own = next((f'{fn or "(anon)"}' for fn, u in names if u.startswith('midtown.html') or u.endswith('scenery.js') or u.endswith('backstage.js') or u.endswith('storage.js')), '(none)')
        fs = [fn for fn, u in names]; us = [u for fn, u in names]
        if any(f in ('linkProgram', 'compileShader', 'getProgramInfoLog', 'getProgramParameter', 'getShaderInfoLog', 'getUniformLocation', 'getActiveUniform', 'compileAsync') for f in fs) or any(f in ('WebGLProgram', 'getProgram', 'initMaterial', 'setProgram') for f in fs): k = 'shader'
        elif any(f in ('texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap', 'uploadTexture', 'setTexture2D', 'compressedTexImage2D') for f in fs): k = 'texture'
        elif any(f in ('bufferData', 'bufferSubData') for f in fs) or 'createBuffer' in fs: k = 'buffer'
        elif any(u == 'GLTFLoader.js' for u in us): k = 'GLB parse'
        elif 'parse' in fs and 'JSON' in str(names) or leaf == 'parse' : k = 'JSON parse'
        elif any(f in ('decodeAudioData',) for f in fs): k = 'audio decode'
        elif leaf == '(program)': k = 'browser (style/layout/GPU wait)'
        elif any(u.startswith('midtown.html') or u.endswith('.js') for u in us): k = 'page code'
        else: k = 'other'
        return k, own
    t = pr['startTime']; samples = []
    for sid, d in zip(pr['samples'], pr['timeDeltas']):
        t += d; samples.append((t / 1000.0 - T0 * 1000.0, d / 1000.0, sid))   # ms on the navigation's clock (Profiler and Network share the monotonic clock)
    out = []
    for st, dur in longs:
        if dur < 50: continue
        K, F = {}, {}
        for ms, d, sid in samples:
            if st <= ms <= st + dur:
                k, f = kind(sid)
                if not k: continue
                K[k] = K.get(k, 0) + d; F[f] = F.get(f, 0) + d
        out.append([st, dur, {k: round(v) for k, v in sorted(K.items(), key=lambda kv: -kv[1]) if v >= 5}, [[f, round(v)] for f, v in sorted(F.items(), key=lambda kv: -kv[1])[:4] if v >= 5]])
    # the whole load, inclusive, by function (each function counted once a sample): where the time to `shown` went
    incl = {}; selfT = {}
    for ms, d, sid in samples:
        if ms > (shown or 1e12): break
        if nodes[sid]['callFrame']['functionName'] == '(idle)': continue
        nid = sid; seen = set()
        cf = nodes[sid]['callFrame']; sk = f"{cf['functionName'] or '(anon)'}@{cf['url'].split('/')[-1].split('?')[0]}:{cf['lineNumber'] + 1}"; selfT[sk] = selfT.get(sk, 0) + d
        while nid in nodes:
            cf = nodes[nid]['callFrame']; k = f"{cf['functionName'] or '(anon)'}@{cf['url'].split('/')[-1].split('?')[0]}:{cf['lineNumber'] + 1}"
            if k not in seen: seen.add(k); incl[k] = incl.get(k, 0) + d
            nid = par.get(nid)
    return out, [[k, round(v)] for k, v in sorted(incl.items(), key=lambda kv: -kv[1])[:90]], [[k, round(v)] for k, v in sorted(selfT.items(), key=lambda kv: -kv[1])[:40]]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--target', default='local'); ap.add_argument('--side', default='mt'); ap.add_argument('--runs', type=int, default=1)
    ap.add_argument('--warm', action='store_true'); ap.add_argument('--net', type=float, default=0); ap.add_argument('--prof', action='store_true')
    ap.add_argument('--root', default=ROOT); ap.add_argument('--tag', default=''); ap.add_argument('--query', default='')
    ap.add_argument('--page', default='midtown.html'); ap.add_argument('--cap', type=int, default=200); ap.add_argument('--dwell', type=int, default=10)
    ap.add_argument('--out', default=os.path.join(ROOT, '.claude', 'loadtime', 'runs.jsonl'))
    a = ap.parse_args()
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    srv = None
    if a.target == 'local':
        root = os.path.abspath(a.root)
        class H(PL.H):
            def __init__(self, *x, **k): PL.http.server.SimpleHTTPRequestHandler.__init__(self, *x, directory=root, **k)
            def do_GET(self):   # (a folder: its listing, as `python -m http.server` gives — the page looks for his local files that way)
                p = self.translate_path(self.path)
                if os.path.isdir(p) and not os.path.isfile(os.path.join(p, 'index.html')):
                    f = self.list_directory(p)
                    if f:
                        try: self.copyfile(f, self.wfile)
                        finally: f.close()
                    return
                return PL.H.do_GET(self)
        class Srv(PL.S):
            def handle_error(self, *x): pass   # (Chrome closing a connection mid-file when the run ends)
        srv = Srv(('127.0.0.1', SPORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = os.path.join(ROOT, '.claude', 'lt-profiles'); os.makedirs(base, exist_ok=True)
    try:
        for r in range(a.runs):
            pd = os.path.join(base, f'p{os.getpid()}-{r}')
            res = run_one(a, pd, a.out)
            brief = {k: res.get(k) for k in ('tag', 'target', 'net', 'warm', 'side', 'paint', 'ready', 'shown', 'settled', 'cross', 'lastReq', 'lastLong', 'xferMB', 'decMB', 'nreq', 'nlong', 'longSum')}
            brief['boot'] = (res.get('boot') or {}).get('marks'); brief['held'] = (res.get('boot') or {}).get('held'); brief['bad'] = [x['u'] for x in res['bad']][:8]; brief['errs'] = res['errs'][:6]
            print(json.dumps(brief), flush=True)
            shutil.rmtree(pd, ignore_errors=True)
    finally:
        if srv: srv.shutdown()

if __name__ == '__main__':
    main()
