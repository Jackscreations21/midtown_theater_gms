"""Write the building-insides assignment for the finished downtown sections: assets/city/interiors/<section id>.json.

  python -I tools/interiors/generate.py            (s01..s07, in the index's order; from the repository root)

It serves the repository (127.0.0.1:8150), opens tools/interiors/blank.html in one headless Chrome (debug port 9350), runs
tools/interiors/assign.js's assignAll() (assets/city/interiors/plan.js assignLot + the signs kit's business generator), writes
one compact JSON per section and stops the two processes it started (by PID). Deterministic: the same files every run."""
import json, os, subprocess, sys, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
DEV = os.path.join(HERE, 'dev.py')

def main():
    started = subprocess.run([sys.executable, '-I', DEV, 'start', 'tools/interiors/blank.html'], capture_output=True, text=True).stdout
    try:
        subprocess.run([sys.executable, '-I', DEV, 'go', 'tools/interiors/blank.html'], capture_output=True); time.sleep(3)   # a fresh page: no module cached from before
        js = "(async () => { const M = await import('/tools/interiors/assign.js'); const o = await M.assignAll(); return JSON.stringify(o); })()"
        tmp = os.path.join(tempfile.mkdtemp(prefix='int-gen-'), 'out.json'); jsf = tmp + '.js'
        open(jsf, 'w', encoding='utf-8').write(js)
        r = subprocess.run([sys.executable, '-I', DEV, 'eval', jsf, tmp], capture_output=True, text=True, encoding='utf-8')
        data = json.loads(open(tmp, encoding='utf-8').read())
        os.makedirs(os.path.join(ROOT, 'assets', 'city', 'interiors'), exist_ok=True)
        for sid, J in data.items():
            p = os.path.join(ROOT, 'assets', 'city', 'interiors', sid + '.json')
            with open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(json.dumps(J, separators=(',', ':'), ensure_ascii=False))
            s = J['summary']; print(f"{sid}: {s['lots']} lots, {s['enterable']} enterable, {sum(s['units'].values())} units, {os.path.getsize(p)//1024} KB")
    finally:
        if started.startswith('started'): subprocess.run([sys.executable, '-I', DEV, 'stop'], capture_output=True)

if __name__ == '__main__':
    main()
