# tools/pembertons-blocking.py — writes assets/pembertons-blocking.json, the blocking of The Heist at Pemberton's (Theatre 2):
# the five people's beats through the whole show, their props, Gladys, who speaks when (from the recordings' index) and who
# sings each section of each song (from the scores' forms and the script). Run from the repository root:
#     python tools/pembertons-blocking.py
# The format is in docs/theatre2-show-format.md ("The people"). Places are the set module's own (assets/pembertons/scenery.js,
# api.places, docs/pembertons-scenery.md), or world [x, z]. Times: (item, seconds into it) of assets/pembertons-show.json;
# a line's time is the index's (assets/audio/pembertons/spoken-index.json).
import json

IDX = json.load(open('assets/audio/pembertons/spoken-index.json', encoding='utf-8'))
SHOW = json.load(open('assets/pembertons-show.json', encoding='utf-8'))
WHO = {'MARGE': 'marge', 'DEZ': 'dez', 'OPAL': 'opal', 'FITCH': 'fitch', 'WALTER': 'walter', 'THE VOICE': None}

# ---- the lines: [at, dur, who] per item (in-song lines at their overlay's time in the song)
lines = {}
clip_item = {}
for it in SHOW['items']:
    if it['file']: clip_item[it['file'].split('/')[-1]] = (it['id'], 0.0)
    for v in it.get('overlays', []): clip_item[v['file'].split('/')[-1]] = (it['id'], v['at'])
for c in IDX['clips']:
    item, off = clip_item[c['file']]
    for L in c['lines']:
        w = L['who']
        if w in ('ALL FOUR', 'MARGE, DEZ AND FITCH'): who = 'marge,dez,fitch' + (',opal' if w == 'ALL FOUR' else '')
        else: who = WHO.get(w, 'x')
        if who is None: continue
        lines.setdefault(item, []).append([round(off + L['at'], 2), round(L['dur'], 2), who])

# ---- who sings: [from, to, who] per song (s into it; '~a,b' trade every two bars; 'all' everyone on stage)
A4, A5 = 'marge,dez,opal,fitch', 'marge,dez,opal,fitch,walter'
sing = {
 'hp-01': [[12.6, 31.6, 'marge'], [31.6, 50.5, A4], [53.7, 63.2, 'opal'], [63.2, 72.6, '~fitch,marge'], [72.6, 91.6, A4], [110.5, 135.8, '~dez,marge,opal'], [135.8, 154.7, 'marge'], [154.7, 176.0, A4]],
 'hp-02': [[9.6, 41.6, 'dez'], [41.6, 54.4, '~marge,dez,fitch,opal'], [62.4, 77.0, A4], [101.9, 125.3, '~dez,fitch,marge,opal'], [137.0, 160.4, A4]],
 'hp-03': [[11.2, 165.6, 'walter'], [172.0, 197.7, 'walter']],
 'hp-04': [[10.7, 37.3, 'opal'], [42.7, 69.3, 'opal'], [74.7, 96.0, 'opal'], [106.7, 133.3, 'opal'], [133.3, 143.9, 'opal'], [149.4, 160.0, 'opal'], [160.0, 175.0, 'opal']],
 'hp-05': [[12.8, 44.8, 'walter'], [44.8, 64.0, '~marge,opal,dez,fitch,walter'], [64.0, 83.2, A5], [156.8, 160.0, A5], [160.0, 179.2, '~marge,walter,dez'], [187.2, 209.6, A5]],
 'hp-06': [[31.0, 38.8, 'walter'], [38.8, 46.5, 'marge'], [46.5, 69.7, A5], [69.7, 83.2, '~opal,dez,fitch'], [85.2, 89.0, 'marge'], [89.0, 112.3, A5], [147.1, 158.7, '~walter,marge,opal,dez'], [158.7, 193.5, A5]],
 'hp-07': [[5.6, 22.3, A5], [50.2, 67.0, A5]],
 # (the longer evening, 2026-12-21: the scores' sections)
 'hp-08': [[15.0, 55.0, 'marge'], [55.0, 75.0, 'fitch'], [75.0, 95.0, 'opal'], [95.0, 115.0, A4], [115.0, 135.0, 'dez'], [145.0, 165.0, 'marge'], [165.0, 190.0, A4], [192.5, 200.0, 'marge']],
 'hp-09': [[14.55, 29.09, 'dez'], [29.09, 43.64, A4], [54.55, 69.09, 'opal'], [69.09, 83.64, 'fitch'], [83.64, 98.18, A4], [138.18, 152.73, 'marge'], [152.73, 170.91, A4], [173.2, 175.0, A4]],
 'hp-10': [[11.43, 137.14, 'fitch'], [137.14, 160.0, 'walter'], [160.0, 188.57, 'fitch,walter'], [188.57, 194.3, 'fitch']],
 'hp-11': [[5.71, 28.57, 'dez'], [28.57, 51.43, 'marge'], [51.43, 62.86, 'marge,dez,opal,fitch,walter']],
}
tempo = {'hp-01': 152, 'hp-02': 157, 'hp-03': 112, 'hp-04': 90, 'hp-05': 150, 'hp-06': 124, 'hp-07': 172, 'hp-08': 96, 'hp-09': 132, 'hp-10': 84, 'hp-11': 84}

actors = {k: {'name': n, 'color': c, 'beats': []} for k, n, c in [
    ('marge', 'Marge Kowalski', '#8a2f5a'), ('dez', 'Dez Kowalski', '#d19a2a'), ('opal', 'Opal Finch', '#7e9a7a'), ('fitch', 'Fitch', '#14745a'), ('walter', 'Walter Brisco', '#5d6670')]}
def b(who, item, at, to=None, **kw):
    e = {'item': item, 'at': round(at, 2)}
    if to is not None: e['to'] = to
    e.update(kw); actors[who]['beats'].append(e)
props = {}
def prop(id, kind, *beats):
    props[id] = {'kind': kind, 'beats': [dict(zip(['item', 'at'], x[:2]), **x[2]) for x in beats]}
gladys = []

exec(open('tools/pembertons-blocking-scenes.py', encoding='utf-8').read())

out = {'format': 'pembertons-blocking 1',
       'what': "The Heist at Pemberton's (Theatre 2): where the five are, where they walk and when, what they do — written by "
               "tools/pembertons-blocking.py (the scenes in tools/pembertons-blocking-scenes.py) from the script, the recordings' "
               "index and the songs' sections. Format: docs/theatre2-show-format.md, 'The people'.",
       'tempo': tempo, 'lines': lines, 'sing': sing, 'actors': actors, 'props': props, 'gladys': gladys}
json.dump(out, open('assets/pembertons-blocking.json', 'w', encoding='utf-8', newline='\n'), indent=1, ensure_ascii=False)
print('beats', {k: len(v['beats']) for k, v in actors.items()}, 'props', len(props), 'lines', sum(len(v) for v in lines.values()))
