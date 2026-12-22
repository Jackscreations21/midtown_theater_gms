"""Through-the-door picture sequences on real lots: outside → doorway → inside (city-interiors.html open in the dev Chrome).
  python -I tools/interiors/doorseq.py OUTDIR name=section,lot,door [...]"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); DEV = os.path.join(HERE, 'dev.py')
def ev(js): return subprocess.run([sys.executable, '-I', DEV, 'eval', '-e', js], capture_output=True, text=True, encoding='utf-8').stdout.strip()
def shot(p): subprocess.run([sys.executable, '-I', DEV, 'shot', p, '1600', '1000'], capture_output=True)
out = sys.argv[1]
for spec in sys.argv[2:]:
    name, rest = spec.split('='); sid, lot, door = rest.split(',')
    print(ev(f"""(async () => {{ const C = CITY_INTERIORS; C.setNight(0); await C.visit('{sid}', '{lot}', '{door}'); C.walkView(); document.body.classList.add('hide'); const d = C.I.lots.get('{lot}').doors.find(q => q.door === '{door}');
      await C.walkIn(); C.I.current.doors.forEach(x => {{ if (x.street) x.target = 0; }}); await C.settle(30); C.view([d.pos[0] + d.out[0] * 7, 1.65, d.pos[2] + d.out[2] * 7], [d.pos[0], 1.5, d.pos[2]]); await C.settle(10); return d.name; }})()"""))
    shot(os.path.join(out, f'city-int-door-{name}-1-outside.png'))
    ev(f"""(async () => {{ const C = CITY_INTERIORS; C.I.current.doors.forEach(x => {{ if (x.street) x.target = 1; }}); const d = C.I.lots.get('{lot}').doors.find(q => q.door === '{door}'); C.view([d.pos[0] + d.out[0] * 1.4, 1.65, d.pos[2] + d.out[2] * 1.4], [d.pos[0] - d.out[0] * 6, 1.45, d.pos[2] - d.out[2] * 6]); await C.settle(40); return 1; }})()""")
    shot(os.path.join(out, f'city-int-door-{name}-2-doorway.png'))
    ev(f"""(async () => {{ const C = CITY_INTERIORS; const d = C.I.lots.get('{lot}').doors.find(q => q.door === '{door}'); const R = C.I.current.U.rooms[0], y = R.y0, c = C.local((R.u0 + R.u1) / 2, R.v1 - 0.5, 1.3); C.view([d.pos[0] - d.out[0] * 1.8, y + 1.65, d.pos[2] - d.out[2] * 1.8], c); C.state.inside = true; await C.settle(10); return 1; }})()""")
    shot(os.path.join(out, f'city-int-door-{name}-3-inside.png'))
ev("document.body.classList.remove('hide'); 1")
