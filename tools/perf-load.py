"""THE LOAD MEASURE (2026-12-21): how long the page takes to come up, and how it runs in its first minute.

Drives a FRESH-profile headless Chrome on the laptop's real GPU (ANGLE / D3D11) against a local server of this checkout
that answers like GitHub Pages (ETag, Cache-Control: max-age=600, gzip for text), and prints one JSON line a run:

  first   ms from navigation to the first frame the page drew (anything, the loader included)
  shown   ms to the loader gone (the hall on screen, the page answering)
  warm    ms to the last program link / texture upload / request seen in the window (the page has stopped loading)
  long    frames over 50 / 100 / 200 ms in the window after `shown`, and their total ms; worst frame
  req     requests and transferred MB (whole run); progs: programs linked; tex: textures sent (texImage2D / texStorage2D)
  where   for the frames over 100 ms after `shown`: ms in GL calls by kind (link waits, compiles, textures, buffers, draws)

Scenarios: idle (nothing pressed), vw (the Van Wezel button clicked the frame the loader goes), play (MIDTOWN.show.play()
then), booth (the VW Booth button then). Usage:

  python -I tools/perf-load.py [--runs 3] [--window 60] [--scen idle,vw,play] [--diag] [--second] [--url-extra '&x=1']

--diag wraps the draw calls too (costs frame time: do not compare its fps), and prints a CPU profile's top self-time
functions over the window. --second loads the page once, then again in the same profile (the HTTP cache warm, the shader
cache warm), and measures the second load. Server on 8792, Chrome on 9792 (both started and stopped by this script, by
process id). Results are appended to scratchpad/perf/runs.jsonl as well.
"""
import argparse, base64, gzip, hashlib, http.server, json, os, queue, shutil, socket, socketserver, struct, subprocess
import sys, tempfile, threading, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
SPORT, CPORT = 8792, 9792

# ---------------------------------------------------------------- the server: GitHub Pages' answers, over HTTP/1.1
GZ = {'.html', '.js', '.json', '.css', '.txt', '.md', '.svg', '.mjs'}
_gzc = {}
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path): path = os.path.join(path, 'index.html')
        if not os.path.isfile(path): self.send_error(404); return
        st = os.stat(path); etag = '"%x-%x"' % (st.st_mtime_ns, st.st_size)
        if self.headers.get('If-None-Match') == etag:
            self.send_response(304); self.send_header('ETag', etag); self.send_header('Cache-Control', 'max-age=600'); self.send_header('Content-Length', '0'); self.end_headers(); return
        ext = os.path.splitext(path)[1].lower()
        gz = ext in GZ and 'gzip' in (self.headers.get('Accept-Encoding') or '')
        if gz:
            k = (path, st.st_mtime_ns)
            if k not in _gzc:
                with open(path, 'rb') as f: _gzc[k] = gzip.compress(f.read(), 6)
            body = _gzc[k]
        else:
            with open(path, 'rb') as f: body = f.read()
        self.send_response(200)
        self.send_header('Content-Type', self.guess_type(path)); self.send_header('Content-Length', str(len(body)))
        self.send_header('ETag', etag); self.send_header('Cache-Control', 'max-age=600')
        self.send_header('Last-Modified', self.date_time_string(st.st_mtime))
        if gz: self.send_header('Content-Encoding', 'gzip')
        self.end_headers()
        try: self.wfile.write(body)
        except (ConnectionError, OSError): pass
class S(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True; request_queue_size = 512; allow_reuse_address = False

# ---------------------------------------------------------------- a small CDP client (no packages)
class CDP:
    def __init__(self, port):
        tabs, host = None, None
        for _ in range(400):   # (Chrome listens on 127.0.0.1 or on [::1], run to run)
            for h, hu in (('127.0.0.1', '127.0.0.1'), ('::1', '[::1]')):
                try: tabs = json.load(urllib.request.urlopen(f'http://{hu}:{port}/json', timeout=3)); host = h; break
                except Exception: pass
            if tabs: break
            time.sleep(0.1)
        page = next(t for t in tabs if t['type'] == 'page')
        path = page['webSocketDebuggerUrl'].split(f':{port}', 1)[1]
        self.s = socket.create_connection((host, port))
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f'GET {path} HTTP/1.1\r\nHost: localhost:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                        f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        buf = b''
        while b'\r\n\r\n' not in buf: buf += self.s.recv(4096)
        self.rest = buf.split(b'\r\n\r\n', 1)[1]
        self.id = 0; self.waits = {}; self.events = queue.Queue(); self.lock = threading.Lock()
        threading.Thread(target=self._reader, daemon=True).start()
    def _exact(self, n):
        while len(self.rest) < n:
            c = self.s.recv(1 << 20)
            if not c: raise EOFError
            self.rest += c
        out, self.rest = self.rest[:n], self.rest[n:]; return out
    def _reader(self):
        try:
            while True:
                msg = b''
                while True:
                    b0, b1 = self._exact(2); n = b1 & 0x7f
                    if n == 126: n = struct.unpack('>H', self._exact(2))[0]
                    elif n == 127: n = struct.unpack('>Q', self._exact(8))[0]
                    msg += self._exact(n)
                    if b0 & 0x80: break
                m = json.loads(msg)
                if 'id' in m and m['id'] in self.waits: self.waits[m['id']].put(m)
                elif 'method' in m: self.events.put(m)
        except Exception: pass
    def call(self, method, params=None, timeout=600):
        with self.lock:
            self.id += 1; i = self.id; q = self.waits[i] = queue.Queue()
            data = json.dumps({'id': i, 'method': method, 'params': params or {}}).encode(); mask = os.urandom(4); n = len(data)
            hdr = bytes([0x81]) + (bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack('>H', n) if n < 65536 else bytes([0x80 | 127]) + struct.pack('>Q', n))
            self.s.sendall(hdr + mask + bytes(b ^ mask[k % 4] for k, b in enumerate(data)))
        m = q.get(timeout=timeout); del self.waits[i]; return m.get('result', m)
    def ev(self, expr, timeout=600):
        r = self.call('Runtime.evaluate', {'expression': expr, 'awaitPromise': True, 'returnByValue': True, 'timeout': timeout * 1000}, timeout)
        if 'exceptionDetails' in r: raise RuntimeError(json.dumps(r['exceptionDetails'])[:1500])
        return r.get('result', {}).get('value')

# ---------------------------------------------------------------- what runs in the page before its own scripts
INIT = r"""
(() => {
  const P = window.__pf = { t0: performance.now(), long: [], dts: [], gl: {}, cnt: {}, shown: 0, first: 0, act: 0, lastLoad: 0, scen: %SCEN%, win: %WIN%, done: false, drawn: 0 };
  try { const x = sessionStorage.getItem('__pfx'); if (x && P.scen === 'cross') P.crossFrom = +x; } catch (e) {}
  let b = {}, last = 0;
  const tick = () => { const now = performance.now();
    if (last && P.shown && !P.done) { const dt = now - last; P.dts.push(dt); if (dt > 50) P.long.push([+(now - P.shown).toFixed(0), +dt.toFixed(1), b]); }
    b = {}; last = now;
    if (!P.shown) { const l = document.getElementById('load'), sc = document.getElementById('side-card'); if (l && l.hidden && !(sc && !sc.hidden)) { P.shown = now; P.shownWall = Date.now(); } }
    else if (!P.act && P.scen !== 'idle') { P.act = now; try {
        if (P.scen === 'cross') { if (P.crossFrom) {} else { sessionStorage.setItem('__pfx', String(Date.now())); P.leaving = true; document.getElementById('v-vanwezel').click(); } }
        else if (P.scen === 'vw') document.getElementById('v-vanwezel').click();
        else if (P.scen === 'booth') document.getElementById('v-vwbooth').click();
        else if (P.scen === 'play') window.MIDTOWN.show.play();
      } catch (e) { P.actErr = String(e); } }
    if (P.shown && !P.leaving && now - P.shown > P.win * 1000) P.done = true;
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const cat = { linkProgram: 'link', compileShader: 'compile', getProgramParameter: 'wait', getShaderParameter: 'wait', getProgramInfoLog: 'wait', getShaderInfoLog: 'wait',
    getUniformLocation: 'wait', getActiveUniform: 'wait', getAttribLocation: 'wait', getActiveAttrib: 'wait', shaderSource: 'compile',
    texImage2D: 'tex', texSubImage2D: 'tex', texStorage2D: 'tex', compressedTexImage2D: 'tex', generateMipmap: 'tex', texImage3D: 'tex', texSubImage3D: 'tex', texStorage3D: 'tex',
    bufferData: 'buf', bufferSubData: 'buf', readPixels: 'read', getError: 'read', clientWaitSync: 'read', finish: 'read',
    %DRAWS% };
  const loadish = new Set(['linkProgram', 'texImage2D', 'texStorage2D', 'compressedTexImage2D', 'texImage3D', 'texStorage3D']);
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const name in cat) { const f = C.prototype[name]; if (!f) continue;
    C.prototype[name] = function () { const a = performance.now(); try { return f.apply(this, arguments); } finally { const e = performance.now(), d = e - a, k = cat[name];
      b[k] = (b[k] || 0) + d; P.cnt[name] = (P.cnt[name] || 0) + 1; P.gl[k] = (P.gl[k] || 0) + d; if (loadish.has(name)) P.lastLoad = e;
      if (!P.first && (name.startsWith('draw'))) P.first = e; } }; }
  const ro = window.ResizeObserver; // (keep a reference: nothing)
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) if (P.shown && !P.done) (P.lt || (P.lt = [])).push([+(e.startTime - P.shown).toFixed(0), +e.duration.toFixed(0)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
})();
"""
DRAWS = "drawElements: 'draw', drawArrays: 'draw', drawElementsInstanced: 'draw', drawArraysInstanced: 'draw', uniformMatrix4fv: 'uni', uniform3fv: 'uni', uniform1f: 'uni', useProgram: 'use', bindVertexArray: 'use', bindTexture: 'use'"

def run(args, scen, prof_dir, second=False, page='midtown.html'):
    url = f'http://127.0.0.1:{SPORT}/{page}?clock=18:30{args.url_extra}'
    proc = subprocess.Popen([CHROME, '--headless=new', f'--remote-debugging-port={CPORT}', f'--user-data-dir={prof_dir}',
        '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio',
        '--window-size=1600,900', '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', 'about:blank'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        c = CDP(CPORT)
        c.call('Page.enable'); c.call('Network.enable'); c.call('Runtime.enable')
        if second:   # the first visit: load it, let it settle a little, then leave (the HTTP cache and the shader cache now warm)
            c.call('Page.navigate', {'url': url})
            t = time.time()
            while time.time() - t < 120:
                time.sleep(1)
                try:
                    if c.ev("!!(document.getElementById('load') && document.getElementById('load').hidden)"): break
                except Exception: pass
            time.sleep(25); c.call('Page.navigate', {'url': 'about:blank'}); time.sleep(1)
            while not c.events.empty(): c.events.get()
        init = INIT.replace('%SCEN%', json.dumps(scen)).replace('%WIN%', str(args.window)).replace('%DRAWS%', DRAWS if args.draws else '')
        c.call('Page.addScriptToEvaluateOnNewDocument', {'source': init})
        if args.diag: c.call('Profiler.enable'); c.call('Profiler.setSamplingInterval', {'interval': 500})
        c.call('Page.navigate', {'url': url}); t0 = time.time()
        if args.diag: c.call('Profiler.start')
        reqs = {}; byk = {}; errs = []; dcl = [None]
        def drain():
            while not c.events.empty():
                m = c.events.get(); meth = m['method']; p = m['params']
                if meth == 'Network.responseReceived': reqs[p['requestId']] = [p['response']['url'], 0, p['response'].get('status'), p['response'].get('fromDiskCache')]
                elif meth == 'Network.loadingFinished' and p['requestId'] in reqs: reqs[p['requestId']][1] = p.get('encodedDataLength', 0)
                elif meth == 'Runtime.consoleAPICalled' and p['type'] in ('error', 'warning'): errs.append(p['type'] + ': ' + ' '.join(str(a.get('value', a.get('description', '')))[:200] for a in p['args'])[:300])
                elif meth == 'Page.domContentEventFired': dcl[0] = p['timestamp']
                elif meth == 'Runtime.exceptionThrown': errs.append('exception: ' + json.dumps(p['exceptionDetails'])[:300])
        res = None
        while time.time() - t0 < args.window + 200:
            time.sleep(1); drain()
            try: st = c.ev('window.__pf ? [__pf.shown, __pf.done] : null', 30)
            except Exception: continue
            if st and st[1]: break
        prof = c.call('Profiler.stop') if args.diag else None
        drain()
        P = c.ev("""(() => { const P = __pf; const n = s => P.dts.filter(d => d > s);
          const sum = a => a.reduce((x, y) => x + y, 0);
          const where = {}; for (const [t, dt, b] of P.long) if (dt > 100) for (const k in b) where[k] = (where[k] || 0) + b[k];
          let prog = null, warm = null; try { prog = MIDTOWN.renderer.info.programs.length; } catch (e) {}
          try { warm = MIDTOWN.perf && MIDTOWN.perf.state && MIDTOWN.perf.state.warmAt; } catch (e) {}
          return { first: Math.round(P.first - P.t0), shown: Math.round(P.shown - P.t0), lastLoad: Math.round(P.lastLoad - P.t0),
            n50: n(50).length, n100: n(100).length, n200: n(200).length, ms50: Math.round(sum(n(50))), ms100: Math.round(sum(n(100))), ms200: Math.round(sum(n(200))),
            worst: Math.round(Math.max(0, ...P.dts)), frames: P.dts.length, where: Object.fromEntries(Object.entries(where).map(([k, v]) => [k, Math.round(v)])),
            longs: P.long.filter(l => l[1] > 100).slice(0, 40).map(([t, dt, b]) => [t, Math.round(dt), Object.fromEntries(Object.entries(b).filter(([k, v]) => v > 5).map(([k, v]) => [k, Math.round(v)]))]),
            lt: (P.lt || []).filter(l => l[1] > 100).slice(0, 40),
            longsAll: P.long.filter(l => l[1] > 100).map(l => [l[0], Math.round(l[1])]), shownAbs: P.shown, allLong: P.long.filter(l => l[1] > 100).map(l => [l[0] + P.shown, l[1]]), dclPerf: performance.getEntriesByType('navigation')[0].domContentLoadedEventStart, cnt: P.cnt, gl: Object.fromEntries(Object.entries(P.gl).map(([k, v]) => [k, Math.round(v)])), progs: prog, warmAt: warm, actErr: P.actErr || null,
            rt: (() => { const R = performance.getEntriesByType('resource').filter(e => /^https?:/.test(e.name)); const sum = k => +(R.reduce((a, e) => a + (e[k] || 0), 0) / 1048576).toFixed(1);
              const by = {}; for (const e of R) { const u = e.name.split('?')[0]; by[u] = (by[u] || 0) + 1; }
              return { n: R.length, xfer: sum('transferSize'), dec: sum('decodedBodySize'), dup: Object.entries(by).filter(([u, n]) => n > 1).map(([u, n]) => [u.split('/').slice(-2).join('/'), n]).slice(0, 30) }; })(),
            crossMs: P.crossFrom ? P.shownWall - P.crossFrom : null,
            boot: (() => { try { const b = MIDTOWN.perf.state.boot; return { held: b.held, marks: b.marks, why: b.why }; } catch (e) { return null; } })(),
            tex: (P.cnt.texImage2D || 0) + (P.cnt.texStorage2D || 0) + (P.cnt.compressedTexImage2D || 0), links: P.cnt.linkProgram || 0,
            state: (() => { try { return { perf: MIDTOWN.perf.state.name, playing: MIDTOWN.show.state.playing, scen: !!(MIDTOWN.vanWezel.scenery && MIDTOWN.vanWezel.scenery.state) }; } catch (e) { return String(e); } })() }; })()""")
        # the last request, as ms from navigation start (approximately: the wall clock of this script)
        lastReq = None
        mb = sum(r[1] for r in reqs.values()) / 1048576
        groups = {}
        for u, nb, stc, dc in reqs.values():
            k = u.split(f':{SPORT}/', 1)[-1].split('?')[0]
            k = '/'.join(k.split('/')[:3]) if k.startswith('assets/understudy/') else ('/'.join(k.split('/')[:2]) if '/' in k else k)
            g = groups.setdefault(k, [0, 0]); g[0] += 1; g[1] += nb
        P.pop('allLong', None) if not prof else None
        P.update(scen=scen, req=len(reqs), mb=round(mb, 1), n304=sum(1 for r in reqs.values() if r[2] == 304),
                 groups={k: [v[0], round(v[1] / 1048576, 2)] for k, v in sorted(groups.items(), key=lambda kv: -kv[1][1])[:14]},
                 errs=errs[:12], second=second, warm=max(P['lastLoad'], 0))
        if prof:   # the CPU profile, cut into busy stretches (runs of samples with no idle between): those over 100 ms, by function
            pr = prof['profile']; nodes = {n['id']: n for n in pr['nodes']}; par = {}
            for n in pr['nodes']:
                for ch in n.get('children', []): par[ch] = n['id']
            def name(n): cf = n['callFrame']; return f"{cf['functionName'] or '(anon)'} {cf['url'].split('/')[-1].split('?')[0][:24]}:{cf['lineNumber'] + 1}"
            def app(nid):   # the nearest frame of the page's own code (midtown.html, scenery.js), and the one below it
                chain = []
                while nid in nodes:
                    n = nodes[nid]; u = n['callFrame']['url']
                    if 'midtown.html' in u or 'scenery.js' in u: chain.append(name(n))
                    if len(chain) >= 2: break
                    nid = par.get(nid)
                return ' < '.join(chain) or '(none)'
            off = dcl[0] * 1e6 - P['dclPerf'] * 1e3   # profile µs (monotonic) -> the page's performance.now() ms
            frames = sorted(P['allLong'], key=lambda l: l[0]); runs = [[] for _ in frames]
            t = pr['startTime']; j = 0
            for sid, d in zip(pr['samples'], pr['timeDeltas']):
                t += d; ms = (t - off) / 1000
                while j < len(frames) and frames[j][0] < ms: j += 1
                if j < len(frames) and frames[j][0] - frames[j][1] <= ms: runs[j].append((sid, d))
            selfT, appT = {}, {}
            for r in runs:
                for sid, d in r:
                    if nodes[sid]['callFrame']['functionName'] == '(idle)': continue
                    k = name(nodes[sid]); selfT[k] = selfT.get(k, 0) + d / 1000
                    a = app(sid); appT[a] = appT.get(a, 0) + d / 1000
            def top(r):
                t = {}
                for sid, d in r:
                    if nodes[sid]['callFrame']['functionName'] == '(idle)': continue
                    ch, nid = [], sid
                    while nid in nodes:
                        u = nodes[nid]['callFrame']['url']
                        if 'midtown.html' in u or 'scenery.js' in u: ch.append(name(nodes[nid]).split(' ')[0])
                        nid = par.get(nid)
                    if not ch: ch = [name(nodes[sid])]
                    a = '>'.join([x for x in ch[::-1] if x not in ('lxPanelTick', '(anon)')][:4]); t[a] = t.get(a, 0) + d / 1000
                return [[k, round(v)] for k, v in sorted(t.items(), key=lambda kv: -kv[1])[:4] if v > 15]
            # the load itself (navigation to the loader gone), by the page's outer functions (inclusive, 3 deep)
            t = pr['startTime']; agg = {}; shownMs = P['shownAbs']
            for sid, d in zip(pr['samples'], pr['timeDeltas']):
                t += d; ms = (t - off) / 1000
                if ms > shownMs: break
                if nodes[sid]['callFrame']['functionName'] == '(idle)': continue
                ch, nid = [], sid
                while nid in nodes:
                    u = nodes[nid]['callFrame']['url']
                    if 'midtown.html' in u or 'scenery.js' in u: ch.append(name(nodes[nid]).split(' ')[0])
                    nid = par.get(nid)
                ch = [x for x in ch[::-1] if x not in ('lxPanelTick', '(anon)')]
                for k in set(['>'.join(ch[:i]) for i in (1, 2)] if ch else [nodes[sid]['callFrame']['functionName'] or '(native)']):
                    agg[k] = agg.get(k, 0) + d / 1000
            P['profLoad'] = [[k, round(v)] for k, v in sorted(agg.items(), key=lambda kv: -kv[1])[:45]]
            # the load in seconds: busy / idle before the houses were built (ready) and after (the loading screen held)
            readyMs = shownMs - (P.get('boot') or {}).get('held', 0) * 1000; t = pr['startTime']; sl = {}
            for sid, d in zip(pr['samples'], pr['timeDeltas']):
                t += d; ms = (t - off) / 1000
                if ms > shownMs: break
                ph = 'pre' if ms < readyMs else 'post'; k = ph + (':idle' if nodes[sid]['callFrame']['functionName'] == '(idle)' else ':busy')
                sl[k] = sl.get(k, 0) + d / 1000
            P['split'] = {k: round(v) for k, v in sl.items()}
            P['busy'] = [[round(f[0] - P['shownAbs']), round(f[1]), top(r)] for f, r in zip(frames, runs)][:60]
            P['prof'] = [[k, round(v)] for k, v in sorted(selfT.items(), key=lambda kv: -kv[1])[:25]]
            P['profApp'] = [[k, round(v)] for k, v in sorted(appT.items(), key=lambda kv: -kv[1])[:30]]
        P.pop('allLong', None)
        return P
    finally:
        try: subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'], capture_output=True); time.sleep(3)
        except Exception: pass

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--runs', type=int, default=3); ap.add_argument('--window', type=int, default=60)
    ap.add_argument('--scen', default='idle,vw,play'); ap.add_argument('--diag', action='store_true'); ap.add_argument('--draws', action='store_true'); ap.add_argument('--second', action='store_true')
    ap.add_argument('--url-extra', default=''); ap.add_argument('--pages', default='midtown.html', help='comma list: the runs interleave them (before/after)'); ap.add_argument('--tag', default='')
    ap.add_argument('--serve', action='store_true', help='only serve the checkout on 8792 (GitHub Pages headers) until stopped')
    args = ap.parse_args()
    if args.serve: S(('127.0.0.1', SPORT), H).serve_forever(); return
    for p in (SPORT, CPORT):
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', p)) == 0: sys.exit(f'port {p} is in use: stop what is on it first')
    srv = S(('127.0.0.1', SPORT), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = os.path.join(ROOT, 'scratchpad', 'perf'); os.makedirs(out, exist_ok=True)
    base = tempfile.mkdtemp(prefix='mtperf-')
    try:
        for r in range(args.runs):
            for scen in args.scen.split(','):
              for page in args.pages.split(','):
                prof = os.path.join(base, f'p{r}{scen}')
                P = run(args, scen, prof, args.second, page); P['tag'] = args.tag + ('' if page == 'midtown.html' else ':' + page); P['run'] = r
                P['usable'] = max([P['shown']] + [P['shown'] + t for t, dt, *_ in P.get('longsAll', [])])   # the end of the last frame over 100 ms
                with open(os.path.join(out, 'runs.jsonl'), 'a') as f: f.write(json.dumps(P) + '\n')
                brief = {k: P.get(k) for k in ('tag', 'scen', 'crossMs', 'boot', 'rt', 'shown', 'usable', 'warm', 'n50', 'n100', 'n200', 'ms100', 'ms200', 'worst', 'frames', 'req', 'mb', 'links', 'tex', 'progs', 'where')}
                print(json.dumps(brief), flush=True)
                if args.diag: print(json.dumps({k: P.get(k) for k in ('split', 'longs', 'lt', 'gl', 'cnt', 'busy', 'prof', 'profApp', 'profLoad', 'groups', 'errs', 'state', 'actErr')}, indent=0)[:14000], flush=True)
                elif P.get('errs') or P.get('actErr'): print('  errs:', P.get('errs'), P.get('actErr'), flush=True)
                shutil.rmtree(prof, ignore_errors=True)
    finally:
        srv.shutdown(); shutil.rmtree(base, ignore_errors=True)

if __name__ == '__main__':
    main()
