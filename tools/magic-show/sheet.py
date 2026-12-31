"""Contact sheet of moments: python tools/magic-show/sheet.py out.jpg "fa-04@135@mid[@w]" ... ; four across. Needs the timing file: --show path."""
import json, os, subprocess, sys
from PIL import Image, ImageDraw
A = sys.argv[1:]; show = 'assets/magic-show-show.json'
if '--show' in A: i = A.index('--show'); show = A[i + 1]; del A[i:i + 2]
out, M = A[0], A[1:]; d = '.claude/scratch/n/t'; os.makedirs(d, exist_ok=True); S = [os.remove(f'{d}/{q}') for q in os.listdir(d)][:0]
for i, m in enumerate(M): q = m.split('@'); S += [{'js': f"AT('{q[0]}',{q[1]},{q[2] if q[2][0] == '[' else repr(q[2])},{'true' if len(q) > 3 else 'false'})&&undefined"}, {'shot': f'{d}/{i}.jpg'}]
json.dump(S, open(d + '.json', 'w')); r = subprocess.run(['node', 'tools/magic-show/see.mjs', d + '.json', '--size', '960x540', '--page', f'tools/magic-show/stage.html?show=../../{show}'], capture_output=True, text=True); print((r.stdout + r.stderr)[:1500]); r.returncode and sys.exit('no pictures')
n = 3 if len(M) <= 9 else 4; w, h = 640 if n == 3 else 480, 360 if n == 3 else 270; W = Image.new('RGB', (n * w, (len(M) + n - 1) // n * h)); D = ImageDraw.Draw(W)
for i, m in enumerate(M): W.paste(Image.open(f'{d}/{i}.jpg').resize((w, h)), (i % n * w, i // n * h)); D.text((i % n * w + 6, i // n * h + 4), m[:40], fill='yellow')
W.save(out, quality=88)
