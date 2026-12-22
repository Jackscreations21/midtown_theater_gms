"""The building-segment kit's check (assets/city/segments.js), run headless; prints a pass/fail table.

  python -I tools/city-segments-check.py            (from the repository root)
  python -I tools/city-segments-check.py --all      (every segment's row, not only the failures)

It serves the repository on 127.0.0.1:8132, opens city-segments.html in a headless Chrome on debug port 9332 with its own
profile in the temp folder, evaluates window.CITY_SEGMENTS.check() (KIT.checkKit: edges tile with no gap or overlap on the
6 m / 5 m / 4 m grid, edge profiles match across each edge group, normals unit and agreeing with the winding, uvs finite,
triangle budgets, buildBuilding deterministic), prints the table and stops the two processes it started (by PID only).
The page needs a GPU-less canvas only for the atlas; the checks themselves are geometry. Exit code 0 = pass."""
import json, os, subprocess, sys, tempfile, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT, DBG = 8132, 9332
CHROME = next((p for p in [r'C:\Program Files\Google\Chrome\Application\chrome.exe', r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
                           r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium'] if os.path.exists(p)), None)

def main():
    show_all = '--all' in sys.argv
    if not CHROME: print('no Chrome or Edge found'); return 2
    tmp = tempfile.mkdtemp(prefix='cityseg-check-')
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    chrome = subprocess.Popen([CHROME, '--headless=new', f'--remote-debugging-port={DBG}', f'--user-data-dir={os.path.join(tmp, "prof")}', '--use-angle=d3d11',
                               '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--window-size=1200,800', f'http://127.0.0.1:{PORT}/city-segments.html?mode=catalogue'],
                              stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        js = os.path.join(tmp, 'check.js')
        with open(js, 'w', encoding='utf-8') as f:
            f.write('(async () => { for (let i = 0; i < 120 && !window.CITY_SEGMENTS; i++) await new Promise(r => requestAnimationFrame(r)); '
                    'if (!window.CITY_SEGMENTS) return { error: "the page did not load" }; return window.CITY_SEGMENTS.KIT.checkKit({ rows: true }); })()')
        for _ in range(60):
            try: urllib.request.urlopen(f'http://127.0.0.1:{DBG}/json', timeout=1); break
            except Exception: time.sleep(0.5)
        time.sleep(3)
        out = subprocess.run([sys.executable, '-I', os.path.join(ROOT, 'tools', 'cdp-eval.py'), str(DBG), js], capture_output=True, text=True, timeout=300).stdout
        r = json.loads(out)
        if 'error' in r or 'segments' not in r: print('check could not run:', out[:2000]); return 2
        rows = r['rows']
        print(f"{'segment':58s} {'row':15s} {'tris':>6s}  result")
        for x in rows:
            if show_all or not x['pass']:
                print(f"{x['id']:58s} {x['row']:15s} {x['tris']:6d}  {'pass' if x['pass'] else 'FAIL: ' + '; '.join(x['notes'])}")
        by = {}
        for x in rows: by.setdefault(x['row'], [0, 0, 0]); by[x['row']][0] += 1; by[x['row']][1] += x['pass']; by[x['row']][2] = max(by[x['row']][2], x['tris'])
        print('\nrow              pieces  pass  max tris')
        for k, (n, p, m) in sorted(by.items()): print(f'{k:16s} {n:6d} {p:5d} {m:9d}')
        print('\nbuildBuilding determinism:')
        for d in r['determinism']: print(f"  {'pass' if d['pass'] else 'FAIL'}  {d['spec']}")
        print('\nround-two checks:')
        for x in r.get('extra', []): print(f"  {'pass' if x['pass'] else 'FAIL'}  {x['name']}: {x['detail']}")
        print(f"\nedge groups: {len(r['groups'])}   segments: {r['segments']}   passed: {r['passed']}   ({r['ms']} ms)")
        print('RESULT:', 'PASS' if r['pass'] else 'FAIL')
        return 0 if r['pass'] else 1
    finally:
        for p in (chrome, srv):
            try: p.terminate(); p.wait(5)
            except Exception: pass

if __name__ == '__main__':
    sys.exit(main())
