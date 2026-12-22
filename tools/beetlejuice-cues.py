"""Translate the Palace's Beetlejuice light plot onto a generic big-house rig for Carol Morsani Hall
(assets/beetlejuice-lighting.json, the shape of assets/understudy-lighting.json: a rig, the vocabulary, the timed cues).

    python tools/beetlejuice-cues.py          (after tools/beetlejuice-show.py: it reads the items)

THE SOURCE: the Palace's 97 looks (assets/beetlejuice/palace-looks.json, plotBeetlejuice in gms-theater src/p5h.txt). Its
times are Jack's own timestamps (four text files he wrote while watching the recording) and are kept to the second; its levels
and colours were the Palace's reading of his words ("all lights go blue", "just downstage right is lit up white") onto its
own 39 channels, and they are kept channel for channel: each Palace channel becomes the units that do its job here (the map
is in the file, `palaceMap`). Fades are the Palace's (his where he gave one, the measured 2.2 s median where he did not).

THE RIG is mine, sized for Carol Morsani's stage: FOH bridge, four electrics trimmed at 13.6 m (above the houses' 12.76 m
roofline), side booms, overhead movers, a cyc ground row, three follow spots in the booth, eight blinders round the show
portal and six movers over the house (the Palace's RULING BC audience rig). Positions are in the STAGE frame (the actors'
and the archived rig's: metres, x stage LEFT +, y up from the deck, z toward the HOUSE +; the origin the middle of Carol
Morsani's proscenium on the deck — scenery frame x and z negated). The wiring job maps each `position` onto Morsani's real
battens (docs/beetlejuice-production.md).
"""
import json, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, *p)
TRIM = 13.6                 # (the prepared rig's; kept as the file's `trim` note)
TRIM_PIPE = 16.2            # the electrics' pipes in the hall (line sets 3, 25, 26, 39, 41)


def quat_from(pos, focus):
    d = [focus[i] - pos[i] for i in range(3)]; L = math.sqrt(sum(x * x for x in d)) or 1; d = [x / L for x in d]
    tilt = math.asin(max(-1, min(1, -d[1]))); pan = math.atan2(d[0], d[2])
    qx = (math.sin(tilt / 2), 0, 0, math.cos(tilt / 2)); qy = (0, math.sin(pan / 2), 0, math.cos(pan / 2))
    ax, ay, az, aw = qy; bx, by, bz, bw = qx                       # qy * qx
    q = (aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
         aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz)
    return [round(v, 5) for v in q], [round(v, 4) for v in d]


def rig():
    U = []

    def unit(ch, label, typ, pos, focus, position, tags=()):
        q, beam = quat_from(pos, focus)
        U.append({'id': f'ch{ch}', 'channels': [ch], 'label': label, 'type': typ, 'model': f'assets/fixtures/{typ}.glb',
                  'hung': True, 'pos': [round(v, 3) for v in pos], 'quat': q, 'beam': beam, 'focus': [round(v, 3) for v in focus],
                  'gel': None, 'tags': list(tags), 'position': position})
    # (2026-12-22, wired into the hall: every unit on a position Carol Morsani Hall has — docs/carol-morsani-backstage.md. The
    # electrics on the hall's own line sets (pipe 13.85: their units hang to ~13.1, 0.3 m over the houses' 12.76 roofline), the
    # house's 2nd electric (line 13) flown out for this show because the roof, the exterior and the Netherworld fly through its
    # line (and the 3rd's, line 26, now that the exterior flies at 8.4 ... 10.86), so the show's 2nd electric — its spots and its
    # washes together — is line 35 (z 11.25), just clear of the exterior's band; the cyc lights from over the
    # cloths on line 41 (the hall's legs 4, struck); the booms are tormentor booms just upstage of the iron (z 2.65: no boom can
    # stand in the side lanes the attic, the closet and the bedroom track through); the FOH bridge in the hall's ceiling slot
    # (y 21.0, 12.5 m out from the proscenium); the follow spots in the hall's spot booth (its floor 26.2, 47 m out).)
    PIPE = TRIM_PIPE; Y = PIPE - 0.45                                   # a unit's lens centre under its pipe
    xs8 = [-10.5 + 3 * i for i in range(8)]
    for i, x in enumerate(xs8): unit(1 + i, f'FOH front {i + 1}', 'glp-x4', [x, 21.0, 12.5], [x * 0.55, 1.6, -3.2], 'FOH bridge')
    for i in range(6): x = -7.5 + 3 * i; unit(11 + i, f'FOH mover {i + 1}', 'mac-viper', [x, 20.6, 12.0], [x * 0.4, 0.0, -5.6], 'FOH bridge')
    for side, sx, base in (('SR', -1, 21), ('SL', 1, 25)):
        for k, (y, fz) in enumerate([(1.6, -3.0), (2.8, -5.0), (4.0, -7.0), (5.2, -9.0)]):
            unit(base + k, f'Boom {side} {k + 1}', 'glp-x4', [sx * 9.3, y, -2.85], [-sx * 3.0, 1.4, fz], f'Boom {side} (behind the tormentor)', ['side'])
    for i in range(8): x = -10.5 + 3 * i; unit(31 + i, f'1st electric wash {i + 1}', 'glp-x4', [x, Y, -3.25], [x * 0.8, 0.0, -4.2], '1st Electric (line 3)')
    for i in range(6): x = -7.5 + 3 * i; unit(41 + i, f'2nd electric spot {i + 1}', 'mac-viper', [x + 0.75, Y, -11.25], [x * 0.8, 0.0, -7.0], '2nd Electric (line 35)')
    for i in range(8): x = -10.5 + 3 * i; unit(51 + i, f'3rd electric wash {i + 1}', 'glp-x4', [x, Y, -11.25], [x * 0.8, 0.0, -10.0], '2nd Electric (line 35)')
    for i in range(6): x = -7.5 + 3 * i; unit(61 + i, f'4th electric back {i + 1}', 'glp-x4', [x, Y, -12.25], [x * 0.8, 0.0, -6.0], '4th Electric (line 39)', ['back'])
    for i in range(8): x = -10.5 + 3 * i; unit(71 + i, f'Cyc light {i + 1}', 'colorblaze-72', [x, Y, -12.75], [x, 4.5, -14.0], 'Cyc pipe (line 41)', ['cyc'])
    for i in range(3): x = [2.0, 0.0, -2.0][i]; unit(81 + i, f'Follow spot {i + 1}', 'lycian', [x, 27.9, 46.3], [0.0, 1.6, -2.5], 'Spot booth', ['follow'])
    # blinders round the show portal (opening 13.6 x 9.2, its face at scenery z 0.55 = stage z -0.55), facing the house
    bl = [(-7.4, 2.5), (-7.4, 5.5), (-7.4, 8.5), (-3.0, 9.8), (3.0, 9.8), (7.4, 8.5), (7.4, 5.5), (7.4, 2.5)]
    for i, (x, y) in enumerate(bl): unit(91 + i, f'Portal blinder {i + 1}', 'par64', [x, y, -0.45], [x * 1.6, 4.0, 20.0], 'Show portal', ['blinder', 'audience'])
    for i in range(6): x = [-12, -4, 4, 12, -8, 8][i]; z = [12.5, 12.5, 12.5, 12.5, 24.0, 24.0][i]; y = [20.6, 20.6, 20.6, 20.6, 22.0, 22.0][i]; unit(101 + i, f'House mover {i + 1}', 'mac-viper', [x, y, z], [x * 0.7, 2.0, z + 6], 'House (FOH bridge, balcony rail)', ['audience'])
    for i in range(8): x = -10.5 + 3 * i; z = -3.25 if i % 2 == 0 else -11.25; unit(111 + i, f'Overhead mover {i + 1}', 'mac-viper', [x + 0.4, Y, z], [x * 0.5, 0.0, -3.5], '1st / 2nd Electric (lines 3, 35)', ['beams'])
    groups = {
        '1': {'label': 'FOH front (LED)', 'ch': list(range(1, 9))}, '2': {'label': 'FOH movers', 'ch': list(range(11, 17))},
        '3': {'label': 'Booms SR', 'ch': list(range(21, 25))}, '4': {'label': 'Booms SL', 'ch': list(range(25, 29))},
        '5': {'label': '1st electric wash', 'ch': list(range(31, 39))}, '6': {'label': '2nd electric spots', 'ch': list(range(41, 47))},
        '7': {'label': '3rd electric wash', 'ch': list(range(51, 59))}, '8': {'label': '4th electric back light', 'ch': list(range(61, 67))},
        '9': {'label': 'Cyc ground row', 'ch': list(range(71, 79))}, '10': {'label': 'Follow spots', 'ch': [81, 82, 83]},
        '11': {'label': 'Portal blinders', 'ch': list(range(91, 99))}, '12': {'label': 'House movers', 'ch': list(range(101, 107))},
        '13': {'label': 'Overhead movers (the beam fan)', 'ch': list(range(111, 119))},
    }
    return U, groups


# the Palace's 39 channels (FRONT 1-6, BOOM 7-8, WASH 9-14, BACK 15-18, CYC 19-22, MOVE 23-24, SPOT 25, BLIND 26-33,
# AUDM 34-39) -> ours. FRONT runs across the stage as ours does; WASH 11 and 12 are its upstage centre ("upstage centre goes
# white" is set([11,12])); MOVE 23/24 were its two stage movers, the beam fan "in every reference frame".
PMAP = {1: [1], 2: [2, 3], 3: [4], 4: [5], 5: [6, 7], 6: [8],
        7: [21, 22, 23, 24], 8: [25, 26, 27, 28],
        9: [31, 51], 10: [32, 33, 52, 53], 11: [34, 54, 41, 42], 12: [35, 55, 43, 44], 13: [36, 37, 56, 57, 45], 14: [38, 58, 46],
        15: [61, 62], 16: [63], 17: [64], 18: [65, 66],
        19: [71, 72], 20: [73, 74], 21: [75, 76], 22: [77, 78],
        23: [11, 12, 13, 111, 112, 113, 114], 24: [14, 15, 16, 115, 116, 117, 118], 25: [81]}
for i in range(8): PMAP[26 + i] = [91 + i]
for i in range(6): PMAP[34 + i] = [101 + i]


def rgb(hexs):
    h = hexs.lstrip('#'); return [round(int(h[i:i + 2], 16) / 2.55) for i in (0, 2, 4)]


def main():
    show = json.load(open(A('assets', 'beetlejuice-show.json')))
    looks = json.load(open(A('assets', 'beetlejuice', 'palace-looks.json')))
    units, groups = rig()
    types = {u['channels'][0]: u['type'] for u in units}
    items = [it for a in show['acts'] for it in a['items']]
    track_ids = {it['id']: f"{a['act']}-{k + 1:02d}" for a in show['acts'] for k, it in enumerate(a['items'])}

    def locate(T):
        for a in show['acts']:
            for it in a['items']:
                if it['from'] <= T < it['to']: return it
            if abs(T - a['to']) < 1e-6: return a['items'][-1]
        if T < show['acts'][0]['from']: return show['acts'][0]['items'][0]
        raise ValueError(T)

    cues = []
    for L in looks:
        T = float(L['at']); it = locate(T)
        ours = {}
        for pc, v in L['ch'].items():
            for ch in PMAP[int(pc)]:
                p = {'i': v['i']}
                if types[ch] in ('glp-x4', 'colorblaze-72'): p['rgb'] = rgb(v['col'])
                elif types[ch] == 'mac-viper': p['cmy'] = [100 - x for x in rgb(v['col'])]
                if 'aim' in v and types[ch] in ('glp-x4', 'mac-viper'):
                    x, y, z = v['aim']; p['focus'] = [round(x, 2), round(y, 2), round(z - 1.2, 2)]   # the Palace's arch at z 0 -> ours at 1.2
                ours[ch] = p
        ch = {}
        for g, G in groups.items():                       # a full look: every unit stated, a group where it is uniform
            vals = [ours.get(c, {'i': 0}) for c in G['ch']]
            if all(json.dumps(v, sort_keys=True) == json.dumps(vals[0], sort_keys=True) for v in vals): ch['g:' + g] = vals[0]
            else:
                for c, v in zip(G['ch'], vals): ch[str(c)] = v
        c = {'q': str(L['n']), 'track': it['id'], 'at': round(T - it['from'], 3), 'T': T, 'real': False, 'label': L['label'],
             'time': {'up': L.get('fade', 0)}, 'ch': ch, 'house': L.get('house', 0), 'haze': L.get('haze')}
        for k in ('lobby', 'portal', 'signCol', 'neon', 'fx', 'hold', 'audio', 'confetti', 'houseAfterCurtain', 'afterHouse'):
            if k in L and L[k] is not None and L[k] is not False: c[k] = L[k]
        if 'signCol' in L and L['signCol'] is None: c['signCol'] = None
        c['why'] = 'The Palace\'s cue ' + str(L['n']) + ' (plotBeetlejuice, gms-theater src/p5h.txt), levels and colours channel for channel through palaceMap.'
        cues.append(c)
    out = {
        'format': 'beetlejuice-lighting 1',
        'like': 'understudy-lighting 1 (rig.units = hamilton-rig.json records, eos = hamilton-eos.json shape, show = hamilton-show.json shape; docs/archive/hamilton/hamilton-cues-format.md)',
        'what': 'The light plot of Beetlejuice for Carol Morsani Hall: a generic big-house rig, its vocabulary, and the Palace\'s 97 looks on it, timed to the items of assets/beetlejuice-show.json.',
        'generated_by': 'tools/beetlejuice-cues.py',
        'frame': {'name': 'stage', 'what': 'metres, x stage LEFT +, y up from the deck, z toward the HOUSE +; origin the middle of Carol Morsani Hall\'s proscenium on the deck (assets/carol-morsani-hall.glb\'s origin). The scenery frame (assets/beetlejuice/scenery.js) is this with x and z negated.',
                  'toScenery': 'X = -x; Y = y; Z = -z', 'toWorld': 'cmhW(-x, y, -z) in midtown.html (THE FOURTH HOUSE)'},
        'trackIds': track_ids,
        'timing': 'Each cue has `T` (seconds into Jack\'s recording, the Palace\'s own `at`) and `track` + `at` (seconds into that item of the show file). The times are Jack\'s, to the second. A cue at T 33 (the preset) sits at -2 in the first item\'s lead-in; the interval cue at T 4269 at the end of act one\'s last item.',
        'cueShape': 'Each cue states a FULL look (every group or unit). PARAMS: i (0-100), rgb (LED units, 0-100), cmy (movers), focus [x, y, z] stage frame. Added, all from the Palace and all optional: house (house lights 0-1; RULING CG: 0.15 at the pre-show, the interval and the end), haze, lobby (the foyer, on at the pre-show and the interval, RULING BH), portal {col, lvl} (the neon frame; missing = dark, RULING CH), signCol (the marquee\'s lamps; null = its own colours; absent = leave it), neon (the netherworld\'s tubes), fx (the audience rig\'s patterns, RULING BD: wander / sweep / random / flash / strobe on aud / blind / movers / stage / front), hold (waits for GO: the pre-show and the interval, RULING AU), houseAfterCurtain and afterHouse (the house waits for the cloth; the frame and the music wait for the house, RULINGS CJ, CZ), confetti.',
        'palaceMap': {str(k): v for k, v in PMAP.items()},
        'rig': {'frame': 'the stage frame above', 'trim': TRIM_PIPE,
                'note': 'On Carol Morsani Hall\'s own positions (2026-12-22, the wiring): the FOH bridge in its ceiling slot, the electrics on line sets 3, 25, 26 and 39 at pipe 13.85 (their units clear the houses\' 12.76 m roofline by 0.3 m; the house\'s 2nd and 3rd electrics on lines 13 and 26 flown out: the flown sets pass their lines; the show\'s 2nd electric on line 35), the cyc lights on line 41 over the cloths, tormentor booms just upstage of the iron, the follow spots in the hall\'s spot booth, eight blinders on the show portal, six movers over the house.',
                'units': units},
        'eos': {'source': 'written for this production; no console file', 'frame': 'focus points are stage-frame metres',
                'channels': {str(u['channels'][0]): {'type': u['type'], 'label': u['label'], 'gel': None} for u in units},
                'groups': groups},
        'practicals': {'201': {'piece': 'portal neon', 'what': 'the show portal\'s tube frame: driven by the cue field `portal`'},
                       '202': {'piece': 'sign lamps', 'what': 'the BEETLEJUICE marquee\'s lamps: `signCol`'},
                       '203': {'piece': 'netherworld neon', 'what': 'the netherworld\'s tubes: `neon`'}},
        'show': {'album': 'Beetlejuice (Jack\'s recording, local only; assets/beetlejuice-show.json is the running order)',
                 'tracks': [{'id': it['id'], 'engineId': track_ids[it['id']], 'title': it['title'], 'len': it['seconds'], 'kind': it['kind'], 'T': it['from']} for it in items],
                 'cues': cues},
        'notCarried': [
            'The Palace\'s house rig (its 25 stage channels on its own battens and its two stage movers) is replaced by this one; every look keeps its levels and colours through palaceMap, but the beams fall from different places.',
            'aimFrontAt: the Palace re-aimed its six front units per look (onto the cloth, onto DSR, onto the coffin). Carried as `focus` on the FOH LED units; LED washes with no pan/tilt in the engine will ignore it (the wiring job decides).',
        ],
    }
    json.dump(out, open(A('assets', 'beetlejuice-lighting.json'), 'w'), indent=1)
    print('units', len(units), 'cues', len(cues))


if __name__ == '__main__':
    main()
