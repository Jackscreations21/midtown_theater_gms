"""The concert's beat grid and loudness (assets/wrong-way/concert-beats.js), from tools/wrong-way/beats.json and the owner's own
recordings, which are LOCAL ONLY. Written out: numbers only, the time of every eighth beat and one digit of loudness a beat.
    python tools/wrong-way/concert-levels.py <folder that holds assets/audio/local/wrong-way/>      (needs ffmpeg, numpy)"""
import json, subprocess, sys, os
import numpy as np
W = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = sys.argv[1] if len(sys.argv) > 1 else W
B = json.load(open(os.path.join(W, 'tools/wrong-way/beats.json'))); S = json.load(open(os.path.join(W, 'assets/wrong-way-show.json')))
F = {i['id']: (i['file'], i['seconds']) for i in S['acts'][1]['items']}; SR = 22050; out = {}
for k, b in B.items():
    f, sec = F[k]
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(R, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    g = [b['firstBeat']] + [c['at'] for c in b['changes']]; g.append(g[-1] + 480 / b['changes'][-1]['bpm']); beats = [g[i] + (g[i + 1] - g[i]) * j / 8 for i in range(len(g) - 1) for j in range(8)]
    n = int(60 / b['bpm'] * SR); v = np.array([np.sqrt(np.mean(x[int(q * SR):int(q * SR) + n] ** 2) + 1e-12) if q < sec and int(q * SR) + 10 < len(x) else 0 for q in beats])
    v = np.clip(v / np.percentile(v, 97), 0, 1); out[k] = {'at': [round(q, 2) for q in g], 'lv': ''.join(str(int(q * 9)) for q in v)}
with open(os.path.join(W, 'assets/wrong-way/concert-beats.js'), 'w', encoding='utf-8', newline='\n') as h:
    h.write('/* WRONG WAY: the nine recordings\' beats and loudness, measured (tools/wrong-way/concert-levels.py writes this; do not edit).\n   at: the second of every eighth beat; lv: one digit (0…9) of loudness a beat. */\nexport const GRID = {\n')
    h.write(',\n'.join(f"  '{k}': {{ at: {json.dumps(v['at'], separators=(',', ':'))}, lv: '{v['lv']}' }}" for k, v in out.items())); h.write('\n};\n')
