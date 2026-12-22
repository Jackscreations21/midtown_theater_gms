"""A small driver for the building-insides work (assets/city/interiors.js): a no-cache static server and one headless Chrome,
driven over the DevTools protocol. Stdlib only. Run from anywhere:

  python -I tools/interiors/dev.py start [url-path]      serve the repository on 127.0.0.1:8150, open a headless Chrome (debug 9350)
  python -I tools/interiors/dev.py go <url-path>          navigate the page (e.g. city-interiors.html?type=diner)
  python -I tools/interiors/dev.py eval <file.js | -e EXPR>   evaluate (awaits promises), print the JSON result
  python -I tools/interiors/dev.py shot <out.png> [w h]   screenshot (optionally at a size)
  python -I tools/interiors/dev.py stop                   stop the server and the Chrome this script started (by PID only)

The PIDs are kept in a state file in the temp folder. Chrome runs with its own profile there; it is never stopped by name."""
import base64, json, os, socket, struct, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT, DBG = 8150, 9350
STATE = os.path.join(tempfile.gettempdir(), 'city-interiors-dev.json')
CHROME = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                           r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(p)), None)
SERVER = r'''
import http.server, sys, functools
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate'); super().end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1])), functools.partial(H, directory=sys.argv[2])).serve_forever()
'''

def load():
    try: return json.load(open(STATE))
    except Exception: return {}

def save(s): json.dump(s, open(STATE, 'w'))

class CDP:
    def __init__(self):
        tabs = json.load(urllib.request.urlopen(f'http://127.0.0.1:{DBG}/json', timeout=5))
        page = next(t for t in tabs if t['type'] == 'page')
        path = page['webSocketDebuggerUrl'].split(f':{DBG}', 1)[1]
        self.s = socket.create_connection(('127.0.0.1', DBG)); self.s.settimeout(900)
        key = base64.b64encode(os.urandom(16)).decode()
        self.s.sendall((f'GET {path} HTTP/1.1\r\nHost: 127.0.0.1:{DBG}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                        f'Sec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\n\r\n').encode())
        buf = b''
        while b'\r\n\r\n' not in buf: buf += self.s.recv(4096)
        self.rest = buf.split(b'\r\n\r\n', 1)[1]; self.n = 0
    def send(self, method, params=None):
        self.n += 1; data = json.dumps({'id': self.n, 'method': method, 'params': params or {}}).encode(); mask = os.urandom(4); n = len(data)
        hdr = bytes([0x81]) + (bytes([0x80 | n]) if n < 126 else bytes([0x80 | 126]) + struct.pack('>H', n) if n < 65536 else bytes([0x80 | 127]) + struct.pack('>Q', n))
        self.s.sendall(hdr + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(data)))
        want = self.n
        while True:
            m = self.recv()
            if m.get('id') == want: return m
    def exact(self, n):
        while len(self.rest) < n:
            c = self.s.recv(1 << 20)
            if not c: raise EOFError
            self.rest += c
        out, self.rest = self.rest[:n], self.rest[n:]; return out
    def recv(self):
        msg = b''
        while True:
            b0, b1 = self.exact(2); n = b1 & 0x7f
            if n == 126: n = struct.unpack('>H', self.exact(2))[0]
            elif n == 127: n = struct.unpack('>Q', self.exact(8))[0]
            msg += self.exact(n)
            if b0 & 0x80: return json.loads(msg)

def start(path='city-interiors.html'):
    st = load()
    if st.get('chrome'): print('already started', st); return
    tmp = tempfile.mkdtemp(prefix='city-int-')
    srv = subprocess.Popen([sys.executable, '-I', '-c', SERVER, str(PORT), ROOT], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ch = subprocess.Popen([CHROME, '--headless=new', f'--remote-debugging-port={DBG}', f'--user-data-dir={os.path.join(tmp, "prof")}', '--use-angle=d3d11',
                           '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1600,1000', '--hide-scrollbars',
                           f'http://127.0.0.1:{PORT}/{path}'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    save({'server': srv.pid, 'chrome': ch.pid, 'tmp': tmp})
    for _ in range(60):
        try: urllib.request.urlopen(f'http://127.0.0.1:{DBG}/json', timeout=1); break
        except Exception: time.sleep(0.5)
    print('started server', srv.pid, 'chrome', ch.pid)

def stop():
    st = load()
    for k in ('chrome', 'server'):
        if st.get(k):
            subprocess.run(['taskkill', '/PID', str(st[k]), '/T', '/F'] if os.name == 'nt' else ['kill', str(st[k])], capture_output=True)
    save({}); print('stopped', st)

def main():
    sys.stdout.reconfigure(encoding='utf-8')
    a = sys.argv[1:]
    if not a: print(__doc__); return
    if a[0] == 'start': start(*(a[1:2] or [])); return
    if a[0] == 'stop': stop(); return
    c = CDP()
    if a[0] == 'go':
        c.send('Page.navigate', {'url': f'http://127.0.0.1:{PORT}/{a[1]}'}); print('navigated'); return
    if a[0] == 'shot':
        if len(a) >= 4: c.send('Emulation.setDeviceMetricsOverride', {'width': int(a[2]), 'height': int(a[3]), 'deviceScaleFactor': 1, 'mobile': False})
        m = c.send('Page.captureScreenshot', {'format': 'png'})
        open(a[1], 'wb').write(base64.b64decode(m['result']['data'])); print('saved', a[1]); return
    if a[0] == 'eval':
        expr = a[2] if a[1] == '-e' else open(a[1], encoding='utf-8').read()
        m = c.send('Runtime.evaluate', {'expression': expr, 'awaitPromise': True, 'returnByValue': True, 'timeout': 900000})
        r = m.get('result', {})
        if 'exceptionDetails' in r: print(json.dumps(r['exceptionDetails'], indent=1)[:4000]); sys.exit(1)
        v = r.get('result', {}).get('value')
        out = (a[3] if len(a) > 3 else None) if a[1] == '-e' else (a[2] if len(a) > 2 else None)
        s = json.dumps(v, indent=1) if not isinstance(v, str) else v
        if out: open(out, 'w', encoding='utf-8').write(s); print('wrote', out, len(s))
        else: print(s[:60000])
        return

if __name__ == '__main__':
    main()
