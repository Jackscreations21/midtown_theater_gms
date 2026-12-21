"""THE WALK SWEEP's driver (2026-12-21): a fresh headless Chrome on the real GPU at 1920 x 1080, frames uncapped, the page from a
local server of this checkout; once the loading screen is gone and the page has sat `--settle` s, a condition is set and
tools/perf-walk.js walks every spot. Saves scratchpad/perf/walk-<tag>.json and a top-down map (PNG) of the slow spots.

  python -I tools/perf-walk.py --tag before [--page midtown-base.html] [--cond stopped|act2|arrive] [--step 3] [--png out.png]

cond: stopped (?clock=18:30, the show stopped), act2 (the show playing, Act Two's rock number, effects on), arrive (?clock=19:05:
the audience coming in). The map: each grid point's worst facing on its worst floor — green under 16.7 ms, yellow to 25, red over
25 ms (under 40 fps), a black ring where arriving took over 100 ms."""
import argparse, json, os, shutil, subprocess, sys, tempfile, threading, time, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('pl', os.path.join(here, 'perf-load.py')); pl = importlib.util.module_from_spec(spec); spec.loader.exec_module(pl)

def draw(pts, png, title):
    from PIL import Image, ImageDraw
    best = {}
    for x, y, z, d, ms, arr, calls, tris in pts:
        k = (x, z); b = best.get(k, [0, 0, 0])
        best[k] = [max(b[0], ms), max(b[1], arr), max(b[2], calls)]
    xs = [k[0] for k in best]; zs = [k[1] for k in best]
    X0, X1, Z0, Z1 = min(xs) - 5, max(xs) + 5, min(zs) - 5, max(zs) + 5; S = 5
    im = Image.new('RGB', (int((X1 - X0) * S), int((Z1 - Z0) * S) + 40), (24, 22, 28)); dr = ImageDraw.Draw(im)
    for (x, z), (ms, arr, calls) in best.items():
        px, pz = (x - X0) * S, (Z1 - z) * S + 40   # north (+z, upstage) up
        c = (60, 170, 80) if ms <= 16.7 else (220, 190, 60) if ms <= 25 else (220, 60, 50)
        dr.rectangle([px - 6, pz - 6, px + 6, pz + 6], fill=c)
        if arr > 100: dr.ellipse([px - 7, pz - 7, px + 7, pz + 7], outline=(0, 0, 0), width=3)
    dr.text((8, 8), title + '  (green <16.7 ms, yellow <25, red >25 ms steady; black ring: arriving >100 ms)  x %.0f..%.0f  z %.0f..%.0f' % (X0, X1, Z0, Z1), fill=(230, 230, 230))
    im.save(png)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tag', default='walk'); ap.add_argument('--page', default='midtown.html'); ap.add_argument('--cond', default='stopped')
    ap.add_argument('--step', type=float, default=3); ap.add_argument('--settle', type=float, default=15); ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--png', default=''); ap.add_argument('--steady', type=int, default=4)
    ap.add_argument('--js', default='', help='evaluate this file instead of the sweep and print its result (e.g. tools/perf-items.js)'); ap.add_argument('--vsync', action='store_true', help='frames at the display rate, not uncapped')
    a = ap.parse_args()
    srv = pl.S(('127.0.0.1', pl.SPORT), pl.H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    prof = tempfile.mkdtemp(prefix='mtwalk-'); clock = '19:05' if a.cond == 'arrive' else '18:30'
    proc = subprocess.Popen([pl.CHROME, '--headless=new', f'--remote-debugging-port={pl.CPORT}', f'--user-data-dir={prof}', '--use-angle=d3d11', '--enable-gpu',
        '--ignore-gpu-blocklist'] + ([] if a.vsync else ['--disable-gpu-vsync', '--disable-frame-rate-limit']) + ['--autoplay-policy=no-user-gesture-required', '--mute-audio',
        '--window-size=1920,1080', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        c = pl.CDP(pl.CPORT); c.call('Page.enable'); c.call('Runtime.enable')
        c.call('Page.navigate', {'url': f'http://127.0.0.1:{pl.SPORT}/{a.page}?clock={clock}'})
        t = time.time()
        while time.time() - t < 180:
            time.sleep(1)
            try:
                if c.ev("!!(document.getElementById('load') && document.getElementById('load').hidden && window.MIDTOWN && MIDTOWN.walk)"): break
            except Exception: pass
        time.sleep(a.settle)
        if a.cond == 'act2':
            print(c.ev("""(async () => { const S = MIDTOWN.show; S.play(); await new Promise(r => setTimeout(r, 1500));
              const T = S.tracks, k = T.findIndex(t => /und-19/.test(t.id)); const tr = T[k >= 0 ? k : T.length - 6]; S.seek(tr.id, 20);
              await new Promise(r => setTimeout(r, 3000)); return [tr.id, S.state.playing]; })()"""), flush=True)
        if a.js:
            r = c.ev(open(a.js, encoding='utf-8').read(), timeout=7200)
            out = os.path.join(os.path.dirname(here), 'scratchpad', 'perf'); os.makedirs(out, exist_ok=True)
            json.dump(r, open(os.path.join(out, f'js-{a.tag}.json'), 'w')); print(json.dumps(r)[:20000], flush=True); return
        c.ev(f"window.__walkOpt = {{ step: {a.step}, steady: {a.steady}, limit: {a.limit} }}")
        r = c.ev(open(os.path.join(here, 'perf-walk.js'), encoding='utf-8').read(), timeout=7200)
        r.update(tag=a.tag, cond=a.cond, page=a.page)
        out = os.path.join(os.path.dirname(here), 'scratchpad', 'perf'); os.makedirs(out, exist_ok=True)
        json.dump(r, open(os.path.join(out, f'walk-{a.tag}.json'), 'w'))
        P = r['pts']; slow = sorted(P, key=lambda p: -p[4])[:10]; hitch = sorted(P, key=lambda p: -p[5])[:10]
        print(json.dumps({'tag': a.tag, 'spots': r['n'], 'facings': len(P), 'sweep_s': r['ms'] // 1000,
            'over25': sum(1 for p in P if p[4] > 25), 'over16': sum(1 for p in P if p[4] > 16.7), 'arrive100': sum(1 for p in P if p[5] > 100),
            'slowest': slow, 'hitches': hitch}), flush=True)
        if a.png: draw(P, a.png, f'{a.tag} · {a.cond} · {a.page}')
    finally:
        subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'], capture_output=True); srv.shutdown(); shutil.rmtree(prof, ignore_errors=True)

if __name__ == '__main__':
    main()
