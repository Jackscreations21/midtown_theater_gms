"""THE WORST-KEPT SECRET: Microsoft Rocketbox's motion clips (MIT), sampled by figure-convert.html's CLIP(), → assets/worst-kept-secret/people/clips.bin + clips.json

  python tools/worst-kept-secret/clips-pack.py <dir of *.clip.json>

clips.json: { bones, clips: { name: { fps, n, dur, at (bytes), loop, base (the standing hips), stride } } }; clips.bin: a frame is 3 int16 (the root, mm) and 4 int16 a
bone (its local turn). A long clip is cut to its best seconds and its end is eased into its beginning, so it goes round without a jump."""
import json, os, re, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', '..', 'assets', 'worst-kept-secret', 'people')
BONES = ['root', 'Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'] + [f'{s}_{b}' for s in 'LR' for b in ['Clavicle', 'UpperArm', 'Forearm', 'Hand'] + [f'Finger{i}{j}' for i in range(5) for j in ['', '1', '2']] + ['Thigh', 'Calf', 'Foot', 'Toe0']]
# our name: (Rocketbox's, seconds from, seconds to, once?)
TAKE = {
    'f-walk': ('f_walk_neutral',), 'f-walk-slow': ('f_walk_slow_01',), 'f-walk-fast': ('f_walk_fast_01',), 'f-walk-proud': ('f_walk_self-assured',), 'f-walk-funny': ('f_walk_funny_01',), 'f-run': ('f_run_slow_01',), 'f-stroll': ('f_walk_stroll_01',),
    'm-walk': ('m_walk_neutral',), 'm-walk-fast': ('m_walk_fast_01',), 'm-walk-slow': ('m_walk_slow_01',), 'm-walk-funny': ('m_walk_funny_01',), 'm-walk-cool': ('m_walk_cool_01',), 'm-run': ('m_run_slow_01',),
    'f-idle': ('f_idle_neutral_01', 0, 9), 'f-idle2': ('f_idle_neutral_03', 0, 9), 'f-still': ('f_idle_breathe_02', 0, 6), 'f-nervous': ('f_idle_nervous_03',), 'm-idle': ('m_idle_neutral_02', 0, 9), 'm-idle2': ('m_idle_neutral_01', 0, 9), 'm-still': ('m_idle_breathe_02', 0, 6), 'm-nervous': ('m_idle_nervous_03', 0, 8),
    'f-talk': ('f_gestic_talk_neutral_01', 1, 12), 'f-talk-excited': ('f_gestic_talk_excited_01', 1, 11), 'f-talk-proud': ('f_gestic_talk_self-assured_01', 1, 11), 'f-talk-sad': ('f_gestic_talk_sad_01', 1, 11), 'm-talk': ('m_gestic_talk_neutral_01', 1, 12), 'm-talk-easy': ('m_gestic_talk_relaxed_02', 1, 11), 'm-talk-nervous': ('m_gestic_talk_nervous_01', 1, 11),
    'f-nod': ('f_gestic_listen_accept_03', None, None, 1), 'm-nod': ('m_gestic_listen_accept_03', None, None, 1), 'f-shrug': ('f_gestic_shrug_02', None, None, 1), 'm-shrug': ('m_gestic_shrug_02', None, None, 1), 'f-laugh': ('f_gestic_laugh_loud', 0, 8), 'm-laugh': ('m_gestic_laugh_low', 0, 8), 'f-think': ('f_gestic_thoughtful_01', None, None, 1),
    'f-clap': ('f_claphands_01', 2, 8), 'm-clap': ('m_claphands_01', 1, 6), 'f-cheer': ('f_cheer_04', None, None), 'f-cheer2': ('f_cheer_03', None, None), 'm-cheer': ('m_cheer_03', None, None), 'm-cheer2': ('m_cheer_04', None, None),
    'f-dance': ('f_dancing_neutral', 2, 14), 'f-dance-silly': ('f_dancing_silly', 3, 17), 'f-dance-cool': ('f_dancing_cool', 2, 14), 'm-dance': ('m_dancing_neutral', 2, 14), 'm-dance-silly': ('m_dancing_silly', 3, 17),
    'f-sit': ('f_sit_chair_breathe_01', 0, 8), 'm-sit': ('m_sit_chair_breathe_01', 0, 8), 'f-write': ('f_documents_note',), 'f-papers': ('f_documents_idle', 0, 8), 'f-newspaper': ('f_newspaper_hand_idle', 0, 8), 'f-wave': ('f_wave_01', None, None, 1), 'm-wave': ('m_wave_01', None, None, 1), 'f-drink': ('f_drink_drinking', None, None, 1),
}


def main(d):
    blob = bytearray(); C = {}; missing = set()
    for name, t in TAKE.items():
        r = json.load(open(os.path.join(d, t[0].replace(' ', '-') + '.clip.json'))); nb = len(r['bones']); Q = np.array(r['q'], np.float32).reshape(r['n'], nb, 4); P = np.array(r['p'], np.float32).reshape(r['n'], 3); ix = {b: i for i, b in enumerate(r['bones'])}
        once = len(t) > 3; walk = '-walk' in name or '-run' in name or 'stroll' in name; a, b = (t[1:3] if len(t) > 2 and t[1] is not None else (0, r['dur'])); fps = 30 if walk else 20 if 'dance' in name else 15
        for k in BONES:
            if k not in ix: missing.add((name, k))
        ts = np.arange(a, b + 1e-6, 1 / fps); f = np.clip(ts * r['fps'], 0, r['n'] - 1.001); i0 = f.astype(int); u = (f - i0)[:, None, None]; q = Q[i0][:, [ix[k] for k in BONES]]; q1 = Q[i0 + 1][:, [ix[k] for k in BONES]]; q1 = q1 * np.where((q * q1).sum(-1, keepdims=True) < 0, -1, 1); q = q * (1 - u) + q1 * u; p = P[i0] * (1 - u[:, 0]) + P[i0 + 1] * u[:, 0]
        stride = float(P[-1, 2]) if walk else 0
        if walk: p[:, 2] -= stride * ts / r['dur']
        if not once and not walk:                              # goes round: the last 0.8 s eased into what comes before the first
            m = min(int(0.8 * fps), len(ts) // 3); pre = np.clip((ts[-m:] - (b - a)) * r['fps'], 0, None)
            head_q, head_p = q[:m], p[:m]
            for j in range(m):
                w = (j + 1) / m; w = w * w * (3 - 2 * w); k = len(ts) - m + j; h = head_q[0]; h = h * np.where((q[k] * h).sum(-1, keepdims=True) < 0, -1, 1); q[k] = q[k] * (1 - w) + h * w; p[k] = p[k] * (1 - w) + head_p[0] * w
        q /= np.linalg.norm(q, axis=-1, keepdims=True)
        for j in range(1, len(q)): q[j] *= np.where((q[j] * q[j - 1]).sum(-1, keepdims=True) < 0, -1, 1)
        C[name] = {'fps': fps, 'n': len(q), 'dur': round((len(q) - 1) / fps, 4), 'at': len(blob), 'loop': not once, 'base': 0.9195 if name[0] == 'f' else 0.8995}
        if walk: C[name]['stride'] = round(stride, 4); C[name]['dur'] = round(r['dur'], 4)
        blob += np.concatenate([np.round(p * 1000).astype('<i2').reshape(len(q), 3), np.round(q * 32767).astype('<i2').reshape(len(q), -1)], 1).tobytes()
    json.dump({'what': 'Motion clips from the Microsoft Rocketbox avatar library, (c) 2020 Microsoft, MIT License; cut and packed by tools/worst-kept-secret/clips-pack.py', 'bones': BONES, 'clips': C}, open(os.path.join(OUT, 'clips.json'), 'w', newline='\n'), separators=(',', ':')); open(os.path.join(OUT, 'clips.bin'), 'wb').write(blob)
    print(len(C), 'clips', round(len(blob) / 1e6, 2), 'MB; bones not in a clip:', sorted(missing)[:5])


main(sys.argv[1])
