"""Measure Carol Morsani Hall's seats and ways in the page and write assets/carol-morsani-audience.json
(midtown.html, THE FOURTH HOUSE: THE AUDIENCE; the measuring is tools/carol-morsani-audience.js, which says how).

  1. serve the repository (python -m http.server 8794) and start a headless Chrome on the page, the hall built:
       chrome --headless=new --remote-debugging-port=9394 --user-data-dir=<scratch> --use-angle=d3d11 --enable-gpu
              --ignore-gpu-blocklist --mute-audio http://localhost:8794/midtown.html
  2. python -I tools/carol-morsani-audience.py 9394          (one to two minutes)

It loads the measuring script into the page, runs it, and writes the result (rounded to the centimetre, compact). Then
MIDTOWN.carolMorsani.audience.check() in the page tests every way it wrote against the walk's own collision."""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
port = sys.argv[1] if len(sys.argv) > 1 else '9394'
EVAL = os.path.join(ROOT, 'tools', 'cdp-eval.py')


def run(js):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
        f.write(js); name = f.name
    try:
        out = subprocess.run([sys.executable, '-I', EVAL, port, name], capture_output=True, text=True, encoding='utf-8').stdout
    finally:
        os.unlink(name)
    return json.loads(out)


src = open(os.path.join(ROOT, 'tools', 'carol-morsani-audience.js'), encoding='utf-8').read()
print(run('(0, eval)(' + json.dumps(src) + ')'))
res = run('CMA_NAV().then(r => JSON.stringify(r))')
if not isinstance(res, str): sys.exit('the measuring failed: ' + json.dumps(res)[:2000])
data = json.loads(res)
dst = os.path.join(ROOT, 'assets', 'carol-morsani-audience.json')
with open(dst, 'w', encoding='utf-8', newline='\n') as f:
    json.dump(data, f, separators=(',', ':'), ensure_ascii=False); f.write('\n')
sold = sum(1 for s in data['seats'] if 'way' in s)
print('\n'.join(data['log']))
print(f"{dst}: {os.path.getsize(dst)} bytes · {sold} of {len(data['seats'])} seats with a way · {len(data['ways'])} lobby ways · {len(data['spots'])} spots")
