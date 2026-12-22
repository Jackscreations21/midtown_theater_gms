"""Pictures of the building insides (city-interiors.html must be open in the dev Chrome: tools/interiors/dev.py start).
  python -I tools/interiors/shots.py OUTDIR spec [spec …]
  spec: name=type:size:style:seed[:night][:view]   view: walk (default, from the front corner towards the back), back (from the back
  towards the street), orbit (the roof off, from above)."""
import os, subprocess, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); DEV = os.path.join(HERE, 'dev.py')
def ev(js): return subprocess.run([sys.executable, '-I', DEV, 'eval', '-e', js], capture_output=True, text=True, encoding='utf-8').stdout
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
for spec in sys.argv[2:]:
    name, rest = spec.split('=', 1); p = rest.split(':'); t, size, style, seed = p[0], p[1], p[2], p[3]; night = 'night' in p[4:]; view = next((x for x in p[4:] if x in ('walk', 'back', 'orbit', 'side')), 'walk')
    js = f"""(async () => {{ const C = CITY_INTERIORS; C.setNight({1 if night else 0}); C.gallery('{t}', '{size}', '{style}', {seed}); C.walkView(); const U = C.I.current.U, R = U.rooms.reduce((a, b) => (b.u1 - b.u0) * (b.v1 - b.v0) > (a.u1 - a.u0) * (a.v1 - a.v0) ? b : a);
      const v = '{view}'; if (v === 'orbit') C.orbitView(1); else if (v === 'back') C.view(C.local(R.u1 - 0.8, R.v1 - 0.9, 1.65), C.local(R.u0 + 1.2, R.v0 + 0.5, 1.3)); else if (v === 'side') C.view(C.local(R.u0 + 0.7, (R.v0 + R.v1) / 2, 1.65), C.local(R.u1 - 1, (R.v0 + R.v1) / 2 + 1, 1.3)); else C.view(C.local(R.u0 + 0.8, R.v0 + 0.9, 1.65), C.local(R.u1 - 1.2, R.v1 - 1.5, 1.25));
      document.body.classList.add('hide'); await C.settle(12); return 'ok'; }})()"""
    r = ev(js)
    subprocess.run([sys.executable, '-I', DEV, 'shot', os.path.join(out, name + '.png'), '1600', '1000'], capture_output=True)
    print(name, r.strip()[:200])
ev("document.body.classList.remove('hide'); 1")
