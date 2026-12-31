"""The Worst-Kept Secret: the show's timing file, worked out from things that are NOT in the repository.

  python tools/worst-kept-secret-show.py <script.md> <scores dir> <local recordings dir> [--dirs]

  -> assets/worst-kept-secret-show.json   (scenes, songs, sections, bars, who sings and who talks when: seconds and names only)

THE SONGS. Each score (scores/NN-*.json) is timed on the band's recording; the show's mp3 (show/NN.mp3) is that band with the voices on
it and a few seconds of silence before. The silence is measured by lining the two recordings up (cross-correlation), and added.
THE TALK is not recorded: every spoken line of the script is given time at an easy pace (words / 2.6 a second and a breath after it),
every stage direction a pause. Only WHO talks and WHEN is written out: no line of the script, no lyric.
--dirs prints every stage direction with its time, to place the CUES below by."""
import glob, json, os, re, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = 8000
SCENES = ['wks-a1-s1', 'wks-a1-s2', 'wks-a1-s3', 'wks-a1-s4', 'wks-a1-s5', 'wks-a1-s6', 'wks-a1-s7',
          'wks-a2-s1', 'wks-a2-s2', 'wks-a2-s3', 'wks-a2-s4', 'wks-a2-s5', 'wks-a2-s6', 'wks-epilogue']
TITLES = {'wks-prologue': 'The login', 'wks-a1-s1': 'The square', 'wks-a1-s2': "Finch's tea shop", 'wks-a1-s3': 'The town hall, and the tea shop', 'wks-a1-s4': 'The bus stop',
          'wks-a1-s5': 'The tea shop', 'wks-a1-s6': 'The town hall', 'wks-a1-s7': 'The same', 'wks-a2-s1': 'The fete', 'wks-a2-s2': 'The tea shop', 'wks-a2-s3': "Dot's garden",
          'wks-a2-s4': 'The fete, after dark', 'wks-a2-s5': 'The bus stop', 'wks-a2-s6': 'The same', 'wks-epilogue': 'The login'}
# moments the scenery, the light and the company steer by: scene, a few words of the DIRECTION they fall on, the cue's name, seconds after its start
CUES = [
    ('wks-a1-s2', 'pats it', 'periscope', 0), ('wks-a1-s2', 'teapot rings', 'teapot', 1), ('wks-a1-s2', 'Every shutter', 'shutters', 0),
    ('wks-a1-s3', 'hall flies out', 'roof', 1), ('wks-a1-s4', 'A bus horn', 'bus', 0), ('wks-a1-s4', 'A bus horn', 'crisp', 14), ('wks-a1-s5', 'shoots the bolt', 'earmuffs', 3),
    ('wks-a1-s7', 'A rattle', 'hatch', 0), ('wks-a2-s2', 'letterbox opens', 'cards', 0), ('wks-a2-s2', 'church', 'clock', 4), ('wks-a2-s3', 'Behind the hedge', 'hedge', 2),
    ('wks-a2-s4', 'phone box rings', 'phone', 0), ('wks-a2-s5', 'The bus arrives', 'bus', 2),
    ('wks-epilogue', 'creeps in', 'login', 0), ('wks-epilogue', 'Everybody turns away', 'type1', 1), ('wks-epilogue', 'counts on her fingers', 'type2', 5),
    ('wks-epilogue', 'A cheer', 'granted', 0), ('wks-epilogue', 'A cheer', 'question', 6), ('wks-epilogue', 'types two letters', 'no', 4)]

# business that wants longer than its words take to read: scene, words of the direction, seconds more
EXTRA = [('wks-a1-s4', 'A bus horn', 10), ('wks-a2-s5', 'The bus arrives', 7), ('wks-a1-s7', 'She looks at him', 3), ('wks-a2-s4', 'It goes round the village', 2)]
SONGCUES = {'wks-a1-s4': [('busGone', 6)]}                    # seconds after the song starts

# the login screen's moments, each on the strongest attack of the recording within a second of where the script put it (measured, not heard)
LOGIN = {'enter1': 7.7, 'buzz1': 8.3, 'enter2': 14.15, 'buzz2': 14.59, 'noname': 22.87, 'photos': 27.45, 'click': 38.88, 'red': 40.74, 'lockedOut': 42.1, 'inspector': 44.3, 'pleasant': 45.9, 'off': 48.77}


def rd(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)


def lead(a, b):
    n = 1 << int(np.ceil(np.log2(len(a) + len(b)))); x = np.abs(np.fft.irfft(np.fft.rfft(a, n) * np.conj(np.fft.rfft(b, n)), n)); k = int(x.argmax())
    return (k - n if k > n / 2 else k) / R


def song(path, loc):
    d = json.load(open(path, encoding='utf-8')); n = d['n']; f = f'{n:02d}.mp3'; a = rd(os.path.join(loc, 'show', f)); b = rd(os.path.join(loc, d['recording'])); L = lead(a, b)
    env = np.abs(a); last = (len(a) - int(np.argmax(env[::-1] > 0.01))) / R; spb = 60 / d['bpm']; bpb = d['beats_per_bar']; T = lambda bar, beat=1: L + d['first_downbeat_s'] + (bar * bpb + beat - 1) * spb
    secs = [[round(T(s['bar']), 2), s['name']] for s in d['sections']]
    # the bars: a piecewise straight line [second, bar], a point a section (the bands that drift keep to it within a tenth or two)
    bars = [[round(T(s['bar']), 3), s.get('music_bar', s.get('form_bar', s['bar']))] for s in d['sections']]
    e = d['sections'][-1]; eb = e.get('music_bars', e['bars']); et = T(e['bar'] + e['bars']); bars.append([round(et, 3), bars[-1][1] + eb])
    # song 7 changes speed inside (its notes: the courtroom rises to about 150, the storm is 137.5): its count runs at each part's own speed
    if d['n'] == 7:
        own, b = {'the courtroom': 148.0, 'the storm': 137.5}, 0.0
        for i, s in enumerate(d['sections']): bars[i][1] = round(b, 3); b += (bars[i + 1][0] - bars[i][0]) * own.get(s['name'], d['bpm']) / 60 / bpb
        bars[-1][1] = round(b, 3)
    # a section whose music does not run straight on into the next one's count (the tempo changes): its own last bar just before the join
    for i in range(len(d['sections']) - 1, 0, -1):
        p, q = d['sections'][i - 1], bars[i]; n0 = bars[i - 1][1] + p.get('music_bars', p['bars'])
        if d['n'] != 7 and abs(n0 - q[1]) > 0.75: bars.insert(i, [round(q[0] - 0.01, 3), n0])
    sing = []
    for v in d['voices']:
        for l in v['lines']:
            ns = l['notes'];
            if not ns: continue
            t0 = T(ns[0][0], ns[0][1]); t1 = max(T(q[0], q[1]) + q[2] * spb for q in ns); sing.append([round(t0, 2), round(t1, 2), v['character']])
    sing.sort()
    return {'id': f'wks-{n:02d}', 'n': n, 'title': d['title'], 'file': f'assets/audio/local/worst-kept-secret/show/{f}', 'fileSeconds': round(len(a) / R, 2), 'seconds': round(min(len(a) / R, last + 0.6), 2),
            'lead': round(L, 3), 'bpm': d['bpm'], 'beats': bpb, 'sections': secs, 'bars': bars, 'sing': sing}


# THE CODE (the owner, 2026-12-30: behind the login screen a second one, falling green code, MABEL alone before it being a spy; then it goes up on the
# town). wks-code: the login screen out, song 1's recording started CODE_SONG s in (its own silence, then the band's opening bars); the code goes up on
# the first beat of the band's bar REVEAL_BAR, and that moment is the start of Scene 1, so song 1 has begun before it (its `at` is below zero).
# Since then ("make it do the loging then ... a titles screen ... then it goes up and show mabke at her desk doing spy stuff on the computer and there is another screen
# behind her"): the title card cuts in on the login at TITLE (its first bar comes off on the recording's last note, 48.77) and stays TITLE_LEN; then the login's
# screen goes up on her at her desk, and the band comes in at BAND, on her flourish.
BAND, REVEAL_BAR = 14.6, 8
TITLE, TITLE_LEN = 47.4, 6.5


def reveal(sg):
    a, b = sg['bars'][0], sg['bars'][1]; return round(a[0] + (REVEAL_BAR - a[1]) * (b[0] - a[0]) / (b[1] - a[1]), 2)


def words(s):
    return len(re.findall(r"[A-Za-z0-9'’]+", s))


def scene_talk(body, songs, sid, show_dirs):
    """The scene's text -> its seconds, the song's place in it, who talks when, the directions' times. A song's own text is stepped over."""
    t, talk, dirs, at, sg = 1.5, [], [], None, None
    m = re.search(r'^### SONG (\d+)\.', body, re.M); parts = [(body, False)]
    if m:
        rest = body[m.end():]; # the song's text ends after its last quoted verse or section head
        ends = [q.end() for q in re.finditer(r'^(> .*|\*\*[A-Z][^*\n]*\*\*[^\n]*\((?:about|`)[^\n]*)$', rest, re.M)]; k = ends[-1] if ends else 0
        parts = [(body[:m.start()], False), (rest[:k], True), (rest[k:], False)]; sg = songs[int(m.group(1))]
    for text, insong in parts:
        if insong:
            at = round(t + 1.0, 1) if sid != 'wks-a1-s1' else -reveal(sg); t = at + sg['seconds'] + 1.0; continue
        for para in re.split(r'\n\s*\n', text):
            p = ' '.join(para.split())
            if not p or p.startswith(('#', '---', '```', '**THE SET', '**ON', '>', '|')) or re.match(r'^\*\*(Thursday|Friday|Saturday|Sunday)', p) or p.startswith('*Rides'):
                if p.startswith('```'): dirs.append((round(t, 1), p[:60])); t += 3.5
                continue
            q = re.match(r'^\*\*([A-Z][A-Z .]+):\*\*\s*(.*)$', p)
            if q:
                who, line = q.group(1).title().replace('Pc ', 'PC '), q.group(2)
                for a in re.findall(r'\*\(.*?\)\*', line): dirs.append((round(t, 1), a[:60]))
                asides = sum(words(a) for a in re.findall(r'\*\((.*?)\)\*', line)); said = words(re.sub(r'\*\(.*?\)\*', '', line)); d = max(0.7, said / 2.6 + 0.25 * line.count('...'))
                t += min(2.5, asides / 5) if asides > 3 else 0; talk.append([round(t, 1), round(t + d, 1), who]); t += d + 0.55
            elif p.startswith('*'):
                dirs.append((round(t, 1), p[:110]))
                for i, s in enumerate(re.split(r'(?<=[.!?]) ', p)[1:], 1): dirs.append((round(t + min(12, words(p) / 3.2) * i / (p.count('.') + 1), 1), '   ' + s[:90]))
                t += min(12.0, max(1.5, words(p) / 3.2)) + sum(x for a, b, x in EXTRA if a == sid and b.lower() in p.lower())
    t += 1.5
    if show_dirs:
        print(f'== {sid}: {t:.0f} s, the song at {at}')
        for d in dirs: print(f'   {d[0]:7.1f}  {d[1]}')
    cues = {}
    for s, pat, name, off in CUES:
        if s != sid: continue
        hit = [d for d in dirs if pat.lower() in d[1].lower()]
        if not hit: sys.exit(f'{sid}: no direction with "{pat}"')
        cues[name] = round(hit[-1][0] + off, 1)
    if sid == 'wks-a1-s1':                                      # the hedge with shoes moves as verse 1 comes to it; the desk is long down
        v1 = [q for q in sg['sing'] if q[0] < next(x[0] for x in sg['sections'] if x[1] == 'verse 2')]; cues.update(codeOut=0, codeGone=4.2, hedge=round(at + v1[-1][0], 1))
    for name, off in SONGCUES.get(sid, []): cues[name] = round(at + off, 1)
    o = {'id': sid, 'title': TITLES[sid], 'seconds': round(t, 1)}
    if sg: o['song'] = {'id': sg['id'], 'at': at}
    if cues: o['cues'] = cues
    o['talk'] = talk
    return o


def main():
    script, scores, loc = sys.argv[1:4]; show_dirs = '--dirs' in sys.argv
    songs = {}
    for f in sorted(glob.glob(os.path.join(scores, '[01]*.json'))):
        if os.path.basename(f).startswith('00'): continue
        s = song(f, loc); songs[s['n']] = s; print(f"{s['id']}: lead {s['lead']:.2f} s, {s['seconds']:.1f} s of {s['fileSeconds']:.1f}, {len(s['sing'])} lines")
    src = open(script, encoding='utf-8').read(); two = src[src.index('# PART TWO'):src.index('# PART THREE')]
    heads = [m for m in re.finditer(r'^## (Scene \d+:|Epilogue:).*$', two, re.M)]; assert len(heads) == len(SCENES), len(heads)
    scenes = [{'id': 'wks-prologue', 'title': TITLES['wks-prologue'], 'seconds': 49.4, 'cues': {'title': TITLE}, 'talk': []}]
    rv = reveal(songs[1]); CODE_SONG = round(BAND - songs[1]['bars'][0][0], 2); up = round(TITLE + TITLE_LEN - 49.4, 2); scenes.append({'id': 'wks-code', 'title': 'Her computer', 'seconds': round(CODE_SONG + rv, 2), 'under': {'id': 'wks-01', 'at': CODE_SONG},
                                          'cues': {'loginOut': up, 'loginGone': round(up + 3.2, 2), 'band': round(CODE_SONG + songs[1]['bars'][0][0], 2), 'codeOut': round(CODE_SONG + rv, 2)}, 'talk': []})
    for i, (h, sid) in enumerate(zip(heads, SCENES)):
        a = h.end(); b = heads[i + 1].start() if i + 1 < len(heads) else len(two); body = two[a:b]; cut = re.search(r'^(# (INTERMISSION|ACT TWO)|\*Bows to the last chorus)', body, re.M); body = body[:cut.start()] if cut else body
        scenes.append(scene_talk(body, songs, sid, show_dirs))
    c = next(s for n, s in songs.items() if n == 4); own = json.load(open(glob.glob(os.path.join(scores, '04-*.json'))[0], encoding='utf-8')); k = 240 / own['bpm']
    ent = {'file': 'assets/audio/local/worst-kept-secret/04-ive-got-a-clipboard.mp3', 'downbeat': own['first_downbeat_s'], 'bpm': own['bpm'], 'sections': [[round(own['first_downbeat_s'] + s['bar'] * k, 2), s['name']] for s in own['sections']]}
    out = {'version': 1, 'title': 'The Worst-Kept Secret', 'note': "Made by tools/worst-kept-secret-show.py from the owner's script, scores and recordings, none of which are in the repository. Seconds throughout: a scene's from its start, a song's from the start of its file. talk and sing: [from, to, who]. bars: [second, bar] points of a piecewise straight line.",
           'login': {'file': 'assets/audio/local/worst-kept-secret/00-login.mp3', 'seconds': round(len(rd(os.path.join(loc, '00-login.mp3'))) / R, 2), 'beats': LOGIN}, 'entracte': ent, 'intermission': {'minutes': 15}, 'scenes': scenes, 'songs': list(songs.values())}
    s = json.dumps(out, ensure_ascii=False, indent=1); s = re.sub(r'\[\s+([^\[\]{}]*?)\s+\]', lambda m: '[' + re.sub(r'\s*\n\s*', ' ', m.group(1)) + ']', s)
    s = re.sub(r'\],\n\s+\[', '], [', s); open(os.path.join(HERE, 'assets', 'worst-kept-secret-show.json'), 'w', encoding='utf-8', newline='\n').write(s + '\n')
    talk = sum(q[1] - q[0] for x in scenes for q in x['talk']); print(f"{len(scenes)} scenes, {sum(x['seconds'] for x in scenes) / 60:.1f} min without the changes, {talk / 60:.1f} of them talk")


main()
