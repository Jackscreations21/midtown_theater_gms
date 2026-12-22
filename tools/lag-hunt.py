"""THE LAG HUNT (2026-12-22; the owner: "its also lagging really bad somtimes"): real frame times over minutes of play, and what
was going on in every slow frame.

A fresh-profile headless Chrome on the laptop's GPU (ANGLE / D3D11, frames at the display's 60 Hz), the page from a local server
(GitHub Pages' answers: tools/load-time.py's) on 8176, Chrome's debugging port 9376, a fresh profile inside .claude/. One scenario a
run, each on a FRESH load; the recording starts the moment the loading card is gone. Every frame over 33 ms is logged with what
happened in it: GL work counted in that frame (programs linked, shaders compiled, textures sent, buffers sent), the files whose
download ended in it, the page's own console lines in it, a fall of the JS heap (a garbage collection), the scenario's own steps,
and the CPU profile's samples in it by the page's functions (the nearest two of midtown.html / the house scripts on the stack).

A machine busy with other work makes EVERY frame slower; a hitch is a frame far over its neighbours. So each run reports the
median and the 95th percentile frame, and splits the slow frames into `busy` (over 33 ms but under 3x the median of the 61
frames around it) and `hitch` (over 33 ms and over 3x that median).

  python -I tools/lag-hunt.py --scen broadway [--secs 180] [--tag before] [--root DIR]

Scenarios: broadway, walk (Broadway to house 1 through the lobby, at a walker's 1.4 m/s), h1 / t2 (sat in house 1 / Theatre 2 from
the audience coming in through the curtain and the first numbers), vw (the Van Wezel: crossed over, the same), cm (Carol Morsani:
crossed over, an audience of 800 called in, the show played by hand), cross (the crossing itself: the frames after the Van
Wezel's card goes), booth (the Van Wezel's booth, the show running). Results to .claude/loadtime/lag.jsonl.
"""
import argparse, importlib.util, json, os, shutil, statistics, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
def _mod(n, f):
    s = importlib.util.spec_from_file_location(n, os.path.join(HERE, f)); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
LT = _mod('loadtime', 'load-time.py'); PL = LT.PL

INIT = r"""
(() => {
  const L = window.__lag = { on: false, last: 0, dts: [], slow: [], res: [], marks: [], logs: [], heap: 0, frames: 0 };
  const G = {}; const cat = { linkProgram: 'link', compileShader: 'compile', texImage2D: 'tex', texStorage2D: 'tex', texSubImage2D: 'tex', compressedTexImage2D: 'tex',
    texImage3D: 'tex', texStorage3D: 'tex', generateMipmap: 'mip', bufferData: 'buf', getProgramInfoLog: 'progwait', readPixels: 'read' };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const name in cat) { const f = C.prototype[name]; if (!f) continue;
    C.prototype[name] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { const k = cat[name], g = G[k] || (G[k] = [0, 0]); g[0]++; g[1] += performance.now() - a; } }; }
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) L.res.push([e.responseEnd, e.name.split('/').slice(-2).join('/').split('?')[0], e.transferSize]); }).observe({ type: 'resource', buffered: false }); } catch (e) {}
  L.mark = s => L.marks.push([performance.now(), s]);
  for (const k of ['info', 'warn', 'error']) { const f = console[k]; console[k] = function () { try { L.logs.push([performance.now(), k, String(arguments[0]).slice(0, 140)]); } catch (e) {} return f.apply(this, arguments); }; }
  const tick = () => { const now = performance.now();
    if (L.on) { const dt = now - L.last; L.dts.push(+dt.toFixed(1)); L.frames++;
      const hp = L.frames % 30 === 0 && performance.memory ? performance.memory.usedJSHeapSize : 0, gc = hp && L.heap && hp < L.heap - 4e6 ? Math.round((L.heap - hp) / 1e6) : 0; if (hp) L.heap = hp;   // (the heap read is not free: every 30th frame)
      let np = []; try { const P = MIDTOWN.renderer.info.programs; if (L.np !== undefined && P.length > L.np) np = P.slice(L.np).map(p => p.name + ':' + String(p.cacheKey).slice(0, 40) + '…' + String(p.cacheKey).slice(-60)); L.np = P.length; } catch (e) {}
      if (dt > 33) {
        const a = L.last, inW = x => x[0] > a && x[0] <= now;
        L.slow.push({ t: Math.round(now), i: L.dts.length - 1, dt: Math.round(dt), gl: Object.fromEntries(Object.entries(G).map(([k, v]) => [k, [v[0], Math.round(v[1])]])),
          res: L.res.filter(inW).map(x => x[1]).slice(0, 6), log: L.logs.filter(inW).map(x => x[2]).slice(0, 4), mark: L.marks.filter(inW).map(x => x[1]), gcMB: gc, progs: np.slice(0, 6), nprogs: np.length,
          where: (() => { try { return MIDTOWN.building.where || null; } catch (e) { return null; } })() });
      }
    }
    for (const k in G) delete G[k];
    L.last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
})();
"""

# each scenario: the query, the side, and the steps (seconds after the recording starts -> JS)
WALK = r"""(() => { const M = MIDTOWN, C = M.camera, O = M.orbit, V = M.THREE.Vector3;
  const s = (window.__VIEWS_STREET || null);
  const pts = [[-3, 2.4, -46], [-3, 2.4, -36], [-6, 2.5, -27], [-7, 2.48, -21.1], [-3, 2.4, -17.5], [0, 2.4, -13.5], [0, 2.0, -8], [0.6, 1.7, -3]];
  const P = pts.map(p => new V(...p)); let seg = 0, u = 0, last = performance.now(); C.position.copy(P[0]); O.target.copy(P[1]); O.update();
  __lag.mark('walk start');
  const step = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; if (seg >= P.length - 1) { __lag.mark('walk end'); return; }
    const a = P[seg], b = P[seg + 1], L = a.distanceTo(b); u += 1.4 * dt / L; if (u >= 1) { u = 0; seg++; __lag.mark('waypoint ' + seg); if (seg >= P.length - 1) { __lag.mark('walk end'); return; } }
    const A = P[seg], B = P[seg + 1]; C.position.lerpVectors(A, B, u); const d = B.clone().sub(A).normalize(); O.target.copy(C.position).addScaledVector(d, 4); O.update(); M.requestRender(); requestAnimationFrame(step); };
  requestAnimationFrame(step); return 'walking'; })()"""
SCEN = {
    'broadway': {'q': '?clock=19:40&openings=0', 'secs': 90, 'steps': [(0, "document.getElementById('v-street').click(); __lag.mark('view Broadway'); 1")]},
    'walk': {'q': '?clock=19:40&openings=0', 'secs': 120, 'steps': [(0, WALK)]},
    'h1': {'q': '?clock=19:58&openings=0', 'secs': 180, 'steps': [(0, "document.getElementById('v-back').click(); __lag.mark('view house 1'); 1")]},
    't2': {'q': '?clock=18:58&openings=0', 'secs': 180, 'steps': [(0, "document.getElementById('v-house2').click(); __lag.mark('view Theatre 2'); 1")]},
    'vw': {'q': '?clock=19:28&openings=0', 'secs': 180, 'side': 'vw', 'steps': []},
    'cm': {'q': '?clock=19:26&openings=0', 'secs': 150, 'side': 'vw', 'view': 'v-cmseats',
           'steps': [(2, "MIDTOWN.carolMorsani.audience.come(800); __lag.mark('cm audience 800'); 1"), (60, "MIDTOWN.carolMorsani.show.play(); __lag.mark('cm play'); 1")]},
    'cross': {'q': '?clock=19:26&openings=0', 'secs': 60, 'side': 'vw', 'steps': []},
    'booth': {'q': '?clock=19:40&openings=0', 'secs': 90, 'side': 'vw', 'view': 'v-vwbooth', 'steps': []},
}

def run(a):
    sc = SCEN[a.scen]; secs = a.secs or sc['secs']
    url = f'http://127.0.0.1:{LT.SPORT}/midtown.html' + sc['q']
    pd = os.path.join(ROOT, '.claude', 'lt-profiles', f'lag{os.getpid()}-{a.scen}-{int(time.time())}'); os.makedirs(pd, exist_ok=True)
    proc = subprocess.Popen([PL.CHROME, '--headless=new', f'--remote-debugging-port={LT.CPORT}', f'--user-data-dir={pd}', '--use-angle=d3d11', '--enable-gpu',
        '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--window-size=1600,900', '--no-first-run',
        '--no-default-browser-check', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
        '--enable-precise-memory-info', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        c = PL.CDP(LT.CPORT); c.call('Page.enable'); c.call('Runtime.enable')
        c.call('Page.addScriptToEvaluateOnNewDocument', {'source': INIT})
        def shown(limit=240):
            t = time.time()
            while time.time() - t < limit:
                time.sleep(0.5)
                try:
                    if c.ev("(() => { const l = document.getElementById('load'), s = document.getElementById('side-card'); return !!(window.MIDTOWN && l && l.hidden && !(s && !s.hidden)); })()", 10): return True
                except Exception: pass
            return False
        c.call('Page.navigate', {'url': url}); shown()
        if sc.get('side') == 'vw':
            time.sleep(3)
            c.ev(f"MIDTOWN.portal.go('vw'{', ' + json.dumps(sc['view']) if sc.get('view') else ''}); 1")
            time.sleep(3)
            t = time.time()
            while time.time() - t < 240:
                time.sleep(0.5)
                try:
                    if c.ev("!!(window.MIDTOWN && MIDTOWN.portal && MIDTOWN.portal.side === 'vw')", 10): break
                except Exception: pass
            shown()
        elif sc.get('view'):
            c.ev(f"document.getElementById({json.dumps(sc['view'])}).click(); 1")
        c.call('Profiler.enable'); c.call('Profiler.setSamplingInterval', {'interval': 1000}); c.call('Profiler.start')
        pnow0 = c.ev('performance.now()')
        c.ev('__lag.on = true; __lag.last = performance.now(); 1')
        t0 = time.time(); steps = list(sc['steps'])
        while time.time() - t0 < secs:
            time.sleep(0.5)
            el = time.time() - t0
            while steps and steps[0][0] <= el:
                _, js = steps.pop(0)
                try: c.ev(js, 30)
                except Exception as e: print('step failed:', str(e)[:200], flush=True)
        c.ev('__lag.on = false; 1')
        prof_done = None
        prof = c.call('Profiler.stop', timeout=300)['profile']
        L = c.ev('({ dts: __lag.dts, slow: __lag.slow, marks: __lag.marks })', 120)
        c.call('Page.navigate', {'url': 'about:blank'})   # (nothing left drawing while the results are worked out)
        attrib(prof, L['slow'], pnow0)
        return L
    finally:
        subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'], capture_output=True); time.sleep(2)
        shutil.rmtree(pd, ignore_errors=True)

def attrib(pr, slow, pnow0):
    """each slow frame: the page's functions its CPU samples were in (profile time aligned on the moment it started)"""
    nodes = {n['id']: n for n in pr['nodes']}; par = {}
    for n in pr['nodes']:
        for ch in n.get('children', []): par[ch] = n['id']
    def chain(sid):
        nid, ch, leaf = sid, [], nodes[sid]['callFrame']['functionName']
        while nid in nodes:
            cf = nodes[nid]['callFrame']; u = cf['url']
            if ('midtown.html' in u or u.endswith('scenery.js') or u.endswith('backstage.js') or u.endswith('storage.js')) and cf['functionName']: ch.append(cf['functionName'])
            nid = par.get(nid)
        return leaf, '>'.join([x for x in ch[::-1] if x not in ('lxPanelTick',)][-2:]) or '(none)'
    t = 0; S = []
    for sid, d in zip(pr['samples'], pr['timeDeltas']):
        t += d; S.append((pnow0 + t / 1000.0, d / 1000.0, sid))
    j = 0
    for f in slow:
        a, b = f['t'] - f['dt'], f['t']; K = {}
        for ms, d, sid in S:
            if ms < a or ms > b: continue
            leaf, ch = chain(sid)
            if leaf == '(idle)': continue
            k = 'GC' if leaf == '(garbage collector)' else ch if ch != '(none)' else leaf or '(native)'
            K[k] = K.get(k, 0) + d
        f['cpu'] = [[k, round(v)] for k, v in sorted(K.items(), key=lambda kv: -kv[1])[:4] if v >= 3]

def summarise(a, L):
    d = L['dts']; slow = L['slow']
    med = statistics.median(d) if d else 0
    p95 = sorted(d)[int(len(d) * 0.95)] if d else 0
    hitch, busy = [], []
    for f in slow:
        i = f['i']; win = d[max(0, i - 30): i + 31]; m = statistics.median(win)
        (hitch if f['dt'] > 3 * m else busy).append(f)
    return {'tag': a.tag, 'scen': a.scen, 'frames': len(d), 'med': med, 'p95': p95, 'over33': len(slow), 'over100': sum(1 for x in d if x > 100),
            'worst': max(d) if d else 0, 'hitches': len(hitch), 'busy': len(busy), 'hitchMs': sum(f['dt'] for f in hitch), 'slow': slow, 'marks': L['marks']}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--scen', default='broadway'); ap.add_argument('--secs', type=int, default=0)
    ap.add_argument('--tag', default=''); ap.add_argument('--root', default=ROOT)
    a = ap.parse_args()
    root = os.path.abspath(a.root)
    class H(PL.H):
        def __init__(self, *x, **k): PL.http.server.SimpleHTTPRequestHandler.__init__(self, *x, directory=root, **k)
        def do_GET(self):
            p = self.translate_path(self.path)
            if os.path.isdir(p) and not os.path.isfile(os.path.join(p, 'index.html')):
                f = self.list_directory(p)
                if f:
                    try: self.copyfile(f, self.wfile)
                    finally: f.close()
                return
            return PL.H.do_GET(self)
    class Srv(PL.S):
        def handle_error(self, *x): pass
    srv = Srv(('127.0.0.1', LT.SPORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        for s in a.scen.split(','):
            a.scen = s
            res = summarise(a, run(a))
            with open(os.path.join(ROOT, '.claude', 'loadtime', 'lag.jsonl'), 'a') as f: f.write(json.dumps(res) + '\n')
            print(json.dumps({k: res[k] for k in ('tag', 'scen', 'frames', 'med', 'p95', 'over33', 'over100', 'worst', 'hitches', 'busy', 'hitchMs')}), flush=True)
            for h in sorted(res['slow'], key=lambda f: -f['dt'])[:12]:
                print('   ', json.dumps({k: h[k] for k in ('t', 'dt', 'gl', 'res', 'log', 'mark', 'gcMB', 'where', 'cpu', 'nprogs', 'progs') if h.get(k)})[:400], flush=True)
    finally:
        srv.shutdown()

if __name__ == '__main__':
    main()
