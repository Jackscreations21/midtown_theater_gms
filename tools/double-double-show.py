"""Double, Double: the show's timing file, worked out from things that are NOT in the repository.

  python tools/double-double-show.py ["C:/Users/jackf/Music/Claude Songs/double-double"]  ->  assets/double-double-show.json

The folder holds the scoring helpers' work: recordings/NN-slug.mp3 (the lengths are read off them), scores/NN-slug.json (tempo or tempo_map, first downbeat,
sections), acts.json (the act timeline: songs and links in order, the changes of set and their own backings) and acts-lines.json (who sings from when to
when; its words are never copied). WHAT IS NOT THERE YET IS FILLED IN from the script's own estimates, and `placeholder` in the file says what: run this again when more has landed, and nothing else.
Only names, titles, seconds and places in recordings are written out: no line of the script, no lyric.

THE SHAPE. scenes[]: { id, title, seconds, music: [{ id, at }], cues, change?: { seconds, clip } }. songs[] and links[] are the music:
{ id, n, title, seconds, bpm, beats, sections [[second, name]], bars [[second, bar]] (straight lines between), sing [[from, to, who]],
clips [[at, file, from, seconds, gain, fade at the end, duck? [second of the item, over, dB]]] }. Everything in seconds of its own item; song 10 is many clips and has `cuts` [[at, seconds, agency]] for the light.

acts.json: { "acts": { "1": { seconds, items: [{ id: "dd-01" | "dd-l1" | "change", at, seconds, file, from, gain, fade?, score }] }, "2": ... } }; `at` in seconds
of the act, whose first second is its Scene 1's (the login, the title card, the desk, the Entr'acte and the bows are outside it)."""
import glob, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = next((a for a in sys.argv[1:] if not a.startswith('--')), 'C:/Users/jackf/Music/Claude Songs/double-double')
LOCAL = 'assets/audio/local/double-double/'
LOGIN = 'assets/audio/local/worst-kept-secret/00-login.mp3'    # (the same recording as in The Worst-Kept Secret)

# n: slug, title, about how fast, beats in a bar, the form the script takes for granted: (name, share of the length)
V, C = 'verse', 'chorus'
SONGS = {
    1: ('one-employer-one-flag', 'One Employer, One Flag', 155.4, [('intro', 6), ('verse 1', 16), ('chorus 1', 14), ('verse 2', 16), ('chorus 2', 14), ('the break', 14), ('half verse', 8), ('final chorus', 24)]),
    2: ('your-mission', 'Your Mission', 120, [('intro', 4), ('verse 1', 14), ('verse 2', 14), ('chorus 1', 14), ('verse 3', 14), ('chorus 2', 14), ('the middle', 14), ('last verse', 14), ('chorus 3 and end', 22)]),
    3: ('sign-right-here', 'Sign Right Here', 127, [('intro', 8), ('verse 1', 26), ('chorus 1', 24), ('verse 2', 26), ('chorus 2', 24), ('verse 3', 26), ('chorus 3', 24), ('tag', 14)]),
    4: ('double', 'Double', 113, [('intro', 8), ('verse 1', 18), ('verse 2', 18), ('fast chorus 1', 20), ('verse 3', 18), ('the break', 14), ('verse 4', 18), ('fast chorus 2', 26)]),
    5: ('everybodys-watching-someone', "Everybody's Watching Someone", 126, [('intro', 10), ('first time', 16), ('second time', 16), ('the chant 1', 18), ('instrumental', 18), ('third time', 16), ('fourth time', 16), ('the chant 2', 18), ('to the end', 34)]),
    6: ('dont-go-reading-my-file', "Don't Go Reading My File", 131, [('intro', 12), ('verse 1', 26), ('lift 1', 10), ('chorus 1', 24), ('verse 2', 26), ('lift 2', 10), ('chorus 2', 24), ('the strings', 22), ('quiet verse', 24), ('lift 3', 10), ('chorus 3 and the end', 50)]),
    7: ('three-phones', 'Three Phones', 145, [('intro', 6), ('verse 1', 18), ('lift 1', 12), ('chorus 1', 20), ('verse 2', 18), ('lift 2', 12), ('chorus 2', 20), ('the middle', 14), ('last chorus', 34)]),
    8: ('yall-come-work-for-us', "Y'all Come Work for Us", 82, [('intro', 6), ('verse 1', 22), ('chorus 1', 24), ('verse 2', 22), ('chorus 2', 24), ('bridge', 22), ('chorus 3', 24), ('the end', 26)]),
    9: ('expenses', 'Expenses', 117, [('intro', 18), ('verse 1', 26), ('chorus 1', 24), ('verse 2', 26), ('chorus 2', 24), ('the strings', 12), ('verse 3', 26), ('chorus 3 and fade', 36)]),
    11: ('walking-on-eggshells', 'Walking on Eggshells', 110, [('intro', 14), ('verse 1', 24), ('lift 1', 10), ('chorus 1', 26), ('verse 2', 24), ('lift 2', 10), ('chorus 2', 26), ('the break', 22), ('last choruses', 48)]),
    12: ('wake-me-up-when-its-over', "Wake Me Up When It's Over", 163, [('intro', 8), ('verse 1', 30), ('chorus 1', 24), ('verse 2', 34), ('chorus 2', 24), ('the soft middle', 28), ('last choruses', 48)]),
    13: ('please-dont-check', "Please Don't Check", 111, [('intro', 8), ('chorus 1', 18), ('verse 1', 18), ('chorus 2', 18), ('verse 2', 18), ('chorus 3', 18), ('verse 3', 18), ('last chorus and fade', 30)]),
    14: ('youre-the-one-that-i-watched', "You're the One That I Watched", 107, [('intro', 4), ('verse 1', 26), ('lift 1', 10), ('chorus 1', 26), ('verse 2', 26), ('lift 2', 10), ('chorus 2', 26), ('last chorus', 50)]),
    15: ('total-collapse-of-the-cover', 'Total Collapse of the Cover', 130, [('verse 1', 54), ('verse 2', 54), ('the build', 28), ('chorus 1', 56), ('the storm', 40), ('the build again', 22), ('chorus 2', 60), ('the quiet end', 44)]),
    16: ('you-let-us-down', 'You Let Us Down', 134, [('intro', 8), ('chorus 1', 32), ('verse 1', 28), ('chorus 2', 32), ('verse 2', 30), ('alex', 30)]),
    17: ('i-resign', 'I Resign', 117, [('slow verse', 18), ('verse 2', 32), ('chorus 1', 32), ('the break', 26), ('verse 3', 32), ('chorus 2', 50)]),
    18: ('spy-of-the-year', 'Spy of the Year', 109, [('intro', 24), ('verse 1', 18), ('verse 2', 18), ('chorus 1', 34), ('verse 3', 18), ('chorus 2', 34), ('verse 4', 18), ('chorus 3', 34), ('the long end', 42)]),
    10: ('which-side-am-i-on', 'Which Side Am I On?', 138, []),
    19: ('working-for-myself', 'Working for Myself', 177, [('intro', 10), ('verse 1', 22), ('verse 2', 22), ('chorus 1', 26), ('verse 3', 22), ('chorus 2', 26), ('the break', 18), ('last choruses', 50)]),
}
# the sung links: title, about how long, the song whose backing is under it and where in it (a section, or 'end': its last seconds)
LINKS = {1: ('The Chief Would Like a Word', 30, 2, 'intro'), 2: ('The Interview', 25, 3, 'intro'), 3: ('One Tiny Favour', 25, 3, 'end'), 4: ('The Third Window', 20, 5, 'intro'), 5: ('Four People, One Photograph', 30, 6, 'intro'),
         6: ('Tomorrow', 20, 6, 'the strings'), 7: ('The Fridge', 25, 8, 'intro'), 8: ('Just the Paperwork', 20, 8, 'end'), 9: ('The Memo', 25, 9, 'end'), 10: ('The Ballroom', 25, 11, 'intro'), 11: ('Air', 15, 13, 'end'),
         12: ('The Other Half', 30, 6, 'the strings'), 13: ("Eight O'Clock", 25, 15, 'verse 1'), 14: ('The Speeches', 30, 12, 'the soft middle'), 15: ('Well, Then', 20, 16, 'intro'), 16: ('The Card', 20, 18, 'end'), 17: ('The Fifth Mug', 30, 6, 'quiet verse')}
# the scenes: title, the music in order, the song whose opening plays under the change after it (None: no change of set)
SCENES = [
    ('dd-a1-s1', 'The Bureau', [1, 'l1', 2], 1), ('dd-a1-s2', 'The Directorate', ['l2', 3, 'l3'], 3), ('dd-a1-s3', 'The Street', [4, 'l4'], 4), ('dd-a1-s4', 'The Network', [5, 'l5'], 5),
    ('dd-a1-s5', 'The Reading Room', [6, 'l6'], 6), ('dd-a1-s6', "Robin's Flat", [7, 'l7'], 8), ('dd-a1-s7', 'The Outfit', [8, 'l8'], 9), ('dd-a1-s8', 'The Street, at Night', [9, 'l9', 10], None),
    ('dd-a2-s1', 'The Grand Neutral Hotel: the Lobby', [11, 'l10'], 11), ('dd-a2-s2', 'The Ballroom, in Four Pieces', [12, 13, 'l11'], 12), ('dd-a2-s3', 'The Roof', ['l12', 14, 'l13'], 14), ('dd-a2-s4', 'The Ballroom', ['l14', 15, 16, 17, 'l15'], 17),
    ('dd-a2-s5', 'The Street, and the Four Windows', [18, 'l16'], 19), ('dd-a2-s6', 'Quill and Marsh', ['l17', 19], None)]
CHANGE = 25.0
# moments that belong to no section: scene, the cue, the music it is counted from, seconds after its start (below zero: before its end)
CUES = [('dd-a1-s1', 'stamps', 1, 153.0), ('dd-a2-s3', 'strike8', 'l13', 0.0), ('dd-a2-s4', 'hook', 'l14', -5.0), ('dd-a2-s4', 'walls', 'l14', -3.5), ('dd-a2-s4', 'wallsOut', 15, 9.0)]
WHO = {'B': 'bureau', 'D': 'directorate', 'N': 'network', 'O': 'outfit'}; OF = {'B': 1, 'D': 3, 'N': 5, 'O': 8}
r2 = lambda v: round(float(v), 2)
missing, SCORES = [], {}


def length(slug):
    f = os.path.join(SRC, 'recordings', slug + '.mp3')
    if not os.path.exists(f): return None
    q = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip(); return float(q) if q else None


def scores():
    for f in sorted(glob.glob(os.path.join(SRC, 'scores', '[0-9][0-9]-*.json'))):
        try: d = json.load(open(f, encoding='utf-8')); SCORES[int(d.get('n', os.path.basename(f)[:2]))] = d
        except (ValueError, KeyError) as e: print(f'{f}: not read ({e})')
    f = os.path.join(SRC, 'acts.json')
    if os.path.exists(f):                                      # (the act may play another cut of a song than its long file: its own score says so)
        for a in json.load(open(f, encoding='utf-8'))['acts'].values():
            for q in a['items']:
                g = os.path.join(SRC, 'scores', q.get('score') or '-'); k = q['id'].replace('dd-', '')
                if k.isdigit() and os.path.exists(g): SCORES[int(k)] = json.load(open(g, encoding='utf-8'))


def song(n):
    slug, title, bpm, form = SONGS[n]; f = f'{n:02d}-{slug}'; total = length(f)
    d = SCORES.get(n)
    if total is None: missing.append(f'the recording of song {n}'); total = d['cuts'][-1]['t'] + d['cuts'][-1]['len'] if d and d.get('cuts') else float(sum(w for _, w in form))
    o = {'id': f'dd-{n:02d}', 'n': n, 'title': title, 'seconds': r2(total), 'bpm': bpm, 'beats': 4}
    if d and d.get('sections'):
        spb, bpb, d0 = 60 / d['bpm'], d.get('beats_per_bar', 4), d['first_downbeat_s']; T = lambda bar, beat=1: d0 + (bar * bpb + beat - 1) * spb
        tm = d.get('tempo_map')                                # (a band whose speed wanders: [[bar, second], ...], straight between; bpm is then only the average)
        if tm:
            def T(bar, beat=1):
                b = bar + (beat - 1) / bpb; i = max(0, min(len(tm) - 2, next((k for k in range(len(tm) - 1, -1, -1) if tm[k][0] <= b), 0))); p, q = tm[i], tm[i + 1]; return p[1] + (b - p[0]) * (q[1] - p[1]) / (q[0] - p[0])
        o.update(bpm=d['bpm'], beats=bpb, sections=[[r2(T(s['bar'])), s['name'].lower()] for s in d['sections']], sing=[])
        last = d['sections'][-1]['bar'] + d['sections'][-1].get('bars', 8); o['bars'] = [[round(T(b), 3), b] for b in sorted({s['bar'] for s in d['sections']} | {q[0] for q in tm or []} | {last}) if b <= last]
        for v in d.get('voices', []):
            for l in v.get('lines', []):
                q = l.get('notes') or []
                if q: o['sing'].append([r2(T(q[0][0], q[0][1])), r2(max(T(k[0], k[1] + k[2]) for k in q)), v['character'].split(' (')[0]])
        o['sing'].sort()
    else:
        missing.append(f'the form of song {n}'); k, t = total / sum(w for _, w in form), 0.0; o['sections'] = []
        for name, w in form: o['sections'].append([r2(t), name]); t += w * k
        o['bars'] = [[0.0, 0], [r2(total), round(total * bpm / 240, 2)]]; o['sing'] = []
    o['clips'] = [[0.0, LOCAL + f + '.mp3', 0.0, r2(total), 1]]; return o


def place(s, where, secs):
    """the second of a song's recording a link starts from"""
    if where == 'end': return r2(max(0, s['seconds'] - secs - 1))
    return next((q[0] for q in s['sections'] if q[1] == where or q[1].startswith(where)), 0.0)


def link(k, songs):
    title, secs, n, where = LINKS[k]; s = songs[n]; missing.append(f'link {k}')
    return {'id': f'dd-l{k}', 'n': k, 'title': title, 'seconds': float(secs), 'bpm': s['bpm'], 'beats': s['beats'], 'sections': [[0.0, 'all']], 'bars': [[0.0, 0], [float(secs), round(secs * s['bpm'] / 60 / s['beats'], 2)]], 'sing': [], 'clips': [[0.0, s['clips'][0][1], place(s, where, secs), float(secs), 0.5]]}


def finale(songs):
    """song 10, ours: five rounds of cuts between four backings, each round's turns shorter; the silence; the invitations; everybody. `cuts`: whose turn it is, for the light."""
    if (SCORES.get(10) or {}).get('cuts'):
        o = song(10); o['cuts'] = [[r2(c['t']), round(c['len'], 3), WHO[next(k for k, n in OF.items() if n == c['from'])]] for c in SCORES[10]['cuts'] if c['from'] in OF.values()]
        o['cuts'] = [c for c in o['cuts'] if not any(q[1] == 'everybody' and c[0] >= q[0] - .1 for q in o['sections'])]; o['sections'].append([r2(o['seconds'] - 1.3), 'the last lamp']); return o
    missing.append('song 10'); t, cuts, secs, at = 0.0, [], [], {k: 0 for k in 'BDNO'}   # (until then: the script's rounds, cut from the four backings themselves)
    start = {'B': place(songs[1], 'verse 1', 0), 'D': place(songs[3], 'chorus 1', 0), 'N': place(songs[5], 'first time', 0), 'O': place(songs[8], 'chorus 1', 0)}
    for name, who, lens in [('round one', 'BDNO', [15, 15, 15, 16]), ('round two', 'BDNOBDNOBDN', [6, 6, 6, 6, 4, 4, 5, 4, 1.3, 1.3, 1.3]), ('round three', 'BDNOBDNOBDNO', [2.4] * 4 + [1.9] * 4 + [1.5] * 4), ('round four', 'BDNO' * 3, [0.5] * 12), ('round five', 'BDNOBDNOBDNO', [0.25] * 4 + [0.125] * 8), ('the silence', '', [24]), ('the invitations', 'BDNO', [5.2] * 4), ('everybody', 'B', [44]), ('the last lamp', '', [3.5])]:
        secs.append([r2(t), name])
        for i, n in enumerate(lens):
            if who: k = who[i]; frm = place(songs[1], 'final chorus', 0) if name == 'everybody' else start[k] + at[k]; cuts.append([r2(t), round(n, 3), WHO[k], songs[OF[k]]['clips'][0][1], r2(frm)]); at[k] += n
            t += n
    return {'id': 'dd-10', 'n': 10, 'title': 'Which Side Am I On?', 'seconds': r2(t), 'bpm': 120, 'beats': 4, 'sections': secs, 'bars': [[0.0, 0], [r2(t), round(t / 2, 2)]], 'sing': [], 'cuts': [c[:3] for c in cuts], 'clips': [[c[0], c[3], c[4], c[1], 1] for c in cuts]}


def main():
    scores(); songs = {n: song(n) for n in SONGS if n != 10}; songs[10] = finale(songs); music = {n: s for n, s in songs.items()}; music.update({f'l{k}': link(k, songs) for k in LINKS})
    f, g = os.path.join(SRC, 'acts.json'), os.path.join(SRC, 'acts-lines.json'); placed, gaps, ends = {}, {}, {}
    if os.path.exists(f):
        A = json.load(open(f, encoding='utf-8'))['acts']; W = json.load(open(g, encoding='utf-8'))['acts'] if os.path.exists(g) else {}
        for act, a in A.items():
            last = None
            for q in a['items']:
                if q['id'] == 'change': gaps[last] = q; continue
                k = q['id'].replace('dd-', ''); k = k if k[0] == 'l' else int(k); placed[k] = q; last = k; m = music[k]; frm = q.get('from') or 0; q['seconds'] = m['seconds'] if k == 10 and not q.get('file') else q['seconds']
                if q.get('file'):
                    m['clips'] = [[0.0, LOCAL + os.path.basename(q['file']), r2(frm), r2(q['seconds']), q.get('gain', 1), q.get('fade', 0)] + ([[r2(q['duck'][0] - frm), q['duck'][1], q['duck'][2]]] if q.get('duck') else [])]; m['seconds'] = r2(q['seconds']); m['from'] = r2(frm)
                    if isinstance(k, int):                     # (the song's own marks, from the second it is begun at)
                        m['sections'] = [[r2(max(0, x[0] - frm)), x[1]] for x in m['sections'] if x[0] - frm < q['seconds']]; m.update({'cuts': [[r2(x[0] - frm), x[1], x[2]] for x in m['cuts']]} if m.get('cuts') else {}); m['bars'] = [[round(x[0] - frm, 3), x[1]] for x in m['bars']]
                    else:
                        if f'link {k[1:]}' in missing: missing.remove(f'link {k[1:]}')
                        m['bars'] = [[0.0, 0], [m['seconds'], round(m['seconds'] * m['bpm'] / 60 / m['beats'], 2)]]
                elif isinstance(k, str): m['seconds'] = r2(q['seconds']); m['clips'][0][3] = m['seconds']; m['bars'][-1] = [m['seconds'], round(m['seconds'] * m['bpm'] / 60 / m['beats'], 2)]
                m['sing'] = sorted([r2(x['from'] - q['at']), r2(x['to'] - q['at']), x['who'].split(' (')[0]] for x in W.get(act, []) if x['id'] == q['id']) or m['sing']
            ends[last] = a['seconds']
    else: missing.append('the act timeline (acts.json)')
    # THE OPENING: the login's recording, the title card on its last note, the desk; the stamp comes down on the band's first note, song 1's
    login = {'file': LOGIN, 'seconds': 49.38}; desk = {'seconds': 23.2, 'stamp': 23.2}   # (the stamp comes down on the first second of Scene 1)
    scenes = [{'id': 'dd-prologue', 'title': 'Prologue: The Login', 'seconds': 61.4, 'music': [], 'cues': {'title': 48.9}}, {'id': 'dd-desk', 'title': 'Prologue: The Desk', 'seconds': desk['seconds'], 'music': [], 'cues': {'stamp': desk['stamp']}}]
    for sid, title, items, vamp in SCENES:
        t, ms, cues = (0.0 if items[0] in placed else 1.8), [], {}
        for i, k in enumerate(items):
            m = music[k]
            if i: p = items[i - 1]; t = ms[-1]['at'] + (placed[k]['at'] - placed[p]['at'] if k in placed and p in placed else music[p]['seconds'] + 0.6)
            ms.append({'id': m['id'], 'at': r2(t)}); n = f's{k:02d}' if isinstance(k, int) else k; cues[n] = r2(t); cues[n + 'end'] = r2(t + m['seconds'])
            if isinstance(k, int):
                for a, name in m['sections']: cues[f'{n}:{name}'] = r2(t + a)
        z = items[-1]; end = ms[-1]['at'] + music[z]['seconds']; end = end + 1.2 if z not in placed else max(end, ms[-1]['at'] + (gaps[z]['at'] if z in gaps else ends.get(z, 0)) - placed[z]['at']); o = {'id': sid, 'title': title, 'seconds': r2(end + (2.0 if sid == 'dd-a2-s6' else 0)), 'music': ms, 'cues': cues}
        for s, name, k, off in CUES:
            if s == sid: a = next(m['at'] for m in ms if m['id'] == music[k]['id']); o['cues'][name] = r2(a + off if off >= 0 else a + music[k]['seconds'] + off)
        if vamp:
            g = gaps.get(items[-1], {}); secs = max(CHANGE, float(g.get('seconds', CHANGE))); o['change'] = {'seconds': r2(secs), 'clip': [LOCAL + os.path.basename(g['file']) if g.get('file') else songs[vamp]['clips'][0][1], r2(g.get('from') or 0), g.get('gain', 0.45) if g.get('file') else 0.45]}
        scenes.append(o)
    # THE ENTR'ACTE: the backing of song 4, begun so that blackout lands on the first fast chorus
    s4 = songs[4]; ch = [q[0] for q in s4['sections'] if 'fast' in q[1] or 'chorus' in q[1]][0] + s4.get('from', 0); bar = 60 * s4['beats'] / s4['bpm']; frm = max(0.0, ch - 36.0); black = ch - frm
    ent = {'file': s4['clips'][0][1], 'from': r2(frm), 'bpm': s4['bpm'], 'beats': s4['beats'], 'downbeat': r2(black % bar), 'fade': r2(min(9.0, black * 0.25)), 'black': r2(black), 'click': r2(black + 2 * bar), 'seconds': r2(black + 4 * bar + 1.4)}
    s19 = songs[19]; lc = [q[0] for q in s19['sections'] if 'chorus' in q[1]][-1] + s19.get('from', 0); full = length('19-' + SONGS[19][0]) or s19['seconds']; b0 = lc if 64 <= full - lc <= 80 else max(0.0, full - 74.0); bows = {'file': s19['clips'][0][1], 'from': r2(b0), 'seconds': r2(full - b0)}
    if not all(n in SCORES for n in (4, 19)): missing.append("the entr'acte's and the bows' places in their recordings")
    out = {'version': 1, 'title': 'Double, Double', 'note': "Made by tools/double-double-show.py from the owner's recordings and the scores fitted to them, none of which are in the repository. Seconds throughout; see the tool for the shape. No line of the script is in it.", 'placeholder': missing,
           'login': login, 'entracte': ent, 'bows': bows, 'intermission': {'minutes': 15}, 'last': 40, 'scenes': scenes, 'songs': [songs[n] for n in sorted(songs)], 'links': [music[f'l{k}'] for k in LINKS]}
    s = json.dumps(out, ensure_ascii=False, indent=1); s = re.sub(r'\[\s+([^\[\]{}]*?)\s+\]', lambda m: '[' + re.sub(r'\s*\n\s*', ' ', m.group(1)) + ']', s); s = re.sub(r'\],\n\s+\[', '], [', s)
    open(os.path.join(HERE, 'assets', 'double-double-show.json'), 'w', encoding='utf-8', newline='\n').write(s + '\n')
    a = sum(x['seconds'] + x.get('change', {}).get('seconds', 0) for x in scenes); print(f'{len(scenes)} scenes, {a / 60:.1f} min with the changes; still to come: {"; ".join(missing) or "nothing"}')


main()
